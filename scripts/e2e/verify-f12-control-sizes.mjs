import assert from 'node:assert/strict';

const WIDTHS = [1440, 768, 767, 390, 320];
const GEOMETRY_EPSILON = 0.001; // Ignore floating-point noise in browser rectangles.

/** Measure the rendered control at the current viewport, including the compact width floor. */
export function checkControlSize(page, group, failures) {
  const { width } = page.viewportSize();
  const compact = width <= 767;
  return async (selector, desktopHeight, { desktopWidth = 24, exactHeight = false } = {}) => {
    const locator = page.locator(selector);
    const label = `F12 ${group} at ${width}px ${selector}`;
    const minWidth = compact ? 44 : desktopWidth;
    const height = compact ? 44 : desktopHeight;
    const fixedHeight = exactHeight && !compact;
    await locator.waitFor({ state: 'visible' });
    const box = await locator.boundingBox();
    assert.ok(box, `${label}: no rendered target`);
    const heightMatches = fixedHeight ? Math.abs(box.height - height) <= GEOMETRY_EPSILON : box.height + GEOMETRY_EPSILON >= height;
    if (box.width + GEOMETRY_EPSILON >= minWidth && heightMatches) return;
    const message = `${label}: expected width >= ${minWidth}px and height ${fixedHeight ? '=' : '>='} ${height}px, got ${box.width}×${box.height}px`;
    if (failures) failures.push(message);
    else assert.fail(message);
  };
}

/** Use the populated workspace fixture and the real scroll-driven header transition. */
export async function verifyWorkspaceControlSizes(page) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 540 });
    await page.reload({ waitUntil: 'networkidle' });
    await page.locator('#workspace-launchpad[data-measured="true"][data-collapsed="false"]').waitFor();
    const expanded = checkControlSize(page, 'expanded launchpad');
    await expanded('#library-search', 36, { exactHeight: true });
    await expanded('#btn-new-document-top', 44, { exactHeight: true });
    await expanded('#btn-import-file', 44, { exactHeight: true });
    if (width >= 1024) {
      await expanded('#btn-toggle-workspace-preview', 36, { desktopWidth: 30, exactHeight: true });
    }

    const scroll = await page.locator('#main-workspace').evaluate((main) => {
      main.scrollTop = main.scrollHeight;
      return main.scrollTop;
    });
    assert.ok(scroll > 0, `F12 launchpad at ${width}px: fixture must scroll`);
    await page.locator('#workspace-launchpad[data-collapsed="true"]').waitFor();
    await checkControlSize(page, 'collapsed launchpad')('#library-search', 36, { exactHeight: true });
  }
  console.log(`PASS [F12] Launchpad search, hero actions and desktop preview toggle at ${WIDTHS.join('/')}px`);
}

export async function verifyWorkspaceFigureControlSizes(page, filename) {
  const originalViewport = page.viewportSize();
  const checkbox = `input[aria-label="Select ${filename}"]`;
  const target = `label:has(${checkbox})`;
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const check = checkControlSize(page, 'workspace figures');
    await page.locator('#btn-home-assets-view-list').click();
    const filenameButton = `button[title="${filename}"]`;
    await check(`td:has(${filenameButton}) button[aria-label="Inspect ${filename}"]`, 36, { desktopWidth: 36 });
    await check(filenameButton, 30);
    await check(target, 30, { desktopWidth: 30 });
    await page.locator('#btn-home-assets-view-grid').click();
    await check(target, 30, { desktopWidth: 30 });
    // The label padding is part of the target only if it toggles the checkbox.
    await page.locator(target).click({ position: { x: 3, y: 3 } });
    assert.equal(await page.locator(checkbox).isChecked(), true, `F12 workspace figures at ${width}px: label edge did not select figure`);
    await page.locator(target).click({ position: { x: 3, y: 3 } });
  }
  await page.setViewportSize(originalViewport);
  console.log('PASS [F12] Workspace figure list targets and grid checkbox label at 390/1440px');
}

export async function verifyEditorFigureControlSizes(page, filename) {
  const originalViewport = page.viewportSize();
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    if (width < 1024) await page.locator('#btn-compact-left-drawer').click();
    const check = checkControlSize(page, 'editor figures');
    await page.locator('#btn-assets-view-list').click();
    await check(`button[aria-label="Select ${filename}"]`, 36, { desktopWidth: 36 });
    await check(`li[data-asset-id="${filename}"] button[data-asset-focus-btn]`, 30);
    await check('#input-assets-search', 36);
    await page.locator('#input-assets-search').fill(filename);
    const clear = 'button[aria-label="Clear figure search"]';
    await check(clear, 30, { desktopWidth: 30 });
    await page.locator(clear).click();
    if (width < 1024) await page.getByRole('button', { name: 'Close sidebar' }).click();
  }
  await page.setViewportSize(originalViewport);
  console.log('PASS [F12] Editor figure row, thumbnail, search and clear controls at 390/1440px');
}

async function verifyWritingControls(page, kind, check) {
  if (kind === 'deck') {
    await check('input[aria-label="Headline"]', 36);
    return;
  }

  await check('#section-title-input', 36);
  for (const name of ['Table', 'Figure', 'Callout', 'Cross-reference', 'Sign-off']) {
    await check(`[aria-label="Insert document blocks"] button:text-is("${name}")`, 30);
  }
  await page.locator('#section-textarea').focus();
  await check('#btn-slash-trigger', 30, { desktopWidth: 30 });

  if (page.viewportSize().width === 390 || page.viewportSize().width === 1440) {
    await page.locator('#figure-file-input').setInputFiles({
      name: 'unsupported.txt', mimeType: 'text/plain', buffer: Buffer.from('F12 figure validation fixture'),
    });
    const dismiss = '#prose-editor-panel [role="alert"] button:text-is("Dismiss")';
    await check(dismiss, 30);
    await page.locator(dismiss).click();
  }
}

async function verifyLeftRailControls(page, kind, check, drawerLayout) {
  if (drawerLayout) await page.locator('#btn-compact-left-drawer').click();

  await check('#btn-brand-home', 30);
  await check('#brand-actions #btn-theme-toggle', 30, { desktopWidth: 30 });
  const sidebarControl = drawerLayout ? 'button[aria-label="Close sidebar"]' : '#brand-pin';
  await check(sidebarControl, 30, { desktopWidth: 30 });
  for (const panel of ['folios', 'outline']) {
    await check(`#workbench-rail button[data-rail-btn="${panel}"]`, 36, { desktopWidth: 36 });
  }

  const outline = kind === 'deck' ? '#slide-outline-rail' : '#outline-rail';
  const actions = kind === 'deck' ? 'Slide 1 actions' : 'Chapter 1 actions';
  const actionSelector = `${outline} button[aria-label="${actions}"]`;
  if (kind === 'deck') await check('#btn-add-slide', 30, { desktopWidth: 30 });
  await check(`${outline} button[aria-current="page"]`, 30);
  // The desktop action expands on focus. Wait for its full rendered width before measuring.
  await page.locator(actionSelector).focus();
  await page.locator(actionSelector).click({ trial: true });
  await check(actionSelector, 30, { desktopWidth: 30 });

  await check('#omnisearch-input', 36);
  await page.locator('#omnisearch-input').fill('example');
  const clear = 'button[aria-label="Clear search"]';
  await check(clear, 30, { desktopWidth: 30 });
  await page.locator(clear).click();
  if (drawerLayout) await page.locator(sidebarControl).click();
}

async function verifyRightRailControls(page, kind, check, drawerLayout) {
  const prefix = kind === 'deck' ? 'deck' : 'pages';
  const preview = kind === 'deck' ? '#pw-deck-panel-preview' : '#pw-pages-panel-preview';
  const unit = kind === 'deck' ? 'slide' : 'page';
  if (drawerLayout) await page.locator('#btn-compact-preview').click();
  await check('#btn-right-folio-status', 30);
  for (const label of [`Previous ${unit}`, `Next ${unit}`]) {
    await check(`${preview} button[aria-label="${label}"]`, 30, { desktopWidth: 30 });
  }
  for (const mode of ['Single', 'Scroll', 'Grid']) {
    await check(`${preview} [aria-label="Preview view mode"] button:text-is("${mode}")`, 30);
  }
  await check(`${preview} button[id$="preview-zoom-toggle"]`, 30);

  if (kind === 'document' && [320, 390, 1440].includes(page.viewportSize().width)) {
    const exportTrigger = drawerLayout ? '#btn-compact-export' : `#btn-${prefix}-tab-export`;
    if (drawerLayout) await page.getByRole('button', { name: 'Close right sidebar' }).click();
    await page.locator(exportTrigger).click();
    const preflight = '#pw-doc-export-panel button:text-is("Preflight")';
    await check(preflight, 30);
    await page.locator(preflight).click();
    await check('#pw-doc-preflight-panel button:text-is("Fix") >> nth=0', 30);
    if (!drawerLayout) await page.locator(`#btn-${prefix}-tab-preview`).click();
  }
  if (drawerLayout) await page.getByRole('button', { name: 'Close right sidebar' }).click();
}

export async function verifyEditorControlSizes(browser, url) {
  const failures = [];
  for (const kind of ['document', 'deck']) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(7000);
      await page.goto(url, { waitUntil: 'networkidle' });
      await page.locator('#btn-new-document-top').click();
      await page.getByRole('menuitem', { name: new RegExp(`^${kind}`, 'i') }).click();
      if (kind === 'document') {
        await page.locator('#outline-rail section[aria-label="Chapters"] li button').first().click();
      }
      for (const width of WIDTHS) {
        const drawerLayout = width < 1024;
        await page.setViewportSize({ width, height: 900 });
        const check = checkControlSize(page, `${kind} editor`, failures);
        if (drawerLayout) {
          for (const id of ['left-drawer', 'back', 'identity', 'preview', 'export']) {
            await check(`#btn-compact-${id}`, 36, { desktopWidth: 36 });
          }
        }
        await verifyWritingControls(page, kind, check);
        await verifyLeftRailControls(page, kind, check, drawerLayout);
        await verifyRightRailControls(page, kind, check, drawerLayout);
      }
    } finally {
      await context.close();
    }
  }
  assert.equal(failures.length, 0, `F12 editor target-size failures:\n${failures.join('\n')}`);
  console.log(`PASS [F12] Document and Deck writing, outline, sidebar and preview controls at ${WIDTHS.join('/')}px`);
}
