import { strict as assert } from 'node:assert';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { COMMIT, COPIES, WORKFLOW, checkSharedChecker } from './shared-checker.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const [CHECKER, PR_CHECKER] = Object.keys(COPIES);
const [checker, prChecker, workflow] = [CHECKER, PR_CHECKER, WORKFLOW].map((file) => fs.readFileSync(path.join(ROOT, file), 'utf8'));
const crlf = (text) => text.replace(/\r?\n/g, '\r\n');

for (const [name, files, expected] of [
  ['this repository passes', [checker, workflow], []],
  ['Windows line endings pass', [crlf(checker), crlf(workflow), crlf(prChecker)], []],
  ['a changed copy fails', [`${checker}# changed\n`, workflow], [CHECKER]],
  ['a missing copy fails', [null, workflow], [CHECKER]],
  ['a changed description checker fails', [checker, workflow, `${prChecker}# changed\n`], [PR_CHECKER]],
  ['a missing description checker fails', [checker, workflow, null], [PR_CHECKER]],
  ['another commit fails', [checker, workflow.replace(COMMIT, '0'.repeat(40))], [WORKFLOW]],
  ['a branch fails', [checker, workflow.replace(COMMIT, 'main')], [WORKFLOW]],
  ['a second pin fails', [checker, workflow + workflow], [WORKFLOW]],
  ['a missing workflow fails', [checker, null], [WORKFLOW]],
]) {
  test(name, (t) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'shared checker '));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    const [size, pin, description = prChecker] = files;
    Object.entries({ [CHECKER]: size, [WORKFLOW]: pin, [PR_CHECKER]: description }).forEach(([file, text]) => {
      if (text === null) return;
      fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      fs.writeFileSync(path.join(root, file), text);
    });
    assert.deepEqual(checkSharedChecker(root).map((problem) => problem.split(' ')[0]), expected);
  });
}
