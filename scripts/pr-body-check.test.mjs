// The rules are tested in standards-hub. These cases check the copy with the AGENTS.md of this repository.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SURFACE_NAMES = ['ChatGPT (Web)', 'ChatGPT (Codex)', 'ChatGPT (Work)'];
const COMBINED = 'ChatGPT (Codex / Work / Web)';
const COMBINED_RETIRED_FROM = '2026-12-19';
const STATUS = '\nSelf-re-review: checked.\n- **Done:** x\n- **Not done and why:** none\n- **Next:** review\n';
const dir = mkdtempSync(join(tmpdir(), 'pr body check '));
after(() => rmSync(dir, { recursive: true, force: true }));

/** Runs the shared script and returns its exit code and one entry for each problem. */
function run(args, env = {}) {
  const { status, stdout, stderr, error } = spawnSync('python3', [join(ROOT, 'scripts/pr_body_check.py'), ...args],
    { encoding: 'utf8', env: { ...process.env, ...env } });
  assert.ifError(error);
  assert.ok(!stderr.includes('Traceback'), stderr);
  return { status, problems: stdout.split('\n').filter((l) => l.startsWith('::error::')) };
}

function body(text, ...args) {
  const file = join(dir, 'body.md');
  writeFileSync(file, text);
  return run(['--body-file', file, '--as-of', COMBINED_RETIRED_FROM, ...args]);
}

function event(created_at, platform, { type = 'User', ref = 'fix/1-x' } = {}) {
  const file = join(dir, 'event.json');
  writeFileSync(file, JSON.stringify({ pull_request: { user: { login: 'x', type }, body: `Platform: ${platform}${STATUS}`, created_at, head: { ref } } }));
  return run([], { GITHUB_EVENT_PATH: file }).status;
}

test('active platforms of the real AGENTS.md and a human author pass, with or without context', () => {
  for (const name of ['Claude (Code / Web)', 'Claude (Code / Web) (Sonnet 5.5)', 'Gemini (CLI / Code Assist)',
    'Gemini (CLI / Code Assist) (Stitch coding agent)', 'human author', 'Human author (Repository Owner)', ...SURFACE_NAMES]) {
    for (const form of ['Platform: %', '- **Platform:** %', '> Platform: %']) {
      assert.deepEqual(body(form.replace('%', name) + STATUS), { status: 0, problems: [] }, `${form} ${name}`);
    }
  }
});

test('names that are retired, unknown, malformed or repeated fail', () => {
  for (const name of ['Codex', 'Codex (Multica)', 'Codex (custom)', COMBINED, `${COMBINED} (Web)`]) {
    const { problems } = body(`Platform: ${name}${STATUS}`);
    assert.equal(problems.length, 1, name);
    assert.match(problems[0], /retired/, name);
  }
  for (const fields of ['Platform: Claude', 'Platform: ChatGPT', 'Platform: ChatGPT (Web) suffix', 'Platform: ChatGPT (Web) ()',
    'Platform: ', '', 'Platform: ChatGPT (Web)\nPlatform: ChatGPT (Web)', '<!-- Platform: ChatGPT (Web) -->']) {
    assert.equal(body(fields + STATUS).problems.length, 1, JSON.stringify(fields));
  }
});

test('the unfilled pull request template fails', () => {
  const template = readFileSync(join(ROOT, '.github/pull_request_template.md'), 'utf8');
  assert.match(body(template).problems.join('\n'), /Platform: missing or not a canonical name/);
});

test('each missing element is reported', () => {
  const { problems } = body('Platform: Claude (Code / Web)\n- **Done:** x\n');
  assert.equal(problems.length, 3);
  for (const part of ['Not done and why', '`Next`', 'self-re-review']) assert.ok(problems.some((p) => p.includes(part)), part);
});

test('events apply the policy of the creation date, and Automation is exempt', () => {
  assert.equal(event('2026-12-10T23:59:59Z', 'Codex'), 0);
  assert.equal(event('2026-12-11T00:00:00Z', 'Codex'), 1);
  assert.equal(event('2026-12-18T23:59:59Z', COMBINED), 0);
  assert.equal(event('2026-12-19T00:00:00Z', COMBINED), 1);
  assert.equal(event('2026-12-19T00:00:00Z', 'unknown', { type: 'Bot' }), 0);
});

test('the branch name is checked from 2026-12-29 with the types in AGENTS.md (G01 §5.5.2)', () => {
  const ref = 'claude/session-name';
  assert.equal(event('2026-12-28T23:59:59Z', 'ChatGPT (Web)', { ref }), 0);
  assert.equal(event('2026-12-29T00:00:00Z', 'ChatGPT (Web)', { ref }), 1);
  assert.equal(event('2026-12-29T00:00:00Z', 'human author', { ref: 'revert-404-refactor/403-assets-panel' }), 1);
  assert.equal(event('2026-12-29T00:00:00Z', 'unknown', { ref: 'chore/sync-design-tokens', type: 'Bot' }), 0);
  assert.equal(event('2026-12-29T00:00:00Z', 'human author', { ref: 'fix/405-revert-a3b66bf' }), 0); // docs/rollback.md
  for (const type of ['chore', 'ci', 'docs', 'feat', 'fix', 'refactor', 'test']) {
    assert.equal(body(`Platform: ChatGPT (Web)${STATUS}`, '--branch', `${type}/405-shared-check`).status, 0, type);
  }
});

test('AGENTS.md registers the surfaces, marks the combined name historical and states the cutoffs', () => {
  const agents = readFileSync(join(ROOT, 'AGENTS.md'), 'utf8');
  const rows = new Map(agents.split('\n').filter((l) => l.startsWith('| ')).map((l) => [l.split('|')[1].trim(), l]));
  for (const name of SURFACE_NAMES) {
    assert.ok(rows.has(name), name);
    assert.ok(!rows.get(name).includes('Historical only'), name);
  }
  assert.ok(rows.get(COMBINED).includes('Historical only'));
  for (const name of ['ChatGPT (Codex)', 'ChatGPT (Work)']) {
    assert.ok(rows.get(name).includes('No Capability Code verified'), name);
    assert.ok(!/`(PATCH|EXEC|GH|WEB|PREVIEW)`/.test(rows.get(name).split('|')[3].split('—')[0]), name);
  }
  assert.ok(agents.includes(COMBINED_RETIRED_FROM));
  assert.ok(agents.includes('2026-12-11'));
});

test('a dispatched run checks the real pull request, and every workflow that opens one starts it (H01 §5.6.3)', () => {
  const read = (f) => readFileSync(join(ROOT, '.github/workflows', f), 'utf8');
  const wf = read('pr-body-check.yml');
  assert.ok(wf.includes('\n  workflow_dispatch:\n'));
  // Without a pull request the script passes, so a dispatched run must supply one or fail.
  assert.ok(wf.includes("if: github.event_name == 'workflow_dispatch'"));
  assert.ok(wf.includes('jq -e --arg sha "$GITHUB_SHA"') && wf.includes('.head.sha == $sha') && wf.includes('else error('));
  assert.ok(wf.includes('export GITHUB_EVENT_PATH="$RUNNER_TEMP/event.json"'));
  assert.ok(!/^\s+[a-z-]+: write/m.test(wf));
  for (const f of ['token-drift.yml', 'dependency-upgrade.yml']) {
    for (const check of ['ci.yml', 'e2e.yml', 'pr-body-check.yml']) assert.ok(read(f).includes(`gh workflow run ${check} --ref`), `${f} starts ${check}`);
  }
});
