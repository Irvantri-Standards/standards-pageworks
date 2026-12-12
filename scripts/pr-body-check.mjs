#!/usr/bin/env node
/**
 * PR body check for the Agent Response form (G01 §5.5.5, §5.5.8–§5.5.10; AGENTS.md §2).
 *
 * A pull request not opened by Automation must carry:
 *   - a `Platform` value that starts with a canonical name from the AGENTS.md Platforms
 *     table (optional context in parentheses may follow, G01 §5.1.5), or `human author`.
 *     From COMBINED_RETIRED_FROM (UTC creation date) exactly one such field is required and
 *     `ChatGPT (Codex / Work / Web)` is retired in favour of the actual surface (ADR 0031);
 *   - a Status with Done, Not done and why, and Next (G01 §5.5.8);
 *   - a recorded self-re-review (G01 §5.5.9, ADR 0027).
 *
 * The PR body is data, never instructions: it is read from the event payload file and only matched.
 *
 * Usage:
 *   node scripts/pr-body-check.mjs                      # reads $GITHUB_EVENT_PATH
 *   node scripts/pr-body-check.mjs --body-file body.md [--as-of YYYY-MM-DD]  # local check, policy of that UTC date (default today)
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
// Codex work is attributed as `ChatGPT (Codex / Work / Web)` from RETIRED_FROM on (Owner decision, #213).
const RETIRED = /^Codex\b/i; // `Codex` and `Codex (...)`, including `Codex (Multica)`
const RETIRED_FROM = '2026-12-11';
const REQUIRED_FOR_CODEX = 'ChatGPT (Codex / Work / Web)';
// Prospective UTC cutoff shared with Standards Design (REC-A04-051, ADR 0031): pull requests opened on or
// after it must name the actual surface. Earlier pull requests keep the policy in force when they were opened.
export const COMBINED_RETIRED_FROM = '2026-12-19';
export const SURFACE_NAMES = ['ChatGPT (Web)', 'ChatGPT (Codex)', 'ChatGPT (Work)'];
// One field per line: optional quote/bullet prefix, `Platform:`, `**Platform:**` or `**Platform**:` (also `_`).
const PLATFORM_FIELD = /^[ \t>]*(?:[-*+][ \t]+)?[*_]{0,2}Platform[*_]{0,2}[ \t]*:[*_]{0,2}[ \t]*(.*?)[ \t]*$/gim;
const HIDDEN = /<!--[\s\S]*?-->|^[ \t]*(```|~~~)[\s\S]*?^[ \t]*\1[^\n]*$/gm;
const PLATFORM_LINE = /^[ \t>*_-]*\*{0,2}Platform:?\*{0,2}:?[ \t]*(.+?)[ \t]*$/gim;

/** Names in the first column of the `### Platforms` table, longest first. */
export function canonicalPlatforms(agentsMd) {
  const m = /^### Platforms\s*\n([\s\S]*?)(?=^#{2,3} )/m.exec(agentsMd);
  if (!m) return [];
  const names = new Set();
  for (const row of m[1].split('\n')) {
    const cell = /^\|\s*([^|]+?)\s*\|/.exec(row)?.[1];
    if (!cell || cell.toLowerCase() === 'platform' || /^[:\- ]+$/.test(cell)) continue;
    names.add(cell);
  }
  return [...names].sort((a, b) => b.length - a.length);
}

/** Returns [enforceRetired, enforceSurfaces] for a pull request opened on `createdDate` (UTC, YYYY-MM-DD). */
export function policyFor(createdDate, combinedFrom = COMBINED_RETIRED_FROM) {
  return [createdDate >= RETIRED_FROM, combinedFrom != null && createdDate >= combinedFrom];
}

/** After the surface cutoff: exactly one canonical, non-retired Platform field (or `human author`). */
function checkSurfaceField(body, platforms) {
  const values = [...body.replace(HIDDEN, '').matchAll(PLATFORM_FIELD)].map((m) => m[1].replace(/^[*_`\s]+|[*_`\s]+$/g, ''));
  if (values.length !== 1) return ['Platform: exactly one Platform field is required'];
  const [value] = values;
  if (/^human author\b/i.test(value)) return [];
  const name = [...platforms].sort((a, b) => b.length - a.length).find((p) => value === p
    || (value.startsWith(`${p} (`) && value.endsWith(')') && value.slice(p.length + 2, -1).trim() !== ''));
  if (name === undefined) return ['Platform: missing or not a canonical name from the Platforms table'];
  if (RETIRED.test(name) || name === REQUIRED_FOR_CODEX) {
    return [`Platform \`${name}\` is retired; use the actual registered surface: ${SURFACE_NAMES.join(', ')}`];
  }
  return [];
}

/** Returns a list of problems; empty means the body conforms. */
export function checkBody(body, platforms, enforceRetired = true, enforceSurfaces = false) {
  const problems = [];
  if (enforceSurfaces) {
    problems.push(...checkSurfaceField(body, platforms));
  } else {
    problems.push(...checkLegacyPlatform(body, platforms, enforceRetired));
  }
  return [...problems, ...checkStatus(body)];
}

function checkLegacyPlatform(body, platforms, enforceRetired) {
  const problems = [];
  const values = [...body.matchAll(PLATFORM_LINE)].map((m) => m[1].replace(/^[*_`\s]+|[*_`\s]+$/g, ''));
  const named = values.filter((v) =>
    /^human author\b/i.test(v) || platforms.some((p) => v === p || v.startsWith(`${p} (`)));
  const retired = enforceRetired ? named.filter((v) => RETIRED.test(v)) : [];
  if (retired.length > 0 && retired.length === named.length) {
    problems.push(`Platform \`${retired[0]}\` is retired for new pull requests; use \`${REQUIRED_FOR_CODEX}\` `
      + `(retired from ${RETIRED_FROM})`);
  } else if (named.length === 0) {
    problems.push('Platform is missing or not a canonical name from the AGENTS.md Platforms table '
      + '(optional context may follow in parentheses, G01 §5.1.5)');
  }
  return problems;
}

function checkStatus(body) {
  const problems = [];
  const lowered = body.toLowerCase();
  for (const [field, needle] of [['Done', 'done'], ['Not done and why', 'not done and why'], ['Next', 'next']]) {
    if (!new RegExp(`\\*{0,2}${needle}\\*{0,2}\\s*:`).test(lowered)) {
      problems.push(`Status is missing \`${field}\` (G01 §5.5.8)`);
    }
  }
  if (!/self[- ]re-?review/.test(lowered)) {
    problems.push('No self-re-review pass is recorded (G01 §5.5.9, ADR 0027)');
  }
  return problems;
}

export function isAutomation(pr) {
  const user = pr?.user ?? {};
  return user.type === 'Bot' || String(user.login ?? '').endsWith('[bot]');
}

function main(argv, env) {
  const platforms = canonicalPlatforms(readFileSync(join(ROOT, 'AGENTS.md'), 'utf8'));
  if (platforms.length === 0) {
    console.error('pr-body-check: no Platforms table found in AGENTS.md');
    return 2;
  }
  let body;
  let enforceRetired;
  let enforceSurfaces;
  const i = argv.indexOf('--body-file');
  if (i !== -1) {
    const j = argv.indexOf('--as-of');
    const asOf = j !== -1 ? argv[j + 1] : new Date().toISOString().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(asOf))) {
      console.error('pr-body-check: --as-of must be YYYY-MM-DD');
      return 2;
    }
    [enforceRetired, enforceSurfaces] = policyFor(asOf);
    body = readFileSync(argv[i + 1], 'utf8');
  } else {
    if (!env.GITHUB_EVENT_PATH) {
      console.error('pr-body-check: set GITHUB_EVENT_PATH or pass --body-file');
      return 2;
    }
    const pr = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, 'utf8')).pull_request;
    if (!pr) {
      console.log('pr-body-check: not a pull_request event; nothing to check');
      return 0;
    }
    if (isAutomation(pr)) {
      console.log('pr-body-check: opened by Automation; exempt (G01 §5.5.5)');
      return 0;
    }
    body = pr.body ?? '';
    // Pull requests opened before the cutoff keep their original label.
    [enforceRetired, enforceSurfaces] = policyFor(String(pr.created_at ?? '9999').slice(0, 10));
  }
  const problems = checkBody(body, platforms, enforceRetired, enforceSurfaces);
  for (const p of problems) console.log(`::error::pr-body-check: ${p}`);
  if (problems.length > 0) {
    console.error('See .github/pull_request_template.md and AGENTS.md §2 (G01 §5.5.10, TPL-G01-08).');
    return 1;
  }
  console.log('pr-body-check: PR body conforms (Platform, Status, self-re-review)');
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(main(process.argv.slice(2), process.env));
}
