#!/usr/bin/env node
/**
 * Playwright Chromium + axe-core E2E & @media print verification for Standards Pageworks.
 *
 * Modes:
 *   1. Local preview (default): spawns `vite preview` against `dist/`
 *   2. Live smoke test (`--url <URL>`): targets an already-deployed URL
 *   3. Cloudflare deploy-ready wait (`--wait-for-sha <SHA>`): polls `<URL>/build-info.json`
 *      until the live edge serves the expected commit SHA before running any checks.
 *
 * Usage:
 *   node scripts/e2e/verify-pageworks.mjs
 *   node scripts/e2e/verify-pageworks.mjs --url https://standards-pageworks.haryirfantri.workers.dev/
 *   node scripts/e2e/verify-pageworks.mjs --url https://standards-pageworks.haryirfantri.workers.dev/ --wait-for-sha <sha> --wait-timeout 300
 *
 * Requires `playwright` and `axe-core` installed (e.g. `npm install --no-save playwright axe-core`).
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { PDFDocument } from 'pdf-lib';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const FIXTURE_MD = path.join(ROOT, 'tests', 'fixtures', 'sample-formal-doc.md');
const require = createRequire(import.meta.url);

const { chromium } = require('playwright');
const axePath = require.resolve('axe-core/axe.min.js');
const axeSource = fs.readFileSync(axePath, 'utf8');

function parseArgValue(flag) {
  const idx = process.argv.indexOf(flag);
  return idx !== -1 && idx + 1 < process.argv.length ? process.argv[idx + 1] : null;
}

const TARGET_URL_ARG = parseArgValue('--url');
const WAIT_FOR_SHA = parseArgValue('--wait-for-sha');
const WAIT_TIMEOUT_SEC = Number(parseArgValue('--wait-timeout') || 300);
const PORT = Number(process.env.PW_E2E_PORT || 4173);
const BASE_URL = (TARGET_URL_ARG || `http://127.0.0.1:${PORT}/`).replace(/\/?$/, '/');

async function waitForServer(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for preview server at ${url}`);
}

async function waitForDeployedSha(baseUrl, expectedSha, timeoutSec) {
  const normalizedExpected = expectedSha.trim().toLowerCase();
  const start = Date.now();
  const deadline = start + timeoutSec * 1000;
  let lastSeen = 'unreachable';

  console.log(
    `Waiting up to ${timeoutSec}s for ${baseUrl}build-info.json to serve commit ${normalizedExpected.slice(0, 7)}…`
  );

  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${baseUrl}build-info.json?t=${Date.now()}`, {
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (res.ok) {
        const info = await res.json();
        const liveSha = String(info?.sha || '').trim().toLowerCase();
        lastSeen = liveSha ? `${liveSha.slice(0, 7)} (built ${info.builtAt || 'unknown'})` : 'empty sha';
        if (
          liveSha &&
          (liveSha === normalizedExpected ||
            liveSha.startsWith(normalizedExpected) ||
            normalizedExpected.startsWith(liveSha))
        ) {
          const elapsed = ((Date.now() - start) / 1000).toFixed(1);
          console.log(`PASS [deploy] Live edge is serving commit ${liveSha.slice(0, 7)} after ${elapsed}s`);
          return;
        }
      } else {
        lastSeen = `HTTP ${res.status}`;
      }
    } catch (err) {
      lastSeen = err instanceof Error ? err.message : String(err);
    }
    const elapsed = Math.round((Date.now() - start) / 1000);
    console.log(`  [${elapsed}s] still waiting (live=${lastSeen})…`);
    await new Promise((r) => setTimeout(r, 5000));
  }

  throw new Error(
    `Timed out after ${timeoutSec}s waiting for ${baseUrl}build-info.json to match ${normalizedExpected.slice(0, 7)} (last seen: ${lastSeen})`
  );
}

async function runAxe(page, label) {
  await page.addScriptTag({ content: axeSource });
  const results = await page.evaluate(async () => {
    return window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
    });
  });

  const serious = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious'
  );
  const minor = results.violations.filter(
    (v) => v.impact !== 'critical' && v.impact !== 'serious'
  );

  if (minor.length > 0) {
    console.log(`  [axe warn] ${label}: ${minor.length} minor/moderate finding(s):`);
    for (const v of minor) {
      console.log(`    - (${v.impact}) ${v.id}: ${v.help} [${v.nodes.length} node(s)]`);
    }
  }

  if (serious.length > 0) {
    const details = serious
      .map((v) => `(${v.impact}) ${v.id}: ${v.help} [${v.nodes.length} node(s)]`)
      .join('\n  ');
    throw new Error(`axe-core serious/critical violations on ${label}:\n  ${details}`);
  }
  console.log(`PASS [axe] ${label}: 0 serious/critical WCAG 2.2 AA violations`);
}

async function assertNoHorizontalOverflow(page, label) {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth - document.documentElement.clientWidth;
  });
  assert.ok(
    overflow <= 1,
    `Horizontal overflow detected on ${label}: scrollWidth - clientWidth = ${overflow}px`
  );
  console.log(`PASS [reflow] ${label}: 0px horizontal overflow`);
}

async function verifyScopedPrintPdf(page, { variant, pageCss, sheetSelector, expectedWidthPt, expectedHeightPt, label }) {
  // Enforce print DOM hierarchy invariant (ARCHITECTURE.md §4)
  const isDirectChild = await page.evaluate(() => {
    return Boolean(document.querySelector('.pw-print-shell > #print-export-root'));
  });
  assert.ok(isDirectChild, `${label}: #print-export-root must be a direct child of .pw-print-shell`);

  const expectedSheets = await page.locator(`#print-export-root ${sheetSelector}`).count();
  assert.ok(expectedSheets >= 1, `${label}: expected at least 1 ${sheetSelector} inside #print-export-root`);

  await page.evaluate(
    ({ v, css }) => {
      const html = document.documentElement;
      html.classList.remove('pw-print-doc', 'pw-print-doc-press', 'pw-print-deck');
      html.classList.add(`pw-print-${v}`);
      let styleEl = document.getElementById('pw-dynamic-page-style');
      if (!styleEl) {
        styleEl = document.createElement('style');
        styleEl.id = 'pw-dynamic-page-style';
        document.head.appendChild(styleEl);
      }
      styleEl.textContent = css;
    },
    { v: variant, css: pageCss }
  );

  try {
    const pdfBuffer = await page.pdf({
      preferCSSPageSize: true,
      printBackground: true,
    });
    const pdfDoc = await PDFDocument.load(pdfBuffer);
    const pages = pdfDoc.getPages();
    assert.equal(
      pages.length,
      expectedSheets,
      `${label}: PDF page count (${pages.length}) must match printable sheets (${expectedSheets})`
    );
    const { width, height } = pages[0].getSize();
    assert.ok(
      Math.abs(width - expectedWidthPt) <= 2.5 && Math.abs(height - expectedHeightPt) <= 2.5,
      `${label}: expected ~${expectedWidthPt}x${expectedHeightPt}pt, got ${width.toFixed(1)}x${height.toFixed(1)}pt`
    );
    console.log(
      `PASS [print] ${label}: ${pages.length} page(s), ${width.toFixed(1)}×${height.toFixed(1)} pt`
    );
  } finally {
    await page.evaluate(() => {
      document.documentElement.classList.remove('pw-print-doc', 'pw-print-doc-press', 'pw-print-deck');
      document.getElementById('pw-dynamic-page-style')?.remove();
    });
  }
}

let server = null;
if (!TARGET_URL_ARG) {
  const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
  server = spawn(
    process.execPath,
    [viteBin, 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'],
    { cwd: ROOT, stdio: 'ignore' }
  );
}

let browser;
try {
  if (WAIT_FOR_SHA) {
    await waitForDeployedSha(BASE_URL, WAIT_FOR_SHA, WAIT_TIMEOUT_SEC);
  } else if (server) {
    await waitForServer(BASE_URL);
    console.log(`Preview server ready at ${BASE_URL}`);
  } else {
    await waitForServer(BASE_URL, 30000);
    console.log(`Live target reachable at ${BASE_URL}`);
  }

  browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  // 1. Workspace Home — Desktop Light
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  await page.waitForSelector('#btn-new-document-top');
  await assertNoHorizontalOverflow(page, 'Workspace Home (1280px Light)');
  await runAxe(page, 'Workspace Home (Light)');

  // 2. Cycle themes (Light -> Irvantri -> Dark) & audit each
  await page.click('#btn-theme-toggle');
  await page.waitForTimeout(150);
  await runAxe(page, 'Workspace Home (Theme 2)');

  await page.click('#btn-theme-toggle');
  await page.waitForTimeout(150);
  await runAxe(page, 'Workspace Home (Theme 3)');

  // Reset to Light for remaining checks
  await page.evaluate(() => {
    localStorage.setItem('pageworks-theme-v1', 'light');
  });
  await page.reload({ waitUntil: 'networkidle' });

  // 3. Mobile viewport reflow (375px)
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(150);
  await assertNoHorizontalOverflow(page, 'Workspace Home (375px Mobile)');
  await page.setViewportSize({ width: 1280, height: 800 });

  // 4. Markdown import round-trip (sample-formal-doc.md)
  if (fs.existsSync(FIXTURE_MD)) {
    const fileInput = page.locator('input[type="file"][accept=".json,.md,.html,.txt"]');
    await fileInput.setInputFiles(FIXTURE_MD);
    await page.getByText('Standards Pageworks E2E Fixture Document').first().waitFor({ timeout: 5000 });
    console.log('PASS [import] Markdown fixture imported cleanly into local library');
  }

  // 5. Formal Document Editor + WCAG 2.2 AA + Digital & Press @media print PDF geometry
  await page.click('#btn-new-document-top');
  await page.waitForSelector('#new-document-popover');
  await page.locator('#new-document-popover button', { hasText: 'Formal Document' }).first().click();
  await page.waitForSelector('.a4-sheet', { timeout: 10000 });
  console.log('PASS [editor] Formal Document Editor mounted with .a4-sheet preview');
  await runAxe(page, 'Document Editor (Light)');

  await verifyScopedPrintPdf(page, {
    variant: 'doc',
    pageCss: '@page { size: A4 portrait; margin: 0; }',
    sheetSelector: '.a4-sheet',
    expectedWidthPt: 595.28,
    expectedHeightPt: 841.89,
    label: 'Document Digital A4 PDF',
  });
  await verifyScopedPrintPdf(page, {
    variant: 'doc-press',
    pageCss: '@page { size: 230mm 317mm; margin: 0; }',
    sheetSelector: '.a4-sheet',
    expectedWidthPt: 651.97,
    expectedHeightPt: 898.58,
    label: 'Document Commercial Press A4 PDF (3mm bleed + offset crop marks)',
  });

  // Return to Workspace Home
  await page.click('button[aria-label="Back to Standards Pageworks workspace"]');
  await page.waitForSelector('#btn-new-document-top');

  // 6. 16:9 Presentation Editor + WCAG 2.2 AA + 16:9 @media print PDF geometry
  await page.click('#btn-new-document-top');
  await page.waitForSelector('#new-document-popover');
  await page.locator('#new-document-popover button', { hasText: '16:9 Presentation' }).first().click();
  await page.waitForSelector('.slide-sheet', { timeout: 10000 });
  console.log('PASS [editor] 16:9 Presentation Editor mounted with .slide-sheet preview');
  await runAxe(page, 'Presentation Editor (Light)');

  await verifyScopedPrintPdf(page, {
    variant: 'deck',
    pageCss: '@page { size: 960px 540px; margin: 0; }',
    sheetSelector: '.slide-sheet',
    expectedWidthPt: 720,
    expectedHeightPt: 405,
    label: '16:9 Presentation PDF',
  });

  assert.equal(consoleErrors.length, 0, `Console errors observed:\n  ${consoleErrors.join('\n  ')}`);
  assert.equal(pageErrors.length, 0, `Uncaught page errors observed:\n  ${pageErrors.join('\n  ')}`);
  console.log('\nPASS: all Standards Pageworks E2E, WCAG 2.2 AA, and @media print checks passed.');
} finally {
  if (browser) await browser.close();
  if (server) server.kill('SIGTERM');
}
