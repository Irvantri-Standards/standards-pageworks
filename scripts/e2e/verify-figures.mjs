/**
 * Browser regressions for the editor's Figures panel (`DocumentAssetsPanel.tsx`), called by verify-pageworks.mjs.
 *
 * They record how the panel behaves today, before its logic is split out (plan step PW2a): selection, keyboard focus,
 * cancelled actions, replacement of a figure shared by two folios, exports, and an offline reopening.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { PDFDocument } from 'pdf-lib';
import { verifyEditorFigureControlSizes } from './verify-f12-control-sizes.mjs';

const LIBRARY = 'pageworks-workspace-library-v1';
const ASSETS = 'pageworks-workspace-assets-v1';
const NAMES = ['alpha.png', 'beta.png', 'delta.svg', 'gamma.svg'];
const STEMS = NAMES.map((name) => name.split('.')[0]);

const svg = (width) => `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="100" viewBox="0 0 400 100"><rect width="${width}" height="100" fill="#074C96"/></svg>`;
const svgUri = (width) => `data:image/svg+xml;base64,${Buffer.from(svg(width)).toString('base64')}`;
// Two valid one-pixel PNG files with different bytes.
const PNG_1 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';
const PNG_2 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const pngUri = (data) => `data:image/png;base64,${data}`;

const ALPHA_REF = '![Alpha](asset:alpha.png "Wide"){#fig-alpha}';
const FENCE = '```\n![Example](asset:beta.png)\n```';
const DRAFT_BODY = `Opening text.\n\n${ALPHA_REF}\nFigure: Alpha\n\n![Beta](asset:beta.png)\nFigure: Beta\n\n${FENCE}`;
const APPROVED_BODY = '![Shared beta](asset:beta.png)\nFigure: Shared beta';
const START_ASSETS = {
  'alpha.png': pngUri(PNG_1), 'beta.png': pngUri(PNG_1), 'delta.svg': svgUri(400), 'gamma.svg': svgUri(200),
};

function folio(id, title, status, body) {
  const at = '2026-12-01T00:00:00.000Z';
  return {
    id, code: id, title, mode: 'Formal Document', status, createdAt: at, updatedAt: at,
    draft: {
      docId: id, createdAt: at, updatedAt: at, activeId: 'ch1',
      cover: { 'cov-id': id, 'cov-title': title, 'cov-version': 'v1.0.0', 'cov-status': status, 'cov-approver': 'Fixture Reviewer', 'cov-date': '2026-11-30' },
      sections: [
        { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
        { id: 'ch1', group: 'chapters', num: '1', label: 'Scope', type: 'prose', body },
      ],
      distributionRows: [], revisionRows: [], distIncludePdf: false, revIncludePdf: false,
    },
  };
}

const panelOf = (page) => page.locator('#pw-assets-panel');
const card = (page, name) => panelOf(page).locator(`li[data-asset-id="${name}"] button[data-asset-focus-btn]`);
const editorOf = (page) => page.locator('#writing-surface textarea').first();
const dialogOf = (page) => page.locator('dialog[open]');

const selected = (page) =>
  panelOf(page).locator('li[data-asset-id]:has(button[data-asset-focus-btn][aria-pressed="true"])')
    .evaluateAll((items) => items.map((item) => item.dataset.assetId.split('.')[0]));

/** Name of the figure whose row button has focus, or a description of whatever else has it. */
const focused = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    if (el?.matches('[data-asset-focus-btn]')) return el.closest('li').dataset.assetId.split('.')[0];
    return `${el?.tagName}:${el?.getAttribute('aria-label') || el?.id || ''}`;
  });

const stored = (page) =>
  page.evaluate(([library, assets]) => ({
    bodies: Object.fromEntries(
      JSON.parse(localStorage.getItem(library)).map((it) => [it.id, it.draft.sections.find((s) => s.id === 'ch1').body])
    ),
    assets: JSON.parse(localStorage.getItem(assets)),
  }), [LIBRARY, ASSETS]);

async function waitForStored(page, expected, label) {
  for (let i = 0; i < 40 && !isDeepStrictEqual(await stored(page), expected); i++) await page.waitForTimeout(100);
  assert.deepEqual(await stored(page), expected, label);
}

async function openPanel(page) {
  await page.locator('#workspace-library tbody tr').filter({ hasText: 'Figure draft' }).dblclick();
  await page.locator('button[data-rail-btn="figures"]').first().click();
  await panelOf(page).waitFor();
}

async function menuAction(page, name, action) {
  await panelOf(page).getByRole('button', { name: `Actions for ${name}`, exact: true }).click();
  await page.getByRole('menuitem', { name: action, exact: true }).click();
}

async function replace(page, name, file) {
  const chooser = page.waitForEvent('filechooser');
  await menuAction(page, name, 'Replace figure');
  await (await chooser).setFiles(file);
}

async function verifySelection(page, view) {
  const label = `Figures selection (${view})`;
  const expectSelected = async (names, step) => assert.deepEqual(await selected(page), names, `${label}: ${step}`);
  await page.locator(`#btn-assets-view-${view}`).click();
  await card(page, 'alpha.png').click();
  await expectSelected(['alpha'], 'click selects one figure');
  await card(page, 'delta.svg').click({ modifiers: ['Control'] });
  await expectSelected(['alpha', 'delta'], 'Ctrl+click adds a figure');
  await page.locator('#btn-assets-insert-selected', { hasText: 'Insert side-by-side (2)' }).waitFor();
  await card(page, 'alpha.png').click();
  await card(page, 'delta.svg').click({ modifiers: ['Shift'] });
  await expectSelected(['alpha', 'beta', 'delta'], 'Shift+click selects the range');
  assert.equal(await page.locator('#btn-assets-insert-selected').count(), 0, `${label}: three figures cannot be inserted together`);

  await page.locator('#input-assets-search').fill('delta');
  await expectSelected(['delta'], 'a search drops hidden figures from the selection');
  await page.locator('#input-assets-search').fill('');
  await card(page, 'alpha.png').waitFor();
  await expectSelected(['delta'], 'clearing the search does not bring them back');
  await panelOf(page).getByRole('button', { name: 'Clear', exact: true }).click();
  await expectSelected([], 'Clear empties the selection');
}

async function verifyKeyboard(page, view) {
  const label = `Figures keyboard (${view})`;
  const press = async (key, focus, names) => {
    await page.keyboard.press(key);
    assert.equal(await focused(page), focus, `${label}: focus after ${key}`);
    assert.deepEqual(await selected(page), names, `${label}: selection after ${key}`);
  };
  await card(page, 'alpha.png').focus();
  await press('ArrowDown', 'beta', []);
  const ring = await page.evaluate(() => {
    const { outlineStyle, outlineWidth } = getComputedStyle(document.activeElement);
    return `${outlineStyle} ${outlineWidth}`;
  });
  assert.equal(ring, 'solid 2px', `${label}: focus ring`);
  await press('End', 'gamma', []);
  await press('ArrowDown', 'gamma', []);
  await press('Home', 'alpha', []);
  await press('ArrowUp', 'alpha', []);
  await press('Space', 'alpha', ['alpha']);
  await press('Shift+ArrowDown', 'beta', ['alpha', 'beta']);
  await press('Control+a', 'beta', STEMS);
  await press('Escape', 'beta', []);
}

/** Everything opened from a figure's actions menu gives focus back to that figure's actions button (#396). */
async function verifyMenuFocus(page, view) {
  const label = `Figures menu focus (${view})`;
  const returned = async (name, step) => {
    const expected = `BUTTON:Actions for ${name}`;
    for (let i = 0; i < 20 && (await focused(page)) !== expected; i++) await page.waitForTimeout(50);
    assert.equal(await focused(page), expected, `${label}: ${step}`);
  };
  const closeDialog = async (button) => {
    await dialogOf(page).getByRole('button', { name: button, exact: true }).click();
    await dialogOf(page).waitFor({ state: 'detached' });
  };
  const nameField = () => panelOf(page).getByRole('textbox', { name: 'New figure name' });
  const startRename = async (name) => {
    await menuAction(page, name, 'Rename');
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'New figure name');
  };
  const rename = async (name, stem) => {
    await startRename(name);
    await nameField().fill(stem);
    await nameField().press('Enter');
  };
  await page.locator(`#btn-assets-view-${view}`).click();

  await panelOf(page).getByRole('button', { name: 'Actions for alpha.png', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Inspect', exact: true }).focus();
  await page.keyboard.press('Escape');
  await page.getByRole('menu').waitFor({ state: 'detached' });
  await returned('alpha.png', 'Escape in the menu');

  await menuAction(page, 'alpha.png', 'Delete');
  await closeDialog('Cancel');
  await returned('alpha.png', 'cancelled delete');

  await replace(page, 'beta.png', { name: 'new.png', mimeType: 'image/png', buffer: Buffer.from(PNG_2, 'base64') });
  await dialogOf(page).waitFor();
  await closeDialog('Cancel');
  await returned('beta.png', 'cancelled replacement');

  await menuAction(page, 'alpha.png', 'Inspect');
  await dialogOf(page).waitFor();
  await page.keyboard.press('Escape');
  await dialogOf(page).waitFor({ state: 'detached' });
  await returned('alpha.png', 'closed inspector');

  await startRename('alpha.png');
  await nameField().press('Escape');
  await returned('alpha.png', 'rename cancelled with Escape');
  await startRename('alpha.png');
  await panelOf(page).getByRole('button', { name: 'Cancel', exact: true }).click();
  await returned('alpha.png', 'rename cancelled with its button');

  await rename('delta.svg', 'omega');
  await returned('omega.svg', 'saved rename');
  await rename('omega.svg', 'delta');
  await returned('delta.svg', 'saved rename back');

  // The figure is also used in an Approved folio, so this rename asks first.
  await rename('beta.png', 'bravo');
  await dialogOf(page).waitFor();
  await closeDialog('Cancel');
  await returned('beta.png', 'rename cancelled in its confirmation');
  await rename('beta.png', 'bravo');
  await closeDialog('Rename everywhere');
  await returned('bravo.png', 'confirmed rename');
  await rename('bravo.png', 'beta');
  await closeDialog('Rename everywhere');
  await returned('beta.png', 'confirmed rename back');
}

async function verifyCancelledActions(page) {
  const label = 'Figures cancel';
  const before = await stored(page);
  const expectDialog = async (title) =>
    assert.equal(await dialogOf(page).locator('h2').innerText(), title, `${label}: dialog title`);
  const cancel = async () => {
    await dialogOf(page).getByRole('button', { name: 'Cancel', exact: true }).click();
    await dialogOf(page).waitFor({ state: 'detached' });
  };

  await card(page, 'gamma.svg').click();
  await page.keyboard.press('Delete');
  await expectDialog('Delete figure');
  await page.keyboard.press('Escape');
  await dialogOf(page).waitFor({ state: 'detached' });
  assert.equal(await focused(page), 'gamma', `${label}: focus returns to the figure after a cancelled delete`);
  assert.deepEqual(await selected(page), ['gamma'], `${label}: the selection survives a cancelled delete`);

  await page.click('#btn-assets-clean-unused');
  await expectDialog('Clean unused figures');
  await cancel();

  await menuAction(page, 'alpha.png', 'Rename');
  const name = panelOf(page).getByRole('textbox', { name: 'New figure name' });
  await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'New figure name');
  await name.fill('renamed');
  await name.press('Escape');
  await card(page, 'alpha.png').waitFor();

  const png = { name: 'new.png', mimeType: 'image/png', buffer: Buffer.from(PNG_2, 'base64') };
  await replace(page, 'beta.png', png);
  await dialogOf(page).waitFor();
  await expectDialog('Replace figure in Approved folio');
  await cancel();
  await replace(page, 'alpha.png', { ...png, name: 'new.gif', mimeType: 'image/gif' });
  await panelOf(page).getByRole('alert').waitFor();

  await page.waitForTimeout(500); // Give a wrong write time to reach storage.
  assert.deepEqual(await stored(page), before, `${label}: folios and figures stay unchanged`);
}

async function verifyInsertion(page) {
  const label = 'Figures insert';
  await editorOf(page).evaluate((el) => { el.focus(); el.setSelectionRange(13, 13); });
  await card(page, 'gamma.svg').focus();
  await page.keyboard.press('Enter');
  const block = '![Gamma](asset:gamma.svg)\nFigure: Gamma';
  const body = DRAFT_BODY.replace('Opening text.', `Opening text.\n\n${block}`);
  await waitForStored(page, { bodies: { 'FIG-1': body, 'FIG-2': APPROVED_BODY }, assets: START_ASSETS },
    `${label}: Enter inserts the focused figure at the cursor`);
  await page.waitForFunction(() => document.activeElement?.tagName === 'TEXTAREA');
  const caret = await editorOf(page).evaluate((el) => el.value.slice(0, el.selectionStart).trimEnd());
  assert.equal(caret, `Opening text.\n\n${block}`, `${label}: focus moves to the text, after the figure`);
  return body;
}

async function verifySharedReplacement(page, body) {
  const label = 'Figures replace';
  const confirm = async () => dialogOf(page).getByRole('button', { name: 'Replace everywhere' }).click();
  await replace(page, 'beta.png', { name: 'new.png', mimeType: 'image/png', buffer: Buffer.from(PNG_2, 'base64') });
  await confirm();
  await waitForStored(page, {
    bodies: { 'FIG-1': body, 'FIG-2': APPROVED_BODY }, assets: { ...START_ASSETS, 'beta.png': pngUri(PNG_2) },
  }, `${label}: the same format keeps the name and every reference`);

  await replace(page, 'beta.png', { name: 'new.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(svg(300)) });
  await confirm();
  const { 'beta.png': _old, ...others } = START_ASSETS;
  const expected = {
    bodies: {
      // The example inside the code block is text, so it keeps the old name.
      'FIG-1': body.replace('![Beta](asset:beta.png)', '![Beta](asset:beta.svg)'),
      'FIG-2': APPROVED_BODY.replace('beta.png', 'beta.svg'),
    },
    assets: { ...others, 'beta.svg': svgUri(300) },
  };
  await waitForStored(page, expected, `${label}: a new format updates the references in both folios`);
  return expected;
}

async function verifyExports(page, expected) {
  const label = 'Figures export';
  const body = expected.bodies['FIG-1'];
  const { 'alpha.png': alpha, 'beta.svg': beta, 'gamma.svg': gamma } = expected.assets;
  await page.click('#btn-pages-tab-export');
  const save = async (button) => {
    const download = page.waitForEvent('download');
    await page.click(button);
    return fs.readFileSync(await (await download).path(), 'utf8');
  };

  const json = JSON.parse(await save('#btn-export-doc-json'));
  assert.equal(json.sections.find((s) => s.id === 'ch1').body, body, `${label}: JSON text`);
  assert.deepEqual(json.assets, { 'alpha.png': alpha, 'beta.svg': beta, 'gamma.svg': gamma },
    `${label}: JSON holds the figures the folio uses, without the unused one`);

  const markdown = await save('#btn-export-doc-md');
  const text = body.replace('asset:alpha.png', alpha)
    .replace('(asset:beta.svg)', '[beta.svg]').replace('(asset:gamma.svg)', '[gamma.svg]');
  assert.equal(markdown.slice(markdown.indexOf('## 1. Scope')).trim(),
    `## 1. Scope\n\n${text}\n\n[gamma.svg]: ${gamma}\n[beta.svg]: ${beta}`, `${label}: Markdown`);

  // Use the app's own preflight and print setup; only the browser's print dialog is replaced.
  await page.evaluate(() => { window.print = () => { window.printRequested = true; }; });
  await page.click('#btn-print-digital-pdf');
  await page.waitForFunction(() => window.printRequested);
  const figures = await page.locator('#print-export-root .a4-sheet img').evaluateAll((images) =>
    images.map((image) => [image.alt, image.complete && image.naturalWidth > 0]));
  assert.deepEqual(figures, [['Gamma', true], ['Alpha', true], ['Beta', true]], `${label}: printed figures`);
  const pdf = await PDFDocument.load(await page.pdf({ preferCSSPageSize: true, printBackground: true }));
  await page.evaluate(() => window.dispatchEvent(new Event('afterprint')));
  assert.equal(pdf.getPageCount(), 2, `${label}: PDF has the cover and one chapter page`);
}

async function verifyOfflineReopening(page, url, expected) {
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
  await page.context().setOffline(true);
  await page.goto('about:blank');
  await page.goto(new URL('/', url).href, { waitUntil: 'domcontentloaded' });
  await openPanel(page);
  assert.equal(await editorOf(page).inputValue(), expected.bodies['FIG-1'], 'Figures offline: text');
  const names = await panelOf(page).locator('li[data-asset-id]').evaluateAll((items) => items.map((i) => i.dataset.assetId));
  assert.deepEqual(names, ['alpha.png', 'beta.svg', 'delta.svg', 'gamma.svg'], 'Figures offline: panel');
  assert.deepEqual(await stored(page), expected, 'Figures offline: saved folios and figures');
}

export async function verifyFiguresPanel(browser, url) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    await page.goto(new URL('/', url).href, { waitUntil: 'networkidle' });
    const items = [folio('FIG-1', 'Figure draft', 'Draft', DRAFT_BODY), folio('FIG-2', 'Figure approved', 'Approved', APPROVED_BODY)];
    await page.evaluate((entries) => entries.forEach(([key, value]) => localStorage.setItem(key, value)),
      [[LIBRARY, JSON.stringify(items)], [ASSETS, JSON.stringify(START_ASSETS)]]);
    await page.reload({ waitUntil: 'networkidle' });
    await openPanel(page);
    await verifyEditorFigureControlSizes(page, NAMES[0]);

    for (const view of ['grid', 'list']) {
      await verifySelection(page, view);
      await verifyKeyboard(page, view);
    }
    console.log('PASS [figures] Selection and keyboard focus work in the list and grid views');
    for (const view of ['grid', 'list']) await verifyMenuFocus(page, view);
    console.log('PASS [figures] Focus returns to the figure after its actions menu, dialogs and rename field close');
    await verifyCancelledActions(page);
    console.log('PASS [figures] Cancelled and refused actions leave folios and figures unchanged');
    const expected = await verifySharedReplacement(page, await verifyInsertion(page));
    console.log('PASS [figures] Insertion and replacement of a shared figure update every folio that uses it');
    await verifyExports(page, expected);
    console.log('PASS [figures] JSON, Markdown and PDF exports match the baseline');
    await verifyOfflineReopening(page, url, expected);
    console.log('PASS [figures] The saved workspace reopens offline with its figures');
    assert.deepEqual(pageErrors, [], 'Figures: uncaught page errors');
  } finally {
    await context.close();
  }
}
