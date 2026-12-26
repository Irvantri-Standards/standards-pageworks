// Identical copies of files in standards-hub (ADR 0058, ADR 0059). To take a new version, update the copy with
// its digest here. For the file-size checker, also update COMMIT and the workflow pin.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const COPIES = {
  'scripts/file_maintainability.py': '8584f56103ba5f6355952d6d3b9a15f7ad58f7f49e52287758e98b9f32c87ddf',
  'scripts/pr_body_check.py': '1ac9cb6b3101308ee390e3f94fc82f657bea8492853b39c8c2fb6bbfdd84aa36', // standards-hub 705975f7
};
export const WORKFLOW = '.github/workflows/file-maintainability.yml';
export const COMMIT = '22a33539c82c4e66f49b4ea30aa163ed929ef122';

/** Returns one message for each problem with a copy or the workflow pin. */
export function checkSharedChecker(root) {
  const read = (file) => {
    const full = path.join(root, file);
    return fs.existsSync(full) ? fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n') : ''; // a checkout may convert line endings
  };
  const problems = Object.entries(COPIES)
    .filter(([file, digest]) => createHash('sha256').update(read(file)).digest('hex') !== digest)
    .map(([file]) => `${file} differs from the shared checker; change it in standards-hub`);
  const pins = [...read(WORKFLOW).matchAll(/standards-hub\/\.github\/workflows\/file-maintainability\.yml@(\S+)/g)].map((m) => m[1]);
  if (pins.length !== 1 || pins[0] !== COMMIT) {
    problems.push(`${WORKFLOW} must be pinned once, to the commit of the shared checker`);
  }
  return problems;
}
