// Browser check from a relocated checkout, with and without Playwright (G01 §5.12.4–5.12.5, H01 §5.10.6). Needs `dist/`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(import.meta.url);

function relocate(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'standards pageworks '));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const checkout = path.join(base, 'relocated checkout');
  for (const name of ['dist', 'scripts/e2e', 'tests/fixtures', 'package.json', 'vite.config.ts']) {
    fs.cpSync(path.join(ROOT, name), path.join(checkout, name), { recursive: true });
  }
  // Started outside the checkout: the script must find its files from its own location.
  const env = { ...process.env, NODE_PATH: '' }; // A global Playwright must not stand in for a missing one.
  const run = () => spawnSync(process.execPath, [path.join(checkout, 'scripts/e2e/verify-pageworks.mjs')], { cwd: base, encoding: 'utf8', env });
  return { checkout, run };
}

test('without Playwright the check stops, names the missing package and reports no pass', (t) => {
  const { checkout, run } = relocate(t);
  fs.mkdirSync(path.join(checkout, 'node_modules'));
  const pdfLib = path.resolve(path.dirname(require.resolve('pdf-lib/package.json')));
  fs.symlinkSync(pdfLib, path.join(checkout, 'node_modules', 'pdf-lib'), 'dir');
  const done = run();
  assert.notEqual(done.status, 0);
  assert.match(done.stderr, /Cannot find module 'playwright'/);
  assert.doesNotMatch(done.stdout, /PASS/);
});

test('the check passes from a relocated checkout', (t) => {
  const { checkout, run } = relocate(t);
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(checkout, 'node_modules'), 'dir');
  const done = run();
  assert.equal(done.status, 0, done.stdout.slice(-2000) + done.stderr);
  assert.match(done.stdout, /PASS: all Standards Pageworks E2E/);
});
