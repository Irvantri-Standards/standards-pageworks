#!/usr/bin/env node
/**
 * Writes `dist/build-info.json` after `vite build` so post-deploy smoke tests
 * can poll `<live-url>/build-info.json` until Cloudflare Workers finishes
 * deploying the exact expected Git commit SHA (eliminating stale-deploy races).
 *
 * Works across Cloudflare Workers Builds (`WORKERS_CI_COMMIT_SHA`),
 * Cloudflare Pages (`CF_PAGES_COMMIT_SHA`), GitHub Actions (`GITHUB_SHA`),
 * and local builds (`git rev-parse HEAD`).
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');

function runGit(cmd) {
  try {
    return execSync(cmd, { cwd: ROOT, stdio: ['ignore', 'pipe', 'ignore'] })
      .toString('utf8')
      .trim();
  } catch {
    return '';
  }
}

const sha =
  process.env.WORKERS_CI_COMMIT_SHA ||
  process.env.CF_PAGES_COMMIT_SHA ||
  process.env.GITHUB_SHA ||
  runGit('git rev-parse HEAD') ||
  'unknown';

const branch =
  process.env.WORKERS_CI_BRANCH ||
  process.env.CF_PAGES_BRANCH ||
  process.env.GITHUB_REF_NAME ||
  runGit('git rev-parse --abbrev-ref HEAD') ||
  'unknown';

const payload = {
  sha,
  shortSha: sha === 'unknown' ? 'unknown' : sha.slice(0, 7),
  branch,
  builtAt: new Date().toISOString(),
};

fs.mkdirSync(DIST_DIR, { recursive: true });
const outPath = path.join(DIST_DIR, 'build-info.json');
fs.writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
console.log(`Wrote dist/build-info.json (${payload.shortSha} on ${payload.branch})`);
