// Run against a built preview with Playwright, Chromium and Poppler's pdftotext:
// node scripts/e2e/verify-recovery.mjs http://localhost:4173 ./recovery-evidence
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { readFileSync, mkdirSync } from 'node:fs';
import { once } from 'node:events';
import { join } from 'node:path';
import { PDFDocument } from 'pdf-lib';

const { chromium } = createRequire(import.meta.url)('playwright');
const [url, out] = process.argv.slice(2);
assert(url && out, 'Supply a preview URL and evidence directory');
mkdirSync(out, { recursive: true });
const fixture = JSON.parse(readFileSync(new URL('../../tests/fixtures/recovery.pageworks.json', import.meta.url)));
const saved = 'START370 Recovery reference';
const interrupted = 'UNSAVED370';
const backup = join(out, 'recovered.pageworks.json');

async function openFolio(context, file) {
  const page = await context.newPage();
  page.setDefaultTimeout(10000);
  const response = await page.goto(url, { waitUntil: 'networkidle' });
  if (file) {
    assert.equal(await page.locator('#workspace-library tbody tr').count(), 0);
    await page.setInputFiles('#workspace-file-input', file);
  } else {
    assert.ok(response.fromServiceWorker(), 'Offline shell must come from the worker');
  }
  await page.locator('#workspace-library tbody tr').filter({ hasText: 'Recovery reference' }).dblclick();
  await page.locator('#cov-title').waitFor();
  return page;
}

async function snapshot(page) {
  return page.evaluate(() => {
    const items = JSON.parse(localStorage.getItem('pageworks-workspace-library-v1'));
    const assets = JSON.parse(localStorage.getItem('pageworks-workspace-assets-v1'));
    if (items.length !== 1) throw new Error('Expected one recovered folio');
    // Opening the editor can refresh the timestamp without changing content.
    const { updatedAt, ...draft } = items[0].draft;
    return { draft, assets };
  });
}

async function interrupt(page) {
  const readKeys = () => page.evaluate(() => [
    localStorage.getItem('pageworks-formal-doc-draft-v1'),
    localStorage.getItem('pageworks-workspace-library-v1'),
    localStorage.getItem('pageworks-workspace-assets-v1'),
  ]);
  const before = await readKeys();
  assert.ok(before[0]?.includes(saved));
  // Stop synchronously at the first write of the second edit. A thrown storage
  // exception alone would let the app fall back to the other persistence key.
  const session = await page.context().newCDPSession(page);
  await session.send('Debugger.enable');
  await page.evaluate(marker => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (this === localStorage && value.includes(marker)) {
        debugger;
      }
      return write.call(this, key, value);
    };
  }, interrupted);
  const paused = once(session, 'Debugger.paused', { signal: AbortSignal.timeout(10000) });
  const edit = page.fill('#cov-title', interrupted).catch(error => error);
  const [{ callFrames }] = await paused;
  const { result } = await session.send('Debugger.evaluateOnCallFrame', {
    callFrameId: callFrames[0].callFrameId, expression: 'key',
  });
  assert.equal(result.value, 'pageworks-formal-doc-draft-v1');
  console.log('Paused before writing', result.value);
  // Closing a paused target can resume the save. Terminate this JS task first.
  await session.send('Debugger.resume', { terminateOnResume: true });
  assert.deepEqual(await readKeys(), before, 'Interrupted edit changed persisted data');
  console.log('PASS interrupted save left all three storage keys byte-identical');
  await page.close();
  const error = await edit;
  if (error && !/closed|destroyed|terminated/i.test(error.message)) throw error;
}

async function printPdf(page, kind) {
  // Let Pageworks perform its preflight, status checks and print setup.
  // Substitute Chromium Save as PDF only at the native dialog boundary.
  await page.evaluate(() => {
    window.print = () => { window.printRequested = true; };
    window.printRequested = false;
  });
  const button = page.locator('#btn-print-' + kind + '-pdf');
  assert.ok(await button.isEnabled(), await page.locator('#pw-doc-export-panel').innerText());
  await button.click();
  await page.waitForFunction(() => window.printRequested);
  const raw = join(out, kind + '-print.pdf');
  await page.pdf({ path: raw, preferCSSPageSize: true, printBackground: true });
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  const download = page.waitForEvent('download');
  await page.setInputFiles('#input-finish-pdf', raw);
  const path = join(out, kind + '.pdf');
  await (await download).saveAs(path);
  const pdf = await PDFDocument.load(readFileSync(path));
  assert.ok(pdf.getTitle().includes(saved));
  for (const sheet of pdf.getPages()) {
    const size = (box, w, h) => {
      assert.ok(Math.abs(box.width * 25.4 / 72 - w) < 0.8);
      assert.ok(Math.abs(box.height * 25.4 / 72 - h) < 0.8);
    };
    if (kind === 'press') {
      size(sheet.getSize(), 230, 317);
      size(sheet.getTrimBox(), 210, 297);
      size(sheet.getBleedBox(), 216, 303);
    } else size(sheet.getSize(), 210, 297);
  }
  // Independent fixture layout: cover, illustrated chapter, history, back.
  assert.equal(pdf.getPageCount(), 4);
  const pages = execFileSync('pdftotext', ['-layout', path, '-'], { encoding: 'utf8' })
    .split('\f').map(s => s.replace(/\s+/g, ' ').trim());
  console.log(kind, pdf.getPageCount(), 'pages. Last page:', pages[3]);
  assert.ok(pages[0].includes(saved));
  assert.ok(pages[1].includes('Recovery diagram'));
  assert.ok(pages[2].includes('Approved recovery reference'));
  assert.ok(pages[3].includes('Classification: Internal'));
  assert.ok(pages[3].includes(fixture.items[0].draft.backpageSettings.notice));
  assert.ok(pages[3].endsWith('All rights reserved.'));
  assert.ok(!pages.join('').includes(interrupted));
}

const browser = await chromium.launch({ executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH });
try {
  const source = await browser.newContext();
  const page = await openFolio(source, {
    name: 'reference.pageworks.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(fixture)),
  });
  console.log(browser.version(), await page.evaluate(async () => (await fetch('/build-info.json')).json()));
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
  await page.fill('#cov-title', saved);
  await page.waitForFunction(title => {
    const [item] = JSON.parse(localStorage.getItem('pageworks-workspace-library-v1'));
    return item.title === title;
  }, saved);
  const expected = await snapshot(page);
  assert.deepEqual(expected.assets, fixture.workspaceAssets);
  assert.deepEqual(expected.draft.sections, fixture.items[0].draft.sections);
  assert.equal(expected.draft.cover['cov-title'], saved);
  await interrupt(page);
  await source.setOffline(true);
  const reopened = await openFolio(source);
  assert.equal(await reopened.evaluate(() => navigator.onLine), false);
  assert.equal(await reopened.inputValue('#cov-title'), saved);
  assert.deepEqual(await snapshot(reopened), expected);
  console.log('PASS offline recovery');
  await reopened.locator('button[aria-label*="back to workspace" i]:visible').first().click();
  const download = reopened.waitForEvent('download');
  await reopened.click('#btn-backup-json');
  await (await download).saveAs(backup);
  await source.close();

  const restored = await openFolio(await browser.newContext(), backup);
  assert.equal(await restored.inputValue('#cov-title'), saved);
  assert.deepEqual(await snapshot(restored), expected);
  console.log('PASS export and restore');
  await restored.click('#btn-pages-tab-export');
  for (const kind of ['digital', 'press']) await printPdf(restored, kind);
  console.log('PASS both PDFs');
} finally {
  await browser.close();
}
