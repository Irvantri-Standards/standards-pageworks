// scripts/file_maintainability.py is an identical copy of a file in standards-hub (ADR 0058).
// To take a new version, update the copy, both values below and the workflow pin together.
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export const CHECKER = 'scripts/file_maintainability.py';
export const WORKFLOW = '.github/workflows/file-maintainability.yml';
export const SHA256 = '8584f56103ba5f6355952d6d3b9a15f7ad58f7f49e52287758e98b9f32c87ddf';
export const COMMIT = '22a33539c82c4e66f49b4ea30aa163ed929ef122';

/** Returns one message for each problem with the copy or the workflow pin. */
export function checkSharedChecker(root) {
  const read = (file) => {
    const full = path.join(root, file);
    return fs.existsSync(full) ? fs.readFileSync(full, 'utf8').replace(/\r\n/g, '\n') : ''; // a checkout may convert line endings
  };
  const problems = [];
  if (createHash('sha256').update(read(CHECKER)).digest('hex') !== SHA256) {
    problems.push(`${CHECKER} differs from the shared checker; change it in standards-hub`);
  }
  const pins = [...read(WORKFLOW).matchAll(/standards-hub\/\.github\/workflows\/file-maintainability\.yml@(\S+)/g)].map((m) => m[1]);
  if (pins.length !== 1 || pins[0] !== COMMIT) {
    problems.push(`${WORKFLOW} must be pinned once, to the commit of the shared checker`);
  }
  return problems;
}
