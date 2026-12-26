#!/usr/bin/env node
/**
 * Deterministic static quality gate for Standards Pageworks (AGENTS.md §3, §5).
 *
 * Checks:
 *   1. (Removed: duplicate JSX `className` is a `tsc` error, TS17001.)
 *   2. Focus rings stay solid (no `/NN` alpha on `focus-visible:outline-*`, D04 §5.2.4). Focus visibility itself
 *      comes from the global `:focus-visible` base style in `src/index.css` and is tested by the E2E keyboard walk.
 *   3. No inline `<svg>` outside `src/components/Icons.tsx` and `src/components/WorkspaceLaunchpadArt.tsx`
 *   4. No forbidden icon-pack imports (e.g. `lucide-react`, `@heroicons/react`, `react-icons`)
 *   5. No `window.alert` or `window.confirm` calls in `src/` (`window.open` allowed since docs/adr/0012)
 *   6. Lazy-loading invariants: no static imports/re-exports of `pdfFinish`, `workspaceImport`, `DocumentEditor`, or `PresentationEditor`
 *   7. `vite.config.ts` preserves `copy-unbundled-src-assets` and `DISABLE_HMR`
 *   8. `metadata.json` hygiene, pinned bun version (`packageManager` + `setup-bun`), exact `wrangler` dev dependency, agent instruction shims (`@AGENTS.md`), repo-local skills, and `.claude/skills` mirroring `.agents/skills`
 *   9. Documentation truthfulness: AGENTS.md <= 150 lines and 24,000 characters, quoted repo paths and relative links exist,
 *      `§N` references resolve, ADR index complete; invalid Tailwind utility guard
 *  10. (Optional `--check-dist`) Gzipped JS budgets: the initial entry (scripts and modulepreloads in
 *      `dist/index.html`) <= 150 kB in total; every lazily loaded chunk <= 200 kB
 *  11. Retired UI nomenclature guard (GLOSSARY.md): zero retired UI strings + T6 shrinking baseline
 *  12. (Optional `--check-dist`) Gzipped JS budgets & dist/build-info.json validation
 *  13. Inspection convergence gates (#121):
 *      - T1 (`token-aware-spacing`): every `*-space-*` utility in `src/` resolves to `--spacing-space-*` in `src/index.css`
 *      - T2 (`grid-4px-ratchet`): off-4px spacing utilities bounded by `scripts/baselines/grid-spacing.json`
 *      - T3 (`theme-contrast-pairs`): Light/Irvantri/Dark CSS token pairs bounded by `scripts/baselines/theme-contrast.json`
 *      - T6 (`retired-nomenclature-ext`): active UI copy drift bounded by `scripts/baselines/retired-nomenclature.json`
 *  14. ARIA contract guard (WCAG 2.2 SC 4.1.2 / SC 4.1.3):
 *      - `aria-selected` on `<tr>` requires an enclosing `<table role="grid">` (or `role="treegrid"`)
 *      - `StatusBadge.tsx` must not declare unconditional `role="status"`
 *      - `role="tabpanel"` elements must reference an `aria-labelledby` ID owned by a `role="tab"` control
 *  15. The file-size checker is the unchanged copy from Standards Hub, at the commit of its workflow (docs/adr/0058)
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants as zlibConstants, gzipSync } from 'node:zlib';
import { checkSharedChecker } from './shared-checker.mjs';
import { diffSkillTrees } from './sync-skills.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');
const CHECK_DIST = process.argv.includes('--check-dist');
// Gzipped budgets (#47). At adoption: entry 129.6 kB, largest lazy chunk (pdf-lib) 176.0 kB.
const ENTRY_GZIP_LIMIT_BYTES = 150 * 1024;
const LAZY_CHUNK_GZIP_LIMIT_BYTES = 200 * 1024;
const PRECACHE_BROTLI_LIMIT_BYTES = 400 * 1024;

const ALLOWED_INLINE_SVG_FILES = new Set([
  'src/components/Icons.tsx',
  'src/components/WorkspaceLaunchpadArt.tsx',
]);

function walkFiles(dir, exts) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out.sort();
}

function rel(filePath) {
  return path.relative(ROOT, filePath).split(path.sep).join('/');
}

function lineNumberAt(text, index) {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (text.charCodeAt(i) === 10) line++;
  }
  return line;
}

const failures = [];
const tsxFiles = walkFiles(SRC_DIR, ['.tsx']);
const allSrcFiles = walkFiles(SRC_DIR, ['.ts', '.tsx']);

let forbiddenSvgCount = 0;
let forbiddenIconImportCount = 0;
let forbiddenDialogCount = 0;
let forbiddenStaticImportCount = 0;
let retiredNomenclatureCount = 0;

for (const file of tsxFiles) {
  const source = fs.readFileSync(file, 'utf8');
  const r = rel(file);

  // 2. D04 §5.2.4: focus rings are solid Brand Blue, never translucent (`/50`, `/55`)
  {
    const alphaRing = /focus-visible:outline-[A-Za-z-]+\/\d+/g;
    let am;
    while ((am = alphaRing.exec(source)) !== null) {
      const line = source.slice(0, am.index).split('\n').length;
      failures.push(`[focus-visible] ${r}:${line} (translucent focus ring ${am[0]}; D04 §5.2.4 needs a solid 2px ring)`);
    }
  }

  // 3. Inline <svg> only allowed in Icons.tsx and WorkspaceLaunchpadArt.tsx
  if (!ALLOWED_INLINE_SVG_FILES.has(r)) {
    const svgRegex = /<svg(?:\s|>)/g;
    let m;
    while ((m = svgRegex.exec(source)) !== null) {
      forbiddenSvgCount++;
      failures.push(`[inline-svg] ${r}:${lineNumberAt(source, m.index)} (use Heroicons v2.0 from src/components/Icons.tsx)`);
    }
  }
}

const FORBIDDEN_ICON_PACKAGES = /\bfrom\s+['"](?:lucide-react|@heroicons\/react|react-icons|@radix-ui\/react-icons|phosphor-react|@tabler\/icons-react)['"]/;
const FORBIDDEN_WINDOW_DIALOGS = /\bwindow\.(alert|confirm)\s*\(/g;
const STATIC_LAZY_IMPORTS = /^\s*(?:import|export)\s+(?!type\b)[\w*{},\s]*?\bfrom\s+['"](?:[^'"]*\/)?(?:pdfFinish|workspaceImport|DocumentEditor|PresentationEditor)(?:\.[jt]sx?)?['"]/gm;

// 11. Retired UI Nomenclature Guard (GLOSSARY.md)
const RETIRED_UI_TERMS = [
  'Backup JSON',
  'Studio Launchpad',
  'Presenter notes',
  'Revision log',
  'Deck Settings',
  'New Document',
  'Upload assets',
  'Upload files',
  'Slide command palette',
  'Appendices & back',
  'Appendices and references',
  'Export JSON (.pageworks.json)',
  'Untitled Formal Document',
  'Untitled 16:9 Presentation',
  'Untitled Slide',
  'Apply diagram preset',
  'open checks',
  'Effective Date',
];
const RETIRED_UI_REGEX = new RegExp(
  `(?<![A-Za-z0-9_])(${RETIRED_UI_TERMS.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![A-Za-z0-9_])`,
  'g'
);

// T1, T2, T6 regexes & helpers (G03 §5.10 / H01 §5.6.1 / #121)
const indexCssText = fs.readFileSync(path.join(ROOT, 'src', 'index.css'), 'utf8');
const DEFINED_SPACE_TOKENS = new Set(
  [...indexCssText.matchAll(/--spacing-(space-[\w.-]+)\s*:/g)].map((m) => m[1])
);
if (DEFINED_SPACE_TOKENS.size === 0) {
  failures.push('[T1/spacing-token] failed to extract --spacing-space-* tokens from src/index.css');
}
const SPACE_TOKEN_UTIL_RE =
  /(?:^|[\s'"`:])-?(?:p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|space-x|space-y|w|h|min-w|min-h|max-w|max-h|top|right|bottom|left|inset|inset-x|inset-y)-(space-[\w.]+)(?![A-Za-z0-9_.-])/g;
const OFF_GRID_4PX_RE =
  /(?:^|[\s'"`:])-?(?:p|px|py|pt|pr|pb|pl|ps|pe|m|mx|my|mt|mr|mb|ml|ms|me|gap|gap-x|gap-y|space-x|space-y)-(?:0\.5|1\.5|2\.5|3\.5|\[(\d+)px\])(?![A-Za-z0-9_.-])/g;

const RETIRED_UI_TERMS_T6 = [
  '16:9 Deck',
  'A4 Document',
  'Cover and metadata',
  'Clauses & Tables',
  'Insert Table',
  'Open Export',
  'Cross-ref',
  'Landscape table ({landscape})',
];
const RETIRED_T6_REGEX = new RegExp(
  `(?<![A-Za-z0-9_])(${RETIRED_UI_TERMS_T6.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})(?![A-Za-z0-9_])`,
  'g'
);
const RETIRED_T6_FRONT_BACK_JSX_RE = />\s*(Front|Back)\s*</g;
const RETIRED_T6_FRONT_BACK_TERNARY_RE = /(?:\?|:)\s*['"](Front|Back)['"]/g;

let t1SpacingErrors = 0;
let t2OffGridTotal = 0;
const t2OffGridByFile = {};
let t6NomenclatureTotal = 0;
const t6NomenclatureByFile = {};

function verifyShrinkingRatchet({ checkTag, baselineRelPath, currentTotal, currentByFile, failureList }) {
  const fullPath = path.join(ROOT, baselineRelPath);
  if (!fs.existsSync(fullPath)) {
    failureList.push(`[${checkTag}] missing baseline file: ${baselineRelPath}`);
    return null;
  }
  let baseline;
  try {
    baseline = JSON.parse(fs.readFileSync(fullPath, 'utf8'));
  } catch (err) {
    failureList.push(`[${checkTag}] invalid baseline JSON (${baselineRelPath}): ${err instanceof Error ? err.message : String(err)}`);
    return null;
  }
  if (typeof baseline?.total !== 'number' || !baseline?.byFile || typeof baseline.byFile !== 'object') {
    failureList.push(`[${checkTag}] baseline ${baselineRelPath} must contain numeric "total" and object "byFile"`);
    return null;
  }
  if (currentTotal > baseline.total) {
    failureList.push(`[${checkTag}] total ${currentTotal} exceeds baseline ${baseline.total} in ${baselineRelPath}`);
  }
  for (const [filePath, count] of Object.entries(currentByFile)) {
    const allowed = baseline.byFile[filePath] ?? 0;
    if (count > allowed) {
      failureList.push(`[${checkTag}] ${filePath}: ${count} violation(s) exceeds baseline ${allowed} in ${baselineRelPath}`);
    }
  }
  if (currentTotal < baseline.total) {
    console.log(`  [info] ${checkTag}: count shrank from ${baseline.total} to ${currentTotal}; tighten ${baselineRelPath}.`);
  }
  return baseline;
}

function isInsideStringOnLine(line, idx) {
  for (const q of ["'", '"', '`']) {
    let before = 0;
    for (let k = 0; k < idx; k++) {
      if (line[k] === '\\') {
        k++;
        continue;
      }
      if (line[k] === q) before++;
    }
    if (before % 2 === 1) {
      for (let k = idx + 2; k < line.length; k++) {
        if (line[k] === '\\') {
          k++;
          continue;
        }
        if (line[k] === q) return true;
      }
    }
  }
  return false;
}

function maskCommentsPreserveLines(source) {
  let out = '';
  let i = 0;
  let inBlockComment = false;
  while (i < source.length) {
    const ch = source[i];
    const next = source[i + 1];
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        out += '  ';
        i += 2;
        inBlockComment = false;
      } else {
        out += ch === '\n' ? '\n' : ' ';
        i++;
      }
      continue;
    }
    if (ch === '/' && next === '*') {
      const prev = i > 0 ? source[i - 1] : '\n';
      if (/[\s{;(,=]/.test(prev)) {
        out += '  ';
        i += 2;
        inBlockComment = true;
        continue;
      }
    }
    if (ch === '/' && next === '/') {
      const lineStart = source.lastIndexOf('\n', i - 1) + 1;
      const lineEndIdx = source.indexOf('\n', i);
      const line = source.slice(lineStart, lineEndIdx === -1 ? source.length : lineEndIdx);
      const col = i - lineStart;
      const prev = i > 0 ? source[i - 1] : '\n';
      if (prev !== ':' && /[\s;{(,)=]/.test(prev) && !isInsideStringOnLine(line, col)) {
        while (i < source.length && source[i] !== '\n') {
          out += ' ';
          i++;
        }
        continue;
      }
    }
    out += ch;
    i++;
  }
  return out;
}

for (const file of allSrcFiles) {
  const source = fs.readFileSync(file, 'utf8');
  const r = rel(file);
  const isTest = r.endsWith('.test.ts') || r.endsWith('.test.tsx');

  // 4. Forbidden icon packs
  if (FORBIDDEN_ICON_PACKAGES.test(source)) {
    forbiddenIconImportCount++;
    failures.push(`[icon-library] ${r} imports a non-Heroicons icon package`);
  }

  // 5. Forbidden window.alert / confirm
  if (!isTest) {
    let m;
    FORBIDDEN_WINDOW_DIALOGS.lastIndex = 0;
    while ((m = FORBIDDEN_WINDOW_DIALOGS.exec(source)) !== null) {
      forbiddenDialogCount++;
      failures.push(`[window-dialog] ${r}:${lineNumberAt(source, m.index)} uses window.${m[1]}()`);
    }
  }

  // 6. Lazy-loaded modules must not be statically imported (except in unit tests)
  if (!isTest) {
    let m;
    STATIC_LAZY_IMPORTS.lastIndex = 0;
    while ((m = STATIC_LAZY_IMPORTS.exec(source)) !== null) {
      forbiddenStaticImportCount++;
      failures.push(`[lazy-boundary] ${r}:${lineNumberAt(source, m.index)} statically imports a lazy-loaded module`);
    }
  }

  // 11. Retired UI Nomenclature Guard (GLOSSARY.md) + T1 / T2 / T6 source checks
  if (!isTest) {
    const codeText = maskCommentsPreserveLines(source);
    let nm;
    RETIRED_UI_REGEX.lastIndex = 0;
    while ((nm = RETIRED_UI_REGEX.exec(codeText)) !== null) {
      retiredNomenclatureCount++;
      const line = lineNumberAt(codeText, nm.index);
      failures.push(`[nomenclature] ${r}:${line} uses retired UI term "${nm[1]}" (see GLOSSARY.md)`);
    }

    // T1: every *-space-* utility in src/ must exist in src/index.css @theme inline
    let sm;
    SPACE_TOKEN_UTIL_RE.lastIndex = 0;
    while ((sm = SPACE_TOKEN_UTIL_RE.exec(codeText)) !== null) {
      if (!DEFINED_SPACE_TOKENS.has(sm[1])) {
        t1SpacingErrors++;
        const line = lineNumberAt(codeText, sm.index);
        failures.push(
          `[T1/spacing-token] ${r}:${line} uses undefined spacing utility "${sm[0].trim()}" (missing --spacing-${sm[1]} in src/index.css)`
        );
      }
    }

    // T2: off-4px spacing utilities tracked by shrinking baseline
    let gm;
    let fileT2 = 0;
    OFF_GRID_4PX_RE.lastIndex = 0;
    while ((gm = OFF_GRID_4PX_RE.exec(codeText)) !== null) {
      if (gm[1] !== undefined && Number(gm[1]) % 4 === 0) continue;
      fileT2++;
    }
    if (fileT2 > 0) {
      t2OffGridByFile[r] = fileT2;
      t2OffGridTotal += fileT2;
    }

    // T6: extended retired nomenclature & Front/Back section labels tracked by shrinking baseline
    let fileT6 = 0;
    for (const re of [RETIRED_T6_REGEX, RETIRED_T6_FRONT_BACK_JSX_RE, RETIRED_T6_FRONT_BACK_TERNARY_RE]) {
      re.lastIndex = 0;
      while (re.exec(codeText) !== null) fileT6++;
    }
    if (fileT6 > 0) {
      t6NomenclatureByFile[r] = fileT6;
      t6NomenclatureTotal += fileT6;
    }
  }
}

// 7. vite.config.ts guards
const viteConfigPath = path.join(ROOT, 'vite.config.ts');
const viteConfig = fs.readFileSync(viteConfigPath, 'utf8');
if (!viteConfig.includes('copy-unbundled-src-assets')) {
  failures.push('[vite-guard] vite.config.ts missing copy-unbundled-src-assets plugin');
}
if (!viteConfig.includes('DISABLE_HMR')) {
  failures.push('[vite-guard] vite.config.ts missing DISABLE_HMR configuration');
}

// 8. metadata.json hygiene (AI Studio guard)
const metadataPath = path.join(ROOT, 'metadata.json');
try {
  const meta = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
  if (!meta.name || !meta.description) {
    failures.push('[metadata-json] metadata.json must define non-empty name and description');
  }
  if (!Array.isArray(meta.requestFramePermissions) || meta.requestFramePermissions.length > 0) {
    failures.push('[metadata-json] metadata.json requestFramePermissions must remain []');
  }
} catch (err) {
  failures.push(`[metadata-json] invalid metadata.json: ${err instanceof Error ? err.message : String(err)}`);
}

// 8b. One pinned bun version: package.json `packageManager` is read by Cloudflare Workers Builds,
//     and every CI `setup-bun` step must read the same field (no floating "latest").
try {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  if (!/^bun@\d+\.\d+\.\d+$/.test(pkg.packageManager ?? '')) {
    failures.push('[bun-pin] package.json packageManager must be an exact "bun@x.y.z"');
  }
  // 8c. Workers Builds deploys with `npx wrangler`, which uses this pin (#71)
  if (!/^\d+\.\d+\.\d+$/.test(pkg.devDependencies?.wrangler ?? '')) {
    failures.push('[wrangler-pin] package.json devDependencies.wrangler must be an exact "x.y.z" version');
  }
} catch (err) {
  failures.push(`[bun-pin] invalid package.json: ${err instanceof Error ? err.message : String(err)}`);
}

// 8d. Foreign lockfile rejection (H01 §5.4.2, G01 §5.6.2): only bun.lock is allowed for npm/JS.
const FOREIGN_LOCKFILES = new Set(['package-lock.json', 'yarn.lock', 'pnpm-lock.yaml']);
for (const name of FOREIGN_LOCKFILES) {
  if (fs.existsSync(path.join(ROOT, name))) {
    failures.push(`[foreign-lockfile] ${name} exists at repo root; only bun.lock is permitted`);
  }
}
try {
  const trackedFiles = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] })
    .toString('utf8')
    .split('\0')
    .filter(Boolean);
  for (const relPath of trackedFiles) {
    if (FOREIGN_LOCKFILES.has(path.basename(relPath)) && !relPath.includes('/')) {
      continue; // root already reported above if present on disk
    }
    if (FOREIGN_LOCKFILES.has(path.basename(relPath))) {
      failures.push(`[foreign-lockfile] tracked foreign lockfile ${relPath}; only bun.lock is permitted`);
    }
  }
} catch {
  // Exported archives have only the root check. A checkout must supply its full inventory.
  if (fs.existsSync(path.join(ROOT, '.git'))) {
    failures.push('[foreign-lockfile] git ls-files failed. Cannot check tracked lockfiles.');
  }
}
const workflowsDir = path.join(ROOT, '.github', 'workflows');
if (fs.existsSync(workflowsDir)) {
  for (const entry of fs.readdirSync(workflowsDir).sort()) {
    if (!/\.ya?ml$/.test(entry)) continue;
    const lines = fs.readFileSync(path.join(workflowsDir, entry), 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
      if (!/uses:\s*oven-sh\/setup-bun@/.test(line)) return;
      const following = lines.slice(i + 1, i + 4).join('\n');
      if (!/bun-version-file:\s*package\.json/.test(following)) {
        failures.push(`[bun-pin] .github/workflows/${entry}:${i + 1} setup-bun must use "bun-version-file: package.json"`);
      }
    });
  }
}

// 15. Shared file-size checker
failures.push(...checkSharedChecker(ROOT).map((problem) => `[shared-checker] ${problem}`));

// 9. Multi-platform agent instruction shims & repo-local skills
for (const requiredFile of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) {
  const full = path.join(ROOT, requiredFile);
  if (!fs.existsSync(full)) {
    failures.push(`[agent-shims] missing required instruction file: ${requiredFile}`);
  } else if (requiredFile !== 'AGENTS.md') {
    const content = fs.readFileSync(full, 'utf8');
    if (!/^@AGENTS\.md\r?$/m.test(content.split('\n')[0]) || content.trim().split('\n').length > 3) {
      failures.push(`[agent-shims] ${requiredFile} must start with @AGENTS.md and stay within three lines`);
    }
  }
}

let repoSkillCount = 0;
const skillsRoot = path.join(ROOT, '.agents', 'skills');
if (fs.existsSync(skillsRoot)) {
  for (const entry of fs.readdirSync(skillsRoot, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const skillMd = path.join(skillsRoot, entry.name, 'SKILL.md');
    if (!fs.existsSync(skillMd)) {
      failures.push(`[repo-skills] .agents/skills/${entry.name} is missing SKILL.md`);
      continue;
    }
    repoSkillCount++;
    const raw = fs.readFileSync(skillMd, 'utf8');
    const fm = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fm || !/^name:\s*\S+/m.test(fm[1]) || !/^description:\s*\S+/m.test(fm[1])) {
      failures.push(`[repo-skills] .agents/skills/${entry.name}/SKILL.md missing valid name/description frontmatter`);
    }
  }
}

// 9b. `.claude/skills/` is a real copy of `.agents/skills/` (no symlink: Windows checkouts, docs/adr/0013)
for (const problem of diffSkillTrees()) {
  failures.push(`[repo-skills] ${problem} — run \`npm run sync:skills\``);
}

// 10. Documentation truthfulness & invalid Tailwind utility guard (AGENTS.md §2, docs/adr/0011)
//     Docs need not list every file, but must not point at files that do not exist.
let docParityIssues = 0;
{
  const readDoc = (p) => (fs.existsSync(path.join(ROOT, p)) ? fs.readFileSync(path.join(ROOT, p), 'utf8') : '');
  const agentsMd = readDoc('AGENTS.md');
  const archMd = readDoc('ARCHITECTURE.md');
  const designMd = readDoc('DESIGN.md');
  const roadmapMd = readDoc('ROADMAP.md');

  // Compare adopted versions locally. Updating the baseline requires reviewing the adoption ADR.
  const profile = agentsMd.split('### Conformance')[1] ?? '';
  for (const field of ['G01 (v8.1.0)', 'G02 (v2.0.1)', 'G03 (v1.3.0)', 'H01 (v3.1.0)', 'H02 (v4.1.0)', 'Active waivers']) {
    if (!profile.includes(field)) failures.push(`[profile] Missing conformance entry: ${field}`);
  }
  for (const field of ['Project Profile', 'G01 §5.10', '90%', 'H02 §5.4.2', 'TPL-G01-08', '| Rule | Why | Enforced by |', 'npm run check']) {
    if (!agentsMd.includes(field)) failures.push(`[profile] Missing AGENTS.md field: ${field}`);
  }
  // Agent Responses are complete in text; native views stay optional (G01 §5.5.10, docs/adr/0048).
  const platformBlocks = readDoc('.agents/platform-instructions.md').split('```text').slice(1).map((block) => block.split('```')[0]);
  if (platformBlocks.length !== 2) failures.push('[responses] Expected two blocks in .agents/platform-instructions.md');
  const responseSources = [['AGENTS.md', agentsMd], ...platformBlocks.map((block, i) => [`.agents/platform-instructions.md block ${i + 1}`, block])];
  for (const [name, text] of responseSources) {
    if (!text.includes('complete mobile-first Markdown')) failures.push(`[responses] ${name} must require complete mobile-first Markdown`);
    const retired = text.match(/standards_agent_response|single delivery|reply screen|proactively pair/i);
    if (retired) failures.push(`[responses] ${name} restores a retired screen rule: "${retired[0]}"`);
  }
  if (agentsMd.toLowerCase().includes('cap the window well below')) {
    failures.push('[profile] AGENTS.md must not prescribe a sub-ceiling context cap (G01 §5.10.2)');
  }
  for (const row of agentsMd.split('\n')) {
    if (row.startsWith('| Codex') && !row.includes('Historical only')) failures.push('[profile] Retired Codex attribution must remain historical');
  }
  if (!archMd.includes('G03 (v1.3.0)')) failures.push('[profile] Align ARCHITECTURE.md with the adopted G03 version');

  // 10a. AGENTS.md is loaded into every agent session: keep it small.
  const AGENTS_MAX_LINES = 150;
  const AGENTS_MAX_CHARS = 24_000;
  if (agentsMd.length > AGENTS_MAX_CHARS) {
    failures.push(`[doc-size] AGENTS.md has ${agentsMd.length} characters (limit: ${AGENTS_MAX_CHARS}); move detail to ARCHITECTURE.md, DESIGN.md or docs/adr/`);
  }
  const agentsLineCount = agentsMd.replace(/\r?\n$/, '').split(/\r?\n/).length;
  if (agentsLineCount > AGENTS_MAX_LINES) {
    docParityIssues++;
    failures.push(`[doc-size] AGENTS.md has ${agentsLineCount} lines (limit: ${AGENTS_MAX_LINES}); move detail to ARCHITECTURE.md, DESIGN.md or docs/adr/`);
  }

  // Living docs: root *.md, docs/**/*.md (accepted ADRs are historical records and are skipped)
  // and repo-local skills.
  const livingDocs = [];
  for (const entry of fs.readdirSync(ROOT)) {
    if (entry.endsWith('.md')) livingDocs.push(entry);
  }
  const docsDir = path.join(ROOT, 'docs');
  if (fs.existsSync(docsDir)) {
    for (const file of walkFiles(docsDir, ['.md'])) {
      const r = rel(file);
      if (!/^docs\/adr\/\d{4}-/.test(r)) livingDocs.push(r);
    }
  }
  if (fs.existsSync(path.join(ROOT, '.agents', 'skills'))) {
    // Vendored third-party skills (pinned by digest in AGENTS.md) are not this repository's living docs.
    const VENDORED_SKILLS = /^\.agents\/skills\/(?:archify(?:-pr)?|verification-before-completion)\//;
    for (const file of walkFiles(path.join(ROOT, '.agents', 'skills'), ['.md'])) {
      if (!VENDORED_SKILLS.test(rel(file))) livingDocs.push(rel(file));
    }
  }
  const docBodies = Object.fromEntries(livingDocs.map((d) => [d, readDoc(d)]));

  // 10b. Repo paths quoted in living docs (e.g. `src/utils/storage.ts`) must exist.
  const REPO_PATH = /^(?:\.\/)?(?:src|scripts|tests|public|docs|\.github|\.agents|\.claude)\/[\w.\-/]+$/;
  for (const [doc, body] of Object.entries(docBodies)) {
    const codeSpanRe = /`([^`\n]+)`/g;
    let cm;
    while ((cm = codeSpanRe.exec(body)) !== null) {
      const candidate = cm[1].trim().replace(/:\d+(?:-\d+)?$/, '').replace(/#.*$/, '');
      if (!REPO_PATH.test(candidate) || /\.\.\.|…|NNNN/.test(candidate)) continue;
      if (!fs.existsSync(path.join(ROOT, candidate))) {
        docParityIssues++;
        failures.push(`[doc-stale] ${doc}:${lineNumberAt(body, cm.index)} mentions ${candidate}, which does not exist`);
      }
    }
    // Relative Markdown links must resolve.
    const linkRe = /\]\(([^)\s]+)\)/g;
    let lm;
    while ((lm = linkRe.exec(body)) !== null) {
      const target = lm[1].replace(/#.*$/, '');
      if (!target || /^[a-z][a-z0-9+.-]*:/i.test(target)) continue;
      const resolved = path.resolve(path.dirname(path.join(ROOT, doc)), decodeURIComponent(target));
      if (!fs.existsSync(resolved)) {
        docParityIssues++;
        failures.push(`[doc-stale] ${doc}:${lineNumberAt(body, lm.index)} links to ${lm[1]}, which does not exist`);
      }
    }
  }

  // 10c. Cross-doc section references (`DESIGN.md` §N / `ARCHITECTURE.md` §N) and
  //      bare internal §N references inside AGENTS.md (G01 §5.8.9 item 3) must exist.
  const sectionTargets = { 'DESIGN.md': designMd, 'ARCHITECTURE.md': archMd, 'AGENTS.md': agentsMd };
  const secRefRe = /`(DESIGN\.md|ARCHITECTURE\.md|AGENTS\.md)`\s*§(\d+)/g;
  for (const [doc, body] of Object.entries(docBodies)) {
    let sm;
    secRefRe.lastIndex = 0;
    while ((sm = secRefRe.exec(body)) !== null) {
      const [, docName, secNum] = sm;
      const headingRe = new RegExp(`^##\\s+${secNum}\\.`, 'm');
      if (!headingRe.test(sectionTargets[docName])) {
        docParityIssues++;
        failures.push(`[doc-stale] ${doc} references ${docName} §${secNum}, but heading "## ${secNum}." does not exist`);
      }
    }
  }
  {
    const bareSecRe = /§(\d+)(?!\.\d)/g;
    let bm;
    while ((bm = bareSecRe.exec(agentsMd)) !== null) {
      const prefix = agentsMd.slice(Math.max(0, bm.index - 24), bm.index);
      if (/\b[A-Z]\d{2}\s+$/.test(prefix) || /(?:DESIGN|ARCHITECTURE)\.md`?\s+$/.test(prefix)) continue;
      const secNum = bm[1];
      const headingRe = new RegExp(`^##\\s+${secNum}\\.`, 'm');
      if (!headingRe.test(agentsMd)) {
        docParityIssues++;
        failures.push(`[doc-stale] AGENTS.md:${lineNumberAt(agentsMd, bm.index)} references §${secNum}, but heading "## ${secNum}." does not exist`);
      }
    }
  }

  // 10d. Press PDF sheet dimensions in docs must match exportFiles.ts (no superseded 216mm × 303mm)
  const exportFilesPath = path.join(SRC_DIR, 'utils', 'exportFiles.ts');
  if (fs.existsSync(exportFilesPath)) {
    const exportSrc = fs.readFileSync(exportFilesPath, 'utf8');
    const pressMatch = /size:\s*(\d+mm)\s+(\d+mm)/.exec(exportSrc);
    if (pressMatch) {
      const [, pressW, pressH] = pressMatch;
      for (const [docName, body] of [
        ['ARCHITECTURE.md', archMd],
        ['DESIGN.md', designMd],
        ['ROADMAP.md', roadmapMd],
      ]) {
        if (!body.includes(pressW) || !body.includes(pressH)) {
          docParityIssues++;
          failures.push(`[doc-parity] ${docName} does not match Press PDF dimensions (${pressW} × ${pressH}) from exportFiles.ts`);
        }
      }
    }
  }

  // 10e. The ADR index lists every ADR file.
  const adrDir = path.join(ROOT, 'docs', 'adr');
  if (fs.existsSync(adrDir)) {
    const adrIndex = readDoc('docs/adr/README.md');
    for (const entry of fs.readdirSync(adrDir).sort()) {
      if (/^\d{4}-.*\.md$/.test(entry) && !adrIndex.includes(`(${entry})`)) {
        docParityIssues++;
        failures.push(`[doc-adr] docs/adr/README.md does not list ${entry}`);
      }
    }
  }

  // 10f. Reject known invalid Tailwind utilities (`py-0.2`, `ring-dashed`) in TSX files
  for (const file of tsxFiles) {
    const source = fs.readFileSync(file, 'utf8');
    const r = rel(file);
    for (const badRe of [/\bpy-0\.2\b/g, /\bring-dashed\b/g]) {
      let bm;
      while ((bm = badRe.exec(source)) !== null) {
        docParityIssues++;
        failures.push(`[tailwind-invalid] ${r}:${lineNumberAt(source, bm.index)} uses non-existent utility "${bm[0]}"`);
      }
    }
  }
}

// 13. T2 (`grid-4px-ratchet`), T3 (`theme-contrast-pairs`), T6 (`retired-nomenclature-ext`)
const t2Baseline = verifyShrinkingRatchet({
  checkTag: 'T2/grid-4px',
  baselineRelPath: 'scripts/baselines/grid-spacing.json',
  currentTotal: t2OffGridTotal,
  currentByFile: t2OffGridByFile,
  failureList: failures,
});
const t6Baseline = verifyShrinkingRatchet({
  checkTag: 'T6/nomenclature-ratchet',
  baselineRelPath: 'scripts/baselines/retired-nomenclature.json',
  currentTotal: t6NomenclatureTotal,
  currentByFile: t6NomenclatureByFile,
  failureList: failures,
});

function extractCssVarBlock(cssText, blockRe) {
  const m = cssText.match(blockRe);
  if (!m) return {};
  const vars = {};
  for (const vm of m[1].matchAll(/(--[a-z0-9-]+)\s*:\s*([^;]+);/gi)) {
    vars[vm[1].trim()] = vm[2].trim();
  }
  return vars;
}

function resolveCssColor(val, vars, bgRgb, depth = 0) {
  if (depth > 8 || !val) return null;
  const trimmed = val.trim();
  const hex = trimmed.match(/^#([0-9a-f]{6})$/i);
  if (hex) {
    const s = hex[1];
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)];
  }
  const varRef = trimmed.match(/^var\((--[a-z0-9-]+)\)$/i);
  if (varRef) return resolveCssColor(vars[varRef[1]], vars, bgRgb, depth + 1);
  const cm = trimmed.match(/^color-mix\(\s*in\s+\w+\s*,\s*(.+?)\s+(\d+(?:\.\d+)?)%\s*,\s*transparent\s*\)$/i);
  if (cm && bgRgb) {
    const fg = resolveCssColor(cm[1], vars, bgRgb, depth + 1);
    if (!fg) return null;
    const a = Number(cm[2]) / 100;
    return [
      Math.round(fg[0] * a + bgRgb[0] * (1 - a)),
      Math.round(fg[1] * a + bgRgb[1] * (1 - a)),
      Math.round(fg[2] * a + bgRgb[2] * (1 - a)),
    ];
  }
  return null;
}

function contrastRatio(rgb1, rgb2) {
  const relLum = (rgb) => {
    const [r, g, b] = rgb.map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const l1 = relLum(rgb1);
  const l2 = relLum(rgb2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

let t3CheckedPairs = 0;
let t3Failures = 0;
{
  const tokensCssPath = path.join(ROOT, 'src', 'styles', 'irvantri-tokens.css');
  const tokensCssText = fs.readFileSync(tokensCssPath, 'utf8');
  const rootVars = extractCssVarBlock(tokensCssText, /:root\s*\{([\s\S]*?)\n\}/);
  const irvantriVars = { ...rootVars, ...extractCssVarBlock(tokensCssText, /\[data-theme="irvantri"\]\s*\{([\s\S]*?)\n\}/) };
  const darkVars = { ...rootVars, ...extractCssVarBlock(tokensCssText, /\[data-theme="dark"\]\s*\{([\s\S]*?)\n\}/) };

  const lpBase = extractCssVarBlock(indexCssText, /\.pw-lp\s*\{([\s\S]*?)\n\}/);
  const lpIrvantri = { ...lpBase, ...extractCssVarBlock(indexCssText, /html\[data-theme="irvantri"\]\s+\.pw-lp\s*\{([\s\S]*?)\n\}/) };
  const lpDark = { ...lpBase, ...extractCssVarBlock(indexCssText, /\.dark\s+\.pw-lp\s*\{([\s\S]*?)\n\}/) };

  const themeMaps = {
    light: { ...rootVars, ...lpBase },
    irvantri: { ...irvantriVars, ...lpIrvantri },
    dark: { ...darkVars, ...lpDark },
  };
  const contrastPairs = [
    ['--is-color-text-primary', '--is-color-bg-canvas', 4.5],
    ['--is-color-text-primary', '--is-color-bg-surface', 4.5],
    ['--is-color-text-primary', '--is-color-bg-muted', 4.5],
    ['--is-color-text-muted', '--is-color-bg-canvas', 4.5],
    ['--is-color-text-muted', '--is-color-bg-surface', 4.5],
    ['--is-color-text-muted', '--is-color-bg-muted', 4.5],
    ['--is-color-text-muted', '--is-color-bg-tint', 4.5],
    ['--is-color-text-muted', '--is-color-bg-tint-strong', 4.5],
    ['--is-color-text-muted', '--is-color-bg-control', 4.5],
    ['--is-color-on-brand-primary', '--is-color-brand-primary', 4.5],
    ['--is-color-on-bg-control', '--is-color-bg-control', 4.5],
    ['--is-color-on-bg-tint-strong', '--is-color-bg-tint-strong', 4.5],
    ['--is-color-on-status-informative-bg', '--is-color-status-informative-bg', 4.5],
    ['--is-color-on-status-success-bg', '--is-color-status-success-bg', 4.5],
    ['--is-color-on-status-warning-bg', '--is-color-status-warning-bg', 4.5],
    ['--is-color-on-status-danger-bg', '--is-color-status-danger-bg', 4.5],
    ['--is-color-on-status-neutral-bg', '--is-color-status-neutral-bg', 4.5],
    ['--is-button-primary-text', '--is-button-primary-bg', 4.5],
    ['--is-button-secondary-text', '--is-button-secondary-bg', 4.5],
    ['--is-button-secondary-border', '--is-button-secondary-bg', 3.0],
    ['--is-input-border', '--is-input-bg', 3.0],
    ['--is-focus-ring-color', '--is-color-bg-surface', 3.0],
    ['--lp-ink-hero', '--lp-bg-hero', 4.5],
    ['--lp-quiet-hero', '--lp-bg-hero', 4.5],
    ['--lp-ink-bar', '--lp-bg-bar', 4.5],
    ['--lp-quiet-bar', '--lp-bg-bar', 4.5],
    ['--lp-new-ink-hero', '--lp-new-bg-hero', 4.5],
    ['--lp-new-ink-bar', '--lp-new-bg-bar', 4.5],
    ['--lp-outline-hero', '--lp-bg-hero', 3.0],
  ];

  const t3BaselinePath = path.join(ROOT, 'scripts', 'baselines', 'theme-contrast.json');
  let t3Baseline = { total: 0, entries: {} };
  if (!fs.existsSync(t3BaselinePath)) {
    failures.push('[T3/theme-contrast] missing baseline file: scripts/baselines/theme-contrast.json');
  } else {
    try {
      t3Baseline = JSON.parse(fs.readFileSync(t3BaselinePath, 'utf8'));
    } catch (err) {
      failures.push(`[T3/theme-contrast] invalid theme-contrast.json: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const failingKeys = [];
  for (const [themeName, vars] of Object.entries(themeMaps)) {
    for (const [fg, bg, minRatio] of contrastPairs) {
      t3CheckedPairs++;
      const bgRgb = resolveCssColor(vars[bg], vars, null);
      const fgRgb = resolveCssColor(vars[fg], vars, bgRgb);
      if (!bgRgb || !fgRgb) {
        t3Failures++;
        failures.push(`[T3/theme-contrast] ${themeName}: unable to resolve ${fg} or ${bg}`);
        continue;
      }
      const ratio = contrastRatio(fgRgb, bgRgb);
      if (ratio < minRatio) {
        const key = `${themeName}:${fg}/${bg}`;
        failingKeys.push(key);
        const baselineEntry = t3Baseline?.entries?.[key];
        if (!baselineEntry) {
          t3Failures++;
          failures.push(
            `[T3/theme-contrast] ${key} contrast ${ratio.toFixed(2)}:1 < ${minRatio.toFixed(1)}:1`
          );
        } else if (ratio < baselineEntry.floorRatio) {
          t3Failures++;
          failures.push(
            `[T3/theme-contrast] ${key} regressed to ${ratio.toFixed(2)}:1 < floor ${baselineEntry.floorRatio.toFixed(2)}:1`
          );
        }
      }
    }
  }
  if (typeof t3Baseline?.total === 'number' && failingKeys.length > t3Baseline.total) {
    t3Failures++;
    failures.push(
      `[T3/theme-contrast] failing pair count ${failingKeys.length} exceeds baseline ${t3Baseline.total}`
    );
  }
  if (typeof t3Baseline?.total === 'number' && failingKeys.length < t3Baseline.total) {
    console.log(
      `  [info] T3/theme-contrast: failing pairs shrank from ${t3Baseline.total} to ${failingKeys.length}; tighten scripts/baselines/theme-contrast.json.`
    );
  }
}

function extractJsxOpeningTags(source, tagNames) {
  const out = [];
  const pattern = tagNames ? `<(${tagNames.join('|')})(?=[\\s/>])` : '<([A-Za-z][A-Za-z0-9_.-]*)(?=[\\s/>])';
  const tagRe = new RegExp(pattern, 'g');
  let m;
  while ((m = tagRe.exec(source)) !== null) {
    const start = m.index;
    const tag = m[1];
    let i = start + m[0].length;
    let braceDepth = 0;
    let inStr = null;
    while (i < source.length) {
      const ch = source[i];
      if (inStr) {
        if (ch === '\\') {
          i += 2;
          continue;
        }
        if (ch === inStr) inStr = null;
      } else if (ch === '"' || ch === "'" || ch === '`') {
        inStr = ch;
      } else if (ch === '{') {
        braceDepth++;
      } else if (ch === '}') {
        braceDepth = Math.max(0, braceDepth - 1);
      } else if (ch === '>' && braceDepth === 0) {
        i++;
        break;
      }
      i++;
    }
    out.push({ tag, index: start, snippet: source.slice(start, i) });
  }
  return out;
}

// 13b. Form control border contrast guard (WCAG 2.2 SC 1.4.11):
//      Fail if any form control uses low-contrast border utility overrides instead of
//      `border-border-default` (`--is-input-border`) via `FormInput` / `FormTextarea` / `CustomSelect` / `CompactSelectMenu`.
let t3FormBorderControls = 0;
let t3FormBorderFailures = 0;
{
  const FORM_CONTROL_TAGS = [
    'input',
    'textarea',
    'select',
    'FormInput',
    'FormTextarea',
    'CustomSelect',
    'CompactSelectMenu',
    'button',
  ];
  const FORM_PRIMITIVE_FILES = new Set([
    'src/components/FormInput.tsx',
    'src/components/FormTextarea.tsx',
  ]);
  const LOW_CONTRAST_FORM_BORDERS =
    /\b(?:dark:border-dark-surface-muted|border-border-subtle|border-border-structural)\b/g;
  const COMBOBOX_ROLE_RE = /\brole\s*=\s*(?:["']combobox["']|\{\s*["']combobox["']\s*\})/;

  for (const file of tsxFiles) {
    const source = fs.readFileSync(file, 'utf8');
    const r = rel(file);

    if (FORM_PRIMITIVE_FILES.has(r)) {
      let pm;
      LOW_CONTRAST_FORM_BORDERS.lastIndex = 0;
      while ((pm = LOW_CONTRAST_FORM_BORDERS.exec(source)) !== null) {
        t3FormBorderFailures++;
        failures.push(
          `[T3/form-border-contrast] ${r}:${lineNumberAt(source, pm.index)} (shared form primitive uses low-contrast border class "${pm[0]}"; use border-border-default)`
        );
      }
    }

    for (const item of extractJsxOpeningTags(source, FORM_CONTROL_TAGS)) {
      if (item.tag === 'button' && !COMBOBOX_ROLE_RE.test(item.snippet)) continue;
      t3FormBorderControls++;
      let bm;
      LOW_CONTRAST_FORM_BORDERS.lastIndex = 0;
      while ((bm = LOW_CONTRAST_FORM_BORDERS.exec(item.snippet)) !== null) {
        t3FormBorderFailures++;
        failures.push(
          `[T3/form-border-contrast] ${r}:${lineNumberAt(source, item.index + bm.index)} (<${item.tag}> uses low-contrast border class "${bm[0]}"; use border-border-default via FormInput/FormTextarea/CustomSelect/CompactSelectMenu)`
        );
      }
    }
  }
}

// 14. Deterministic ARIA contract guard (WCAG 2.2 SC 4.1.2 / SC 4.1.3):
//     - `aria-selected` on `<tr>` requires an enclosing `<table role="grid">` or `role="treegrid"`.
//     - `StatusBadge.tsx` must not set unconditional `role="status"`.
//     - `role="tabpanel"` elements must declare `aria-labelledby` matching a `role="tab"` control.
let ariaContractChecked = 0;
let ariaContractFailures = 0;
{
  const GRID_ROLE_RE = /\brole\s*=\s*(?:["'](?:grid|treegrid)["']|\{\s*["'](?:grid|treegrid)["']\s*\})/;
  const TAB_ROLE_RE = /\brole\s*=\s*(?:["']tab["']|\{\s*["']tab["']\s*\})/;
  const TABPANEL_ROLE_RE = /\brole\s*=\s*(?:["']tabpanel["']|\{\s*["']tabpanel["']\s*\})/;
  const UNCONDITIONAL_STATUS_ROLE_RE = /\brole\s*=\s*(?:["']status["']|\{\s*["']status["']\s*\})/g;

  function extractAttrStaticLiterals(snippet, attrName) {
    const directRe = new RegExp(`\\b${attrName}\\s*=\\s*(["'])([^"']*)\\1`);
    const directMatch = directRe.exec(snippet);
    if (directMatch) {
      return { present: true, literals: directMatch[2].trim().split(/\s+/).filter(Boolean) };
    }
    const exprRe = new RegExp(`\\b${attrName}\\s*=\\s*\\{`);
    const exprMatch = exprRe.exec(snippet);
    if (!exprMatch) return { present: false, literals: [] };
    let i = exprMatch.index + exprMatch[0].length;
    let depth = 1;
    let inStr = null;
    while (i < snippet.length && depth > 0) {
      const ch = snippet[i];
      if (inStr) {
        if (ch === '\\') {
          i += 2;
          continue;
        }
        if (ch === inStr) inStr = null;
      } else if (ch === '"' || ch === "'" || ch === '`') {
        inStr = ch;
      } else if (ch === '{') {
        depth++;
      } else if (ch === '}') {
        depth--;
      }
      i++;
    }
    const exprBody = snippet.slice(exprMatch.index + exprMatch[0].length, i - 1);
    const literals = [];
    const litRe = /(["'])([^"'\\]+)\1/g;
    let lm;
    while ((lm = litRe.exec(exprBody)) !== null) {
      // Ignore comparison operands like `kind === 'document'`
      const before = exprBody.slice(0, lm.index).trimEnd();
      if (/(?:===|!==|==|!=)$/.test(before)) continue;
      for (const token of lm[2].trim().split(/\s+/)) {
        if (token) literals.push(token);
      }
    }
    return { present: true, literals };
  }

  const tsxEntries = tsxFiles.map((file) => {
    const source = fs.readFileSync(file, 'utf8');
    const codeText = maskCommentsPreserveLines(source);
    return { r: rel(file), codeText, tags: extractJsxOpeningTags(codeText, null) };
  });

  // Pass 1: collect all static IDs owned by `role="tab"` controls (including `<Tab>` primitive usages).
  const knownTabControlIds = new Set();
  for (const { tags } of tsxEntries) {
    for (const item of tags) {
      if (item.tag === 'Tab' || TAB_ROLE_RE.test(item.snippet)) {
        const { literals } = extractAttrStaticLiterals(item.snippet, 'id');
        for (const id of literals) knownTabControlIds.add(id);
      }
    }
  }

  // Pass 2: validate table/tr aria-selected, StatusBadge role="status", and tabpanel aria-labelledby.
  for (const { r, codeText, tags } of tsxEntries) {
    // 14a. `aria-selected` on `<tr>` inside tables without `role="grid"` / `role="treegrid"`.
    const tableEvents = [];
    for (const item of tags) {
      if (item.tag === 'table') {
        tableEvents.push({ type: 'open', index: item.index, isGrid: GRID_ROLE_RE.test(item.snippet) });
      }
    }
    const closeTableRe = /<\/table\s*>/g;
    let cm;
    while ((cm = closeTableRe.exec(codeText)) !== null) {
      tableEvents.push({ type: 'close', index: cm.index });
    }
    tableEvents.sort((a, b) => a.index - b.index);

    const trTags = tags.filter((t) => t.tag === 'tr' && /\baria-selected\s*=/.test(t.snippet));
    for (const tr of trTags) {
      ariaContractChecked++;
      const stack = [];
      for (const ev of tableEvents) {
        if (ev.index > tr.index) break;
        if (ev.type === 'open') stack.push(ev.isGrid);
        else if (stack.length > 0) stack.pop();
      }
      const enclosingTableIsGrid = stack.length > 0 ? stack[stack.length - 1] : false;
      if (!enclosingTableIsGrid) {
        ariaContractFailures++;
        failures.push(
          `[aria-contract] ${r}:${lineNumberAt(codeText, tr.index)} (<tr> sets aria-selected inside a <table> without role="grid" or role="treegrid"; SC 4.1.2)`
        );
      }
    }

    // 14b. Unconditional `role="status"` in StatusBadge.tsx.
    if (r === 'src/components/StatusBadge.tsx') {
      ariaContractChecked++;
      UNCONDITIONAL_STATUS_ROLE_RE.lastIndex = 0;
      let sm;
      while ((sm = UNCONDITIONAL_STATUS_ROLE_RE.exec(codeText)) !== null) {
        ariaContractFailures++;
        failures.push(
          `[aria-contract] ${r}:${lineNumberAt(codeText, sm.index)} (unconditional role="status" in StatusBadge; gate behind opt-in live prop per ARIA22 / SC 4.1.3)`
        );
      }
    }

    // 14c. `role="tabpanel"` elements must match a `role="tab"` control via `aria-labelledby`.
    if (r !== 'src/components/Tabs.tsx') {
      for (const item of tags) {
        if (!TABPANEL_ROLE_RE.test(item.snippet)) continue;
        ariaContractChecked++;
        const { present, literals } = extractAttrStaticLiterals(item.snippet, 'aria-labelledby');
        if (!present) {
          ariaContractFailures++;
          failures.push(
            `[aria-contract] ${r}:${lineNumberAt(codeText, item.index)} (role="tabpanel" is missing aria-labelledby matching a role="tab" control; SC 4.1.2)`
          );
          continue;
        }
        for (const refId of literals) {
          if (!knownTabControlIds.has(refId)) {
            ariaContractFailures++;
            failures.push(
              `[aria-contract] ${r}:${lineNumberAt(codeText, item.index)} (role="tabpanel" aria-labelledby="${refId}" does not match any role="tab" control; SC 4.1.2)`
            );
          }
        }
      }
    }
  }
}

// 12. Optional gzipped JS budgets (#47): initial entry in total, each lazy chunk on its own
let checkedChunks = 0;
let entryGzipBytes = 0;
let precacheBrotliBytes = 0;
let precacheUrlCount = 0;
let distWoff2Count = 0;
let distTtfCount = 0;
if (CHECK_DIST) {
  const distDir = path.join(ROOT, 'dist');
  const assetsDir = path.join(distDir, 'assets');
  let initialEntryJs = new Set();
  if (!fs.existsSync(assetsDir)) {
    failures.push('[dist-chunks] dist/assets not found — run `npm run build` before `--check-dist`');
  } else {
    const indexHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
    initialEntryJs = new Set(
      [...indexHtml.matchAll(/(?:src|href)="\/assets\/([^"]+\.js)"/g)].map((m) => m[1])
    );
    if (initialEntryJs.size === 0) failures.push('[dist-chunks] no entry script found in dist/index.html');
    const kb = (n) => `${(n / 1024).toFixed(1)} kB`;
    for (const entry of fs.readdirSync(assetsDir)) {
      if (!entry.endsWith('.js')) continue;
      checkedChunks++;
      const gz = gzipSync(fs.readFileSync(path.join(assetsDir, entry))).length;
      if (initialEntryJs.has(entry)) {
        entryGzipBytes += gz;
      } else if (gz > LAZY_CHUNK_GZIP_LIMIT_BYTES) {
        failures.push(
          `[dist-chunks] lazy chunk dist/assets/${entry} is ${kb(gz)} gzipped (limit: ${kb(LAZY_CHUNK_GZIP_LIMIT_BYTES)})`
        );
      }
    }
    if (entryGzipBytes > ENTRY_GZIP_LIMIT_BYTES) {
      failures.push(
        `[dist-chunks] initial entry JS is ${kb(entryGzipBytes)} gzipped (limit: ${kb(ENTRY_GZIP_LIMIT_BYTES)})`
      );
    }
  }

  // 12b. Font packaging & Service Worker split-cache regression gates
  const distFontsDir = path.join(distDir, 'fonts');
  if (!fs.existsSync(distFontsDir)) {
    failures.push('[dist-fonts] dist/fonts directory is missing');
  } else {
    const fontEntries = fs.readdirSync(distFontsDir);
    const ttfFiles = fontEntries.filter((f) => f.toLowerCase().endsWith('.ttf'));
    const woff2Files = fontEntries.filter((f) => f.toLowerCase().endsWith('.woff2'));
    distTtfCount = ttfFiles.length;
    distWoff2Count = woff2Files.length;
    if (ttfFiles.length > 0) {
      failures.push(`[dist-fonts] found uncompressed .ttf file(s) in dist/fonts/: ${ttfFiles.join(', ')}`);
    }
    if (woff2Files.length < 13) {
      failures.push(`[dist-fonts] expected 13 .woff2 files in dist/fonts/, found ${woff2Files.length}`);
    }
    if (!fontEntries.includes('OFL.txt')) {
      failures.push('[dist-fonts] dist/fonts/OFL.txt license file is missing (B03 §5.1.3)');
    }
  }

  const swPath = path.join(distDir, 'sw.js');
  if (!fs.existsSync(swPath)) {
    failures.push('[dist-sw] dist/sw.js is missing');
  } else {
    const swSource = fs.readFileSync(swPath, 'utf8');
    for (const prefix of ['pageworks-app-', 'pageworks-fonts-', 'pageworks-runtime-']) {
      if (!swSource.includes(prefix)) {
        failures.push(`[dist-sw] dist/sw.js missing split cache prefix "${prefix}"`);
      }
    }
    const precacheMatch = swSource.match(/const\s+PRECACHE_URLS\s*=\s*(\[[\s\S]*?\]);/);
    if (!precacheMatch) {
      failures.push('[dist-sw] unable to parse PRECACHE_URLS from dist/sw.js');
    } else {
      try {
        const precacheUrls = JSON.parse(precacheMatch[1]);
        precacheUrlCount = precacheUrls.length;
        const seenFiles = new Set();
        for (const urlPath of precacheUrls) {
          if (urlPath.startsWith('/fonts/')) {
            failures.push(`[dist-sw] font asset must not be in PRECACHE_URLS: ${urlPath}`);
          }
          if (urlPath.startsWith('/assets/') && urlPath.endsWith('.js')) {
            const filename = urlPath.slice('/assets/'.length);
            if (!initialEntryJs.has(filename)) {
              failures.push(`[dist-sw] lazy JS chunk must not be in PRECACHE_URLS: ${urlPath}`);
            }
          }
          const diskPath = urlPath === '/' ? path.join(distDir, 'index.html') : path.join(distDir, urlPath.slice(1));
          if (!fs.existsSync(diskPath)) {
            failures.push(`[dist-sw] precached URL missing on disk: ${urlPath}`);
            continue;
          }
          if (seenFiles.has(diskPath)) continue;
          seenFiles.add(diskPath);
          const br = brotliCompressSync(fs.readFileSync(diskPath), {
            params: { [zlibConstants.BROTLI_PARAM_QUALITY]: 4 },
          });
          precacheBrotliBytes += br.length;
        }
        if (precacheBrotliBytes > PRECACHE_BROTLI_LIMIT_BYTES) {
          failures.push(
            `[dist-sw] PRECACHE_URLS Brotli wire size is ${(precacheBrotliBytes / 1024).toFixed(1)} kB (limit: ${(PRECACHE_BROTLI_LIMIT_BYTES / 1024).toFixed(1)} kB)`
          );
        }
      } catch (err) {
        failures.push(`[dist-sw] invalid PRECACHE_URLS JSON: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  // 11b. Build Manifest validation (H01 §5.5.1, G02 §5.3.1)
  const buildInfoPath = path.join(distDir, 'build-info.json');
  if (!fs.existsSync(buildInfoPath)) {
    failures.push('[build-manifest] dist/build-info.json is missing');
  } else {
    try {
      const info = JSON.parse(fs.readFileSync(buildInfoPath, 'utf8'));
      if (typeof info.sha !== 'string' || !info.sha.trim() || info.sha === 'unknown') {
        failures.push('[build-manifest] dist/build-info.json must contain a non-empty commit sha');
      }
      if (typeof info.branch !== 'string' || !info.branch.trim() || info.branch === 'unknown') {
        failures.push('[build-manifest] dist/build-info.json must contain a non-empty branch');
      }
      if (typeof info.builtAt !== 'string' || Number.isNaN(Date.parse(info.builtAt))) {
        failures.push('[build-manifest] dist/build-info.json must contain a valid ISO-8601 builtAt');
      }
    } catch (err) {
      failures.push(`[build-manifest] invalid dist/build-info.json: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}

console.log('Standards Pageworks Static Checks');
console.log('---------------------------------');
console.log(`TSX files scanned        : ${tsxFiles.length}`);
console.log(`Disallowed inline <svg>  : ${forbiddenSvgCount}`);
console.log(`Disallowed icon imports  : ${forbiddenIconImportCount}`);
console.log(`Disallowed window dialogs: ${forbiddenDialogCount}`);
console.log(`Static lazy-module errors: ${forbiddenStaticImportCount}`);
console.log(`Metadata, shims & skills : checked (${repoSkillCount} repo skill(s))`);
console.log(`Doc references & CSS     : ${docParityIssues === 0 ? 'OK' : `${docParityIssues} issue(s)`}`);
console.log(`Retired UI nomenclature  : ${retiredNomenclatureCount}`);
console.log(`T1 spacing tokens        : ${t1SpacingErrors === 0 ? `OK (${DEFINED_SPACE_TOKENS.size} tokens)` : `${t1SpacingErrors} error(s)`}`);
console.log(`T2 off-4px grid ratchet  : ${t2OffGridTotal} (baseline ${t2Baseline?.total ?? '?'})`);
console.log(`T3 theme contrast pairs  : ${t3CheckedPairs} checked (${t3Failures === 0 ? 'OK' : `${t3Failures} regression(s)`})`);
console.log(`T3 form control borders  : ${t3FormBorderControls} control(s) checked (${t3FormBorderFailures === 0 ? 'OK' : `${t3FormBorderFailures} violation(s)`})`);
console.log(`ARIA role contracts      : ${ariaContractChecked} check(s) (${ariaContractFailures === 0 ? 'OK' : `${ariaContractFailures} violation(s)`})`);
console.log(`T6 nomenclature ratchet  : ${t6NomenclatureTotal} (baseline ${t6Baseline?.total ?? '?'})`);
if (CHECK_DIST) {
  console.log(`Dist JS (gzipped)        : entry ${(entryGzipBytes / 1024).toFixed(1)} kB; ${checkedChunks} chunk(s) checked`);
  console.log(`Dist SW precache (br-q4) : ${(precacheBrotliBytes / 1024).toFixed(1)} kB (${precacheUrlCount} URLs; ${distWoff2Count} WOFF2, ${distTtfCount} TTF)`);
}

if (failures.length > 0) {
  console.error('\nFAILURES:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log('\nPASS: all static checks passed.');
