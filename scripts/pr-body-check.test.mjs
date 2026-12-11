import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { canonicalPlatforms, checkBody, isAutomation } from './pr-body-check.mjs';

const PLATFORMS = ['Claude (Code / Web)', 'Codex', 'Codex (Multica)', 'ChatGPT (Codex / Work / Web)'];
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
  for (const n of ['Claude (Code / Web)', 'Codex', 'ChatGPT (Codex / Work / Web)']) assert.ok(names.includes(n), n);
  assert.ok(!names.includes('Platform'));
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
  const problems = checkBody('Platform: Codex\n\n## Status\n- **Done:** x\n', PLATFORMS);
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
