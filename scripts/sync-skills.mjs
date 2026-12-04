#!/usr/bin/env node
/**
 * Mirror repo-local skills from `.agents/skills/` (source, read by Antigravity)
 * into `.claude/skills/` (copy, read by Claude Code). docs/adr/0013.
 *
 * A Git symlink was used before, but Windows checkouts without symlink support
 * turn it into a plain text file, so Claude Code found no skills (#44).
 *
 *   node scripts/sync-skills.mjs          # copy .agents/skills -> .claude/skills
 *   node scripts/sync-skills.mjs --check  # exit 1 if the copy differs
 *
 * `scripts/check-static.mjs` runs the same comparison in CI.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(ROOT, '.agents', 'skills');
const TARGET = path.join(ROOT, '.claude', 'skills');
const CHECK = process.argv.includes('--check');

export function listFiles(dir, base = dir) {
  if (!fs.existsSync(dir) || !fs.statSync(dir).isDirectory()) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFiles(full, base));
    else out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out.sort();
}

/** Compare text with line endings normalised, so CRLF checkouts on Windows still match. */
export function diffSkillTrees(sourceDir = SOURCE, targetDir = TARGET) {
  const problems = [];
  const sourceFiles = listFiles(sourceDir);
  const targetFiles = new Set(listFiles(targetDir));
  if (fs.existsSync(targetDir) && !fs.statSync(targetDir).isDirectory()) {
    problems.push('.claude/skills is a file, not a directory (old symlink checkout?)');
    return problems;
  }
  for (const file of sourceFiles) {
    if (!targetFiles.has(file)) {
      problems.push(`.claude/skills/${file} is missing`);
      continue;
    }
    targetFiles.delete(file);
    const a = fs.readFileSync(path.join(sourceDir, file), 'utf8').replace(/\r\n/g, '\n');
    const b = fs.readFileSync(path.join(targetDir, file), 'utf8').replace(/\r\n/g, '\n');
    if (a !== b) problems.push(`.claude/skills/${file} differs from .agents/skills/${file}`);
  }
  for (const extra of targetFiles) problems.push(`.claude/skills/${extra} has no source in .agents/skills/`);
  return problems;
}

if (path.resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  if (CHECK) {
    const problems = diffSkillTrees();
    if (problems.length > 0) {
      for (const p of problems) console.error(`  - ${p}`);
      console.error('\nRun: npm run sync:skills');
      process.exit(1);
    }
    console.log('.claude/skills matches .agents/skills');
  } else {
    if (fs.existsSync(TARGET)) fs.rmSync(TARGET, { recursive: true, force: true });
    fs.mkdirSync(TARGET, { recursive: true });
    for (const file of listFiles(SOURCE)) {
      const dest = path.join(TARGET, file);
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.copyFileSync(path.join(SOURCE, file), dest);
    }
    console.log(`Copied ${listFiles(SOURCE).length} file(s) from .agents/skills to .claude/skills`);
  }
}
