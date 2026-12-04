#!/usr/bin/env node
/**
 * Deterministic static quality gate for Standards Pageworks (AGENTS.md §3, §5).
 *
 * Checks:
 *   1. Zero duplicate JSX `className` attributes in `src/**\/*.tsx`
 *   2. 100% `focus-visible:outline` coverage on `<button>` elements in `src/**\/*.tsx`, solid (no `/NN` alpha, D04 §5.2.4)
 *   3. No inline `<svg>` outside `src/components/Icons.tsx` and `src/components/WorkspaceLaunchpadArt.tsx`
 *   4. No forbidden icon-pack imports (e.g. `lucide-react`, `@heroicons/react`, `react-icons`)
 *   5. No `window.alert` or `window.confirm` calls in `src/` (`window.open` allowed since docs/adr/0012)
 *   6. Lazy-loading invariants: no static imports/re-exports of `pdfFinish`, `workspaceImport`, `DocumentEditor`, or `PresentationEditor`
 *   7. `vite.config.ts` preserves `copy-unbundled-src-assets` and `DISABLE_HMR`
 *   8. `metadata.json` hygiene, pinned bun version (`packageManager` + `setup-bun`), agent instruction shims (`@AGENTS.md`), repo-local skills, and `.claude/skills` mirroring `.agents/skills`
 *   9. Documentation truthfulness: AGENTS.md <= 150 lines, quoted repo paths and relative links exist,
 *      `§N` references resolve, ADR index complete; invalid Tailwind utility guard
 *  10. (Optional `--check-dist`) No JS chunk in `dist/assets/` exceeds 500 kB
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { diffSkillTrees } from './sync-skills.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const SRC_DIR = path.join(ROOT, 'src');
const CHECK_DIST = process.argv.includes('--check-dist');
const CHUNK_LIMIT_BYTES = 500 * 1024;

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

/**
 * Extract balanced opening JSX tags (e.g. `<button ...>` or any `<Tag ...>`)
 * while respecting strings (`'...'`, `"..."`, `` `...` ``) and nested `{...}` expressions.
 */
function findJsxOpeningTags(source, tagPattern) {
  const results = [];
  const regex = new RegExp(`<(${tagPattern})(?=[\\s>/])`, 'g');
  let match;
  while ((match = regex.exec(source)) !== null) {
    const start = match.index;
    const tagName = match[1];
    let i = start + match[0].length;
    let braceDepth = 0;
    let quote = null;
    while (i < source.length) {
      const ch = source[i];
      if (quote) {
        if (ch === '\\') {
          i += 2;
          continue;
        }
        if (ch === quote) quote = null;
      } else {
        if (ch === '"' || ch === "'" || ch === '`') {
          quote = ch;
        } else if (ch === '{') {
          braceDepth++;
        } else if (ch === '}') {
          braceDepth = Math.max(0, braceDepth - 1);
        } else if (ch === '>' && braceDepth === 0) {
          results.push({
            tagName,
            start,
            line: lineNumberAt(source, start),
            text: source.slice(start, i + 1),
          });
          break;
        }
      }
      i++;
    }
  }
  return results;
}

/**
 * Count top-level `className=` attributes on a single JSX opening tag
 * (ignoring nested JSX inside `{...}` expressions).
 */
function countTopLevelClassNameAttrs(tagText) {
  let braceDepth = 0;
  let quote = null;
  let count = 0;
  for (let i = 0; i < tagText.length; i++) {
    const ch = tagText[i];
    if (quote) {
      if (ch === '\\') {
        i++;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      continue;
    }
    if (ch === '{') {
      braceDepth++;
      continue;
    }
    if (ch === '}') {
      braceDepth = Math.max(0, braceDepth - 1);
      continue;
    }
    if (
      braceDepth === 0 &&
      tagText.startsWith('className=', i) &&
      (i === 0 || /\s/.test(tagText[i - 1]))
    ) {
      count++;
      i += 'className='.length - 1;
    }
  }
  return count;
}

const failures = [];
const tsxFiles = walkFiles(SRC_DIR, ['.tsx']);
const allSrcFiles = walkFiles(SRC_DIR, ['.ts', '.tsx']);

let buttonCount = 0;
let duplicateClassNameCount = 0;
let missingFocusOutlineCount = 0;
let forbiddenSvgCount = 0;
let forbiddenIconImportCount = 0;
let forbiddenDialogCount = 0;
let forbiddenStaticImportCount = 0;

for (const file of tsxFiles) {
  const source = fs.readFileSync(file, 'utf8');
  const r = rel(file);

  // 1. Duplicate JSX className on any opening tag
  for (const tag of findJsxOpeningTags(source, '[A-Za-z][A-Za-z0-9._-]*')) {
    const attrCount = countTopLevelClassNameAttrs(tag.text);
    if (attrCount > 1) {
      duplicateClassNameCount++;
      failures.push(`[duplicate-className] ${r}:${tag.line} (<${tag.tagName}> has ${attrCount} className attributes)`);
    }
  }

  // Collect local string constants that already include `focus-visible:outline` (e.g. FOCUS_RING)
  const focusRingConsts = new Set();
  const constRegex = /\bconst\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*=\s*(['"`])([\s\S]*?)\2/g;
  let cm;
  while ((cm = constRegex.exec(source)) !== null) {
    if (cm[3].includes('focus-visible:outline')) {
      focusRingConsts.add(cm[1]);
    }
  }

  const indexCss = fs.readFileSync(path.join(SRC_DIR, 'index.css'), 'utf8');
  const hasLaunchpadFocusRule = indexCss.includes('.pw-lp :focus-visible');

  // 2. 100% focus-visible:outline coverage on <button>
  for (const btn of findJsxOpeningTags(source, 'button')) {
    buttonCount++;
    const hasInlineOutline = btn.text.includes('focus-visible:outline');
    const hasConstOutline = [...focusRingConsts].some((name) =>
      new RegExp(`\\b${name}\\b`).test(btn.text)
    );
    const hasLaunchpadOutline =
      hasLaunchpadFocusRule &&
      r === 'src/components/WorkspaceLaunchpadHeader.tsx' &&
      /\bpw-lp-(?:btn|logo)\b/.test(btn.text);
    if (!hasInlineOutline && !hasConstOutline && !hasLaunchpadOutline) {
      missingFocusOutlineCount++;
      failures.push(`[focus-visible] ${r}:${btn.line} (<button> missing focus-visible:outline)`);
    }
  }

  // 2b. D04 §5.2.4: focus rings are solid Brand Blue, never translucent (`/50`, `/55`)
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
} catch (err) {
  failures.push(`[bun-pin] invalid package.json: ${err instanceof Error ? err.message : String(err)}`);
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

// 9. Multi-platform agent instruction shims & repo-local skills
for (const requiredFile of ['AGENTS.md', 'CLAUDE.md', 'GEMINI.md']) {
  const full = path.join(ROOT, requiredFile);
  if (!fs.existsSync(full)) {
    failures.push(`[agent-shims] missing required instruction file: ${requiredFile}`);
  } else if (requiredFile !== 'AGENTS.md') {
    const content = fs.readFileSync(full, 'utf8');
    if (!content.includes('@AGENTS.md')) {
      failures.push(`[agent-shims] ${requiredFile} must reference @AGENTS.md as single source of truth`);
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

  // 10a. AGENTS.md is loaded into every agent session: keep it small.
  const AGENTS_MAX_LINES = 150;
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
    for (const file of walkFiles(path.join(ROOT, '.agents', 'skills'), ['.md'])) livingDocs.push(rel(file));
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

  // 10c. Cross-doc section references (`DESIGN.md` §N / `ARCHITECTURE.md` §N) must exist.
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

// 11. Optional dist chunk budget (< 500 kB)
let checkedChunks = 0;
if (CHECK_DIST) {
  const assetsDir = path.join(ROOT, 'dist', 'assets');
  if (!fs.existsSync(assetsDir)) {
    failures.push('[dist-chunks] dist/assets not found — run `npm run build` before `--check-dist`');
  } else {
    for (const entry of fs.readdirSync(assetsDir)) {
      if (!entry.endsWith('.js')) continue;
      checkedChunks++;
      const size = fs.statSync(path.join(assetsDir, entry)).size;
      if (size > CHUNK_LIMIT_BYTES) {
        failures.push(
          `[dist-chunks] dist/assets/${entry} is ${(size / 1024).toFixed(1)} kB (limit: 500.0 kB)`
        );
      }
    }
  }
}

console.log('Standards Pageworks Static Checks');
console.log('---------------------------------');
console.log(`TSX files scanned        : ${tsxFiles.length}`);
console.log(`Buttons checked          : ${buttonCount} (missing focus-visible:outline: ${missingFocusOutlineCount})`);
console.log(`Duplicate JSX className  : ${duplicateClassNameCount}`);
console.log(`Disallowed inline <svg>  : ${forbiddenSvgCount}`);
console.log(`Disallowed icon imports  : ${forbiddenIconImportCount}`);
console.log(`Disallowed window dialogs: ${forbiddenDialogCount}`);
console.log(`Static lazy-module errors: ${forbiddenStaticImportCount}`);
console.log(`Metadata, shims & skills : checked (${repoSkillCount} repo skill(s))`);
console.log(`Doc references & CSS     : ${docParityIssues === 0 ? 'OK' : `${docParityIssues} issue(s)`}`);
if (CHECK_DIST) {
  console.log(`Dist JS chunks (< 500 kB): ${checkedChunks} checked`);
}

if (failures.length > 0) {
  console.error('\nFAILURES:');
  for (const f of failures) console.error(`  - ${f}`);
  process.exit(1);
}

console.log('\nPASS: all static checks passed.');
