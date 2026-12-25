// Relocated checkout, missing Git and claimed systems (G01 §5.12.4–5.12.5, H01 §5.10.6). Run after `npm run build`.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const HOST_COMMITS = ['WORKERS_CI_COMMIT_SHA', 'CF_PAGES_COMMIT_SHA', 'GITHUB_SHA', 'WORKERS_CI_BRANCH', 'CF_PAGES_BRANCH', 'GITHUB_REF_NAME'];

function relocate(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'standards pageworks '));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const checkout = path.join(base, 'relocated checkout');
  for (const name of execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0')) {
    if (!name || !fs.existsSync(path.join(ROOT, name))) continue;
    fs.mkdirSync(path.dirname(path.join(checkout, name)), { recursive: true });
    fs.copyFileSync(path.join(ROOT, name), path.join(checkout, name));
  }
  fs.symlinkSync(path.join(ROOT, 'node_modules'), path.join(checkout, 'node_modules'), 'dir');
  const emptyBin = path.join(base, 'empty bin');
  fs.mkdirSync(emptyBin);
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !HOST_COMMITS.includes(k)));
  // Scripts start outside the checkout: each must find its files from its own location.
  const run = (file, args = [], { cwd = base, git = true, vars = {} } = {}) =>
    spawnSync(process.execPath, [path.join(checkout, file), ...args], {
      cwd, encoding: 'utf8', env: { ...env, ...(git ? {} : { PATH: emptyBin }), ...vars },
    });
  return { base, checkout, emptyBin, env, run };
}

test('a relocated checkout without Git builds and checks, but only with a known commit', (t) => {
  const { checkout, run } = relocate(t);
  const build = run('node_modules/vite/bin/vite.js', ['build'], { cwd: checkout, git: false });
  assert.equal(build.status, 0, build.stderr);
  const finish = (vars) => {
    for (const file of ['scripts/write-build-info.mjs', 'scripts/write-sw.mjs']) {
      const done = run(file, [], { git: false, vars });
      assert.equal(done.status, 0, done.stderr);
    }
    return run('scripts/check-static.mjs', ['--check-dist'], { git: false });
  };
  // Without Git the build host must supply the commit. An unknown commit is refused, never invented.
  const unknown = finish({});
  assert.notEqual(unknown.status, 0);
  assert.match(unknown.stdout + unknown.stderr, /must contain a non-empty commit sha/);
  const known = finish({ GITHUB_SHA: 'a'.repeat(40), GITHUB_REF_NAME: 'test' });
  assert.equal(known.status, 0, known.stdout + known.stderr);
  const skills = run('scripts/sync-skills.mjs', ['--check'], { git: false });
  assert.equal(skills.status, 0, skills.stderr);
  // The checks still detect a defect after the move.
  fs.appendFileSync(path.join(checkout, 'src', 'App.tsx'), "\nwindow.alert('defect');\n");
  assert.notEqual(run('scripts/check-static.mjs').status, 0);
});

test('in a Git checkout the static checks fail when Git is missing, and name the reason', (t) => {
  const { checkout, run } = relocate(t);
  execFileSync('git', ['init', '--quiet'], { cwd: checkout });
  const done = run('scripts/check-static.mjs', [], { git: false });
  assert.notEqual(done.status, 0);
  assert.match(done.stdout + done.stderr, /git ls-files failed/);
});

test('the file size report stops without a result when Git is missing', (t) => {
  const { checkout, emptyBin, env } = relocate(t);
  const python = execFileSync('python3', ['-c', 'import sys; print(sys.executable)'], { encoding: 'utf8' }).trim();
  const done = spawnSync(python, [path.join(checkout, 'scripts', 'file_maintainability.py'), '--inventory'],
    { cwd: checkout, encoding: 'utf8', env: { ...env, PATH: emptyBin } });
  assert.equal(done.status, 2);
  assert.equal(done.stdout, '');
  assert.match(done.stderr, /unavailable.*'git'/);
});

test('every workflow runs on a system that the neutrality profile claims', () => {
  const profile = JSON.parse(fs.readFileSync(path.join(ROOT, '.neutrality', 'profile.json'), 'utf8'));
  const claimed = new Set(profile.environments.map((e) => e.os));
  const dir = path.join(ROOT, '.github', 'workflows');
  const used = fs.readdirSync(dir).filter((f) => /\.ya?ml$/.test(f)).flatMap((f) =>
    [...fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/^\s+runs-on:\s*([^\s#]+)/gm)].map((m) => `${f}: ${m[1]}`));
  assert.ok(used.length > 0);
  assert.deepEqual(used.filter((u) => !claimed.has(u.split(': ')[1])), []);
});
