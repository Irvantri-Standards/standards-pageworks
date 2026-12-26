import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { CHECKER, COMMIT, WORKFLOW, checkSharedChecker } from './shared-checker.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const checker = fs.readFileSync(path.join(ROOT, CHECKER), 'utf8');
const workflow = fs.readFileSync(path.join(ROOT, WORKFLOW), 'utf8');
const crlf = (text) => text.replace(/\r?\n/g, '\r\n');

for (const [name, files, expected] of [
  ['this repository passes', [checker, workflow], []],
  ['Windows line endings pass', [crlf(checker), crlf(workflow)], []],
  ['a changed copy fails', [`${checker}# changed\n`, workflow], [CHECKER]],
  ['a missing copy fails', [null, workflow], [CHECKER]],
  ['another commit fails', [checker, workflow.replace(COMMIT, '0'.repeat(40))], [WORKFLOW]],
  ['a branch fails', [checker, workflow.replace(COMMIT, 'main')], [WORKFLOW]],
  ['a second pin fails', [checker, workflow + workflow], [WORKFLOW]],
  ['a missing workflow fails', [checker, null], [WORKFLOW]],
]) {
  test(name, (t) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'shared checker '));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    [CHECKER, WORKFLOW].forEach((file, i) => {
      if (files[i] === null) return;
      fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      fs.writeFileSync(path.join(root, file), files[i]);
    });
    assert.deepEqual(checkSharedChecker(root).map((problem) => problem.split(' ')[0]), expected);
  });
}
