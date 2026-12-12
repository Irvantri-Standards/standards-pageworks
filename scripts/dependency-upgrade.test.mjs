import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { branchName, checkPatch, findSpecifier, provenance, setSpecifier, validateInput } from './dependency-upgrade.mjs';

const PJ = `{\n  "dependencies": {\n    "react": "^19.2.0"\n  },\n  "devDependencies": {\n    "@types/react": "^19.2.1",\n    "wrangler": "4.171.0"\n  }\n}\n`;
const patchFor = (extra = '') => `diff --git a/package.json b/package.json
index 1..2 100644
--- a/package.json
+++ b/package.json
@@ -5,3 +5,3 @@
-    "@types/react": "^19.2.1",
+    "@types/react": "^19.3.3",
diff --git a/bun.lock b/bun.lock
index 1..2 100644
--- a/bun.lock
+++ b/bun.lock
@@ -1,1 +1,1 @@
-x
+y
${extra}`;

test('validateInput accepts a plain name and exact version', () => {
  assert.deepEqual(validateInput('@types/react', '19.3.3'), []);
  assert.deepEqual(validateInput('react', '19.3.3-rc.1'), []);
});
test('validateInput rejects ranges, tags, urls, paths and shell text', () => {
  for (const v of ['^19.3.3', 'latest', '19.3', '1.0.0 && id', 'git+https://x/y', '../x', '1.0.0+build']) assert.ok(validateInput('react', v).length, v);
  for (const p of ['', 'Rea ct', 'react;id', '$(id)', 'https://x/y', 'file:../x', '@scope', 'a'.repeat(215), '../x']) assert.ok(validateInput(p, '1.0.0').length, p);
});
test('setSpecifier keeps the prefix and every other byte', () => {
  const out = setSpecifier(PJ, '@types/react', '19.3.3');
  assert.equal(out, PJ.replace('"^19.2.1"', '"^19.3.3"'));
  assert.equal(setSpecifier(PJ, 'wrangler', '4.172.0'), PJ.replace('4.171.0', '4.172.0'));
});
test('setSpecifier refuses a new package or a non-version specifier', () => {
  assert.throws(() => setSpecifier(PJ, 'left-pad', '1.3.0'), /not an existing dependency/);
  assert.throws(() => setSpecifier(PJ.replace('^19.2.0', 'github:a/b'), 'react', '19.3.0'), /plain version/);
});
test('findSpecifier and branchName', () => {
  assert.equal(findSpecifier(JSON.parse(PJ), 'react').section, 'dependencies');
  assert.equal(findSpecifier(JSON.parse(PJ), 'nope'), null);
  assert.equal(branchName('@types/react', '19.3.3'), 'deps/types-react-19.3.3');
});
test('checkPatch accepts the expected patch', () => {
  assert.deepEqual(checkPatch(patchFor(), '@types/react', '19.3.3'), []);
});
test('checkPatch rejects other files, modes, renames, wrong version, extra package.json lines', () => {
  assert.ok(checkPatch(patchFor('diff --git a/.github/workflows/ci.yml b/.github/workflows/ci.yml\n--- a/x\n+++ b/x\n'), '@types/react', '19.3.3').some((x) => /not allowed/.test(x)));
  assert.ok(checkPatch(patchFor('diff --git a/x b/x\nnew file mode 100755\n'), '@types/react', '19.3.3').length);
  assert.ok(checkPatch(patchFor(), '@types/react', '19.4.0').some((x) => /requested version/.test(x)));
  assert.ok(checkPatch(patchFor().replace('+    "@types/react"', '+    "scripts": {"x": "y"},\n+    "@types/react"'), '@types/react', '19.3.3').some((x) => /exactly one line|outside/.test(x)));
  assert.ok(checkPatch('', 'react', '1.0.0').length);
  assert.ok(checkPatch(patchFor().split('diff --git a/bun.lock')[0], '@types/react', '19.3.3').some((x) => /bun\.lock/.test(x)));
});
test('provenance binds the patch hash and run', () => {
  const p = provenance('abc', 'react', '19.3.0', { GITHUB_SHA: 'deadbeef', BUN_VERSION: '1.4.5', GITHUB_RUN_ID: '9', GITHUB_REPOSITORY: 'o/r' });
  assert.equal(p.patch_sha256.length, 64);
  assert.match(p.prepared_by_run, /o\/r\/actions\/runs\/9$/);
});

// Workflow properties
const wf = readFileSync(new URL('../.github/workflows/dependency-upgrade.yml', import.meta.url), 'utf8');
const job = (name) => wf.split(/^ {2}(?=\w+:\n)/m).find((s) => s.startsWith(`${name}:`)) ?? '';
test('workflow is dispatch-only with read-only default permissions', () => {
  assert.match(wf, /^on:\n {2}workflow_dispatch:/m);
  assert.doesNotMatch(wf, /^ {2}(push|pull_request|pull_request_target|schedule):/m);
  assert.match(wf, /^permissions:\n {2}contents: read\n/m);
});
test('only the propose job has write scopes', () => {
  assert.match(job('propose'), /contents: write/);
  assert.doesNotMatch(job('prepare') + job('verify'), /: write/);
  assert.match(job('prepare') + job('verify'), /persist-credentials: false/);
});
test('propose job installs and runs no dependency code', () => {
  assert.doesNotMatch(job('propose'), /bun (install|add|run)|npm (install|ci|run|exec)|npx|setup-bun/);
});
test('inputs reach commands only through env', () => {
  const lines = wf.split('\n').filter((l) => /\$\{\{ *inputs\./.test(l));
  assert.ok(lines.length >= 3);
  for (const l of lines) assert.match(l, /^\s+(PKG|VER): \$\{\{ inputs\.(package|version) \}\}$/, l);
});
test('every action is pinned to a full commit SHA and nothing merges', () => {
  for (const m of wf.matchAll(/uses: (\S+)@(\S+)/g)) assert.match(m[2], /^[0-9a-f]{40}$/, m[1]);
  assert.doesNotMatch(wf, /gh pr merge|--auto|--force|-f origin/);
});
