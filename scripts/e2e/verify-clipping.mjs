// Regression checks for clipped controls: findings F05, F07 and O10 of
// docs/audits/2026-12-07-ui-ux-inspection-report.md (G03 §5.10.3).
import assert from 'node:assert/strict';

async function withFolio(browser, url, viewport, format, check) {
  const context = await browser.newContext({ viewport, serviceWorkers: 'block' });
  try {
    const page = await context.newPage();
    page.setDefaultTimeout(10000);
    await page.goto(new URL('/', url).href, { waitUntil: 'networkidle' });
    await page.click('#btn-new-document-top');
    await page.getByRole('menuitem', { name: format }).first().click();
    await page.locator('#btn-new-document-top').waitFor({ state: 'detached' });
    await check(page);
  } finally {
    await context.close();
  }
}

/** F05: with one folio the workspace card is short and must not cut off the open status list. */
export async function verifyStatusFilterOptions(browser, url) {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
    await withFolio(browser, url, viewport, /Document/, async (page) => {
      await page.goto(new URL('/', url).href, { waitUntil: 'networkidle' });
      await page.click('#filter-status-trigger');
      const options = page.getByRole('listbox', { name: 'Filter by status' }).getByRole('option');
      await options.first().waitFor();
      // Hit-test the edges: bounding boxes alone do not show clipping by an ancestor.
      const clipped = await options.evaluateAll((items) =>
        items
          .filter((item) => {
            const { left, top, bottom } = item.getBoundingClientRect();
            return ![top + 2, bottom - 2].every((y) =>
              item.contains(document.elementFromPoint(left + 16, y))
            );
          })
          .map((item) => item.textContent)
      );
      assert.equal(await options.count(), 7, 'F05: the status filter must offer 7 options');
      assert.deepEqual(clipped, [], `F05: clipped status options at ${viewport.width}px`);
    });
    console.log(`PASS [clipping] F05 status filter: 7 options fully visible at ${viewport.width}px`);
  }
}

/** F07: the compact preview header must keep its page label whole and its arrows at 44 px. */
export async function verifyCompactPreviewHeader(browser, url) {
  for (const [format, label] of [[/Document/, '#status-page-pos'], [/Deck/, '#status-slide-pos']]) {
    for (const width of [390, 320]) {
      await withFolio(browser, url, { width, height: 844 }, format, async (page) => {
        await page.click('#btn-compact-preview');
        const position = page.locator(label);
        await position.waitFor();
        const header = await position.evaluate((el) => ({
          text: el.textContent.trim(),
          cut: el.scrollWidth > el.clientWidth,
          arrows: [...el.parentElement.querySelectorAll('button')].map((button) => [
            button.offsetWidth,
            button.offsetHeight,
          ]),
        }));
        assert.match(header.text, /^(Page|Slide) 1 of \d+$/, `F07: unexpected label at ${width}px`);
        assert.equal(header.cut, false, `F07: "${header.text}" is cut off at ${width}px`);
        assert.equal(header.arrows.length, 2, `F07: expected 2 arrows at ${width}px`);
        assert.ok(
          header.arrows.flat().every((size) => size >= 44),
          `F07: arrows below 44 px at ${width}px: ${JSON.stringify(header.arrows)}`
        );
      });
    }
    console.log(`PASS [clipping] F07 preview header ${label}: whole label and 44px arrows at 390 and 320px`);
  }
}

/** O10 (T8): with a short folio list the workspace card must reach the bottom of the window. */
export async function verifyShortFolioList(browser, url) {
  await withFolio(browser, url, { width: 1440, height: 900 }, /Document/, async (page) => {
    await page.goto(new URL('/', url).href, { waitUntil: 'networkidle' });
    await page.click('#btn-new-document-top');
    await page.getByRole('menuitem', { name: /Deck/ }).first().click();
    await page.locator('#btn-new-document-top').waitFor({ state: 'detached' });
    await page.goto(new URL('/', url).href, { waitUntil: 'networkidle' });
    await page.locator('#workspace-folios-panel tbody tr').nth(1).waitFor();
    // Positive when the shell ends below the card, before and after scrolling to the end.
    const gaps = await page.locator('#main-workspace').evaluate(async (main) => {
      const card = document.querySelector('#workspace-library section');
      const gap = () => main.getBoundingClientRect().bottom - card.getBoundingClientRect().bottom;
      const before = gap();
      main.scrollTop = main.scrollHeight;
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
      return [before, gap()];
    });
    assert.ok(
      gaps.every((gap) => gap <= 32),
      `O10: empty space below the workspace card: ${gaps.map(Math.round).join(' and ')} px`
    );
  });
  console.log('PASS [clipping] O10 short folio list: at most 32px below the workspace card at 1440x900');
}
