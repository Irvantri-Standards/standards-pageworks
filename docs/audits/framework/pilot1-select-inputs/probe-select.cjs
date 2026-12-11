// Draft capability probe for Pilot 1 select (listbox) interaction rows. Not an accepted harness.
// Usage: NODE_PATH=<global node_modules> node probe-select.cjs <subjectRoot> <repoRoot>
const { chromium } = require('playwright');
const fs = require('fs'), http = require('http'), path = require('path');
const [root, repo] = process.argv.slice(2);
const F = (p) => path.join(repo, 'docs/audits/framework', p);
const rec = JSON.parse(fs.readFileSync(F('pilot1-select-inputs/select-inputs.json')));
const bundle = JSON.parse(fs.readFileSync(F('pilot1-reconciliation/workspace-roundtrip.pageworks.json')));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(root, q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch();
  async function open(name, c, vp, compact) {
    const ctx = await br.newContext({ viewport: vp });
    const pg = await ctx.newPage();
    await pg.addInitScript(([k, v, tk, ak, av]) => { localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem(tk, 'light'); localStorage.setItem(ak, JSON.stringify(av)); }, ['pageworks-workspace-library-v1', bundle.items, 'pageworks-theme-v1', 'pageworks-workspace-assets-v1', bundle.workspaceAssets]);
    await pg.goto(base + c.route); await pg.waitForTimeout(900);
    for (const s of (compact && c.compactPrepare) || c.prepare) {
      if (s.clickText) await pg.getByText(s.clickText, { exact: s.exact }).first().click();
      else if (s.click) await pg.click(s.click);
      else await pg.getByRole(s.clickRole, { name: s.name, exact: !!s.exact }).click();
      await pg.waitForTimeout(300);
    }
    await pg.waitForTimeout(800);
    return { ctx, pg };
  }
  const out = {};
  for (const [vpn, vp] of Object.entries(rec.viewports)) for (const [name, c] of Object.entries(rec.controls)) {
    const res = {};
    try {
      let { ctx, pg } = await open(name, c, vp, vpn === 'compact');
      const t = pg.locator(vpn === 'compact' && c.compactTrigger || c.trigger).first();
      const txt0 = (await t.innerText()).trim();
      await t.focus(); await pg.keyboard.press('Enter'); await pg.waitForTimeout(150);
      res.open = (await t.getAttribute('aria-expanded')) === 'true' && (await pg.locator('[role=listbox]:visible').count()) === 1 && (await pg.locator('[role=listbox]:visible [role=option][aria-selected=true]').count()) === 1;
      await ctx.close();
      ({ ctx, pg } = await open(name, c, vp, vpn === 'compact'));
      const t2 = pg.locator(vpn === 'compact' && c.compactTrigger || c.trigger).first();
      await t2.focus(); await pg.keyboard.press('Enter'); await pg.keyboard.press('ArrowDown'); await pg.keyboard.press('Enter'); await pg.waitForTimeout(400);
      res.select = (await t2.getAttribute('aria-expanded')) !== 'true' && (await t2.innerText()).trim() !== txt0;
      await ctx.close();
      ({ ctx, pg } = await open(name, c, vp, vpn === 'compact'));
      const t3 = pg.locator(vpn === 'compact' && c.compactTrigger || c.trigger).first();
      await t3.focus(); await pg.keyboard.press('Enter'); await pg.keyboard.press('Escape'); await pg.waitForTimeout(150);
      res.escape = (await t3.getAttribute('aria-expanded')) !== 'true' && (await t3.innerText()).trim() === txt0 && (await pg.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.getAttribute('aria-label')))) === ((await t3.getAttribute('id')) || (await t3.getAttribute('aria-label')));
      await ctx.close();
    } catch (e) { res.error = e.message.split('\n')[0].slice(0, 90); }
    out[`${vpn}:${name}`] = res;
  }
  console.log(JSON.stringify(out));
  await br.close(); srv.close();
})();
