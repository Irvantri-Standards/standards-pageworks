#!/usr/bin/env node
/**
 * Pin a cross-repository sync to one exact upstream commit (issue #246).
 *
 *   git ls-remote <upstream> refs/heads/main | node scripts/upstream-pin.mjs resolve
 *       -> prints the full 40-hex commit SHA, or exits 1
 *   node scripts/upstream-pin.mjs url <sha> <path>
 *       -> prints the immutable raw URL for that commit and path
 *   node scripts/upstream-pin.mjs digest <file>
 *       -> prints sha256:<hex>
 *
 * The workflow resolves the SHA once, fetches the file by that SHA, and records the SHA,
 * URL and digest, so the file and the provenance cannot come from different commits.
 * Nothing here executes its input; every value is validated before it is printed.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const UPSTREAM_REPO = 'Irvantri-Standards/standards-design';
const SHA_RE = /^[0-9a-f]{40}$/;
const PATH_RE = /^[A-Za-z0-9_.\-]+(\/[A-Za-z0-9_.\-]+)*$/;

/** Parse `git ls-remote <url> refs/heads/main` output into one full SHA. */
export function resolveSha(lsRemote, ref = 'refs/heads/main') {
  const rows = String(lsRemote).split('\n').map((l) => l.trim()).filter(Boolean);
  const hits = rows.map((r) => r.split(/\s+/)).filter((p) => p.length === 2 && p[1] === ref);
  if (hits.length !== 1) throw new Error(`expected exactly one ${ref} line, found ${hits.length}`);
  if (!SHA_RE.test(hits[0][0])) throw new Error('upstream SHA is not a full 40-character lowercase hex value');
  return hits[0][0];
}

export function rawUrl(sha, path) {
  if (!SHA_RE.test(sha)) throw new Error('sha must be a full 40-character commit SHA');
  if (!PATH_RE.test(path) || path.split('/').includes('..')) throw new Error('unsafe upstream path');
  return `https://raw.githubusercontent.com/${UPSTREAM_REPO}/${sha}/${path}`;
}

export function digest(bytes) {
  return `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
}

function main(argv) {
  const [cmd, ...rest] = argv;
  try {
    if (cmd === 'resolve') console.log(resolveSha(readFileSync(0, 'utf8')));
    else if (cmd === 'url') console.log(rawUrl(rest[0], rest[1]));
    else if (cmd === 'digest') console.log(digest(readFileSync(rest[0])));
    else throw new Error('usage: upstream-pin.mjs resolve | url <sha> <path> | digest <file>');
  } catch (e) {
    console.error(`upstream-pin: ${e.message}`);
    process.exit(1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main(process.argv.slice(2));
