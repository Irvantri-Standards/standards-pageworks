import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  canonicalPlatforms, checkBody, COMBINED_RETIRED_FROM, isAutomation, policyFor, SURFACE_NAMES,
} from './pr-body-check.mjs';

const PLATFORMS = ['Claude (Code / Web)', 'Codex', 'Codex (Multica)', 'ChatGPT (Codex / Work / Web)', ...SURFACE_NAMES];
const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const GOOD = `Platform: Claude (Code / Web)

## Self-re-review (ADR 0027)
- What the distinct self-re-review checked, and the result: ok

## Status
- **Done:** all
- **Not done and why:** nothing
- **Next:** review
`;

test('reads canonical names from the real AGENTS.md', () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..');
  const names = canonicalPlatforms(readFileSync(join(root, 'AGENTS.md'), 'utf8'));
  for (const n of ['Claude (Code / Web)', 'Codex', 'ChatGPT (Codex / Work / Web)', 'Gemini (CLI / Code Assist)']) {
    assert.ok(names.includes(n), n);
  }
  assert.ok(!names.includes('Platform'));
  for (const enforceSurfaces of [false, true]) {
    for (const v of ['Gemini (CLI / Code Assist)', 'Gemini (CLI / Code Assist) (Stitch coding agent)']) {
      assert.deepEqual(checkBody(GOOD.replace('Claude (Code / Web)', v), names, true, enforceSurfaces), [], v);
    }
  }
});

test('good body passes, including bullet form and parenthetical context', () => {
  assert.deepEqual(checkBody(GOOD, PLATFORMS), []);
  assert.deepEqual(checkBody(GOOD.replace('Platform: Claude (Code / Web)', '- Platform: Claude (Code / Web) (Sonnet 5.5)'), PLATFORMS), []);
  assert.deepEqual(checkBody(GOOD.replace('Claude (Code / Web)', 'human author'), PLATFORMS), []);
});

test('non-canonical or prefix names fail', () => {
  for (const bad of ['Claude', 'Claude Code', 'Codexx', 'ChatGPT', '<exact canonical Platform table name>']) {
    assert.ok(checkBody(GOOD.replace('Claude (Code / Web)', bad), PLATFORMS).some((p) => p.startsWith('Platform')), bad);
  }
});

test('each missing element is reported', () => {
  const problems = checkBody('Platform: Claude (Code / Web)\n\n## Status\n- **Done:** x\n', PLATFORMS);
  assert.equal(problems.length, 3);
  assert.ok(problems.some((p) => p.includes('Not done and why')));
  assert.ok(problems.some((p) => p.includes('`Next`')));
  assert.ok(problems.some((p) => p.includes('self-re-review')));
  assert.ok(checkBody('', PLATFORMS).length >= 4);
});

test('automation is exempt', () => {
  assert.equal(isAutomation({ user: { login: 'dependabot[bot]', type: 'Bot' } }), true);
  assert.equal(isAutomation({ user: { login: 'someone', type: 'User' } }), false);
});

test('retired Codex labels are rejected with the required form', () => {
  for (const bad of ['Codex', 'Codex (Multica)', 'Codex (T3 Code)']) {
    const problems = checkBody(GOOD.replace('Claude (Code / Web)', bad), PLATFORMS);
    assert.equal(problems.length, 1, bad);
    assert.ok(problems[0].includes('ChatGPT (Codex / Work / Web)'), bad);
  }
});

test('the required form and other platforms pass; the cutoff exempts earlier PRs', () => {
  for (const ok of ['ChatGPT (Codex / Work / Web)', 'Claude (Code / Web)']) {
    assert.deepEqual(checkBody(GOOD.replace('Claude (Code / Web)', ok), PLATFORMS), []);
  }
  assert.deepEqual(checkBody(GOOD.replace('Claude (Code / Web)', 'Codex'), PLATFORMS, false), []);
});

// --- Surface transition (issue #241, ADR 0031; mirrors standards-design REC-A04-051) ---
const STATUS = '\nSelf-re-review: checked.\nDone: x\nNot done and why: none\nNext: review\n';
const surface = (fields) => checkBody(fields + STATUS, PLATFORMS, true, true);

test('surface names and field forms pass after the cutoff', () => {
  const forms = ['Platform: %', '- **Platform:** %', '**Platform**: %', '> Platform: %', '* _Platform:_ %', '  platform: %',
    'Platform: % (Sonnet 5.5)'];
  for (const name of [...SURFACE_NAMES, 'Claude (Code / Web)', 'human author']) {
    for (const form of forms) assert.deepEqual(surface(form.replace('%', name)), [], `${form} ${name}`);
  }
});

test('retired labels are rejected after the cutoff, with or without context', () => {
  for (const name of ['Codex', 'Codex (Multica)', 'Codex (custom)', 'ChatGPT (Codex / Work / Web)',
    'ChatGPT (Codex / Work / Web) (Web)', 'ChatGPT (Codex / Work / Web) (ChatGPT (Web))']) {
    const problems = surface(`Platform: ${name}`);
    assert.equal(problems.length, 1, name);
    assert.match(problems[0], /retired/, name);
  }
});

test('duplicate, empty, missing and malformed fields fail after the cutoff', () => {
  for (const fields of ['Platform: ChatGPT (Web)\nPlatform: ChatGPT (Web)', 'Platform: Codex\nPlatform: ChatGPT (Web)',
    'Platform: unknown\nPlatform: ChatGPT (Web)', 'Platform: \nPlatform: ChatGPT (Web)', 'Platform: ', '',
    'Platform ChatGPT (Web)', 'Platform: ChatGPT', 'Platform: ChatGPT (Web) suffix', 'Platform: ChatGPT (Web) (',
    'Platform: ChatGPT (Web) ()', 'Platform: ChatGPT(Web)', 'Platform: <exact canonical Platform table name>']) {
    assert.ok(surface(fields).length > 0, JSON.stringify(fields));
  }
});

test('comments and code fences are not fields after the cutoff', () => {
  const ok = 'Platform: ChatGPT (Web)';
  for (const hidden of ['<!-- Platform: Codex -->', '<!--\nPlatform: ChatGPT (Web)\n-->', '```\nPlatform: Codex\n```',
    '~~~text\nPlatform: ChatGPT (Web)\n~~~']) assert.deepEqual(surface(`${hidden}\n${ok}`), [], hidden);
  assert.ok(surface('<!-- Platform: ChatGPT (Web) -->').length > 0);
});

test('Status and self-re-review are still required after the cutoff', () => {
  assert.equal(checkBody('Platform: ChatGPT (Web)\n', PLATFORMS, true, true).length, 4);
  assert.ok(checkBody('Platform: ChatGPT (Web)\n', PLATFORMS, true, true).every((m) => !m.startsWith('Platform')));
});

test('historical policy is unchanged before the cutoff', () => {
  const body = (v) => GOOD.replace('Claude (Code / Web)', v);
  assert.deepEqual(checkBody(body('Codex'), PLATFORMS, false, false), []);
  assert.ok(checkBody(body('Codex'), PLATFORMS, true, false).length > 0);
  assert.deepEqual(checkBody(body('ChatGPT (Codex / Work / Web)'), PLATFORMS, true, false), []);
  assert.deepEqual(checkBody(body('ChatGPT (Web)'), PLATFORMS, true, false), []);
  assert.deepEqual(checkBody('Platform: Claude (Code / Web)\nPlatform: unknown\n' + STATUS, PLATFORMS, true, false), []);
});

test('policyFor applies the Codex cutoff and the surface cutoff independently', () => {
  assert.equal(COMBINED_RETIRED_FROM, '2026-12-19');
  assert.deepEqual(policyFor('2026-12-10'), [false, false]);
  assert.deepEqual(policyFor('2026-12-11'), [true, false]);
  assert.deepEqual(policyFor('2026-12-18'), [true, false]);
  assert.deepEqual(policyFor('2026-12-19'), [true, true]);
  assert.deepEqual(policyFor('9999'), [true, true]);
  assert.deepEqual(policyFor('2099-01-01', null), [true, false]);
});

function run(args, env = {}) {
  return spawnSync(process.execPath, [join(ROOT, 'scripts/pr-body-check.mjs'), ...args],
    { encoding: 'utf8', env: { ...process.env, ...env } }).status;
}

test('event and --body-file entry points apply the policy of the creation date', () => {
  const dir = mkdtempSync(join(tmpdir(), 'pbc-'));
  const event = (created_at, platform, type = 'User') => {
    const path = join(dir, 'event.json');
    writeFileSync(path, JSON.stringify({ pull_request: { user: { login: 'x', type }, body: `Platform: ${platform}${STATUS}`, created_at } }));
    return run([], { GITHUB_EVENT_PATH: path });
  };
  assert.equal(event('2026-12-10T23:59:59Z', 'Codex'), 0);
  assert.equal(event('2026-12-11T00:00:00Z', 'Codex'), 1);
  assert.equal(event('2026-12-18T23:59:59Z', 'ChatGPT (Codex / Work / Web)'), 0);
  assert.equal(event('2026-12-19T00:00:00Z', 'ChatGPT (Codex / Work / Web)'), 1);
  assert.equal(event('2026-12-19T00:00:00Z', 'ChatGPT (Web)'), 0);
  assert.equal(event('2026-12-19T00:00:00Z', 'unknown', 'Bot'), 0);
  const file = join(dir, 'body.md');
  writeFileSync(file, `Platform: ChatGPT (Codex / Work / Web)${STATUS}`);
  assert.equal(run(['--body-file', file, '--as-of', '2026-12-18']), 0);
  assert.equal(run(['--body-file', file, '--as-of', '2026-12-19']), 1);
  assert.equal(run(['--body-file', file, '--as-of', '20261219']), 2);
});

test('AGENTS.md registers the surfaces, marks the combined name historical and states the cutoffs', () => {
  const agents = readFileSync(join(ROOT, 'AGENTS.md'), 'utf8');
  const rows = new Map(agents.split('\n').filter((l) => l.startsWith('| ')).map((l) => [l.split('|')[1].trim(), l]));
  for (const name of SURFACE_NAMES) {
    assert.ok(rows.has(name), name);
    assert.ok(!rows.get(name).includes('Historical only'), name);
  }
  assert.ok(rows.get('ChatGPT (Codex / Work / Web)').includes('Historical only'));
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
