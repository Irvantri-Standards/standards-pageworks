#!/usr/bin/env node
/**
 * Sync or drift-check `src/styles/irvantri-tokens.css` against the authoritative
 * `02_Assets/AST-D01-02_Design-Tokens.css` in `Irvantri-Standards/standards-design`
 * (REC-A04-031 single source of truth).
 *
 * Usage:
 *   node scripts/sync-tokens.mjs              # sync from sibling ../standards-design
 *   node scripts/sync-tokens.mjs --check      # exit 1 if vendored tokens drift from source
 *   node scripts/sync-tokens.mjs --source /path/to/AST-D01-02_Design-Tokens.css [--check]
 *
 * Environment:
 *   STANDARDS_DESIGN_DIR — override path to the `standards-design` repository root
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const TARGET_FILE = path.join(ROOT, 'src', 'styles', 'irvantri-tokens.css');
const DEFAULT_UPSTREAM_REL = path.join('02_Assets', 'AST-D01-02_Design-Tokens.css');

const args = process.argv.slice(2);
const CHECK_ONLY = args.includes('--check');
const sourceFlagIdx = args.indexOf('--source');
const explicitSource = sourceFlagIdx !== -1 ? args[sourceFlagIdx + 1] : null;

const envDir = process.env.STANDARDS_DESIGN_DIR || process.env.IRVANTRI_STANDARDS_DIR;
const standardsDir = envDir
  ? path.resolve(envDir)
  : path.resolve(ROOT, '..', 'standards-design');

const sourceFile = explicitSource
  ? path.resolve(explicitSource)
  : path.join(standardsDir, DEFAULT_UPSTREAM_REL);

if (!fs.existsSync(sourceFile)) {
  console.error(`ERROR: Upstream token file not found at:\n  ${sourceFile}`);
  console.error('Pass --source <path> or set STANDARDS_DESIGN_DIR to your standards-design clone.');
  process.exit(1);
}

const normalizeLf = (text) => text.replace(/\r\n/g, '\n');
const upstreamCss = normalizeLf(fs.readFileSync(sourceFile, 'utf8'));

// Extract the pinned D01 version from the upstream generated header (fallback: v1.3)
const versionMatch = upstreamCss.match(/Pinned:\s*D01\s*\(([^)]+)\)/);
const pinnedVersion = versionMatch ? versionMatch[1] : 'v1.3';

const banner = [
  '/* Vendored from Irvantri-Standards/standards-design: 02_Assets/AST-D01-02_Design-Tokens.css',
  ` * Governed by D01 (${pinnedVersion}) & REC-A04-031. Do not edit manually; sync from standards-design after Standards Design releases.`,
  ' */',
].join('\n');

const expectedCss = `${banner}\n${upstreamCss}`;
const currentCss = fs.existsSync(TARGET_FILE) ? normalizeLf(fs.readFileSync(TARGET_FILE, 'utf8')) : '';

if (currentCss === expectedCss) {
  console.log(`OK: src/styles/irvantri-tokens.css is in sync with upstream AST-D01-02 (D01 ${pinnedVersion}).`);
  process.exit(0);
}

if (CHECK_ONLY) {
  console.error('DRIFT: src/styles/irvantri-tokens.css differs from upstream AST-D01-02_Design-Tokens.css.');
  console.error('Run `npm run sync:tokens` to update the vendored token file.');
  process.exit(1);
}

fs.writeFileSync(TARGET_FILE, expectedCss, 'utf8');
console.log(`UPDATED: src/styles/irvantri-tokens.css synced from ${sourceFile} (D01 ${pinnedVersion}).`);
