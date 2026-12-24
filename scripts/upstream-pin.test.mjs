import { strict as assert } from 'node:assert';
import { execFileSync, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { digest, rawUrl, resolveSha } from './upstream-pin.mjs';

const cli = fileURLToPath(new URL('./upstream-pin.mjs', import.meta.url));
const A = 'a'.repeat(40);
const B = 'b'.repeat(40);
const CSS = '02_Assets/AST-D01-02_Design-Tokens.css';

test('resolves one full SHA from ls-remote output', () => {
  assert.equal(resolveSha(`${A}\trefs/heads/main\n`), A);
});

test('race: a later main moves the SHA, and the URL follows the resolved SHA, not main', () => {
  const first = resolveSha(`${A}\trefs/heads/main`);
  const url = rawUrl(first, CSS);
  const second = resolveSha(`${B}\trefs/heads/main`); // main advanced after the first resolve
  assert.notEqual(first, second);
  assert.ok(url.includes(`/${A}/`) && !url.includes('/main/'));
});

test('rejects empty, duplicate, short, uppercase, wrong-ref and malformed output', () => {
  for (const bad of ['', '\n', `${A}\trefs/heads/main\n${B}\trefs/heads/main`, `abc123\trefs/heads/main`,
    `${'A'.repeat(40)}\trefs/heads/main`, `${A}\trefs/heads/other`, `${A} extra\trefs/heads/main`, 'fatal: unable to access']) {
    assert.throws(() => resolveSha(bad), undefined, JSON.stringify(bad));
  }
});

test('url is immutable-by-SHA and validates its inputs', () => {
  assert.equal(rawUrl(A, CSS), `https://raw.githubusercontent.com/Irvantri-Standards/standards-design/${A}/${CSS}`);
  for (const bad of [['main', CSS], [A.slice(0, 7), CSS], [A, '../x'], [A, '/etc/passwd'], [A, 'a b'], [A, 'a/../b'], [A, '$(id)'], [A, '']]) {
    assert.throws(() => rawUrl(...bad), undefined, JSON.stringify(bad));
  }
});

test('digest is stable and content-sensitive', () => {
  assert.equal(digest(Buffer.from('x')), digest(Buffer.from('x')));
  assert.notEqual(digest(Buffer.from('x')), digest(Buffer.from('y')));
  assert.match(digest(Buffer.from('')), /^sha256:[0-9a-f]{64}$/);
});

test('CLI resolve, url and failure exit codes', () => {
  const ok = execFileSync(process.execPath, [cli, 'resolve'], { input: `${A}\trefs/heads/main\n` }).toString().trim();
  assert.equal(ok, A);
  const bad = spawnSync(process.execPath, [cli, 'resolve'], { input: 'nope' });
  assert.equal(bad.status, 1);
  assert.match(bad.stderr.toString(), /upstream-pin:/);
  assert.equal(spawnSync(process.execPath, [cli, 'url', 'main', CSS]).status, 1);
});

test('workflow resolves the SHA first, fetches by SHA, keeps triggers, labels and concurrency', () => {
  const wf = readFileSync(new URL('../.github/workflows/token-drift.yml', import.meta.url), 'utf8');
  assert.ok(!/standards-design\/main\//.test(wf), 'no raw main fetch');
  assert.ok(wf.includes('upstream-pin.mjs resolve'));
  assert.ok(wf.includes('upstream-pin.mjs url'));
  assert.ok(wf.includes('upstream-pin.mjs digest'));
  assert.ok(wf.includes('--label "risk:R2"'));
  assert.ok(wf.includes('gh workflow run ci.yml') && wf.includes('gh workflow run e2e.yml'));
  assert.ok(/cron: "0 1 \* \* 1"/.test(wf) && wf.includes('workflow_dispatch:') && wf.includes('pull_request:'));
  assert.ok(/concurrency:\n\s+group: token-sync\n\s+cancel-in-progress: false/.test(wf));
  // permissions stay as before: write scopes only on the sync job
  assert.equal((wf.match(/contents: write/g) ?? []).length, 1);
  assert.equal((wf.match(/actions: write/g) ?? []).length, 1);
  assert.equal((wf.match(/pull-requests: write/g) ?? []).length, 1);
  assert.ok(!/permissions:\n\s+contents: write/.test(wf.split('jobs:')[0]), 'top-level stays read-only');
});
