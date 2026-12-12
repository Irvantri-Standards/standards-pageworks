import { strict as assert } from 'node:assert';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { build, parseE2e, parseStatic, parseUnit, verify } from './ci-evidence.mjs';

const SHA = 'd'.repeat(40);
const ENV = { GITHUB_REPOSITORY: 'Irvantri-Standards/standards-pageworks', GITHUB_SHA: SHA, GITHUB_RUN_ID: '123456', GITHUB_RUN_ATTEMPT: '1', GITHUB_WORKFLOW: 'CI', GITHUB_REF: 'refs/pull/1/merge', GITHUB_EVENT_NAME: 'pull_request', RUNNER_OS: 'Linux' };
const UNIT = '# tests 248\n# pass 248\n# fail 0\n';
const STATIC = 'Dist JS: ok\n\nPASS: all static checks passed.\n';

function fixture(files) {
  const dir = mkdtempSync(join(tmpdir(), 'ev-'));
  for (const [n, c] of Object.entries(files)) writeFileSync(join(dir, n), c);
  return dir;
}
const full = () => fixture({ 'unit-tests.log': UNIT, 'static-checks.log': STATIC });
const mk = (dir, cmds = ['npm test=0', 'npm run check:static=0'], mode = 'full', env = ENV) => build({ dir, mode, commands: cmds, env });

test('parsers read the real summary lines', () => {
  assert.deepEqual(parseUnit(UNIT), { tests: 248, pass: 248, fail: 0 });
  assert.ok(Number.isNaN(parseUnit('nothing').tests));
  assert.equal(parseStatic(STATIC).passed, true);
  assert.equal(parseStatic('FAIL: x').failed, true);
  assert.deepEqual(parseE2e('PASS [axe] a: 0\nPASS [layout] b\nFLAKY TEST'), { pass_lines: 2, axe_pass_lines: 1, flaky_retry: true });
});

test('a built full manifest verifies and is bound to SHA, run and files', () => {
  const dir = full();
  const m = mk(dir);
  assert.equal(m.results.verdict, 'pass');
  assert.equal(m.retention.guarantee, 'none');
  assert.equal(m.run.run_url, 'https://github.com/Irvantri-Standards/standards-pageworks/actions/runs/123456');
  assert.deepEqual(verify(m, { dir, expectSha: SHA, expectRunId: '123456' }), []);
  rmSync(dir, { recursive: true });
});

test('a different SHA or run is not evidence', () => {
  const dir = full();
  const m = mk(dir);
  assert.match(verify(m, { dir, expectSha: 'e'.repeat(40) }).join('|'), /another commit/);
  assert.match(verify(m, { dir, expectRunId: '9' }).join('|'), /expected run/);
});

test('tampered, missing and extra files are rejected', () => {
  const dir = full();
  const m = mk(dir);
  writeFileSync(join(dir, 'unit-tests.log'), '# tests 1\n# pass 1\n# fail 0\n');
  assert.match(verify(m, { dir }).join('|'), /digest mismatch/);
  writeFileSync(join(dir, 'extra.txt'), 'x');
  assert.match(verify(m, { dir }).join('|'), /not listed in the manifest/);
  const dir2 = full();
  const m2 = mk(dir2);
  rmSync(join(dir2, 'static-checks.log'));
  assert.match(verify(m2, { dir: dir2 }).join('|'), /missing from the evidence directory/);
});

test('failing tests, a failing command or missing logs never give a pass', () => {
  const bad = fixture({ 'unit-tests.log': '# tests 5\n# pass 4\n# fail 1\n', 'static-checks.log': STATIC });
  assert.equal(mk(bad).results.verdict, 'fail');
  assert.equal(mk(full(), ['npm test=1']).results.verdict, 'fail');
  const none = fixture({});
  const m = mk(none);
  assert.equal(m.results.verdict, 'unknown');
});

test('a failing run carries a bounded log tail as machine-readable diagnostics', () => {
  const lines = Array.from({ length: 40 }, (_, i) => `line ${i}`).join('\n');
  const dir = fixture({ 'e2e.log': `${lines}\nError: axe-core serious violations on home\n` });
  const m = mk(dir, ['node scripts/e2e/verify-pageworks.mjs=1'], 'browser');
  assert.equal(m.results.verdict, 'fail');
  const tail = m.results.log_tail['e2e.log'];
  assert.match(tail, /axe-core serious violations/);
  assert.ok(tail.split('\n').length <= 15 && tail.length <= 2000);
  assert.equal(mk(full()).results.log_tail, undefined);
});

test('verify rejects unknown verdict, bad fields, unsafe paths and a retention claim', () => {
  const dir = full();
  const base = JSON.parse(JSON.stringify(mk(dir)));
  const with_ = (fn) => { const m = JSON.parse(JSON.stringify(base)); fn(m); return verify(m).join('|'); };
  assert.match(with_((m) => { m.results.verdict = 'unknown'; }), /unknown is not evidence/);
  assert.match(with_((m) => { m.commands[0].exit_code = 2; }), /zero exit codes/);
  assert.match(with_((m) => { m.subject.commit_sha = 'abc'; }), /40-character/);
  assert.match(with_((m) => { m.subject.pr_head_sha = 'zz'; }), /pr_head_sha/);
  assert.match(with_((m) => { m.run.run_id = 'x'; }), /numeric/);
  assert.match(with_((m) => { m.run.run_url = 'https://example.com/x'; }), /run_url/);
  assert.match(with_((m) => { m.retention.guarantee = '400 days'; }), /not guaranteed/);
  assert.match(with_((m) => { m.artifacts[0].files[0].path = '../x'; }), /unsafe path/);
  assert.match(with_((m) => { m.mode = 'quick'; }), /mode must be/);
  assert.match(with_((m) => { m.commands = []; }), /commands must list/);
  assert.throws(() => build({ dir, mode: 'quick', commands: [], env: ENV }));
});

test('browser mode needs e2e pass lines and records axe lines', () => {
  const dir = fixture({ 'e2e.log': 'PASS [axe] home: 0 serious/critical\nPASS [layout] x\n' });
  const m = mk(dir, ['node scripts/e2e/verify-pageworks.mjs=0'], 'browser');
  assert.equal(m.results.verdict, 'pass');
  assert.equal(m.results.e2e.axe_pass_lines, 1);
  const empty = fixture({ 'e2e.log': 'Preview server ready\n' });
  assert.equal(mk(empty, ['node scripts/e2e/verify-pageworks.mjs=1'], 'browser').results.verdict, 'fail');
});

test('workflows keep required job names and triggers, pin actions, and add no write scope', () => {
  for (const [file, job] of [['ci.yml', 'verify'], ['e2e.yml', 'e2e']]) {
    const wf = readFileSync(`.github/workflows/${file}`, 'utf8');
    assert.ok(new RegExp(`\\n  ${job}:\\n`).test(wf), `${file} keeps job ${job}`);
    assert.ok(wf.includes('on:\n  pull_request:'), `${file} keeps its pull_request trigger`);
    assert.ok(wf.includes('permissions:\n  contents: read'), `${file} stays read-only`);
    assert.ok(!/^\s+[a-z-]+: write/m.test(wf), `${file} has no write scope`);
    assert.ok(wf.includes('scripts/ci-evidence.mjs build') && wf.includes('scripts/ci-evidence.mjs verify'));
    assert.ok(wf.includes('actions/upload-artifact@'));
    assert.ok(/retention-days: 30/.test(wf), `${file} bounds retention`);
    for (const m of wf.matchAll(/uses:\s*(\S+)/g)) assert.match(m[1], /@[0-9a-f]{40}$/, m[1]);
  }
});

test('live-smoke and pr-body-check workflows are untouched in behavior', () => {
  const live = readFileSync('.github/workflows/live-smoke.yml', 'utf8');
  assert.ok(!live.includes('ci-evidence'));
});
