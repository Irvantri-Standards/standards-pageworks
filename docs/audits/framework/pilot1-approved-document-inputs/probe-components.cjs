// Draft capability probe for Pilot 1 export and preflight component rows (keyboard activation). Not an accepted harness.
// Usage: NODE_PATH=<global node_modules> node probe-components.cjs <subjectRoot> <repoRoot>
const { chromium } = require('playwright');
const fs = require('fs'), http = require('http'), path = require('path');
const [root, repo] = process.argv.slice(2);
const D = (f) => JSON.parse(fs.readFileSync(path.join(repo, 'docs/audits/framework/pilot1-approved-document-inputs', f)));
const docB = D('approved-document.pageworks.json'), deckB = D('approved-deck.pageworks.json');
const clone = (o) => JSON.parse(JSON.stringify(o));
// One-rule violations: Document ch3 gets an extra "# " heading (E05 §5.2.2); Deck slide 1 loses its headline (E04 §5.2.1).
const docBad = clone(docB); { const s = docBad.items[0].draft.sections.find((x) => x.id === 'ch3'); s.body += '\n\n# Injected chapter heading'; }
const deckBad = clone(deckB); deckBad.items[0].presentation.slides[0].title = '';
// The Deck fix and jump controls change the active slide, so the one-rule Deck opens on slide 2.
deckBad.items[0].presentation.activeSlideId = 'slide-2';
const DOC = '/#doc/pilot1-approved-document', DECK = '/#deck/pilot1-approved-deck';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(root, 'dist', q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); } }); });
const WIDE = { width: 1440, height: 900 }, COMPACT = { width: 390, height: 844 };
(async () => {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch();
  async function open(bundle, route, vp, tab) { // tab: 'export' | 'preflight'
    const ctx = await br.newContext({ viewport: vp, acceptDownloads: true });
    const pg = await ctx.newPage();
    await pg.addInitScript(([k, v, tk, ak, av]) => { window.__prints = 0; window.print = () => { window.__prints++; }; localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem(tk, 'light'); localStorage.setItem(ak, JSON.stringify(av)); }, ['pageworks-workspace-library-v1', bundle.items, 'pageworks-theme-v1', 'pageworks-workspace-assets-v1', bundle.workspaceAssets]);
    await pg.goto(base + route); await pg.waitForTimeout(1000);
    const deck = route.startsWith('/#deck');
    if (vp.width < 600) { await pg.click('#btn-compact-export'); await pg.waitForTimeout(900); }
    await pg.click(tab === 'export' ? (deck ? '#btn-deck-tab-export' : '#btn-pages-tab-export') : (deck ? '#btn-deck-tab-preflight' : '#btn-pages-tab-preflight')); await pg.waitForTimeout(400);
    return { ctx, pg };
  }
  const key = async (pg, loc, k) => { await loc.focus(); const focused = await pg.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.innerText || '').trim().slice(0, 30)); await pg.keyboard.press(k); await pg.waitForTimeout(500); return focused; };
  const prints = (pg) => pg.evaluate(() => window.__prints);
  const out = {};
  const T = async (name, fn) => { try { out[name] = await fn(); } catch (e) { out[name] = { error: e.message.split('\n')[0].slice(0, 110) }; } };
  const btn = (pg, name, scope) => (scope ? pg.locator(scope) : pg).getByRole('button', { name, exact: true });
  // Document, Export tab, wide.
  await T('doc-print-again', async () => { const { ctx, pg } = await open(docB, DOC, WIDE, 'export'); await pg.click('#btn-print-digital-pdf'); await pg.waitForTimeout(500); const b = btn(pg, 'Print again', '#export-checks-box'); const n0 = await prints(pg); await key(pg, b, 'Enter'); const r = { name: 'Print again', printsBefore: n0, printsAfter: await prints(pg) }; await ctx.close(); return r; });
  await T('doc-preflight', async () => { const { ctx, pg } = await open(docBad, DOC, WIDE, 'export'); const b = btn(pg, 'Preflight', '#export-checks-box'); await key(pg, b, 'Enter'); const r = { name: 'Preflight', preflightPanelVisible: await pg.locator('#pw-doc-preflight-panel').isVisible(), exportPanelVisible: await pg.locator('#pw-doc-export-panel').isVisible() }; await ctx.close(); return r; });
  await T('doc-fix', async () => { const { ctx, pg } = await open(docBad, DOC, WIDE, 'export'); const before = await pg.locator('#section-title-input').inputValue(); const b = btn(pg, 'Fix', '#export-checks-box'); await key(pg, b, 'Enter'); const r = { name: 'Fix', sectionBefore: before, sectionAfter: await pg.locator('#section-title-input').inputValue() }; await ctx.close(); return r; });
  await T('doc-scope-all', async () => { const { ctx, pg } = await open(docB, DOC, WIDE, 'export'); await pg.getByRole('radio', { name: 'Section only' }).click(); const all = pg.getByRole('radio', { name: 'All sections' }); const before = await all.getAttribute('aria-checked'); await all.focus(); await pg.keyboard.press('Space'); await pg.waitForTimeout(300); const r = { name: 'All sections', before, after: await all.getAttribute('aria-checked') }; await ctx.close(); return r; });
  await T('doc-page-range', async () => { const { ctx, pg } = await open(docB, DOC, WIDE, 'export'); await pg.getByRole('radio', { name: 'Page(s) only' }).click(); const i = pg.locator('#export-page-range'); await i.focus(); await pg.keyboard.press('Control+A'); await pg.keyboard.type('1-2'); await pg.waitForTimeout(300); const r = { value: await i.inputValue(), checks: (await pg.locator('#export-checks-box').innerText()).replace(/\s+/g, ' ').slice(0, 60) }; await ctx.close(); return r; });
  // Document, Export tab, compact.
  await T('doc-print-digital', async () => { const { ctx, pg } = await open(docB, DOC, COMPACT, 'export'); const b = pg.locator('#btn-print-digital-pdf'); const n0 = await prints(pg); await key(pg, b, 'Enter'); const r = { name: (await b.innerText()).trim(), printsBefore: n0, printsAfter: await prints(pg) }; await ctx.close(); return r; });
  await T('doc-finish', async () => { const { ctx, pg } = await open(docB, DOC, COMPACT, 'export'); const [fc] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 4000 }), key(pg, pg.locator('#btn-finish-pdf'), 'Enter')]); const r = { name: (await pg.locator('#btn-finish-pdf').innerText()).trim(), fileChooserOpened: !!fc }; await ctx.close(); return r; });
  await T('doc-press-preview', async () => { const { ctx, pg } = await open(docB, DOC, COMPACT, 'export'); const b = pg.locator('#btn-press-preview'); const n = (await b.innerText()).trim(); await key(pg, b, 'Enter'); const r = { nameBefore: n, nameAfter: (await b.innerText()).trim(), expanded: await b.getAttribute('aria-expanded'), panelVisible: await pg.locator('#press-preview-panel').isVisible() }; await ctx.close(); return r; });
  await T('doc-print-press', async () => { const { ctx, pg } = await open(docB, DOC, COMPACT, 'export'); const b = pg.locator('#btn-print-press-pdf'); const n0 = await prints(pg); await key(pg, b, 'Enter'); const r = { name: (await b.innerText()).trim(), printsBefore: n0, printsAfter: await prints(pg) }; await ctx.close(); return r; });
  await T('doc-next', async () => { const { ctx, pg } = await open(docB, DOC, COMPACT, 'export'); await pg.click('#btn-press-preview'); await pg.waitForTimeout(600); const nx = btn(pg, 'Next', '#press-preview-panel'); const c0 = (await pg.locator('#press-preview-panel').innerText()).match(/\d+\/\d+/)[0]; await key(pg, nx, 'Enter'); const r = { name: 'Next', counterBefore: c0, counterAfter: (await pg.locator('#press-preview-panel').innerText()).match(/\d+\/\d+/)[0] }; await ctx.close(); return r; });
  for (const [n, id] of [['doc-json', '#btn-export-doc-json'], ['doc-md', '#btn-export-doc-md']]) await T(n, async () => { const { ctx, pg } = await open(docB, DOC, COMPACT, 'export'); const b = pg.locator(id); const nm = (await b.innerText()).trim(); const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 4000 }), key(pg, b, 'Enter')]); const r = { name: nm, download: dl.suggestedFilename() }; await ctx.close(); return r; });
  // Deck.
  await T('deck-print-again', async () => { const { ctx, pg } = await open(deckB, DECK, WIDE, 'export'); await pg.click('#btn-print-deck-pdf'); await pg.waitForTimeout(500); const b = btn(pg, 'Print again', '#deck-export-checks-box'); const n0 = await prints(pg); await key(pg, b, 'Enter'); const r = { name: 'Print again', printsBefore: n0, printsAfter: await prints(pg) }; await ctx.close(); return r; });
  await T('deck-preflight', async () => { const { ctx, pg } = await open(deckBad, DECK, WIDE, 'export'); const b = btn(pg, 'Preflight', '#deck-export-checks-box'); await key(pg, b, 'Enter'); const r = { name: 'Preflight', preflightPanelVisible: await pg.locator('#pw-deck-preflight-panel').isVisible(), exportPanelVisible: await pg.locator('#pw-deck-export-panel').isVisible() }; await ctx.close(); return r; });
  await T('deck-fix', async () => { const { ctx, pg } = await open(deckBad, DECK, WIDE, 'export'); const b = btn(pg, 'Fix', '#deck-export-checks-box'); const before = await pg.locator('[aria-label="Headline"]').first().inputValue().catch(() => null); await key(pg, b, 'Enter'); const r = { name: 'Fix', activeSlideHeadlineBefore: before, activeSlideHeadlineAfter: await pg.locator('[aria-label="Headline"]').first().inputValue().catch(() => null) }; await ctx.close(); return r; });
  await T('deck-print', async () => { const { ctx, pg } = await open(deckB, DECK, COMPACT, 'export'); const b = pg.locator('#btn-print-deck-pdf'); const n0 = await prints(pg); await key(pg, b, 'Enter'); const r = { name: (await b.innerText()).trim(), printsBefore: n0, printsAfter: await prints(pg) }; await ctx.close(); return r; });
  await T('deck-finish', async () => { const { ctx, pg } = await open(deckB, DECK, COMPACT, 'export'); const [fc] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 4000 }), key(pg, pg.locator('#btn-finish-deck-pdf'), 'Enter')]); const r = { name: (await pg.locator('#btn-finish-deck-pdf').innerText()).trim(), fileChooserOpened: !!fc }; await ctx.close(); return r; });
  await T('deck-json', async () => { const { ctx, pg } = await open(deckB, DECK, COMPACT, 'export'); const b = pg.locator('#btn-export-deck-json'); const nm = (await b.innerText()).trim(); const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 4000 }), key(pg, b, 'Enter')]); const r = { name: nm, download: dl.suggestedFilename() }; await ctx.close(); return r; });
  // Preflight panel.
  await T('wb-fix-document', async () => { const { ctx, pg } = await open(docBad, DOC, WIDE, 'preflight'); const b = btn(pg, 'Fix', '#pw-doc-preflight-panel'); const before = await pg.locator('#section-title-input').inputValue(); await key(pg, b, 'Enter'); const r = { name: 'Fix', sectionBefore: before, sectionAfter: await pg.locator('#section-title-input').inputValue() }; await ctx.close(); return r; });
  await T('wb-fix-deck', async () => { const { ctx, pg } = await open(deckBad, DECK, WIDE, 'preflight'); const b = btn(pg, 'Jump', '#pw-deck-preflight-panel'); const before = await pg.locator('[aria-label="Headline"]').first().inputValue().catch(() => null); await key(pg, b, 'Enter'); const r = { name: 'Jump', activeSlideHeadlineBefore: before, activeSlideHeadlineAfter: await pg.locator('[aria-label="Headline"]').first().inputValue().catch(() => null) }; await ctx.close(); return r; });
  await T('wb-open-export-document', async () => { const { ctx, pg } = await open(docB, DOC, COMPACT, 'preflight'); const b = btn(pg, 'Open Export', '#pw-doc-preflight-panel'); await key(pg, b, 'Enter'); const r = { name: 'Open Export', exportPanelVisible: await pg.locator('#pw-doc-export-panel').isVisible(), preflightPanelVisible: await pg.locator('#pw-doc-preflight-panel').isVisible() }; await ctx.close(); return r; });
  await T('wb-open-export-deck', async () => { const { ctx, pg } = await open(deckB, DECK, COMPACT, 'preflight'); const b = btn(pg, 'Open Export', '#pw-deck-preflight-panel'); await key(pg, b, 'Enter'); const r = { name: 'Open Export', exportPanelVisible: await pg.locator('#pw-deck-export-panel').isVisible(), preflightPanelVisible: await pg.locator('#pw-deck-preflight-panel').isVisible() }; await ctx.close(); return r; });
  console.log(JSON.stringify(out, null, 1));
  await br.close(); srv.close();
})();
