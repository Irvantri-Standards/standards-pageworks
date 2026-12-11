// Draft capability probe for Pilot 1 Approved-document export and Press Preview rows. Not an accepted harness.
// Usage: NODE_PATH=<global node_modules> node probe-export.cjs <subjectRoot> <repoRoot>
const { chromium } = require('playwright');
const fs = require('fs'), http = require('http'), path = require('path');
const [root, repo] = process.argv.slice(2);
const F = (p) => path.join(repo, 'docs/audits/framework', p);
const bundle = JSON.parse(fs.readFileSync(F('pilot1-approved-document-inputs/approved-document.pageworks.json')));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(root, q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); } }); });
const STATUSES = ['Planned', 'Draft', 'In Review', 'Approved', 'Sync Required', 'Deprecated'];
(async () => {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch();
  async function open() {
    const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } });
    const pg = await ctx.newPage();
    await pg.addInitScript(([k, v, tk, ak, av]) => { localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem(tk, 'light'); localStorage.setItem(ak, JSON.stringify(av)); }, ['pageworks-workspace-library-v1', bundle.items, 'pageworks-theme-v1', 'pageworks-workspace-assets-v1', bundle.workspaceAssets]);
    await pg.goto(base + '/#doc/pilot1-approved-document'); await pg.waitForTimeout(900);
    return { ctx, pg };
  }
  const exportTab = async (pg) => { await pg.click('#btn-pages-tab-export'); await pg.waitForTimeout(400); };
  const state = async (pg) => ({
    digital: await pg.locator('#btn-print-digital-pdf').isEnabled(),
    press: await pg.locator('#btn-print-press-pdf').isEnabled(),
    pressText: (await pg.locator('#btn-print-press-pdf').innerText()).trim(),
    preview: await pg.locator('#btn-press-preview').isEnabled(),
    checks: ((await pg.locator('#export-checks-box').first().innerText().catch(() => '')) || '').replace(/\s+/g, ' ').slice(0, 120),
  });
  const setScope = async (pg, name, range) => {
    await pg.getByText(name, { exact: true }).first().click(); await pg.waitForTimeout(200);
    if (range !== undefined) { await pg.fill('#export-page-range', range); await pg.waitForTimeout(300); }
  };
  const out = { status: {}, range: {}, section: {}, preview: {} };
  // Status rows: set each status on the Cover, then read the press button in Export.
  for (const s of STATUSES) {
    const { ctx, pg } = await open();
    try {
      await pg.getByText('Cover', { exact: true }).first().click(); await pg.waitForTimeout(300);
      await pg.click('#cov-status-trigger'); await pg.getByRole('option', { name: s, exact: true }).click(); await pg.waitForTimeout(300);
      await exportTab(pg);
      out.status[s] = await state(pg);
    } catch (e) { out.status[s] = { error: e.message.split('\n')[0].slice(0, 90) }; }
    await ctx.close();
  }
  // Range rows, Approved fixture: whole, custom, invalid (digital and press buttons share the gating).
  for (const [k, name, range] of [['whole', 'All sections', undefined], ['custom', 'Page(s) only', '1-2'], ['invalid', 'Page(s) only', '99'], ['malformed', 'Page(s) only', 'abc']]) {
    const { ctx, pg } = await open();
    try { await exportTab(pg); await setScope(pg, name, range); out.range[k] = await state(pg); } catch (e) { out.range[k] = { error: e.message.split('\n')[0].slice(0, 90) }; }
    await ctx.close();
  }
  // Section scope: choose Section only and one section; count the print pages via the scope label.
  { const { ctx, pg } = await open();
    try {
      await exportTab(pg);
      const whole = (await pg.locator('#export-checks-box, [data-testid=export-scope-label]').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
      await setScope(pg, 'Section only');
      const sections = await pg.evaluate(() => (document.body.innerText.match(/Section only[\s\S]{0,200}/) || [''])[0].replace(/\s+/g, ' '));
      out.section = { whole, sections, state: await state(pg) };
    } catch (e) { out.section = { error: e.message.split('\n')[0].slice(0, 90) }; }
    await ctx.close(); }
  // Press preview geometry (Approved fixture, whole scope).
  { const { ctx, pg } = await open();
    try {
      await exportTab(pg);
      await pg.click('#btn-press-preview'); await pg.waitForSelector('#press-preview-panel'); await pg.waitForTimeout(600);
      out.preview = await pg.evaluate(() => {
        const R = (e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height }; };
        const sheet = document.querySelector('.pw-press-preview'), page = sheet.querySelector('.pw-doc-page'), trim = sheet.querySelector('.pw-doc-trim');
        const sp = R(page), tr = R(trim), s = sp.w / 230; // px per mm at rendered scale
        const mm = (v) => Math.round((v / s) * 100) / 100;
        const marks = [...sheet.querySelectorAll('.pw-cm')].map((m) => { const r = R(m); return { c: m.className.replace('pw-cm ', ''), l: mm(r.l - sp.l), t: mm(r.t - sp.t), r: mm(sp.l + sp.w - (r.l + r.w)), b: mm(sp.t + sp.h - (r.t + r.h)), w: mm(r.w), h: mm(r.h) }; });
        return {
          label: document.querySelector('#press-preview-panel span').innerText.trim(),
          pageMm: { w: mm(sp.w), h: mm(sp.h) }, trimMm: { w: mm(tr.w), h: mm(tr.h), l: mm(tr.l - sp.l), t: mm(tr.t - sp.t) },
          bleedAroundTrimMm: { l: mm(tr.l - sp.l), t: mm(tr.t - sp.t), r: mm(sp.l + sp.w - (tr.l + tr.w)), b: mm(sp.t + sp.h - (tr.t + tr.h)) },
          marksDisplayed: getComputedStyle(sheet.querySelector('.pw-press-marks')).display, marks,
        };
      });
    } catch (e) { out.preview = { error: e.message.split('\n')[0].slice(0, 120) }; }
    await ctx.close(); }
  console.log(JSON.stringify(out, null, 1));
  await br.close(); srv.close();
})();
