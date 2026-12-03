#!/usr/bin/env node
/**
 * Playwright Chromium + axe-core E2E verification for Standards Pageworks.
 * Adapted from `irvantri-standards/tools/e2e/verify_component_gallery.mjs`.
 *
 * Verifies:
 *   1. Workspace Home loads with zero console/page errors
 *   2. Desktop (1280x800) & Mobile (375x812) reflow with zero horizontal overflow
 *   3. Light, Irvantri, and Dark theme switching + axe-core WCAG 2.2 AA audit
 *   4. Formal Document Editor loads A4 preview (`.a4-sheet`) with zero console/page errors & axe-core check
 *   5. 16:9 Presentation Editor loads slide preview (`.slide-sheet`) with zero console/page errors & axe-core check
 *
 * Requires `playwright` and `axe-core` installed (e.g. `npm install --no-save playwright axe-core`).
 */
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '../..');
const require = createRequire(import.meta.url);

const { chromium } = require('playwright');
const axePath = require.resolve('axe-core/axe.min.js');
const axeSource = fs.readFileSync(axePath, 'utf8');

const PORT = Number(process.env.PW_E2E_PORT || 4173);
const BASE_URL = `http://127.0.0.1:${PORT}/`;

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

async function runAxe(page, label) {
  await page.addScriptTag({ content: axeSource });
  const results = await page.evaluate(async () => {
    return window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
    });
  });

  // Report serious/critical violations as hard failures; log minor/moderate as warnings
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

const viteBin = path.join(ROOT, 'node_modules', 'vite', 'bin', 'vite.js');
const server = spawn(
  process.execPath,
  [viteBin, 'preview', '--port', String(PORT), '--host', '127.0.0.1', '--strictPort'],
  { cwd: ROOT, stdio: 'ignore' }
);

let browser;
try {
  await waitForServer(BASE_URL);
  console.log(`Preview server ready at ${BASE_URL}`);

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

  // Reset to Light for editor checks
  await page.evaluate(() => {
    localStorage.setItem('pageworks-theme-v1', 'light');
  });
  await page.reload({ waitUntil: 'networkidle' });

  // 3. Mobile viewport reflow (375px)
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(150);
  await assertNoHorizontalOverflow(page, 'Workspace Home (375px Mobile)');
  await page.setViewportSize({ width: 1280, height: 800 });

  // 4. Open Formal Document Editor via + New Document -> Formal Document
  await page.click('#btn-new-document-top');
  await page.waitForSelector('#new-document-popover');
  await page.locator('#new-document-popover button', { hasText: 'Formal Document' }).first().click();
  await page.waitForSelector('.a4-sheet', { timeout: 10000 });
  console.log('PASS [editor] Formal Document Editor mounted with .a4-sheet preview');
  await runAxe(page, 'Document Editor (Light)');

  // Return to Workspace Home
  await page.click('button[aria-label="Back to Standards Pageworks workspace"]');
  await page.waitForSelector('#btn-new-document-top');

  // 5. Open 16:9 Presentation Editor via + New Document -> 16:9 Presentation
  await page.click('#btn-new-document-top');
  await page.waitForSelector('#new-document-popover');
  await page.locator('#new-document-popover button', { hasText: '16:9 Presentation' }).first().click();
  await page.waitForSelector('.slide-sheet', { timeout: 10000 });
  console.log('PASS [editor] 16:9 Presentation Editor mounted with .slide-sheet preview');
  await runAxe(page, 'Presentation Editor (Light)');

  assert.equal(consoleErrors.length, 0, `Console errors observed:\n  ${consoleErrors.join('\n  ')}`);
  assert.equal(pageErrors.length, 0, `Uncaught page errors observed:\n  ${pageErrors.join('\n  ')}`);
  console.log('\nPASS: all Standards Pageworks E2E & WCAG 2.2 AA checks passed.');
} finally {
  if (browser) await browser.close();
  server.kill('SIGTERM');
}
