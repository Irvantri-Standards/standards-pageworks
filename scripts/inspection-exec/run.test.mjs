import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { EXECUTORS, batchDigest, context, execute, sha256, validateRequest } from './run.mjs';

const fx = (f) => readFileSync(new URL(`./fixtures/${f}`, import.meta.url));
const SHA = 'a'.repeat(40);
function req(over = {}) {
  const r = {
    schema_version: '1.0.0', run_id: 'run-fixture-1', batch_id: 'batch-1', subject_sha: SHA,
    scope_file: 'scripts/inspection-exec/fixtures/scope.example.json', trust_file: 'scripts/inspection-exec/fixtures/trust.example.json',
    scope_sha256: sha256(fx('scope.example.json')), trust_sha256: sha256(fx('trust.example.json')),
    toolchain: { node: '22.0.0', bun: '1.4.5' },
    rows: [{ row_id: 'R-001', executor: 'unit-tests' }],
    authorization: { principal: 'Repository Owner', reference: 'https://github.com/Irvantri-Standards/standards-pageworks/issues/245#issuecomment-1', batch_sha256: '' },
    ...over,
  };
  if (!over.authorization) r.authorization.batch_sha256 = batchDigest(r);
  return r;
}
const ctx = (o = {}) => ({ headSha: SHA, scopeSha: sha256(fx('scope.example.json')), trustSha: sha256(fx('trust.example.json')), node: '22.0.0', bun: '1.4.5', ...o });

test('a complete, authorized request validates', () => assert.deepEqual(validateRequest(req(), ctx()), []));
test('wrong subject SHA, scope digest, trust digest or toolchain fail', () => {
  assert.ok(validateRequest(req(), ctx({ headSha: 'b'.repeat(40) })).some((x) => /checked-out/.test(x)));
  assert.ok(validateRequest(req(), ctx({ scopeSha: 'c'.repeat(64) })).some((x) => /scope/.test(x)));
  assert.ok(validateRequest(req(), ctx({ trustSha: 'c'.repeat(64) })).some((x) => /trust/.test(x)));
  assert.ok(validateRequest(req(), ctx({ bun: '1.4.6' })).some((x) => /toolchain/.test(x)));
});
test('authorization must bind the exact batch', () => {
  const r = req();
  r.rows.push({ row_id: 'R-002', executor: 'static-checks' });
  assert.ok(validateRequest(r, ctx()).some((x) => /batch_sha256/.test(x)));
  const r2 = req(); r2.authorization.reference = 'not a url';
  assert.ok(validateRequest(r2, ctx()).some((x) => /GitHub URL/.test(x)));
  const r3 = req(); r3.authorization = { ...r3.authorization, accepts_evidence: true };
  assert.ok(validateRequest(r3, ctx()).some((x) => /acceptance/.test(x)));
});
test('requests cannot supply commands, unknown executors, duplicates or odd ids', () => {
  for (const rows of [[{ row_id: 'R-1', executor: 'sh -c id' }], [{ row_id: 'R-1', executor: 'unit-tests' }, { row_id: 'R-1', executor: 'unit-tests' }], [{ row_id: '../x', executor: 'unit-tests' }], []]) {
    const r = req({ rows }); r.authorization = { ...r.authorization, batch_sha256: batchDigest(r) };
    assert.ok(validateRequest(r, ctx()).length > 0, JSON.stringify(rows));
  }
});
test('scope and trust files may not point into docs/audits or outside the repo', () => {
  for (const f of ['docs/audits/framework/example-pageworks-ledger.json', '../x', '/etc/passwd']) {
    const r = req({ scope_file: f }); r.authorization = { ...r.authorization, batch_sha256: batchDigest(r) };
    assert.ok(validateRequest(r, ctx()).some((x) => /scope_file/.test(x)), f);
  }
});
test('every executor is fixed, non-sensitive and shell-free', () => {
  for (const [k, e] of Object.entries(EXECUTORS)) { assert.equal(e.sensitive, false, k); assert.ok(Array.isArray(e.argv) && e.argv.every((a) => !/[;&|$`]/.test(a)), k); }
});
test('execute writes raw evidence and an unaccepted manifest with no dispositions', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'insp-')), 'ev');
  const { manifest, manifest_sha256 } = execute(req(), process.cwd(), out, () => ({ status: 0, stdout: 'ok', stderr: '' }));
  assert.equal(manifest.accepted, false);
  assert.equal(manifest.dispositions, null);
  assert.equal(manifest.rows[0].exit_code, 0);
  const raw = readFileSync(join(out, manifest.rows[0].raw_file));
  assert.equal(sha256(raw), manifest.rows[0].raw_sha256);
  assert.equal(sha256(readFileSync(join(out, 'manifest.json'))), manifest_sha256);
  assert.deepEqual(readdirSync(out).sort(), ['manifest.json', 'raw']);
  assert.equal(manifest.authorization.batch_sha256, req().authorization.batch_sha256);
});
test('a failing row is recorded, not hidden or turned into a disposition', () => {
  const out = join(mkdtempSync(join(tmpdir(), 'insp-')), 'ev');
  const { manifest } = execute(req(), process.cwd(), out, () => ({ status: 1, stdout: '', stderr: 'boom' }));
  assert.equal(manifest.rows[0].exit_code, 1);
  assert.equal(manifest.accepted, false);
  assert.ok(!('disposition' in manifest.rows[0]));
});
test('execute refuses an output directory under docs/audits', () => {
  assert.throws(() => execute(req(), process.cwd(), join(process.cwd(), 'docs/audits/framework/x'), () => ({ status: 0, stdout: '', stderr: '' })), /docs\/audits/);
  assert.equal(existsSync(join(process.cwd(), 'docs/audits/framework/x')), false);
});
test('there is no accept command and the tool never names the frozen ledger files', () => {
  const src = readFileSync(new URL('./run.mjs', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /cmd === 'accept'/);
  assert.doesNotMatch(src, /pilot1|example-pageworks-ledger|writeFileSync\(join\(root/);
});

test('context rejects failed probes even when status produces empty output', () => {
  const probe = (cmd, args) => {
    if (args.includes('status')) return { status: 128, stdout: '' };
    return { status: 0, stdout: SHA };
  };
  assert.throws(() => context('.', req(), { bun: '1.4.5' }, probe), /git status.*128/);
  const missing = () => ({ status: null, error: { code: 'ENOENT' } });
  assert.throws(() => context('.', req(), {}, missing), /bun.*ENOENT/);
  assert.throws(() => context('.', req(), { bun: '1.4.5' }, missing), /git rev-parse.*ENOENT/);
});

const wf = readFileSync(new URL('../../.github/workflows/inspection-exec.yml', import.meta.url), 'utf8');
test('workflow: dispatch-only, read-only, pinned, input via env, no write scope', () => {
  assert.match(wf, /^on:\n {2}workflow_dispatch:/m);
  assert.doesNotMatch(wf, /^ {2}(push|pull_request|pull_request_target|schedule):/m);
  assert.match(wf, /^permissions:\n {2}contents: read\n/m);
  assert.doesNotMatch(wf, /: write/);
  assert.doesNotMatch(wf, /persist-credentials: true/);
  for (const m of wf.matchAll(/uses: (\S+)@(\S+)/g)) assert.match(m[2], /^[0-9a-f]{40}$/, m[1]);
  for (const l of wf.split('\n').filter((x) => /\$\{\{ *inputs\./.test(x))) assert.match(l, /^\s+REQUEST: \$\{\{ inputs\.request \}\}$/);
  assert.doesNotMatch(wf, /--out +docs\/audits/);
});
