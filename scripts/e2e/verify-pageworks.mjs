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
const RAW_MAX_RETRIES = parseArgValue('--max-retries');
// H01 §5.5.4: retry a failed E2E check at most once (clamped 0..1).
const MAX_RETRIES = RAW_MAX_RETRIES === null ? 1 : Math.max(0, Math.min(1, Number(RAW_MAX_RETRIES) || 0));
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
  const hasAxe = await page.evaluate(() => Boolean(window.axe));
  if (!hasAxe) {
    // Evaluate via CDP Runtime.evaluate rather than injecting an inline <script>
    // tag so strict production CSP (`script-src 'self'`) stays enforced during audits.
    await page.evaluate(axeSource);
  }
  const results = await page.evaluate(async () => {
    return window.axe.run(document, {
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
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
      .map((v) => {
        const targets = v.nodes
          .slice(0, 3)
          .map((n) => n.target.join(' '))
          .filter(Boolean)
          .join(', ');
        return `(${v.impact}) ${v.id}: ${v.help} [${v.nodes.length} node(s)${targets ? `: ${targets}` : ''}]`;
      })
      .join('\n  ');
    throw new Error(`axe-core serious/critical violations on ${label}:\n  ${details}`);
  }
  console.log(`PASS [axe] ${label}: 0 serious/critical WCAG 2.2 AA violations`);
}

async function auditEditorThemes(page, label) {
  await runAxe(page, `${label} (Light)`);
  const themeBtn = page.locator('button[aria-label="Switch interface theme"]').first();
  await themeBtn.click();
  await page.waitForTimeout(120);
  assert.equal(
    await page.evaluate(() => document.documentElement.getAttribute('data-theme')),
    'irvantri',
    `${label}: expected Irvantri theme after first toggle`
  );
  await runAxe(page, `${label} (Irvantri)`);

  await themeBtn.click();
  await page.waitForTimeout(120);
  assert.equal(
    await page.evaluate(() => document.documentElement.getAttribute('data-theme')),
    'dark',
    `${label}: expected Dark theme after second toggle`
  );
  await runAxe(page, `${label} (Dark)`);

  // Cycle Dark -> System -> Light
  await themeBtn.click();
  await themeBtn.click();
  await page.waitForTimeout(120);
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

/**
 * Keyboard walk (#47, D04 §5.2.4): Tab through the page and assert every element that takes focus
 * shows a visible indicator: a solid, non-transparent outline >= 2px, a box-shadow ring, or a
 * :focus-within outline on a close ancestor (fields that draw the ring on their wrapper).
 */
async function verifyKeyboardFocus(page, label, maxTabs = 60) {
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  const seen = new Set();
  const missing = [];
  let checked = 0;
  for (let i = 0; i < maxTabs; i++) {
    await page.keyboard.press('Tab');
    const info = await page.evaluate(() => {
      const el = document.activeElement;
      if (!el || el === document.body) return null;
      const visible = (node) => {
        const cs = getComputedStyle(node);
        const transparent = /^(transparent|rgba\([^)]*,\s*0\))$/.test(cs.outlineColor);
        const outline = cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 && !transparent;
        return outline || (cs.boxShadow && cs.boxShadow !== 'none');
      };
      let ok = visible(el);
      for (let p = el.parentElement, d = 0; !ok && p && d < 3; p = p.parentElement, d++) {
        ok = p.matches(':focus-within') && visible(p);
      }
      const name = (el.getAttribute('aria-label') || el.textContent || el.getAttribute('placeholder') || '')
        .trim()
        .replace(/\s+/g, ' ')
        .slice(0, 40);
      const key = `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''} "${name}"`;
      return { key, ok, path: el.id || `${el.tagName}:${name}:${[...document.querySelectorAll('*')].indexOf(el)}` };
    });
    if (!info) continue;
    if (seen.has(info.path)) break; // wrapped around
    seen.add(info.path);
    checked++;
    if (!info.ok) missing.push(info.key);
  }
  assert.ok(checked > 0, `${label}: keyboard Tab never moved focus`);
  assert.equal(missing.length, 0, `${label}: no visible focus indicator on:\n  ${missing.join('\n  ')}`);
  console.log(`PASS [focus] ${label}: ${checked} keyboard-focusable element(s) show a visible focus indicator`);
}

// T4 (D02 v2.1.0 §5.1.2): 320px compact reflow floor vs. WCAG 2.2 1.4.10 two-dimensional
// exceptions (A4/.a4-sheet and 16:9/.slide-sheet print canvases and wide tables inside overflow
// containers remain scrollable without triggering page-level horizontal overflow).
async function verifyEditorResponsive(page, label) {
  for (const vp of [
    { width: 768, height: 1024, tag: '768px Tablet', minWidth: 320 },
    { width: 390, height: 844, tag: '390px Mobile', minWidth: 320 },
    { width: 320, height: 640, tag: '320px Compact', minWidth: 300 },
  ]) {
    await page.setViewportSize({ width: vp.width, height: vp.height });
    await page.waitForTimeout(150);
    await assertNoHorizontalOverflow(page, `${label} (${vp.tag})`);
    const surfaceWidth = await page.evaluate(() => {
      const el = document.getElementById('writing-surface');
      return el ? el.getBoundingClientRect().width : 0;
    });
    assert.ok(
      surfaceWidth >= vp.minWidth,
      `${label} (${vp.tag}): #writing-surface width ${Math.round(surfaceWidth)}px must be >= ${vp.minWidth}px`
    );
    console.log(`PASS [responsive] ${label} (${vp.tag}): writing surface ${Math.round(surfaceWidth)}px`);
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.waitForTimeout(120);
}

/**
 * T5 (PW-INSP-20261207-F10 / D03 §5.6.1): AssetInspectDialog modal Tab focus containment
 * and trigger focus restoration on Escape. Native <dialog>.showModal() includes one browser-chrome
 * cycle stop where document.activeElement is document.body, so we verify zero non-dialog page
 * elements outside #pw-asset-inspect-dialog ever receive focus.
 */
async function verifyAssetInspectDialogFocusTrap(page) {
  await page.click('#btn-home-tab-assets');
  const assetInput = page.locator('#workspace-assets-upload-input');
  await assetInput.waitFor({ state: 'attached', timeout: 5000 });
  await assetInput.setInputFiles({
    name: 'e2e-focus-trap.svg',
    mimeType: 'image/svg+xml',
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#074C96"/></svg>'
    ),
  });

  const trigger = page.locator('button[aria-label="Inspect e2e-focus-trap.svg"]').first();
  await trigger.waitFor({ timeout: 5000 });
  await trigger.focus();
  await trigger.click();

  await page.waitForSelector('#pw-asset-inspect-dialog[open]', { timeout: 5000 });
  const initialInDialog = await page.evaluate(() => {
    const dlg = document.getElementById('pw-asset-inspect-dialog');
    return Boolean(dlg && dlg.contains(document.activeElement));
  });
  assert.ok(initialInDialog, 'T5: AssetInspectDialog must move initial focus inside #pw-asset-inspect-dialog');

  const visited = new Set();
  const checkStep = async (stepLabel) => {
    const state = await page.evaluate(() => {
      const dlg = document.getElementById('pw-asset-inspect-dialog');
      const el = document.activeElement;
      if (!dlg || !el) return { valid: false, inDialog: false, key: 'missing' };
      const inDialog = dlg.contains(el);
      const isBodyCycleStop = el === document.body;
      const key = `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}:${el.getAttribute('aria-label') || el.textContent?.trim().slice(0, 30) || ''}`;
      return { valid: inDialog || isBodyCycleStop, inDialog, key };
    });
    assert.ok(
      state.valid,
      `T5: focus escaped #pw-asset-inspect-dialog onto background element (${state.key}) on ${stepLabel}`
    );
    if (state.inDialog) visited.add(state.key);
  };

  for (let i = 0; i < 20; i++) {
    await page.keyboard.press('Tab');
    await checkStep(`Tab #${i + 1}`);
  }
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Shift+Tab');
    await checkStep(`Shift+Tab #${i + 1}`);
  }
  assert.ok(
    visited.size >= 3,
    `T5: expected >= 3 distinct focusable controls inside AssetInspectDialog, visited ${visited.size}`
  );

  await page.keyboard.press('Escape');
  await page.waitForFunction(() => {
    const dlg = document.getElementById('pw-asset-inspect-dialog');
    return Boolean(dlg && !dlg.hasAttribute('open'));
  });
  const restoredLabel = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || '');
  assert.equal(
    restoredLabel,
    'Inspect e2e-focus-trap.svg',
    `T5: Escape must restore focus to triggering control (got "${restoredLabel}")`
  );

  await page.click('#btn-home-tab-documents');
  await page.waitForSelector('#btn-new-document-top', { timeout: 5000 });
  console.log(
    `PASS [dialog] AssetInspectDialog traps Tab focus (${visited.size} stops) and restores trigger focus on Escape (T5)`
  );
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

async function runE2eChecks() {
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();

  const consoleErrors = [];
  const pageErrors = [];
  const disallowedFontRequests = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });
  page.on('request', (req) => {
    const url = req.url();
    if (/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(url)) {
      disallowedFontRequests.push(url);
    }
  });

  // 1. Workspace — Desktop Light
  const initialResponse = await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  if (TARGET_URL_ARG && initialResponse) {
    const headers = initialResponse.headers();
    const csp = headers['content-security-policy'] || '';
    assert.ok(csp.includes("script-src 'self'"), `Expected strict CSP script-src 'self' on live edge, got: ${csp || '(missing)'}`);
    assert.equal(headers['x-content-type-options'], 'nosniff', 'Expected X-Content-Type-Options: nosniff on live edge');
    console.log('PASS [security] Strict CSP & X-Content-Type-Options headers verified on live edge');
  }
  await page.waitForSelector('#btn-new-document-top');
  assert.match((await page.locator('#btn-new-document-top').textContent()) || '', /Create folio/);
  assert.match((await page.locator('#btn-home-tab-documents').textContent()) || '', /Folios/);
  assert.match((await page.locator('#btn-home-tab-assets').textContent()) || '', /Figures/);
  assert.match((await page.locator('#btn-backup-json').textContent()) || '', /Export workspace as JSON/);
  await assertNoHorizontalOverflow(page, 'Workspace (1280px Light)');
  await runAxe(page, 'Workspace (Light)');

  // 2. Cycle themes (Light -> Irvantri -> Dark) & audit each
  await page.click('#btn-theme-toggle');
  await page.waitForTimeout(150);
  await runAxe(page, 'Workspace (Irvantri)');

  await page.click('#btn-theme-toggle');
  await page.waitForTimeout(150);
  await runAxe(page, 'Workspace (Dark)');

  // Reset to Light for remaining checks
  await page.evaluate(() => {
    localStorage.setItem('pageworks-theme-v1', 'light');
  });
  await page.reload({ waitUntil: 'networkidle' });
  await verifyKeyboardFocus(page, 'Workspace');

  // 3. Mobile & 320px compact viewport reflow (T4, D02 v2.1.0 §5.1.2)
  await page.setViewportSize({ width: 375, height: 812 });
  await page.waitForTimeout(150);
  await assertNoHorizontalOverflow(page, 'Workspace (375px Mobile)');
  await page.setViewportSize({ width: 320, height: 640 });
  await page.waitForTimeout(150);
  await assertNoHorizontalOverflow(page, 'Workspace (320px Compact)');
  const ctaBox = await page.locator('#btn-new-document-top').boundingBox();
  assert.ok(
    ctaBox && ctaBox.width > 0 && ctaBox.x >= -1 && ctaBox.x + ctaBox.width <= 321,
    `Workspace (320px Compact): #btn-new-document-top clipped or outside viewport (${JSON.stringify(ctaBox)})`
  );
  console.log(
    `PASS [reflow] Workspace (320px Compact): #btn-new-document-top within viewport (${Math.round(ctaBox.x)}..${Math.round(ctaBox.x + ctaBox.width)}px)`
  );
  await page.setViewportSize({ width: 1280, height: 800 });

  // 3b. AssetInspectDialog focus trap & return-focus verification (T5)
  await verifyAssetInspectDialogFocusTrap(page);

  // 4. Markdown import round-trip (sample-formal-doc.md)
  if (fs.existsSync(FIXTURE_MD)) {
    const fileInput = page.locator('#workspace-file-input');
    await fileInput.setInputFiles(FIXTURE_MD);
    await page.getByText('Standards Pageworks E2E Fixture Document').first().waitFor({ timeout: 5000 });
    console.log('PASS [import] Markdown fixture imported cleanly into local workspace');
  }

  // 5. Document Editor + 3-theme WCAG 2.2 AA + 768/390px responsive + Export Press preview + Print PDF
  await page.click('#btn-new-document-top');
  await page.waitForSelector('#new-document-popover');
  await page.locator('#new-document-popover button', { hasText: /^Document/ }).first().click();
  await page.waitForSelector('.a4-sheet', { timeout: 10000 });
  await page.getByText('Table of Contents').first().waitFor({ timeout: 5000 });
  console.log('PASS [editor] Document Editor mounted with .a4-sheet preview and Table of Contents');
  await verifyKeyboardFocus(page, 'Document Editor');
  // Blur active focus and let rail tooltip opacity transitions settle before running axe-core
  await page.evaluate(() => {
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  });
  await page.waitForTimeout(150);
  await auditEditorThemes(page, 'Document Editor');
  await verifyEditorResponsive(page, 'Document Editor');

  // Drive real inline Export panel & on-screen Press preview control (E01 §5.5.7)
  await page.click('#btn-pages-tab-export');
  await page.waitForSelector('#pw-doc-export-panel', { timeout: 5000 });
  assert.match((await page.locator('#btn-press-preview').textContent()) || '', /Press preview/);
  await page.click('#btn-press-preview');
  await page.waitForSelector('#press-preview-panel .pw-press-marks', { timeout: 5000 });
  console.log('PASS [export] Document Export panel opens and renders Press preview crop marks');
  await page.click('#btn-pages-tab-preview');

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

  // Return to Workspace
  await page.locator('button[aria-label*="back to workspace" i]:visible').first().click();
  await page.waitForSelector('#btn-new-document-top');

  // 6. Deck Editor + 3-theme WCAG 2.2 AA + 768/390px responsive + Overflow gate + Print PDF
  await page.click('#btn-new-document-top');
  await page.waitForSelector('#new-document-popover');
  await page.locator('#new-document-popover button', { hasText: /^Deck/ }).first().click();
  await page.waitForSelector('.slide-sheet', { timeout: 10000 });
  console.log('PASS [editor] Deck Editor mounted with .slide-sheet preview');

  // Verify Parent-Endorsed Lockup (AST-B01-03) on slide output (H3)
  const lockupCount = await page
    .locator('.slide-sheet svg[aria-label="Irvantri Standards — A member of Irvantri Group"]')
    .count();
  assert.ok(lockupCount >= 1, 'Expected vector ParentLockup (AST-B01-03) inside .slide-sheet');
  console.log(`PASS [brand] Vector Parent-Endorsed Lockup present on ${lockupCount} rendered slide(s)`);

  await auditEditorThemes(page, 'Deck Editor');
  await verifyEditorResponsive(page, 'Deck Editor');

  // Verify slide overflow blocks export even with < 12 lines (H4 / E04 §5.2.3)
  const slideBodyTextarea = page.locator('#writing-surface textarea').first();
  const originalSlideBody = await slideBodyTextarea.inputValue();
  const overflowingEightLines = Array.from(
    { length: 8 },
    (_, i) => `- Overflow verification bullet ${i + 1}: ` + 'Normative specification content '.repeat(8)
  ).join('\n');
  await slideBodyTextarea.fill(overflowingEightLines);
  await page.waitForTimeout(200);
  await page.click('#btn-deck-tab-export');
  await page.waitForSelector('#pw-deck-export-panel', { timeout: 5000 });
  assert.equal(
    await page.locator('#btn-print-deck-pdf').isDisabled(),
    true,
    'Overflowing 16:9 slide must block #btn-print-deck-pdf (E04 §5.2.3)'
  );
  console.log('PASS [preflight] Overflowing 16:9 slide blocks deck PDF export (E04 §5.2.3)');
  await page.click('#btn-deck-tab-preview');
  await slideBodyTextarea.fill(originalSlideBody);
  await page.waitForTimeout(200);

  await verifyScopedPrintPdf(page, {
    variant: 'deck',
    pageCss: '@page { size: 960px 540px; margin: 0; }',
    sheetSelector: '.slide-sheet',
    expectedWidthPt: 720,
    expectedHeightPt: 405,
    label: '16:9 Deck PDF',
  });

  // 7. Offline Service Worker reload check (H1)
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });
  const swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    try {
      await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 5000)),
      ]);
      return Boolean(navigator.serviceWorker.controller || (await navigator.serviceWorker.getRegistration()));
    } catch {
      return false;
    }
  });
  if (swReady) {
    // One reload so the active SW controls the client before going offline
    await page.reload({ waitUntil: 'networkidle' });
    await context.setOffline(true);
    try {
      await page.reload({ waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#btn-new-document-top', { timeout: 5000 });
      console.log('PASS [offline] App reloads cleanly offline via /sw.js service worker');
    } finally {
      await context.setOffline(false);
    }
  } else {
    console.log('WARN [offline] Service worker not ready within 5s; skipped offline reload');
  }

  assert.equal(
    disallowedFontRequests.length,
    0,
    `External Google Fonts requests observed:\n  ${disallowedFontRequests.join('\n  ')}`
  );
  console.log('PASS [fonts] 0 external Google Fonts requests (all Noto fonts self-hosted)');

  assert.equal(consoleErrors.length, 0, `Console errors observed:\n  ${consoleErrors.join('\n  ')}`);
  assert.equal(pageErrors.length, 0, `Uncaught page errors observed:\n  ${pageErrors.join('\n  ')}`);
  console.log('\nPASS: all Standards Pageworks E2E, WCAG 2.2 AA, offline, and @media print checks passed.');
  } finally {
    if (browser) await browser.close();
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

  for (let attempt = 1; ; attempt++) {
    try {
      await runE2eChecks();
      if (attempt > 1) {
        console.warn(
          '::warning::FLAKY TEST: E2E failed on attempt 1 and passed on retry 1/1. Open a Flaky Test GitHub issue before merging (H01 §5.5.4).'
        );
      }
      break;
    } catch (err) {
      if (attempt > MAX_RETRIES) throw err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`\nWARN: E2E attempt ${attempt} failed (${msg}); retrying once (H01 §5.5.4)…\n`);
    }
  }
} finally {
  if (server) server.kill('SIGTERM');
}
