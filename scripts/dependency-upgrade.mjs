#!/usr/bin/env node
/**
 * Controlled single-package dependency upgrade helper (issue #244, prototype).
 *
 *   node scripts/dependency-upgrade.mjs validate  --package <name> --version <x.y.z> [--package-json package.json]
 *   node scripts/dependency-upgrade.mjs set       --package <name> --version <x.y.z> [--package-json package.json]
 *   node scripts/dependency-upgrade.mjs check-patch --patch FILE --package <name> --version <x.y.z>
 *   node scripts/dependency-upgrade.mjs provenance --patch FILE --package <name> --version <x.y.z>
 *
 * The inputs are text from a workflow dispatch, so they are validated here and never reach a shell.
 * Only an existing dependency of package.json can be upgraded, to one exact registry version; the
 * original range prefix (`^`, `~` or none) is kept. The generated patch may touch package.json and
 * bun.lock only, and in package.json only that package's line. Nothing here installs or runs
 * dependency code; the workflow does that in a job with no write credentials.
 */
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const NAME_RE = /^(@[a-z0-9~-][a-z0-9._~-]*\/)?[a-z0-9~-][a-z0-9._~-]*$/;
const VERSION_RE = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z]+(\.[0-9A-Za-z]+)*)?$/;
const ALLOWED_FILES = ['package.json', 'bun.lock'];
const MAX_PATCH_BYTES = 2_000_000;
const SECTIONS = ['dependencies', 'devDependencies'];

export function validateInput(pkg, version) {
  const f = [];
  if (typeof pkg !== 'string' || pkg.length === 0 || pkg.length > 214 || !NAME_RE.test(pkg)) f.push('package must be a plain npm package name');
  if (typeof version !== 'string' || !VERSION_RE.test(version)) f.push('version must be one exact semver (no range, tag, URL, path or build metadata)');
  return f;
}

export function findSpecifier(pkgJson, pkg) {
  for (const s of SECTIONS) if (pkgJson[s] && Object.hasOwn(pkgJson[s], pkg)) return { section: s, spec: pkgJson[s][pkg] };
  return null;
}

export function branchName(pkg, version) {
  return `deps/${pkg.replace(/^@/, '').replace(/\//g, '-')}-${version}`;
}

/** Rewrite one specifier in package.json text, keeping its range prefix and every other byte. */
export function setSpecifier(text, pkg, version) {
  const f = validateInput(pkg, version);
  if (f.length) throw new Error(f.join('; '));
  const found = findSpecifier(JSON.parse(text), pkg);
  if (!found) throw new Error(`${pkg} is not an existing dependency; adding packages is out of scope`);
  if (!/^[\^~]?\d/.test(found.spec)) throw new Error(`existing specifier ${JSON.stringify(found.spec)} is not a plain version range`);
  const prefix = found.spec.match(/^[\^~]?/)[0];
  const line = `"${pkg}": "${found.spec}"`;
  if (text.split(line).length !== 2) throw new Error('could not find exactly one matching line in package.json');
  return text.replace(line, `"${pkg}": "${prefix}${version}"`);
}

/** Validate a unified diff produced by the upgrade job. */
export function checkPatch(patch, pkg, version) {
  const f = validateInput(pkg, version);
  if (Buffer.byteLength(patch) > MAX_PATCH_BYTES) f.push('patch is larger than the 2 MB limit');
  if (patch.trim() === '') return [...f, 'patch is empty'];
  const files = [...patch.matchAll(/^diff --git a\/(\S+) b\/(\S+)$/gm)].map((m) => [m[1], m[2]]);
  if (files.length === 0) f.push('patch has no file headers');
  for (const [a, b] of files) {
    if (a !== b) f.push(`rename of ${a} is not allowed`);
    if (!ALLOWED_FILES.includes(b)) f.push(`patch touches ${b}, which is not allowed (only ${ALLOWED_FILES.join(', ')})`);
  }
  if (new Set(files.map(([, b]) => b)).size !== files.length) f.push('a file appears twice in the patch');
  if (/^(old mode|new mode|deleted file mode|new file mode|rename from|rename to|similarity index|GIT binary patch|Binary files)/m.test(patch)) f.push('patch changes modes, creates or deletes files, renames, or is binary');
  // In package.json, every changed line must be the one line of this package.
  const sections = patch.split(/^diff --git /m).slice(1);
  for (const sec of sections) {
    if (!/^a\/package\.json b\/package\.json/.test(sec)) continue;
    const changed = sec.split('\n').filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---)/.test(l));
    if (changed.length !== 2) f.push(`package.json must change exactly one line (found ${changed.length} changed lines)`);
    for (const l of changed) if (!l.includes(`"${pkg}":`)) f.push(`package.json line outside ${pkg} changed: ${l.slice(0, 80)}`);
    const added = changed.find((l) => l.startsWith('+'));
    if (added && !new RegExp(`"${pkg.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}": "[\\^~]?${version.replace(/[.+]/g, '\\$&')}"`).test(added)) f.push('package.json does not set the requested version');
  }
  if (!files.some(([, b]) => b === 'package.json')) f.push('patch does not change package.json');
  if (!files.some(([, b]) => b === 'bun.lock')) f.push('patch does not change bun.lock (a specifier change must regenerate the lockfile)');
  return f;
}

export function provenance(patch, pkg, version, env) {
  return {
    schema_version: '1.0.0',
    package: pkg,
    version,
    base_sha: env.GITHUB_SHA ?? '',
    bun: env.BUN_VERSION ?? '',
    patch_sha256: createHash('sha256').update(patch).digest('hex'),
    prepared_by_run: env.GITHUB_RUN_ID ? `${env.GITHUB_SERVER_URL ?? 'https://github.com'}/${env.GITHUB_REPOSITORY}/actions/runs/${env.GITHUB_RUN_ID}` : '',
    note: 'Proposed by a read-only job; opened as a pull request by a separate job that runs no dependency code. Never auto-merged.',
  };
}

function main(argv) {
  const [cmd, ...rest] = argv;
  const get = (flag) => { const i = rest.indexOf(flag); return i >= 0 ? rest[i + 1] : undefined; };
  const pkg = get('--package');
  const version = get('--version');
  try {
    if (cmd === 'validate') {
      const f = validateInput(pkg, version);
      const pj = get('--package-json');
      if (!f.length && pj && !findSpecifier(JSON.parse(readFileSync(pj, 'utf8')), pkg)) f.push(`${pkg} is not an existing dependency`);
      for (const x of f) console.error(`dependency-upgrade: ${x}`);
      if (!f.length) console.log(branchName(pkg, version));
      return f.length ? 1 : 0;
    }
    if (cmd === 'set') {
      const p = get('--package-json') ?? 'package.json';
      writeFileSync(p, setSpecifier(readFileSync(p, 'utf8'), pkg, version));
      return 0;
    }
    if (cmd === 'check-patch') {
      const f = checkPatch(readFileSync(get('--patch'), 'utf8'), pkg, version);
      for (const x of f) console.error(`dependency-upgrade: ${x}`);
      console.log(`dependency-upgrade check-patch: ${f.length ? 'FAIL' : 'OK'} (${f.length} finding(s))`);
      return f.length ? 1 : 0;
    }
    if (cmd === 'provenance') {
      console.log(JSON.stringify(provenance(readFileSync(get('--patch'), 'utf8'), pkg, version, process.env), null, 2));
      return 0;
    }
    throw new Error('usage: dependency-upgrade.mjs validate|set|check-patch|provenance');
  } catch (e) {
    console.error(`dependency-upgrade: ${e.message}`);
    return 2;
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) process.exit(main(process.argv.slice(2)));
