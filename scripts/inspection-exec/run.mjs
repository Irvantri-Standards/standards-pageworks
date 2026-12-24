#!/usr/bin/env node
/**
 * Repository-owned inspection execution prototype (issue #245). Future inspections only.
 *
 *   node scripts/inspection-exec/run.mjs validate --request R.json [--root DIR]
 *   node scripts/inspection-exec/run.mjs execute  --request R.json --out DIR [--root DIR] [--log LOG]
 *
 * Three separate steps, only the first two implemented here:
 *   1. authorization  (a human names a batch; recorded in the request, never inferred)
 *   2. execution      (this tool: runs fixed commands, writes raw evidence + manifest)
 *   3. acceptance     (NOT implemented, by design: the manifest is always `accepted: false` and
 *                      carries no disposition. Acceptance and dispositions stay with the
 *                      independently pinned reviewers and the Owner.)
 * It never reads or writes docs/audits/, so the frozen Pilot 1 ledger, trust and dispositions
 * cannot be changed from here.
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SCHEMA = '1.0.0';
const SHA1 = /^[0-9a-f]{40}$/;
const SHA256 = /^[0-9a-f]{64}$/;
const ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,63}$/;
const FROZEN_PREFIXES = ['docs/audits/'];
/** Fixed executors. A request names an executor id; it can never supply a command. */
export const EXECUTORS = {
  'unit-tests': { argv: ['npm', 'test'], sensitive: false },
  'static-checks': { argv: ['node', 'scripts/check-static.mjs'], sensitive: false },
};

export const sha256 = (b) => createHash('sha256').update(b).digest('hex');
const canon = (v) => JSON.stringify(sortKeys(v));
function sortKeys(v) {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v && typeof v === 'object') return Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])]));
  return v;
}

/** Digest an authorization must carry: it binds the batch to one subject, scope and trust. */
export function batchDigest(req) {
  return sha256(canon({ subject_sha: req.subject_sha, scope_sha256: req.scope_sha256, trust_sha256: req.trust_sha256, batch_id: req.batch_id, rows: req.rows }));
}

export function validateRequest(req, ctx) {
  const f = [];
  const need = (c, m) => { if (!c) f.push(m); };
  need(req && req.schema_version === SCHEMA, `schema_version must be ${SCHEMA}`);
  need(ID.test(req?.run_id ?? ''), 'run_id must be a plain identifier');
  need(ID.test(req?.batch_id ?? ''), 'batch_id must be a plain identifier');
  need(SHA1.test(req?.subject_sha ?? ''), 'subject_sha must be a full 40-hex commit SHA');
  need(SHA256.test(req?.scope_sha256 ?? ''), 'scope_sha256 must be 64 hex');
  need(SHA256.test(req?.trust_sha256 ?? ''), 'trust_sha256 must be 64 hex');
  need(typeof req?.scope_file === 'string' && typeof req?.trust_file === 'string', 'scope_file and trust_file are required');
  for (const k of ['scope_file', 'trust_file']) if (typeof req?.[k] === 'string') need(safeRel(req[k]), `${k} must be a relative path outside docs/audits/`);
  need(Array.isArray(req?.rows) && req.rows.length > 0 && req.rows.length <= 50, 'rows must list 1 to 50 rows');
  const seen = new Set();
  for (const r of req?.rows ?? []) {
    need(ID.test(r?.row_id ?? ''), `row id ${JSON.stringify(r?.row_id)} is not a plain identifier`);
    need(!seen.has(r?.row_id), `duplicate row ${r?.row_id}`);
    seen.add(r?.row_id);
    need(Object.hasOwn(EXECUTORS, r?.executor), `unknown executor ${JSON.stringify(r?.executor)} (allowed: ${Object.keys(EXECUTORS).join(', ')})`);
    if (Object.hasOwn(EXECUTORS, r?.executor)) need(EXECUTORS[r.executor].sensitive === false, `executor ${r.executor} may produce sensitive evidence; not allowed in a public run`);
  }
  const a = req?.authorization;
  need(a && typeof a.principal === 'string' && a.principal.length > 0, 'authorization.principal is required');
  need(a && /^https:\/\/github\.com\/[^\s]+$/.test(a.reference ?? ''), 'authorization.reference must be a GitHub URL of the named authorization');
  need(a && a.batch_sha256 === (req ? batchDigest(req) : ''), 'authorization.batch_sha256 does not match the batch (subject, scope, trust, batch id, rows)');
  need(a && !('accepts_evidence' in a) && !('dispositions' in a), 'authorization must not carry acceptance or dispositions');
  // Environment bindings
  if (ctx) {
    need(ctx.headSha === req?.subject_sha, `subject_sha ${req?.subject_sha} is not the checked-out commit ${ctx.headSha}`);
    need(ctx.scopeSha === req?.scope_sha256, 'scope file digest does not match scope_sha256');
    need(ctx.trustSha === req?.trust_sha256, 'trust file digest does not match trust_sha256');
    need(req?.toolchain?.node === ctx.node && req?.toolchain?.bun === ctx.bun, `toolchain mismatch (running node ${ctx.node}, bun ${ctx.bun})`);
  }
  return f;
}

function safeRel(p) {
  if (isAbsolute(p) || p.includes('\0') || p.split(/[\\/]/).includes('..')) return false;
  const n = p.replace(/\\/g, '/').replace(/^\.\//, '');
  return !FROZEN_PREFIXES.some((x) => n.startsWith(x));
}

export function context(root, req, env = {}, spawn = spawnSync) {
  function probe(command, ...args) {
    const result = spawn(command, args, { cwd: root, encoding: 'utf8' });
    if (result.error || result.status !== 0) {
      const reason = result.error?.code ?? result.signal ?? result.status;
      throw new Error(`${command} ${args[0]} failed (${reason})`);
    }
    return result.stdout.trim();
  }
  const git = (...args) => probe('git', ...args);
  const read = (p) => { try { return sha256(readFileSync(join(root, p))); } catch { return ''; } };
  const bun = env.bun ?? probe('bun', '--version');
  return { headSha: git('rev-parse', 'HEAD'), scopeSha: read(req.scope_file), trustSha: read(req.trust_file), node: process.versions.node, bun, dirty: git('status', '--porcelain') !== '' };
}

export function execute(req, root, out, runner = defaultRunner) {
  const rel = relative(root, resolve(out)).replace(/\\/g, '/');
  if (!rel.startsWith('..') && FROZEN_PREFIXES.some((x) => `${rel}/`.startsWith(x))) throw new Error('output directory must be outside docs/audits/');
  mkdirSync(join(out, 'raw'), { recursive: true });
  const rows = [];
  for (const r of req.rows) {
    const ex = EXECUTORS[r.executor];
    const started = new Date().toISOString();
    const res = runner(ex.argv, root);
    const raw = { row_id: r.row_id, executor: r.executor, argv: ex.argv, exit_code: res.status, started, finished: new Date().toISOString(), stdout: res.stdout, stderr: res.stderr };
    const bytes = JSON.stringify(raw, null, 2) + '\n';
    const name = `raw/${r.row_id}.json`;
    writeFileSync(join(out, name), bytes);
    rows.push({ row_id: r.row_id, executor: r.executor, exit_code: res.status, raw_file: name, raw_sha256: sha256(bytes), sensitive: false });
  }
  const manifest = {
    schema_version: SCHEMA,
    kind: 'inspection-execution-evidence',
    run_id: req.run_id,
    batch_id: req.batch_id,
    subject_sha: req.subject_sha,
    scope_sha256: req.scope_sha256,
    trust_sha256: req.trust_sha256,
    authorization: { principal: req.authorization.principal, reference: req.authorization.reference, batch_sha256: req.authorization.batch_sha256 },
    toolchain: req.toolchain,
    rows,
    accepted: false,
    dispositions: null,
    note: 'Raw execution evidence only. Not accepted. No row disposition is recorded or implied; acceptance is a separate, independently authorized step.',
  };
  const mbytes = JSON.stringify(manifest, null, 2) + '\n';
  writeFileSync(join(out, 'manifest.json'), mbytes);
  return { manifest, manifest_sha256: sha256(mbytes) };
}

function defaultRunner(argv, cwd) {
  const r = spawnSync(argv[0], argv.slice(1), { cwd, encoding: 'utf8', maxBuffer: 20_000_000, env: { ...process.env, CI: '1' } });
  const tail = (s) => (s ?? '').split('\n').slice(-200).join('\n');
  return { status: r.status ?? -1, stdout: tail(r.stdout), stderr: tail(r.stderr) };
}

function main(argv) {
  const [cmd, ...rest] = argv;
  const get = (f) => { const i = rest.indexOf(f); return i >= 0 ? rest[i + 1] : undefined; };
  try {
    const root = resolve(get('--root') ?? '.');
    const req = JSON.parse(readFileSync(get('--request'), 'utf8'));
    const ctx = context(root, req);
    const f = validateRequest(req, ctx);
    if (ctx.dirty) f.push('working tree is not clean; evidence would not be bound to the subject SHA');
    for (const x of f) console.error(`inspection-exec: ${x}`);
    if (cmd === 'validate') { console.log(`inspection-exec validate: ${f.length ? 'FAIL' : 'OK'} (${f.length} finding(s))`); return f.length ? 1 : 0; }
    if (cmd === 'execute') {
      if (f.length) return 1;
      const { manifest_sha256 } = execute(req, root, resolve(get('--out')));
      console.log(`inspection-exec execute: wrote manifest.json sha256=${manifest_sha256} (not accepted; no dispositions)`);
      return 0;
    }
    throw new Error('usage: run.mjs validate|execute');
  } catch (e) { console.error(`inspection-exec: ${e.message}`); return 2; }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
