// Draft capability probe for the Pilot 1 X01 panel, gate, quick-fix and press-raster rows. Not an accepted harness.
// Usage: NODE_PATH=<global node_modules> node probe-x01.cjs <subjectRoot> <repoRoot>
const { chromium } = require('playwright');
const fs = require('fs'), http = require('http'), path = require('path');
const [root, repo] = process.argv.slice(2);
const A = (p) => path.join(repo, 'docs/audits/framework', p);
const docB = JSON.parse(fs.readFileSync(A('pilot1-approved-document-inputs/approved-document.pageworks.json')));
const deckB = JSON.parse(fs.readFileSync(A('pilot1-approved-document-inputs/approved-deck.pageworks.json')));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(root, 'dist', q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); } }); });
const clone = (o) => JSON.parse(JSON.stringify(o));
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
const RT = docB.workspaceAssets['pilot1-roundtrip.svg'];
const SVG_OK = (extra = '') => { if (!extra) return RT; const t = Buffer.from(RT.split(',')[1], 'base64').toString('utf8').replace(/(<svg[^>]*>)/, '$1' + extra); return 'data:image/svg+xml;base64,' + Buffer.from(t).toString('base64'); };
const withDoc = (mut) => { const b = clone(docB); const d = b.items[0].draft; d.__assets = b.workspaceAssets; mut(d); b.workspaceAssets = d.__assets; delete d.__assets; return b; };
const ch = (d, id) => d.sections.find((s) => s.id === id);
(async () => {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch();
  async function open(bundle, route, theme = 'light') {
    const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } }); const pg = await ctx.newPage();
    await pg.addInitScript(([k, v, tk, th, ak, av]) => { localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem(tk, th); localStorage.setItem(ak, JSON.stringify(av)); }, ['pageworks-workspace-library-v1', bundle.items, 'pageworks-theme-v1', theme, 'pageworks-workspace-assets-v1', bundle.workspaceAssets || {}]);
    await pg.goto(base + route); await pg.waitForTimeout(1200); return { ctx, pg };
  }
  const DOC = '/#doc/pilot1-approved-document', DECK = '/#deck/pilot1-approved-deck';
  const panel = async (pg) => { const el = pg.locator('#export-checks-box'); return ((await el.count()) ? (await el.first().innerText()) : '').replace(/\s+/g, ' ').slice(0, 1400); };
  const exportState = async (pg) => ({ digital: await pg.locator('#btn-print-digital-pdf').isEnabled().catch(() => null), press: await pg.locator('#btn-print-press-pdf').isEnabled().catch(() => null), pressText: ((await pg.locator('#btn-print-press-pdf').innerText().catch(() => '')) || '').trim() });
  const out = {}; const T = async (n, fn) => { try { out[n] = await fn(); } catch (e) { out[n] = { error: e.message.split('\n')[0].slice(0, 160) }; } };
  const LONGT = process.env.COVT || 'WWWWWWWWWW '.repeat(10).trim(), LONGS = process.env.COVS || 'WWWWWWWWWW '.repeat(10).trim(), LONGO = process.env.COVO || 'Synthetic owner words that wrap across lines '.repeat(12);
  // Cover-fit and page-overflow panels: violating then repaired.
  const variants = {
    'cover-fit-title': { v: (d) => { d.cover['cov-title'] = LONGT; d.cover['cov-subtitle'] = LONGS; }, fix: (d) => { d.cover['cov-title'] = 'Pilot 1 Approved Document'; d.cover['cov-subtitle'] = ''; } },
    'cover-fit-panel': { v: (d) => { d.cover['cov-title'] = 'WWWWWWWWWW '.repeat(10).trim(); d.cover['cov-subtitle'] = 'WWWWWWWWWW '.repeat(18).trim(); d.cover['cov-owner'] = LONGO; d.cover['cov-approver'] = LONGO; }, fix: (d) => { d.cover['cov-title'] = 'Pilot 1 Approved Document'; d.cover['cov-subtitle'] = ''; d.cover['cov-owner'] = 'Document Owner'; d.cover['cov-approver'] = 'Synthetic approver'; } },
    'page-overflow': { v: (d) => { ch(d, 'ch1').body += '\n\n```\n' + Array.from({ length: 90 }, (_, i) => 'synthetic code line ' + i).join('\n') + '\n```'; }, fix: (d) => { ch(d, 'ch1').body = docB.items[0].draft.sections.find((s) => s.id === 'ch1').body; } },
  };
  for (const [name, spec] of Object.entries(variants).filter(([n]) => !process.env.ONLY || n === process.env.ONLY)) await T(name + '-panel', async () => {
    const r = {};
    for (const phase of ['violating', 'repaired']) { const { ctx, pg } = await open(withDoc((d) => { (phase === 'violating' ? spec.v : (x) => x)(d); }), DOC); await pg.click('#btn-pages-tab-export').catch(() => {}); await pg.waitForTimeout(1500); r[phase] = { preflight: await panel(pg), ...(await exportState(pg)) }; await ctx.close(); }
    return r;
  });
  if (process.env.ONLY) { console.log(JSON.stringify(out, null, 1)); await br.close(); srv.close(); return; }
  // Gates. Document: blocking issue (missing cover Identifier) in-scope vs outside the selected export scope; Deck: blocking slide issue.
  await T('document-gate', async () => {
    const r = {}; const st = async (pg) => ({ ...(await exportState(pg)), checks: (await pg.locator('#export-checks-box').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 140) });
    const clean = await open(withDoc(() => {}), DOC); await clean.pg.click('#btn-pages-tab-export'); await clean.pg.waitForTimeout(700); r.clean = await st(clean.pg); await clean.ctx.close();
    const mk = (extra) => withDoc((d) => { ch(d, 'ch2').body += '\n\n# Injected chapter heading'; d.activeId = 'ch1'; extra && extra(d); });
    const bad = await open(mk(), DOC); await bad.pg.click('#btn-pages-tab-export'); await bad.pg.waitForTimeout(700); r.issueInWholeDocument = await st(bad.pg);
    await bad.pg.getByText('Section only', { exact: true }).first().click(); await bad.pg.waitForTimeout(500); r.issueOutsideSectionScope = await st(bad.pg);
    await bad.pg.getByText('All sections', { exact: true }).first().click().catch(() => {}); await bad.pg.waitForTimeout(500); r.backToWholeDocument = await st(bad.pg);
    await bad.pg.locator('#export-checks-box').getByRole('button', { name: /^Fix/ }).first().click().catch(() => {}); await bad.pg.waitForTimeout(1200); r.afterRepair = await st(bad.pg); await bad.ctx.close(); return r;
  });
  await T('deck-gate', async () => {
    const r = {}; const st = async (pg) => ({ print: await pg.locator('#btn-print-deck-pdf').isEnabled().catch(() => null), checks: (await pg.locator('#deck-export-checks-box').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 140) });
    const clean = await open(deckB, DECK); await clean.pg.click('#btn-deck-tab-export'); await clean.pg.waitForTimeout(700); r.clean = await st(clean.pg); await clean.ctx.close();
    const bad = clone(deckB); bad.items[0].presentation.slides[0].title = '';
    const b = await open(bad, DECK); await b.pg.click('#btn-deck-tab-export'); await b.pg.waitForTimeout(700); r.blocked = await st(b.pg);
    await b.pg.locator('#deck-export-checks-box').getByRole('button', { name: /Fix|Edit|Jump/ }).first().click().catch(() => {}); await b.pg.waitForTimeout(500); await b.pg.click('#btn-deck-tab-export').catch(() => {}); await b.pg.waitForTimeout(400); r.afterJump = await st(b.pg); await b.ctx.close();
    const fixed = clone(bad); fixed.items[0].presentation.slides[0].title = 'Synthetic approved deck marker'; const f = await open(fixed, DECK); await f.pg.click('#btn-deck-tab-export'); await f.pg.waitForTimeout(700); r.repaired = await st(f.pg); await f.ctx.close(); return r;
  });
  // Quick fixes.
  const fixCase = (mut, matchRe) => async () => {
    const { ctx, pg } = await open(withDoc(mut), DOC); await pg.click('#btn-pages-tab-export').catch(() => {}); await pg.waitForTimeout(1200);
    const before = await panel(pg); const fixBtns = await pg.locator('#export-checks-box').getByRole('button', { name: /^Fix/ }).count();
    const snap = () => pg.evaluate(() => { const it = JSON.parse(localStorage.getItem('pageworks-workspace-library-v1'))[0]; return { bodies: it.draft.sections.map((s) => s.body), assets: JSON.stringify(JSON.parse(localStorage.getItem('pageworks-workspace-assets-v1') || '{}')) }; });
    const bodyBefore = await snap();
    if (fixBtns) await pg.locator('#export-checks-box').getByRole('button', { name: /^Fix/ }).first().click(); await pg.waitForTimeout(1500);
    const after = await panel(pg);
    const bodyAfter = await snap();
    const changed = bodyBefore.bodies.map((b, i) => (b !== bodyAfter.bodies[i] ? i : -1)).filter((i) => i >= 0);
    await ctx.close(); return { fixButtons: fixBtns, issueBefore: matchRe.test(before), issueAfter: matchRe.test(after), changedSectionIdx: changed, diff: changed.map((i) => [bodyBefore.bodies[i].split('\n').length, bodyAfter.bodies[i].split('\n').length]), assetsChanged: bodyBefore.assets !== bodyAfter.assets, issueTextBefore: before.slice(0, 160) };
  };
  await T('table-source-quick-fix', fixCase((d) => { ch(d, 'ch1').body += '\n\nTable: Synthetic register {#tbl-synth}\n\n| A | B |\n| - | - |\n| 1 | 2 |'; }, /missing a Source: line/));
  await T('chapter-h1-quick-fix', fixCase((d) => { ch(d, 'ch2').body += '\n\n# Injected chapter heading'; }, /starts a new chapter/));
  await T('figure-svg-quick-fix', fixCase((d) => { d.__assets = Object.assign({}, d.__assets, { 'dirty-diagram.svg': SVG_OK('<script>1</script>') }); ch(d, 'ch1').body += '\n\n![Dirty diagram](asset:dirty-diagram.svg)\nFigure: Dirty diagram {#fig-dirty}'; }, /Diagram SVG/));
  // Press raster.
  await T('press-raster', async () => {
    const r = {};
    const clean = await open(withDoc(() => {}), DOC); await clean.pg.click('#btn-pages-tab-export'); await clean.pg.waitForTimeout(700); r.clean = await exportState(clean.pg); await clean.ctx.close();
    const ras = await open(withDoc((d) => { d.__assets = Object.assign({}, d.__assets, { 'synthetic-raster.png': PNG }); ch(d, 'ch1').body += '\n\n![Synthetic raster](asset:synthetic-raster.png)\nFigure: Synthetic raster {#fig-raster}'; }), DOC); await ras.pg.click('#btn-pages-tab-export'); await ras.pg.waitForTimeout(900); r.withRaster = await exportState(ras.pg); await ras.ctx.close();
    const svg = await open(withDoc((d) => { d.__assets = Object.assign({}, d.__assets, { 'synthetic-vector.svg': SVG_OK() }); ch(d, 'ch1').body += '\n\n![Synthetic vector](asset:synthetic-vector.svg)\nFigure: Synthetic vector {#fig-vector}'; }), DOC); await svg.pg.click('#btn-pages-tab-export'); await svg.pg.waitForTimeout(900); r.withSvg = await exportState(svg.pg); await svg.ctx.close(); return r;
  });
  console.log(JSON.stringify(out, null, 1));
  await br.close(); srv.close();
})();
