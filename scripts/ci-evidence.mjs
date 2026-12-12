#!/usr/bin/env node
/**
 * SHA-bound CI evidence manifest for Pageworks (issue #243). Mirrors the schema of
 * standards-design `tools/ci_evidence.py` (schema 1.0.0, REC-A04-056): one run, one commit,
 * its commands, results and file digests. It states no retention guarantee; artifacts are
 * transient corroboration and expire (observed 90 days upstream), so durable evidence
 * is the pull request, the ADR or the governance record that cites the run.
 *
 *   node scripts/ci-evidence.mjs build  --dir evidence --mode full|browser \
 *        --command "npm test=0" [--command ...] --out evidence/evidence-manifest.json
 *   node scripts/ci-evidence.mjs verify --manifest M --dir evidence [--expect-sha SHA] [--expect-run-id ID]
 *
 * Reads logs and environment variables only; runs nothing; takes no text from events
 * except the pull request head SHA. Logs come from synthetic fixtures, never user data.
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SCHEMA_VERSION = '1.0.0';
export const MODES = ['full', 'browser'];
const SHA_RE = /^[0-9a-f]{40}$/;
const DIGEST_RE = /^[0-9a-f]{64}$/;
const NUM_RE = /^\d{1,20}$/;
export const MANIFEST_NAME = 'evidence-manifest.json';

const sha256 = (b) => createHash('sha256').update(b).digest('hex');

export function listFiles(dir, exclude = [MANIFEST_NAME]) {
  const out = [];
  const walk = (d) => {
    for (const n of readdirSync(d).sort()) {
      const p = join(d, n);
      if (statSync(p).isDirectory()) walk(p);
      else if (!exclude.includes(n)) {
        const b = readFileSync(p);
        out.push({ path: relative(dir, p).split('\\').join('/'), sha256: sha256(b), bytes: b.length });
      }
    }
  };
  walk(dir);
  return out;
}

/** Counts from the Node TAP summary lines: `# tests N`, `# pass N`, `# fail N`. */
export function parseUnit(log) {
  const n = (k) => Number((log.match(new RegExp(`^# ${k} (\\d+)`, 'm')) ?? [])[1] ?? NaN);
  return { tests: n('tests'), pass: n('pass'), fail: n('fail') };
}

export function parseStatic(log) {
  return { passed: /^PASS: all static checks passed\./m.test(log), failed: /^FAIL\b/m.test(log) };
}

export function parseE2e(log) {
  const passLines = (log.match(/^PASS \[/gm) ?? []).length;
  const axe = (log.match(/^PASS \[axe\]/gm) ?? []).length;
  const warnFlaky = /FLAKY TEST/.test(log);
  return { pass_lines: passLines, axe_pass_lines: axe, flaky_retry: warnFlaky };
}

function readIf(p) {
  return existsSync(p) ? readFileSync(p, 'utf8') : '';
}

export function build({ dir, mode, commands, env, toolchain = {} }) {
  if (!MODES.includes(mode)) throw new Error(`mode must be one of ${MODES.join(', ')}`);
  const cmds = commands.map((c) => {
    const i = c.lastIndexOf('=');
    return { command: c.slice(0, i), exit_code: Number(c.slice(i + 1)) };
  });
  const results = { verdict: 'unknown' };
  if (mode === 'full') {
    const unit = parseUnit(readIf(join(dir, 'unit-tests.log')));
    const stat = parseStatic(readIf(join(dir, 'static-checks.log')));
    Object.assign(results, { unit, static: stat });
    results.verdict = Number.isNaN(unit.tests) ? 'unknown' : unit.fail === 0 && stat.passed && !stat.failed && cmds.every((c) => c.exit_code === 0) ? 'pass' : 'fail';
  } else {
    const e2e = parseE2e(readIf(join(dir, 'e2e.log')));
    Object.assign(results, { e2e });
    const ran = e2e.pass_lines > 0;
    results.verdict = !ran ? (cmds.length ? 'fail' : 'unknown') : cmds.every((c) => c.exit_code === 0) ? 'pass' : 'fail';
  }
  if (results.verdict !== 'pass') {
    // Machine-readable failure diagnostics: the end of the relevant log, bounded. Logs are already public in the run.
    const tail = (n) => readIf(join(dir, n)).trimEnd().split('\n').slice(-15).join('\n').slice(-2000);
    results.log_tail = mode === 'full' ? { 'static-checks.log': tail('static-checks.log'), 'unit-tests.log': tail('unit-tests.log') } : { 'e2e.log': tail('e2e.log') };
  }
  const repo = env.GITHUB_REPOSITORY ?? '';
  const runId = env.GITHUB_RUN_ID ?? '';
  return {
    schema_version: SCHEMA_VERSION,
    mode,
    subject: {
      repository: repo, commit_sha: env.GITHUB_SHA ?? '', ref: env.GITHUB_REF ?? '', event: env.GITHUB_EVENT_NAME ?? '',
      ...(env.PR_HEAD_SHA ? { pr_head_sha: env.PR_HEAD_SHA } : {}),
    },
    run: {
      workflow: env.GITHUB_WORKFLOW ?? '', run_id: runId, run_attempt: env.GITHUB_RUN_ATTEMPT ?? '',
      run_url: repo && runId ? `${env.GITHUB_SERVER_URL ?? 'https://github.com'}/${repo}/actions/runs/${runId}` : '',
    },
    toolchain: { node: process.versions.node, runner_os: env.RUNNER_OS ?? process.platform, ...toolchain },
    commands: cmds,
    results,
    artifacts: [{ name: `${mode === 'full' ? 'ci' : 'e2e'}-evidence-${env.GITHUB_SHA ?? ''}`, files: listFiles(dir) }],
    retention: { guarantee: 'none', note: 'Artifacts expire; the PR, ADR or governance record citing the run is the durable evidence.' },
  };
}

export function verify(m, { dir, expectSha, expectRunId } = {}) {
  const f = [];
  const s = m.subject ?? {};
  const r = m.run ?? {};
  if (m.schema_version !== SCHEMA_VERSION) f.push(`schema_version must be ${SCHEMA_VERSION}`);
  if (!MODES.includes(m.mode)) f.push(`mode must be one of ${MODES.join(', ')}`);
  if (!SHA_RE.test(String(s.commit_sha ?? ''))) f.push('subject.commit_sha must be a full 40-character SHA');
  if (s.pr_head_sha !== undefined && !SHA_RE.test(String(s.pr_head_sha))) f.push('subject.pr_head_sha must be a full 40-character SHA when present');
  if (!String(s.repository ?? '').startsWith('Irvantri-Standards/')) f.push('subject.repository must be an Irvantri-Standards repository');
  if (!String(r.workflow ?? '').trim()) f.push('run.workflow is required');
  if (!NUM_RE.test(String(r.run_id ?? '')) || !NUM_RE.test(String(r.run_attempt ?? ''))) f.push('run.run_id and run.run_attempt must be numeric');
  const url = String(r.run_url ?? '');
  if (!url.startsWith('https://github.com') || !url.endsWith(`/${s.repository}/actions/runs/${r.run_id}`)) f.push('run.run_url must be the GitHub run URL for the stated repository and run_id');
  if (expectSha && s.commit_sha !== expectSha) f.push('subject.commit_sha differs from the expected SHA (evidence is for another commit)');
  if (expectRunId && String(r.run_id) !== String(expectRunId)) f.push('run.run_id differs from the expected run');
  if (!m.toolchain?.node) f.push('toolchain.node is required');
  if (!Array.isArray(m.commands) || m.commands.length === 0) f.push('commands must list what was run with exit codes');
  else for (const c of m.commands) if (!String(c.command ?? '').trim() || !Number.isInteger(c.exit_code)) f.push('each command needs text and an integer exit_code');
  const v = m.results?.verdict;
  if (v !== 'pass' && v !== 'fail') f.push('results.verdict must be pass or fail (unknown is not evidence)');
  if (v === 'pass' && (m.commands ?? []).some((c) => c.exit_code !== 0)) f.push('a pass verdict needs zero exit codes');
  if (m.retention?.guarantee !== 'none') f.push("retention.guarantee must be 'none': artifact retention is not guaranteed");
  if (!Array.isArray(m.artifacts) || m.artifacts.length === 0) f.push('artifacts must name at least one artifact with file digests');
  else {
    const listed = new Map();
    for (const a of m.artifacts) {
      if (!String(a.name ?? '').trim() || !a.files?.length) f.push('each artifact needs a name and files');
      for (const e of a.files ?? []) {
        if (!DIGEST_RE.test(String(e.sha256 ?? ''))) f.push(`file '${e.path}': sha256 must be 64 hex characters`);
        if (String(e.path).split('/').includes('..') || String(e.path).startsWith('/')) f.push(`file '${e.path}': unsafe path`);
        listed.set(e.path, e);
      }
    }
    if (dir) {
      for (const [p, e] of listed) {
        const fp = join(dir, p);
        if (!existsSync(fp)) f.push(`file '${p}': missing from the evidence directory`);
        else if (sha256(readFileSync(fp)) !== e.sha256) f.push(`file '${p}': digest mismatch (tampered or wrong run)`);
      }
      for (const e of listFiles(dir)) if (!listed.has(e.path)) f.push(`file '${e.path}': present but not listed in the manifest`);
    }
  }
  return f;
}

function main(argv) {
  const [cmd, ...rest] = argv;
  const get = (flag) => { const i = rest.indexOf(flag); return i >= 0 ? rest[i + 1] : undefined; };
  const all = (flag) => rest.flatMap((x, i) => (x === flag ? [rest[i + 1]] : []));
  try {
    if (cmd === 'build') {
      const toolchain = {};
      if (process.env.BUN_VERSION) toolchain.bun = process.env.BUN_VERSION;
      if (process.env.PLAYWRIGHT_VERSION) toolchain.playwright = process.env.PLAYWRIGHT_VERSION;
      const m = build({ dir: get('--dir'), mode: get('--mode') ?? 'full', commands: all('--command'), env: process.env, toolchain });
      writeFileSync(get('--out') ?? join(get('--dir'), MANIFEST_NAME), `${JSON.stringify(m, null, 2)}\n`);
      return 0;
    }
    if (cmd === 'verify') {
      const f = verify(JSON.parse(readFileSync(get('--manifest'), 'utf8')), { dir: get('--dir'), expectSha: get('--expect-sha'), expectRunId: get('--expect-run-id') });
      for (const x of f) console.log(x);
      console.log(`ci-evidence verify: ${f.length ? 'FAIL' : 'OK'} (${f.length} finding(s))`);
      return f.length ? 1 : 0;
    }
    throw new Error('usage: ci-evidence.mjs build|verify ...');
  } catch (e) {
    console.error(`ci-evidence: ${e.message}`);
    return 2;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
