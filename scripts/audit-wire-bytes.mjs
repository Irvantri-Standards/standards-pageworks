#!/usr/bin/env node
/**
 * Repeatable Brotli wire-transfer audit for Standards Pageworks `dist/` (and optional live URL).
 * Measures precache manifest wire bytes against the 3,550.5 KB (3.47 MB) baseline.
 *
 * Usage:
 *   node scripts/audit-wire-bytes.mjs
 *   node scripts/audit-wire-bytes.mjs --url https://pageworks.irvantri.blog
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { brotliCompressSync, constants as zlibConstants } from 'node:zlib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const BASELINE_PRECACHE_KB = 3550.5;
const BASELINE_TTF_WIRE_KB = 3106.8;

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

function brotliSize(buf, quality) {
  return brotliCompressSync(buf, {
    params: { [zlibConstants.BROTLI_PARAM_QUALITY]: quality },
  }).length;
}

function walkDist(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkDist(full));
    else out.push(`/${path.relative(DIST_DIR, full).split(path.sep).join('/')}`);
  }
  return out.sort();
}

function auditLocalDist() {
  const swPath = path.join(DIST_DIR, 'sw.js');
  if (!fs.existsSync(swPath)) {
    console.error('dist/sw.js not found — run `npm run build` first.');
    process.exit(1);
  }
  const swSource = fs.readFileSync(swPath, 'utf8');
  const precacheMatch = swSource.match(/const\s+PRECACHE_URLS\s*=\s*(\[[\s\S]*?\]);/);
  if (!precacheMatch) {
    console.error('Unable to parse PRECACHE_URLS from dist/sw.js');
    process.exit(1);
  }
  const precacheUrls = JSON.parse(precacheMatch[1]);
  const indexHtml = fs.readFileSync(path.join(DIST_DIR, 'index.html'), 'utf8');
  const entryAssets = new Set([...indexHtml.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]));

  let precacheRaw = 0;
  let precacheBrQ4 = 0;
  let precacheBrQ11 = 0;
  const seen = new Set();
  for (const u of precacheUrls) {
    const fp = u === '/' ? path.join(DIST_DIR, 'index.html') : path.join(DIST_DIR, u.slice(1));
    if (seen.has(fp)) continue;
    seen.add(fp);
    const buf = fs.readFileSync(fp);
    precacheRaw += buf.length;
    precacheBrQ4 += brotliSize(buf, 4);
    precacheBrQ11 += brotliSize(buf, 11);
  }

  let fontRaw = 0;
  let fontBrQ4 = 0;
  let fontCount = 0;
  let lazyRaw = 0;
  let lazyBrQ4 = 0;
  let lazyCount = 0;

  for (const u of walkDist(DIST_DIR)) {
    const fp = path.join(DIST_DIR, u.slice(1));
    const buf = fs.readFileSync(fp);
    if (u.startsWith('/fonts/') && (u.endsWith('.woff2') || u.endsWith('.ttf'))) {
      fontCount++;
      fontRaw += buf.length;
      fontBrQ4 += brotliSize(buf, 4);
    } else if (u.startsWith('/assets/') && u.endsWith('.js') && !entryAssets.has(u)) {
      lazyCount++;
      lazyRaw += buf.length;
      lazyBrQ4 += brotliSize(buf, 4);
    }
  }

  const savingsPct = ((1 - precacheBrQ4 / 1024 / BASELINE_PRECACHE_KB) * 100).toFixed(1);
  console.log('Standards Pageworks Wire-Transfer Audit (local dist/)');
  console.log('-----------------------------------------------------');
  console.log(`PRECACHE_URLS count      : ${precacheUrls.length}`);
  console.log(`Precache raw             : ${kb(precacheRaw)}`);
  console.log(`Precache Brotli (q4 CDN) : ${kb(precacheBrQ4)} (baseline ${BASELINE_PRECACHE_KB} KB; ${savingsPct}% reduction)`);
  console.log(`Precache Brotli (q11)    : ${kb(precacheBrQ11)}`);
  console.log(`Fonts (${fontCount} faces) raw   : ${kb(fontRaw)} (br-q4: ${kb(fontBrQ4)}; TTF wire baseline: ${BASELINE_TTF_WIRE_KB} KB)`);
  console.log(`Lazy JS (${lazyCount} chunks) raw : ${kb(lazyRaw)} (br-q4: ${kb(lazyBrQ4)}; excluded from PRECACHE_URLS)`);
}

async function auditLiveUrl(baseUrl) {
  const origin = baseUrl.replace(/\/+$/, '');
  const swRes = await fetch(`${origin}/sw.js`);
  if (!swRes.ok) throw new Error(`GET ${origin}/sw.js failed (${swRes.status})`);
  const swSource = await swRes.text();
  const m = swSource.match(/const\s+PRECACHE_URLS\s*=\s*(\[[\s\S]*?\]);/);
  if (!m) throw new Error('Unable to parse PRECACHE_URLS from live sw.js');
  const urls = JSON.parse(m[1]);
  let totalRaw = 0;
  let totalBrQ4 = 0;
  const seen = new Set();
  for (const u of urls) {
    const key = u === '/' ? '/index.html' : u;
    if (seen.has(key)) continue;
    seen.add(key);
    const res = await fetch(`${origin}${u}`, { headers: { 'Accept-Encoding': 'br, gzip' } });
    const buf = Buffer.from(await res.arrayBuffer());
    totalRaw += buf.length;
    totalBrQ4 += brotliSize(buf, 4);
  }
  console.log(`Live Audit (${origin}/sw.js): ${urls.length} URLs, raw ${kb(totalRaw)}, br-q4 ${kb(totalBrQ4)}`);
}

const urlIdx = process.argv.indexOf('--url');
if (urlIdx !== -1 && process.argv[urlIdx + 1]) {
  await auditLiveUrl(process.argv[urlIdx + 1]);
} else {
  auditLocalDist();
}
