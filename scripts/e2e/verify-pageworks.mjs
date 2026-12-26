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
import { verifyFiguresPanel } from './verify-figures.mjs';
import { verifyCompactPreviewHeader, verifyStatusFilterOptions } from './verify-clipping.mjs';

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

async function verifyPreservedDataNotice(browser, url) {
  const context = await browser.newContext({ viewport: { width: 320, height: 640 }, acceptDownloads: true });
  try {
    const page = await context.newPage();
    const damaged = `[{"id":"a","x":"${'é'.repeat(64)}`;
    const home = new URL('/', url).href;
    await page.goto(home, { waitUntil: 'networkidle' });
    const notice = page.locator('#preserved-data-notice');
    assert.equal(await notice.count(), 0, 'Preserved data: no notice on a healthy workspace');
    await page.evaluate((raw) => localStorage.setItem('pageworks-workspace-library-v1', raw), damaged);
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('#btn-new-document-top').click();
    await page.getByRole('menuitem').first().click();
    await page.waitForFunction(() => location.hash.length > 1);
    await page.goto(home, { waitUntil: 'networkidle' });
    await page.reload({ waitUntil: 'networkidle' });
    await notice.waitFor();
    await assertNoHorizontalOverflow(page, 'Preserved data notice (320px)');
    for (const theme of ['light', 'irvantri', 'dark']) {
      await page.evaluate((t) => localStorage.setItem('pageworks-theme-v1', t), theme);
      await page.reload({ waitUntil: 'networkidle' });
      await notice.waitFor();
      await runAxe(page, `Preserved data notice (${theme})`);
    }
    const download = page.waitForEvent('download');
    await notice.getByRole('button', { name: /^Download/ }).press('Enter');
    const file = await (await download).path();
    assert.equal(fs.readFileSync(file, 'utf8'), damaged, 'Preserved data: download must be unchanged');

    const saved = () => page.evaluate(() => localStorage.getItem('pageworks-workspace-library-v1'));
    const before = JSON.parse(await saved()).length;
    await notice.getByRole('button', { name: /^Delete/ }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Cancel' }).click();
    assert.equal(await notice.count(), 1, 'Preserved data: Cancel keeps the data');
    await notice.getByRole('button', { name: /^Delete/ }).click();
    await page.locator('dialog[open]').getByRole('button', { name: 'Delete damaged data' }).click();
    await notice.waitFor({ state: 'detached' });
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await notice.count(), 0, 'Preserved data: deleted data must not return');
    assert.equal(JSON.parse(await saved()).length, before, 'Preserved data: other work must remain');
    console.log('PASS [recovery] Preserved damaged work downloads unchanged and deletes only after confirmation');
  } finally {
    await context.close();
  }
}

async function verifyFigureRestore(browser, url) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  try {
    const page = await context.newPage();
    const png = (c, n = 64) => `data:image/png;base64,${c.repeat(n)}`;
    const folio = (id, name) => ({
      id, code: id, title: id, mode: 'Formal Document', status: 'Draft',
      draft: {
        docId: id, activeId: 'ch1', cover: { 'cov-id': id, 'cov-title': id, 'cov-status': 'Draft' },
        sections: [{ id: 'ch1', group: 'chapters', num: '1', label: 'One', type: 'prose', body: `![x](asset:${name})` }],
        distributionRows: [], revisionRows: [],
      },
    });
    const restore = async (bundle) => {
      await page.setInputFiles('#workspace-file-input', {
        name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(bundle)),
      });
      await page.getByText(/^Imported /).waitFor();
    };
    const pictures = () =>
      page.evaluate(() => {
        const figures = JSON.parse(localStorage.getItem('pageworks-workspace-assets-v1') || '{}');
        return Object.fromEntries(
          JSON.parse(localStorage.getItem('pageworks-workspace-library-v1')).map((it) => [
            it.id, figures[/asset:([^)]+)/.exec(it.draft.sections[0].body)[1]],
          ])
        );
      });
    await page.goto(new URL('/', url).href, { waitUntil: 'networkidle' });
    await page.evaluate(([items, assets]) => {
      localStorage.setItem('pageworks-workspace-library-v1', items);
      localStorage.setItem('pageworks-workspace-assets-v1', assets);
    }, [JSON.stringify([folio('LOCAL', 'chart.png')]), JSON.stringify({ 'chart.png': png('A') })]);
    await page.reload({ waitUntil: 'networkidle' });
    await restore({
      items: [folio('R1', 'chart.png'), folio('R2', 'copy.png')],
      workspaceAssets: { 'chart.png': png('B'), 'copy.png': png('B') },
    });
    assert.deepEqual(await pictures(), { LOCAL: png('A'), R1: png('B'), R2: png('B') }, 'Restore: each folio keeps its own figure');

    const big = 1.6 * 1024 * 1024;
    await page.evaluate((n) => localStorage.setItem('e2e-filler', 'x'.repeat(n)), 2 * big);
    await restore({ items: [folio('R3', 'big.png')], workspaceAssets: { 'big.png': png('C', 1.5 * big) } });
    await page.getByText(/Some of it could not be saved/).waitFor();
    await page.getByRole('alert').getByText(/Browser storage is full/).waitFor();
    console.log('PASS [recovery] Restored folios keep their own figures, and unsaved figures are reported');
  } finally {
    await context.close();
  }
}

async function verifyIndependentRestores(browser, url) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.goto(new URL('/', url).href, { waitUntil: 'networkidle' });
    const sample = (id, title) => ({
      id, code: 'RESTORE-001', title, mode: 'Formal Document', status: 'Draft',
      draft: {
        docId: id, activeId: 'cover',
        cover: { 'cov-id': 'RESTORE-001', 'cov-title': title, 'cov-status': 'Draft' },
        sections: [
          { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
          { id: 'ch1', group: 'chapters', label: 'One', type: 'prose', body: title },
        ],
        distributionRows: [], revisionRows: [],
      },
    });
    const key = 'pageworks-workspace-library-v1';
    const read = () => page.evaluate((storageKey) =>
      JSON.parse(localStorage.getItem(storageKey) || '[]'), key);
    const file = (name, ...items) => ({
      name, mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ items })),
    });
    const rows = page.locator('#workspace-library tbody tr');
    await page.setInputFiles('#workspace-file-input', file('initial.json', sample('shared', 'Existing folio')));
    await rows.filter({ hasText: 'Existing folio' }).waitFor();
    assert.deepEqual((await read()).map(({ id }) => id), ['shared']);

    await page.setInputFiles('#workspace-file-input', [
      file('backup-one.json', sample('shared', 'Backup one')),
      file('backup-two.json', sample('shared', 'Backup two')),
    ]);
    await page.getByText(/^Imported 2 folios/).waitFor();
    assert.deepEqual((await read()).map(({ id, draft }) => [id, draft.docId, draft.sections.find(({ id: sectionId }) => sectionId === 'ch1').body]), [
      ['shared-restored-1', 'shared-restored-1', 'Backup one'],
      ['shared-restored-2', 'shared-restored-2', 'Backup two'],
      ['shared', 'shared', 'Existing folio'],
    ]);

    await rows.filter({ hasText: 'Backup one (Restored copy 1)' }).dblclick();
    await page.locator('#cov-title').fill('Edited restored folio');
    await page.locator('button[aria-label*="back to workspace" i]:visible').first().click();
    await rows.filter({ hasText: 'Edited restored folio' }).click({ button: 'right' });
    await page.getByRole('menuitem', { name: 'Delete', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: /Delete/ }).click();
    await rows.filter({ hasText: 'Edited restored folio' }).waitFor({ state: 'detached' });
    assert.deepEqual((await read()).map(({ id, title }) => [id, title]), [
      ['shared-restored-2', 'Backup two (Restored copy 2)'],
      ['shared', 'Existing folio'],
    ]);

    await page.evaluate(([storageKey, entries]) =>
      localStorage.setItem(storageKey, JSON.stringify(entries)), [
      key, [sample('legacy-shared', 'Legacy first'), sample('legacy-shared', 'Legacy second')],
    ]);
    await page.reload({ waitUntil: 'networkidle' });
    await rows.filter({ hasText: 'Legacy second' }).waitFor();
    assert.deepEqual((await read()).map(({ id, title }) => [id, title]), [
      ['legacy-shared', 'Legacy first'],
      ['legacy-shared-restored-1', 'Legacy second'],
    ]);
    console.log('PASS [recovery] Restored copies have separate IDs and can be opened, edited and deleted independently');
  } finally {
    await context.close();
  }
}

async function verifyStaleEditors(browser, url) {
  for (const [kind, first, second] of [
    ['Document', '#cov-title', '#cov-subtitle'],
    ['Deck', '#slide-body-input', '#slide-speaker-notes'],
  ]) {
    const context = await browser.newContext();
    try {
      const a = await context.newPage();
      await a.goto(new URL('/', url).href);
      await a.click('#btn-new-document-top');
      await a.locator('#new-document-popover button', { hasText: new RegExp('^' + kind) }).first().click();
      await a.locator(first).waitFor();
      const b = await context.newPage();
      await b.goto(a.url());
      await b.locator(second).waitFor();
      const stored = () => b.evaluate(() => [
        localStorage.getItem('pageworks-workspace-library-v1'),
        localStorage.getItem('pageworks-formal-doc-draft-v1'),
      ]);
      await a.fill(first, 'Saved in tab A');
      await b.getByText(/This folio changed in another tab/).waitFor();
      const saved = await stored();
      assert.ok(saved[0].includes('Saved in tab A'));
      await b.getByRole('button', { name: 'Dismiss', exact: true }).click();
      await b.fill(second, 'First local edit');
      const recover = b.getByRole('button', { name: 'Download recovery copy' });
      await recover.waitFor();
      await b.fill(second, 'Latest local edit');
      await b.locator('button[aria-label*="back to workspace" i]:visible').first().click();
      await b.locator('#workspace-library').waitFor();
      assert.deepEqual(await stored(), saved, kind + ' must preserve both storage keys');

      const download = b.waitForEvent('download');
      await recover.click();
      const bytes = fs.readFileSync(await (await download).path());
      assert.ok(bytes.includes('Latest local edit'));
      await b.setInputFiles('#workspace-file-input', {
        name: 'recovered.pageworks.json', mimeType: 'application/json', buffer: bytes,
      });
      await b.locator('#workspace-library tbody tr').nth(1).waitFor();
      const rows = JSON.parse((await stored())[0]);
      assert.equal(rows.length, 2);
      assert.notEqual(rows[0].id, rows[1].id);
      assert.ok(JSON.stringify(rows[0]).includes('Latest local edit'));
      assert.ok(JSON.stringify(rows[1]).includes('Saved in tab A'));
      await b.getByRole('button', { name: 'Discard local edits' }).click();
      await b.getByRole('dialog').getByRole('button', { name: 'Discard local edits' }).click();
      await recover.waitFor({ state: 'detached' });
      console.log('PASS [recovery] ' + kind + ' blocks stale saves and restores a separate copy');
    } finally {
      await context.close();
    }
  }
}

async function verifyFullStorage(browser, url) {
  for (const kind of ['Document', 'Deck']) {
    const context = await browser.newContext();
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(6000);
      await page.goto(new URL('/', url).href);
      await page.click('#btn-new-document-top');
      await page.locator('#new-document-popover button', { hasText: new RegExp('^' + kind) }).first().click();
      const field = page.locator(kind === 'Document' ? '#cov-title' : '#writing-surface textarea').first();
      await field.waitFor();
      const edit = 'Latest unsaved edit '.repeat(5).trim();
      // Fill this isolated origin up to the browser's actual storage limit.
      await page.evaluate(() => {
        let size = 0;
        for (let step = 2 ** 22; step >= 1; step /= 2) {
          try {
            localStorage.setItem('e2e-filler', 'x'.repeat(size + step));
            size += step;
          } catch (err) {
            if (err.name !== 'QuotaExceededError') throw err;
          }
        }
      });
      await field.fill(edit);
      const alert = page.getByRole('alert').getByText(/Browser storage is full/);
      await alert.waitFor();
      const back = page.locator('button[aria-label*="back to workspace" i]:visible').first();
      const row = page.locator('#workspace-library tbody tr').first();
      await back.click();
      await row.dblclick();
      assert.equal(await field.inputValue(), edit, kind + ' retains the edit');
      await page.evaluate(() => localStorage.removeItem('e2e-filler'));
      await back.click();
      await row.waitFor();
      await alert.waitFor({ state: 'hidden' });
      await page.reload();
      await row.dblclick();
      assert.equal(await field.inputValue(), edit, kind + ' saves after space returns');
      console.log('PASS [recovery] ' + kind + ' survives full storage and retry');

      if (kind === 'Document') {
        const other = await context.newPage();
        await other.goto(new URL('/', url).href, { waitUntil: 'networkidle' });
        // Refuse this tab's writes while the second tab can still save.
        await page.evaluate(() => {
          window.restoreWrites = () => { Storage.prototype.setItem = original; };
          const original = Storage.prototype.setItem;
          Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
        });
        await field.fill('Local changes');
        await alert.waitFor();
        await other.evaluate(() => {
          const key = 'pageworks-formal-doc-draft-v1';
          const draft = JSON.parse(localStorage.getItem(key));
          draft.cover['cov-title'] = 'Other tab';
          localStorage.setItem(key, JSON.stringify(draft));
        });
        await page.getByRole('alert').getByText(/Another tab changed/).waitFor();
        await page.evaluate(() => window.restoreWrites());
        await back.click();
        await row.dblclick();
        assert.equal(await field.inputValue(), 'Local changes');
        assert.equal(await other.evaluate(() =>
          JSON.parse(localStorage.getItem('pageworks-formal-doc-draft-v1')).cover['cov-title']
        ), 'Other tab');
      }
    } finally {
      await context.close();
    }
  }
}

async function verifyReleaseRecovery(browser, url) {
  const home = new URL('/', url).href;
  const key = 'pageworks-workspace-library-v1';
  const start = async (pattern, answers) => {
    const context = await browser.newContext({ viewport: { width: 390, height: 800 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    let asked = 0;
    await page.route(pattern, (route) => {
      asked += 1;
      return asked <= answers
        ? route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html>' })
        : route.continue();
    });
    return { context, page };
  };

  // The entry script is missing for a moment: the app starts by itself.
  let { context, page } = await start(/\/assets\/index-[^/]+\.js$/, 1);
  await page.goto(home);
  await page.locator('#btn-new-document-top').waitFor({ timeout: 10000 });

  // An open tab needs an editor file that the release replaced: it reloads into the document.
  let asked = 0;
  await page.route(/\/assets\/DocumentEditor-[^/]+\.js$/, (route) => {
    asked += 1;
    return asked === 1 ? route.fulfill({ status: 404, body: '' }) : route.continue();
  });
  await page.locator('#btn-new-document-top').click();
  await page.getByRole('menuitem').first().click();
  await page.locator('#writing-surface').waitFor({ timeout: 10000 });
  assert.equal(asked >= 2, true, 'Recovery: the editor file must be requested again');
  assert.equal(await page.evaluate((k) => JSON.parse(localStorage.getItem(k)).length, key), 1, 'Recovery: saved work must remain');
  await context.close();

  // The file stays missing: tries end, and the message explains what to do.
  ({ context, page } = await start(/\/assets\/index-[^/]+\.js$/, Infinity));
  await page.addInitScript(() => {
    sessionStorage.setItem('pageworks-recovery-v1', JSON.stringify({ count: 3, at: Date.now() }));
  });
  await page.goto(home);
  await page.getByRole('alert').getByText(/Your saved work is still in this browser/).waitFor();
  await assertNoHorizontalOverflow(page, 'Recovery message (390px)');
  await runAxe(page, 'Recovery message');
  await context.close();
  console.log('PASS [recovery] A missing app file never leaves the app blank');
}

async function verifyFirstOfflineStart(browser, url) {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await page.goto(new URL('/', url).href, { waitUntil: 'networkidle' });
    const active = page.evaluate(async () => {
      const { active: worker } = await navigator.serviceWorker.ready;
      if (worker.state !== 'activated') {
        await new Promise((resolve) => {
          worker.addEventListener('statechange', () => worker.state === 'activated' && resolve());
        });
      }
      const page = await caches.match('/');
      return Boolean(page) && !page.redirected;
    });
    assert.equal(await active, true, 'Offline: the stored start page must not be a redirected answer');
    await context.setOffline(true);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('#btn-new-document-top').waitFor({ timeout: 5000 });
    console.log('PASS [offline] App starts offline after one online visit');
  } finally {
    await context.close();
  }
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

function collectSearchMetrics(el) {
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const ps = getComputedStyle(el, '::placeholder');
  const properties = [
    'width', 'height', 'minWidth', 'maxWidth', 'boxSizing', 'display',
    'paddingLeft', 'paddingRight', 'borderLeftWidth', 'borderRightWidth',
    'appearance', 'overflowX', 'textIndent', 'direction', 'fontFamily',
    'fontSize', 'fontStyle', 'fontWeight', 'fontStretch', 'fontVariant',
    'fontKerning', 'letterSpacing', 'wordSpacing', 'lineHeight',
  ];
  const styles = (style) => Object.fromEntries(properties.map((name) => [name, style[name]]));
  const parent = el.parentElement;
  const field = parent?.getBoundingClientRect();
  const main = document.querySelector('#main-workspace');
  const canvas = document.createElement('canvas').getContext('2d');
  const requestedFont = `${ps.fontStyle} ${ps.fontWeight} ${ps.fontSize} ${ps.fontFamily}`;
  canvas.font = requestedFont;
  const text = canvas.measureText(el.placeholder);
  return {
    userAgent: navigator.userAgent,
    devicePixelRatio,
    viewport: { innerWidth, innerHeight, clientWidth: document.documentElement.clientWidth },
    main: main ? { clientWidth: main.clientWidth, offsetWidth: main.offsetWidth, scrollWidth: main.scrollWidth, scrollTop: main.scrollTop } : null,
    input: {
      rectWidth: r.width, rectHeight: r.height, clientWidth: el.clientWidth,
      offsetWidth: el.offsetWidth, scrollWidth: el.scrollWidth, clientLeft: el.clientLeft,
      valueLength: el.value.length, styles: styles(cs),
      cssContentWidth: r.width - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth)
        - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
    },
    field: field ? { width: field.width, height: field.height, left: field.left, right: field.right } : null,
    placeholder: styles(ps),
    nativeDecorations: Object.fromEntries(
      ['::-webkit-search-decoration', '::-webkit-search-cancel-button', '::-webkit-search-results-decoration']
        .map((pseudo) => [pseudo, styles(getComputedStyle(el, pseudo))])
    ),
    fonts: {
      status: document.fonts.status,
      requestedCanvasFont: requestedFont,
      resolvedCanvasFont: canvas.font,
      notoSansAvailable: document.fonts.check(`${ps.fontWeight} ${ps.fontSize} "Noto Sans"`, el.placeholder),
      textWidth: text.width, actualBoundingBoxLeft: text.actualBoundingBoxLeft,
      actualBoundingBoxRight: text.actualBoundingBoxRight,
    },
  };
}

async function measureNativeSearchText(page, context) {
  // Chromium search controls may report clientWidth excluding CSS padding.
  // Measure the UA editing viewport itself, including the space reserved for
  // native decorations. Fail closed if the browser changes its native tree.
  const session = await context.newCDPSession(page);
  try {
    await session.send('DOM.enable');
    const { root } = await session.send('DOM.getDocument', { depth: 0 });
    const { nodeId } = await session.send('DOM.querySelector', {
      nodeId: root.nodeId, selector: '#library-search',
    });
    assert.ok(nodeId, 'T4 F02: search control missing from Chromium DOM');
    const { node } = await session.send('DOM.describeNode', { nodeId, depth: -1, pierce: true });
    const shadow = node.shadowRoots?.find((entry) => entry.shadowRootType === 'user-agent');
    assert.ok(shadow, 'T4 F02: native search shadow root missing');
    const descendants = [];
    const walk = (entry) => {
      descendants.push(entry);
      for (const child of entry.children || []) walk(child);
    };
    walk(shadow);
    const attribute = (entry, name) => {
      const attrs = entry.attributes || [];
      for (let i = 0; i < attrs.length; i += 2) {
        if (attrs[i] === name) return attrs[i + 1];
      }
      return undefined;
    };
    const editor = descendants.find((entry) => attribute(entry, 'id') === 'editing-view-port');
    const placeholder = descendants.find((entry) => attribute(entry, 'pseudo') === '-webkit-input-placeholder');
    assert.ok(editor && placeholder, 'T4 F02: native editor or placeholder missing; review Chromium DOM before updating this test');
    const text = placeholder.children?.find((entry) => entry.nodeType === 3);
    assert.equal(text?.nodeValue, 'Search folios', 'T4 F02: expected full native placeholder text');
    const bounds = async (entry) => {
      const { model } = await session.send('DOM.getBoxModel', { backendNodeId: entry.backendNodeId });
      const xs = model.content.filter((_, i) => i % 2 === 0);
      const ys = model.content.filter((_, i) => i % 2 === 1);
      const left = Math.min(...xs);
      const right = Math.max(...xs);
      const top = Math.min(...ys);
      const bottom = Math.max(...ys);
      assert.ok([left, right, top, bottom].every(Number.isFinite) && right > left && bottom > top,
        `T4 F02: invalid native content bounds ${JSON.stringify(model.content)}`);
      return { left, right, top, bottom, width: right - left, height: bottom - top };
    };
    return { input: await bounds(node), editor: await bounds(editor), placeholder: await bounds(placeholder), text: await bounds(text) };
  } finally {
    await session.detach();
  }
}

async function logSearchFailureDetails(page, context, label) {
  // Inspect the actual native shadow tree rather than assuming clientWidth is
  // the editable text box. These diagnostics cannot override a failed assertion.
  let session;
  try {
    session = await context.newCDPSession(page);
    await session.send('DOM.enable');
    const { root } = await session.send('DOM.getDocument', { depth: 0 });
    const { nodeId } = await session.send('DOM.querySelector', {
      nodeId: root.nodeId, selector: '#library-search',
    });
    const { node } = await session.send('DOM.describeNode', { nodeId, depth: -1, pierce: true });
    const nodes = [];
    const walk = async (entry) => {
      if (nodes.length >= 24) return;
      const detail = {
        nodeName: entry.nodeName, localName: entry.localName,
        shadowRootType: entry.shadowRootType || null,
        attributes: entry.attributes || [],
        text: entry.nodeType === 3 ? entry.nodeValue : undefined,
      };
      try {
        const { model } = await session.send('DOM.getBoxModel', { backendNodeId: entry.backendNodeId });
        detail.box = {
          width: model.width, height: model.height,
          content: model.content, padding: model.padding, border: model.border,
        };
      } catch (error) {
        detail.boxUnavailable = String(error);
      }
      nodes.push(detail);
      for (const child of [...(entry.shadowRoots || []), ...(entry.children || []), ...(entry.pseudoElements || [])]) {
        await walk(child);
      }
    };
    await walk(node);
    console.log(`DIAGNOSTIC [T4 F02 native search box] ${label}: ${JSON.stringify(nodes)}`);
  } catch (error) {
    console.log(`DIAGNOSTIC [T4 F02 native search box unavailable] ${label}: ${String(error)}`);
  } finally {
    if (session) await session.detach().catch(() => {});
  }
  // Only the synthetic, empty search input is captured. Keep the small PNG
  // in the existing job log; no new artifact store or workflow is needed.
  try {
    const png = await page.locator('#library-search').screenshot({ timeout: 5000 });
    const encoded = png.toString('base64');
    if (encoded.length <= 24000) {
      console.log(`DIAGNOSTIC [T4 F02 search PNG base64] ${label}: ${encoded}`);
    } else {
      console.log(`DIAGNOSTIC [T4 F02 search PNG omitted] ${label}: capture exceeds bounded log size`);
    }
  } catch (error) {
    console.log(`DIAGNOSTIC [T4 F02 search PNG unavailable] ${label}: ${String(error)}`);
  }
}

async function verifyPopulatedWorkspaceReflow(browser) {
  // T4 / F02: use a separate context so fixtures and selection cannot affect
  // the existing empty-workspace, import, editor, or offline checks.
  const context = await browser.newContext({ viewport: { width: 320, height: 640 } });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    const response = await page.goto(BASE_URL, { waitUntil: 'networkidle' });
    assert.ok(response?.ok(), 'T4 F02: workspace must load successfully');
    const manifest = await context.request.get(`${BASE_URL}build-info.json`);
    assert.ok(manifest.ok(), `T4 F02: build-info.json HTTP ${manifest.status()}`);
    const build = await manifest.json();
    assert.match(String(build.sha), /^[0-9a-f]{40}$/i, 'T4 F02: expected exact build SHA');
    console.log(`T4 F02 provenance: ${BASE_URL} sha=${build.sha}, Chromium=${browser.version()}, Node=${process.version}`);
    const fixtureTitles = Array.from({ length: 6 }, (_, i) => `T4 Synthetic Folio ${i + 1}`);
    await page.locator('#workspace-file-input').setInputFiles(
      fixtureTitles.map((title, i) => ({
        name: `t4-folio-${i + 1}.md`,
        mimeType: 'text/markdown',
        buffer: Buffer.from(`# ${title}\n\nSynthetic regression fixture ${i + 1}.\n`),
      }))
    );
    const rows = page.locator('#workspace-library-surface tr[data-row-id]');
    await page.waitForFunction(() => document.querySelectorAll('#workspace-library-surface tr[data-row-id]').length === 6);
    for (const title of fixtureTitles) {
      await rows.getByText(title, { exact: true }).waitFor({ state: 'visible' });
    }
    console.log('PASS [T4 F02 fixture] six isolated synthetic Markdown folios imported');

    const rect = (selector) => page.locator(selector).evaluate((el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
    });
    const settle = () => page.evaluate(async () => {
      await document.fonts.ready;
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const expectContained = (box, bounds, label) => {
      assert.ok(box.width > 0 && box.height > 0, `${label}: missing geometry ${JSON.stringify(box)}`);
      assert.ok(box.left >= bounds.left - 1 && box.right <= bounds.right + 1,
        `${label}: expected horizontal containment, actual=${JSON.stringify(box)}, bounds=${JSON.stringify(bounds)}`);
    };
    const checkOverflow = async (label) => {
      const actual = await page.evaluate(() => {
        const main = document.querySelector('#main-workspace');
        return {
          root: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          main: main ? main.scrollWidth - main.clientWidth : Infinity,
        };
      });
      assert.ok(actual.root <= 1 && actual.main <= 1, `${label}: horizontal overflow ${JSON.stringify(actual)}`);
    };

    for (const width of [320, 359, 360, 479, 480]) {
      const label = `T4 F02 ${width}x640`;
      await page.setViewportSize({ width, height: 640 });
      // Reload clears selection and returns to the actual expanded header.
      await page.reload({ waitUntil: 'networkidle' });
      await page.locator('#workspace-launchpad[data-measured="true"]').waitFor();
      await page.locator('#library-search').waitFor();
      assert.equal(await rows.count(), 6, `${label}: populated fixture must survive reload`);
      await page.locator('#main-workspace').evaluate((el) => { el.scrollTop = 0; });
      await page.locator('#workspace-launchpad[data-collapsed="false"]').waitFor();
      await settle();
      await checkOverflow(`${label} expanded`);
      const search = await rect('.pw-lp-field');
      for (const id of ['#btn-new-document-top', '#btn-import-file']) {
        const box = await rect(id);
        expectContained(box, search, `${label} expanded ${id} vs search`);
        expectContained(box, { left: 0, right: width }, `${label} expanded ${id} vs viewport`);
      }
      console.log(`PASS [T4 F02 hero] ${width}px: both CTAs inside search bounds ${search.left.toFixed(2)}..${search.right.toFixed(2)}px; no container overflow`);

      // Drive the real scroll-linked FLIP state, not a forced CSS class.
      const scroll = await page.locator('#main-workspace').evaluate((el) => {
        const travel = el.scrollHeight - el.clientHeight;
        el.scrollTop = el.scrollHeight;
        return travel;
      });
      assert.ok(scroll > 0, `${label}: fixture must allow scrolling`);
      await page.locator('#workspace-launchpad[data-collapsed="true"]').waitFor();
      await settle();
      await checkOverflow(`${label} collapsed`);
      const sticky = await page.locator('#library-search').evaluate((el) => {
        const r = el.getBoundingClientRect();
        const cs = getComputedStyle(el);
        const placeholderStyle = getComputedStyle(el, '::placeholder');
        const canvas = document.createElement('canvas').getContext('2d');
        canvas.font = `${placeholderStyle.fontStyle} ${placeholderStyle.fontWeight} ${placeholderStyle.fontSize} ${placeholderStyle.fontFamily}`;
        const textWidth = canvas.measureText(el.placeholder).width;
        // Use the border box, not engine-dependent clientWidth, to remove CSS padding once.
        const contentWidth = r.width - parseFloat(cs.borderLeftWidth) - parseFloat(cs.borderRightWidth)
          - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const clips = [];
        for (let ancestor = el.parentElement; ancestor; ancestor = ancestor.parentElement) {
          const style = getComputedStyle(ancestor);
          if (!/^(hidden|clip|auto|scroll)$/.test(style.overflowX)) continue;
          const a = ancestor.getBoundingClientRect();
          const left = a.left + ancestor.clientLeft;
          const right = left + ancestor.clientWidth;
          if (r.left < left - 1 || r.right > right + 1) {
            clips.push({ id: ancestor.id || ancestor.tagName, left, right });
          }
        }
        return {
          placeholder: el.placeholder, textWidth, contentWidth, clips,
          left: r.left, right: r.right,
          hit: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === el,
        };
      });
      const searchMetrics = await page.locator('#library-search').evaluate(collectSearchMetrics);
      console.log(`DIAGNOSTIC [T4 F02 search metrics] ${label}: ${JSON.stringify(searchMetrics)}`);
      const native = await measureNativeSearchText(page, context);
      console.log(`DIAGNOSTIC [T4 F02 native text viewport] ${label}: ${JSON.stringify(native)}`);
      const nativeFits = sticky.textWidth > 0
        && sticky.contentWidth >= sticky.textWidth
        && native.editor.width >= sticky.textWidth
        && native.text.left >= native.editor.left - 1
        && native.text.right <= native.editor.right + 1
        && native.text.left >= native.placeholder.left - 1
        && native.text.right <= native.placeholder.right + 1
        && native.editor.left >= native.input.left - 1
        && native.editor.right <= native.input.right + 1;
      if (!nativeFits) {
        await logSearchFailureDetails(page, context, label);
      }
      assert.equal(sticky.placeholder, 'Search folios', `${label}: expected search placeholder`);
      assert.ok(nativeFits,
        `${label}: search text clipped ${JSON.stringify({ ...sticky, native })}`);
      assert.equal(sticky.clips.length, 0, `${label}: search clipped by ancestor ${JSON.stringify(sticky)}`);
      assert.ok(sticky.left >= -1 && sticky.right <= width + 1 && sticky.hit,
        `${label}: sticky input outside viewport or not pointer-reachable ${JSON.stringify(sticky)}`);

      // Start at the actual skip link, then traverse the header using Tab.
      // Programmatic focus of the search itself would not establish keyboard reachability.
      await page.locator('a[href="#main-workspace"]').focus();
      const stops = [];
      for (let i = 0; i < 12; i++) {
        await page.keyboard.press('Tab');
        const focus = await page.evaluate(() => {
          const active = document.activeElement;
          return { id: active?.id || '', inHeader: Boolean(active?.closest('#workspace-launchpad')) };
        });
        if (!focus.inHeader) break;
        stops.push(focus.id);
        assert.equal(await page.locator('#workspace-launchpad').getAttribute('data-collapsed'), 'true',
          `${label}: header expanded during keyboard traversal`);
      }
      assert.ok(stops.includes('library-search') && stops.includes('btn-new-document-top') && stops.includes('btn-theme-toggle'),
        `${label}: required header keyboard stops missing ${JSON.stringify(stops)}`);
      assert.equal(stops.includes('btn-import-file'), width >= 480,
        `${label}: unexpected sticky import keyboard reachability ${JSON.stringify(stops)}`);
      console.log(`PASS [T4 F02 sticky search] ${width}px: ${sticky.textWidth.toFixed(2)}px text within ${sticky.contentWidth.toFixed(2)}px CSS content / ${native.editor.width.toFixed(2)}px native text viewport, no ancestor clipping, hit-test and Tab traversal; import=${stops.includes('btn-import-file')}`);

      // A real row click creates the single-selection action strip.
      const row = rows.nth(2);
      await row.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await settle();
      await row.locator('td:visible').first().click();
      await row.waitFor();
      assert.equal(await row.getAttribute('aria-selected'), 'true', `${label}: expected selected row`);
      const clear = page.getByRole('button', { name: 'Clear', exact: true });
      await clear.waitFor({ state: 'visible' });
      const selection = await clear.evaluate((el) => {
        const inner = el.parentElement;
        const strip = inner?.parentElement;
        if (!strip || !inner) throw new Error('T4 F02: selection strip missing');
        const bounds = (node) => {
          const r = node.getBoundingClientRect();
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: r.width, height: r.height };
        };
        return {
          strip: bounds(strip), inner: bounds(inner),
          overflow: strip.scrollWidth - strip.clientWidth,
          buttons: [...inner.querySelectorAll('button')].map((button) => ({
            name: button.textContent.trim(), ...bounds(button),
          })),
        };
      });
      assert.ok(selection.overflow <= 1, `${label}: selection strip overflow ${JSON.stringify(selection)}`);
      assert.deepEqual(selection.buttons.map((b) => b.name), ['Open', 'Duplicate', 'Delete', 'Clear'],
        `${label}: expected four selection actions`);
      for (const button of selection.buttons) {
        expectContained(button, selection.inner, `${label} selection ${button.name} vs inner box`);
        expectContained(button, selection.strip, `${label} selection ${button.name} vs strip`);
        assert.ok(button.width >= 44 && button.height >= 44 &&
          button.top >= selection.strip.top - 1 && button.bottom <= selection.strip.bottom + 1,
        `${label}: selection target clipped or smaller than 44x44 ${JSON.stringify(button)}`);
      }
      console.log(`PASS [T4 F02 selection] ${width}px: all four 44px-minimum actions contained in ${selection.strip.width.toFixed(2)}px strip`);

      const action = row.locator('button[aria-label^="Actions for "]');
      await action.evaluate((el) => el.scrollIntoView({ block: 'center' }));
      await settle();
      const cell = await action.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const td = el.closest('td');
        const header = td?.closest('table')?.querySelector('thead th:last-child');
        if (!td || !header) throw new Error('T4 F02: Actions cell/header missing');
        const contentBounds = (node) => {
          const box = node.getBoundingClientRect();
          const style = getComputedStyle(node);
          return {
            left: box.left + parseFloat(style.borderLeftWidth) + parseFloat(style.paddingLeft),
            right: box.right - parseFloat(style.borderRightWidth) - parseFloat(style.paddingRight),
          };
        };
        return {
          left: r.left, right: r.right, width: r.width, height: r.height,
          td: contentBounds(td), header: contentBounds(header),
          hit: el.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)),
        };
      });
      expectContained(cell, cell.td, `${label} Actions vs cell content`);
      expectContained(cell, cell.header, `${label} Actions vs header content`);
      assert.ok(cell.width >= 44 && cell.height >= 44 && cell.hit,
        `${label}: Actions target smaller than 44x44 or not pointer-reachable ${JSON.stringify(cell)}`);
      console.log(`PASS [T4 F02 Actions] ${width}px: ${cell.width.toFixed(2)}x${cell.height.toFixed(2)}px button contained in cell/header and hit-test passed`);
    }
    assert.deepEqual(errors, [], `T4 F02: uncaught page errors ${JSON.stringify(errors)}`);
    console.log('PASS [T4 F02] all four populated-workspace regressions at 320/359/360/479/480px');
  } finally {
    await context.close();
  }
}

// Issue #230: the first Tab stop in each editor is a skip link that moves focus to the writing
// surface without changing the route hash, with the solid 2px focus ring (D04 §5.2.4).
async function verifySkipLink(page, label) {
  await page.setViewportSize({ width: 1440, height: 900 });
  const hashBefore = await page.evaluate(() => location.hash);
  // Tab order is DOM order for tabindex >= 0, so the first tabbable element is the first Tab stop.
  const first = await page.evaluate(() => {
    const el = [...document.querySelectorAll('a[href], button, input, textarea, select, [tabindex]')].find(
      (e) => e.tabIndex >= 0 && !e.hasAttribute('disabled')
    );
    return { text: el?.textContent?.trim() ?? '', href: el?.getAttribute('href') ?? '' };
  });
  assert.equal(first.text, 'Skip to writing surface', `${label}: the first Tab stop must be the skip link (got "${first.text}")`);
  assert.equal(first.href, '#writing-surface', `${label}: skip link target`);
  // Keyboard focus on the link: solid ring of at least 2px (D04 §5.2.4), then Enter activates it.
  await page.keyboard.press('Shift+Tab');
  await page.evaluate(() => document.querySelector('a[href="#writing-surface"]').focus());
  const ring = await page.evaluate(() => {
    const cs = getComputedStyle(document.activeElement);
    return { style: cs.outlineStyle, width: cs.outlineWidth };
  });
  assert.equal(ring.style, 'solid', `${label}: skip link focus ring must be solid`);
  assert.ok(parseFloat(ring.width) >= 2, `${label}: skip link focus ring must be >= 2px (got ${ring.width})`);
  await page.keyboard.press('Enter');
  const after = await page.evaluate(() => ({ id: document.activeElement?.id ?? '', hash: location.hash }));
  assert.equal(after.id, 'writing-surface', `${label}: Enter on the skip link must focus #writing-surface (got "${after.id}")`);
  assert.equal(after.hash, hashBefore, `${label}: the skip link must not change the route hash`);
  console.log(`PASS [a11y] ${label} skip link is the first Tab stop, has a solid 2px focus ring, focuses #writing-surface and keeps the route hash`);
}

// Issue #229: the Document gutter "Insert block" trigger must lie inside the viewport and every
// clipping ancestor at 320, 390, 639 and 640 px, and stay keyboard operable (Enter opens, Escape closes).
async function verifyGutterTrigger(page, label) {
  // Select a chapter at desktop width so the Markdown textarea is mounted; the selection survives resizing.
  await page.setViewportSize({ width: 1440, height: 900 });
  if (!(await page.locator('#section-textarea').count())) {
    const outlines = page.locator('[aria-label="Outlines"]').first();
    if ((await outlines.getAttribute('aria-selected')) !== 'true' && (await outlines.getAttribute('aria-pressed')) !== 'true') await outlines.click();
    await page.click('#btn-add-section');
    if (!(await page.locator('#section-textarea').count())) await page.locator('section[aria-label="Chapters"] button').first().click();
    await page.waitForSelector('#section-textarea', { state: 'attached', timeout: 5000 });
  }
  for (const width of [320, 390, 639, 640]) {
    await page.setViewportSize({ width, height: 844 });
    await page.locator('#section-textarea').click();
    await page.waitForSelector('#btn-slash-trigger', { state: 'visible', timeout: 5000 });
    const fit = await page.evaluate(() => {
      const el = document.getElementById('btn-slash-trigger');
      const r = el.getBoundingClientRect();
      const problems = [];
      if (r.left < 0 || r.right > window.innerWidth) problems.push(`viewport (left ${r.left}, right ${r.right}, width ${window.innerWidth})`);
      for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
        const o = getComputedStyle(a);
        if (o.overflowX === 'visible' && o.overflowY === 'visible') continue;
        const c = a.getBoundingClientRect();
        if (r.left < c.left - 0.5 || r.right > c.right + 0.5) problems.push(`clipping ancestor ${a.tagName.toLowerCase()}${a.id ? `#${a.id}` : ''} (${c.left}..${c.right})`);
      }
      return { left: r.left, right: r.right, problems };
    });
    assert.deepEqual(fit.problems, [], `${label} gutter trigger at ${width}px is clipped: ${JSON.stringify(fit)}`);
    await page.focus('#btn-slash-trigger');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.getElementById('btn-slash-trigger')?.getAttribute('aria-expanded') === 'true', null, { timeout: 5000 });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.getElementById('btn-slash-trigger')?.getAttribute('aria-expanded') !== 'true', null, { timeout: 5000 });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  console.log(`PASS [a11y] ${label} gutter trigger fits the viewport and clipping ancestors at 320/390/639/640 px and opens and closes by keyboard`);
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

async function assertValidMenuStructure(page, menuSelector, label) {
  const result = await page.evaluate((sel) => {
    const menu = document.querySelector(sel);
    if (!menu) return { ok: false, reason: `Menu ${sel} not found` };
    if (menu.getAttribute('role') !== 'menu') {
      return { ok: false, reason: `Expected role="menu" on ${sel}` };
    }
    const validTopRoles = new Set(['menuitem', 'menuitemcheckbox', 'menuitemradio', 'group', 'separator']);
    for (const child of Array.from(menu.children)) {
      const role = child.getAttribute('role');
      if (!role || !validTopRoles.has(role)) {
        return {
          ok: false,
          reason: `Invalid direct child <${child.tagName.toLowerCase()}> with role="${role}" inside ${sel}`,
        };
      }
      if (role === 'group') {
        const labelledBy = child.getAttribute('aria-labelledby');
        if (!labelledBy || !document.getElementById(labelledBy)) {
          return { ok: false, reason: `role="group" inside ${sel} missing valid aria-labelledby` };
        }
      }
    }
    return { ok: true };
  }, menuSelector);
  assert.equal(result.ok, true, `${label}: ${result.reason || 'invalid ARIA menu structure'}`);
}

async function verifyActionMenuKeyboardCycle(page, { triggerLocator, menuSelector, label, openKey = 'Enter', expectSeparator = false, expectGroups = 0 }) {
  assert.equal(await triggerLocator.getAttribute('aria-haspopup'), 'menu', `${label}: trigger missing aria-haspopup="menu"`);
  assert.equal(await triggerLocator.getAttribute('aria-expanded'), 'false', `${label}: trigger aria-expanded should be false when closed`);

  await triggerLocator.focus();
  await page.keyboard.press(openKey);
  await page.waitForSelector(menuSelector, { timeout: 5000 });

  const menuId = await page.locator(menuSelector).getAttribute('id');
  assert.equal(await triggerLocator.getAttribute('aria-expanded'), 'true', `${label}: trigger aria-expanded should be true when open`);
  if (menuId) {
    assert.equal(await triggerLocator.getAttribute('aria-controls'), menuId, `${label}: trigger aria-controls must match open menu id`);
  }

  await assertValidMenuStructure(page, menuSelector, label);
  if (expectSeparator) {
    const sepCount = await page.locator(`${menuSelector} [role="separator"]`).count();
    assert.ok(sepCount >= 1, `${label}: expected at least one role="separator"`);
  }
  if (expectGroups > 0) {
    const grpCount = await page.locator(`${menuSelector} [role="group"][aria-labelledby]`).count();
    assert.equal(grpCount, expectGroups, `${label}: expected ${expectGroups} labeled role="group" elements`);
  }

  // Verify focus landed on first enabled menuitem with roving tabIndex=0
  const initialFocusState = await page.evaluate((sel) => {
    const menu = document.querySelector(sel);
    const items = Array.from(menu.querySelectorAll('[role="menuitem"]'));
    const enabled = items.filter((el) => !el.disabled && el.getAttribute('aria-disabled') !== 'true');
    const active = document.activeElement;
    const tabZeroCount = items.filter((el) => el.tabIndex === 0).length;
    return {
      isFirstEnabled: enabled.length > 0 && active === enabled[0],
      activeText: (active?.textContent || '').trim(),
      firstEnabledText: (enabled[0]?.textContent || '').trim(),
      lastEnabledText: (enabled[enabled.length - 1]?.textContent || '').trim(),
      enabledCount: enabled.length,
      tabZeroCount,
    };
  }, menuSelector);
  assert.equal(
    initialFocusState.isFirstEnabled,
    true,
    `${label}: expected focus on first enabled menuitem "${initialFocusState.firstEnabledText}", got "${initialFocusState.activeText}"`
  );
  assert.equal(initialFocusState.tabZeroCount, 1, `${label}: expected exactly one item with roving tabIndex=0`);

  // Let hover/focus-within CSS width transitions settle before axe-core target-size audit
  await page.waitForTimeout(200);
  await runAxe(page, `${label} (Open)`);

  // ArrowDown moves to next enabled item; End jumps to last; Home jumps to first; ArrowUp wraps to last
  if (initialFocusState.enabledCount > 1) {
    await page.keyboard.press('ArrowDown');
    const afterDown = await page.evaluate(() => (document.activeElement?.textContent || '').trim());
    assert.notEqual(afterDown, initialFocusState.firstEnabledText, `${label}: ArrowDown did not advance focus`);

    await page.keyboard.press('End');
    const afterEnd = await page.evaluate(() => (document.activeElement?.textContent || '').trim());
    assert.equal(afterEnd, initialFocusState.lastEnabledText, `${label}: End did not focus last enabled item`);

    await page.keyboard.press('ArrowDown');
    const afterWrap = await page.evaluate(() => (document.activeElement?.textContent || '').trim());
    assert.equal(afterWrap, initialFocusState.firstEnabledText, `${label}: ArrowDown did not wrap to first enabled item`);

    await page.keyboard.press('ArrowUp');
    const afterUpWrap = await page.evaluate(() => (document.activeElement?.textContent || '').trim());
    assert.equal(afterUpWrap, initialFocusState.lastEnabledText, `${label}: ArrowUp did not wrap to last enabled item`);

    await page.keyboard.press('Home');
    const afterHome = await page.evaluate(() => (document.activeElement?.textContent || '').trim());
    assert.equal(afterHome, initialFocusState.firstEnabledText, `${label}: Home did not focus first enabled item`);
  }

  // Escape closes menu and restores focus to exact trigger button
  await page.keyboard.press('Escape');
  await page.waitForSelector(menuSelector, { state: 'detached', timeout: 5000 });
  assert.equal(await triggerLocator.getAttribute('aria-expanded'), 'false', `${label}: aria-expanded did not reset after Escape`);
  const focusRestored = await triggerLocator.evaluate((el) => document.activeElement === el);
  assert.equal(focusRestored, true, `${label}: Escape did not restore focus to exact trigger button`);

  // ArrowUp on trigger opens with focus on last enabled item
  await page.keyboard.press('ArrowUp');
  await page.waitForSelector(menuSelector, { timeout: 5000 });
  const openedLast = await page.evaluate((sel) => {
    const items = Array.from(document.querySelectorAll(`${sel} [role="menuitem"]`));
    const enabled = items.filter((el) => !el.disabled && el.getAttribute('aria-disabled') !== 'true');
    return enabled.length > 0 && document.activeElement === enabled[enabled.length - 1];
  }, menuSelector);
  assert.equal(openedLast, true, `${label}: ArrowUp on trigger did not focus last enabled item`);
  await page.keyboard.press('Escape');
  await page.waitForSelector(menuSelector, { state: 'detached', timeout: 5000 });

  console.log(`PASS [menu] ${label}: keyboard focus, roving tabIndex, ARIA roles, axe-core, and Escape restore verified`);
}

async function runE2eChecks() {
  let browser;
  try {
    browser = await chromium.launch({
      headless: true,
      ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
        ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH }
        : {}),
    });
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

  await verifyPopulatedWorkspaceReflow(browser);

  // 3b. AssetInspectDialog focus trap & return-focus verification (T5)
  await verifyAssetInspectDialogFocusTrap(page);

  // 3c. Preserved damaged work can be downloaded and deleted (#356)
  await verifyPreservedDataNotice(browser, page.url());

  // 3d. Restoring a workspace keeps each document's own figures (#359)
  await verifyFigureRestore(browser, page.url());
  await verifyIndependentRestores(browser, page.url());
  await verifyStaleEditors(browser, page.url());
  await verifyFullStorage(browser, page.url());

  // 3e. The editor's Figures panel keeps its behaviour (#394)
  await verifyFiguresPanel(browser, page.url());
  await verifyStatusFilterOptions(browser, page.url());
  await verifyCompactPreviewHeader(browser, page.url());

  // 3f. A release that leaves a file missing never leaves the app blank (#362)
  await verifyReleaseRecovery(browser, page.url());

  // 4. Markdown import round-trip (sample-formal-doc.md)
  if (fs.existsSync(FIXTURE_MD)) {
    const fileInput = page.locator('#workspace-file-input');
    await fileInput.setInputFiles(FIXTURE_MD);
    await page.getByText('Standards Pageworks E2E Fixture Document').first().waitFor({ timeout: 5000 });
    console.log('PASS [import] Markdown fixture imported cleanly into local workspace');
  }

  // 4b. ActionMenu keyboard, focus, ARIA & axe-core verification on Workspace menus
  await verifyActionMenuKeyboardCycle(page, {
    triggerLocator: page.locator('#btn-new-document-top'),
    menuSelector: '#new-document-popover',
    label: 'WorkspaceNewMenu',
    openKey: 'Enter',
    expectSeparator: true,
    expectGroups: 2,
  });

  // Type-ahead check on WorkspaceNewMenu ('g' -> Governance guide)
  await page.locator('#btn-new-document-top').focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('#new-document-popover');
  await page.keyboard.press('g');
  const typeAheadText = await page.evaluate(() => (document.activeElement?.textContent || '').trim());
  assert.match(typeAheadText, /^Governance guide/i, `WorkspaceNewMenu: type-ahead 'g' expected Governance guide, got "${typeAheadText}"`);
  await page.keyboard.press('Escape');
  await page.waitForSelector('#new-document-popover', { state: 'detached' });
  console.log('PASS [menu] WorkspaceNewMenu: first-letter type-ahead verified');

  // Row actions button & right-click context menu on WorkspaceLibraryTable
  const firstRowActionTrigger = page.locator('#workspace-library button[aria-haspopup="menu"][aria-label^="Actions for "]').first();
  if ((await firstRowActionTrigger.count()) > 0) {
    await verifyActionMenuKeyboardCycle(page, {
      triggerLocator: firstRowActionTrigger,
      menuSelector: '#workspace-row-context-menu',
      label: 'WorkspaceContextMenu (Row trigger)',
      openKey: 'Space',
      expectSeparator: true,
    });
    const firstRow = page.locator('#workspace-library tbody tr').first();
    await firstRow.click({ button: 'right' });
    await page.waitForSelector('#workspace-row-context-menu');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#workspace-row-context-menu', { state: 'detached' });
    const rightClickFocusTag = await page.evaluate(() => document.activeElement?.tagName || '');
    assert.notEqual(rightClickFocusTag, 'BODY', 'WorkspaceContextMenu (right-click): Escape left focus on document.body');
    console.log('PASS [menu] WorkspaceContextMenu: right-click Escape focus restoration verified');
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
  await verifySkipLink(page, 'Document Editor');
  await verifyEditorResponsive(page, 'Document Editor');
  await verifyGutterTrigger(page, 'Document Editor');

  // 5b. DocumentOutlineRail & WorkbenchSidebar ActionMenu keyboard checks
  // Wait for #outline-rail to remount after verifyGutterTrigger restores the desktop viewport.
  const firstChapterTrigger = page.locator('#outline-rail button[aria-haspopup="menu"][aria-label^="Chapter "]').first();
  await firstChapterTrigger.waitFor({ state: 'attached', timeout: 5000 });
  assert.ok((await firstChapterTrigger.count()) >= 1, 'Expected Chapter actions trigger in #outline-rail');
  await verifyActionMenuKeyboardCycle(page, {
    triggerLocator: firstChapterTrigger,
    menuSelector: '#chapter-actions-menu',
    label: 'DocumentOutlineRail Chapter actions',
    openKey: 'Enter',
    expectSeparator: true,
  });
  await verifyActionMenuKeyboardCycle(page, {
    triggerLocator: page.locator('#btn-add-section'),
    menuSelector: '#add-section-menu',
    label: 'DocumentOutlineRail Add section',
    openKey: 'Enter',
  });
  const foliosRailBtn = page.locator('button[data-rail-btn="folios"]').first();
  assert.ok((await foliosRailBtn.count()) >= 1, 'Expected Folio manager rail button in WorkbenchSidebar');
  await foliosRailBtn.click();
  await page.waitForSelector('#btn-create-folio-sidebar', { timeout: 5000 });
  await verifyActionMenuKeyboardCycle(page, {
    triggerLocator: page.locator('#btn-create-folio-sidebar'),
    menuSelector: '#sidebar-create-folio-menu',
    label: 'WorkbenchSidebar Create folio',
    openKey: 'Enter',
  });
  const sidebarFolioTrigger = page.locator('[data-rail-panel="folios"] button[aria-haspopup="menu"][aria-label^="Actions for "]').first();
  assert.ok((await sidebarFolioTrigger.count()) >= 1, 'Expected folio row actions trigger in WorkbenchSidebar');
  await verifyActionMenuKeyboardCycle(page, {
    triggerLocator: sidebarFolioTrigger,
    menuSelector: '#workspace-row-context-menu',
    label: 'WorkbenchSidebar Folio actions',
    openKey: 'Enter',
    expectSeparator: true,
  });
  const outlineRailBtn = page.locator('button[data-rail-btn="outline"]').first();
  if ((await outlineRailBtn.count()) > 0) await outlineRailBtn.click();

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
  await verifySkipLink(page, 'Deck Editor');
  await verifyEditorResponsive(page, 'Deck Editor');

  // 6b. PresentationOutlineRail Slide actions ActionMenu keyboard check
  const firstSlideTrigger = page.locator('#slide-outline-rail button[aria-haspopup="menu"][aria-label="Slide 1 actions"]').first();
  await firstSlideTrigger.waitFor({ state: 'attached', timeout: 5000 });
  await verifyActionMenuKeyboardCycle(page, {
    triggerLocator: firstSlideTrigger,
    menuSelector: '#slide-actions-menu',
    label: 'PresentationOutlineRail Slide actions',
    openKey: 'Enter',
    expectSeparator: true,
  });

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

  // 6b. One online visit is enough to start offline (#366)
  await verifyFirstOfflineStart(browser, BASE_URL);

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
