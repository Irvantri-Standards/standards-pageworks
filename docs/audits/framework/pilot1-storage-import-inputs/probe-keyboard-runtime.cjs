// Draft probe for the Pilot 1 S01 skip-link, S02 sticky Import and C04 offline rows. Not an accepted harness; acceptance is a freeze decision.
// Usage: NODE_PATH=<global node_modules> node probe-keyboard-runtime.cjs <subject>/dist <repoRoot>
const { chromium } = require('playwright');
const fs = require('fs'), http = require('http'), path = require('path');
const [root, repo] = process.argv.slice(2);
const FW = path.join(repo, 'docs/audits/framework');
const BR = JSON.parse(fs.readFileSync(path.join(FW, 'pilot1-storage-import-inputs/browser-runtime-inputs.json')));
const rt = JSON.parse(fs.readFileSync(path.join(FW, 'pilot1-reconciliation/workspace-roundtrip.pageworks.json')));
const T4 = [1, 2, 3, 4, 5, 6].map((i) => path.join(FW, `pilot1-freeze-package/fixtures/t4-synthetic-folio-${i}.md`));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
const srv = http.createServer((q, r) => { let p = path.join(root, q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d); } }); });
const out = {};
(async () => {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch();
  const T = async (n, f) => { try { out[n] = await f(); } catch (e) { out[n] = { error: String(e).split('\n')[0] }; } };
  async function open(route, items, vp = BR.viewport) {
    const ctx = await br.newContext({ viewport: vp, serviceWorkers: 'allow' }); const pg = await ctx.newPage();
    await pg.addInitScript(([k, v, tk, tv, flag]) => { if (!sessionStorage.getItem(flag)) { localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem(tk, tv); sessionStorage.setItem(flag, '1'); } }, [BR.workspaceKey, items, BR.themeKey, BR.themeValue, 'pw-seeded']);
    await pg.goto(base + route); await pg.waitForTimeout(1200); return { ctx, pg };
  }
  const active = (pg) => pg.evaluate(() => { const a = document.activeElement; if (!a) return null; const r = a.getBoundingClientRect(); const cs = getComputedStyle(a); return { tag: a.tagName, id: a.id || '', text: (a.textContent || '').trim().slice(0, 40), visible: r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight, outline: cs.outlineStyle + ' ' + cs.outlineWidth, focusVisible: a.matches(':focus-visible') }; });
  // S01 skip links
  for (const [n, route, items, skipText] of [['workspace', '/', [], 'Skip to workspace'], ['document', BR.documentRoute, rt.items, 'Skip to writing surface'], ['deck', BR.deckRoute, rt.items, 'Skip to writing surface']]) {
    await T('S01-skip/' + n, async () => {
      const { ctx, pg } = await open(route, items);
      await pg.evaluate(() => document.body.focus());
      const link = await pg.evaluate((t) => [...document.querySelectorAll('a')].some((a) => (a.textContent || '').includes(t)), skipText);
      await pg.keyboard.press('Tab'); const first = await active(pg);
      const revealed = !!first && first.text.includes(skipText) && first.visible && first.focusVisible;
      let after = null;
      if (first && first.text.includes(skipText)) { await pg.keyboard.press('Enter'); await pg.waitForTimeout(300); after = await pg.evaluate(() => { const a = document.activeElement; const m = a && (a.closest('main') || (a.tagName === 'MAIN' ? a : null)); return { tag: a.tagName, id: a.id || '', insideMain: !!m, hash: location.hash }; }); }
      const r = { linkPresentInDom: link, firstTab: first, revealedWithVisibleFocus: revealed, afterEnter: after };
      await ctx.close(); return r;
    });
  }
  // S02 sticky Import
  for (const w of [479, 480]) {
    await T('S02-sticky/' + w, async () => {
      const { ctx, pg } = await open('/', [], { width: w, height: 640 });
      await pg.locator('#workspace-file-input').setInputFiles(T4); await pg.waitForTimeout(1500);
      await pg.reload(); await pg.locator('#workspace-launchpad[data-measured="true"]').waitFor(); await pg.waitForTimeout(500);
      const rows = await pg.locator('[role=row], tr, li').count();
      async function stops() { await pg.locator('a[href="#main-workspace"]').focus(); const s = []; for (let i = 0; i < 14; i++) { await pg.keyboard.press('Tab'); const f = await pg.evaluate(() => ({ id: document.activeElement.id || '', inHeader: !!document.activeElement.closest('#workspace-launchpad') })); if (!f.inHeader) break; s.push(f.id); } return s; }
      await pg.locator('#main-workspace').evaluate((el) => { el.scrollTop = el.scrollHeight; }); await pg.locator('#workspace-launchpad[data-collapsed="true"]').waitFor(); await pg.waitForTimeout(500);
      const collapsedStops = await stops();
      let activation = null;
      if (collapsedStops.includes('btn-import-file')) { await pg.locator('#btn-import-file').focus(); const [fc] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 4000 }).catch(() => null), pg.keyboard.press('Enter')]); activation = { collapsedChooserOpened: !!fc }; }
      await pg.locator('#main-workspace').evaluate((el) => { el.scrollTop = 0; }); await pg.locator('#workspace-launchpad[data-collapsed="false"]').waitFor(); await pg.waitForTimeout(500);
      const expandedStops = await stops(); let expActivation = null;
      if (expandedStops.includes('btn-import-file')) { await pg.locator('#btn-import-file').focus(); const [fc] = await Promise.all([pg.waitForEvent('filechooser', { timeout: 4000 }).catch(() => null), pg.keyboard.press('Enter')]); expActivation = { expandedChooserOpened: !!fc }; }
      const r = { width: w, folioCount: JSON.parse(await pg.evaluate((k) => localStorage.getItem(k), BR.workspaceKey)).length, collapsedStops, collapsedActivation: activation, expandedStops, expandedActivation: expActivation };
      await ctx.close(); return r;
    });
  }
  // C04 offline
  await T('C04-offline', async () => {
    const { ctx, pg } = await open(BR.documentRoute, rt.items);
    await pg.waitForTimeout(2500);
    const reg = await pg.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); return { registered: !!r, active: !!(r && r.active), state: r && r.active && r.active.state, controlled: !!navigator.serviceWorker.controller, caches: await caches.keys() }; });
    await pg.reload(); await pg.waitForTimeout(1500);
    const warm = { controlled: await pg.evaluate(() => !!navigator.serviceWorker.controller) };
    const failed = []; pg.on('requestfailed', (q) => failed.push(q.url()));
    await ctx.setOffline(true);
    const netReq = []; pg.on('request', (q) => netReq.push(q.url()));
    await pg.reload(); await pg.waitForTimeout(2000);
    const reloadBody = await pg.locator('body').innerText();
    const reload = { shellOpened: reloadBody.includes('Pilot 1 round-trip Document') || reloadBody.length > 100, hasTitle: reloadBody.includes('Pilot 1 round-trip Document'), failedRequests: failed.length, failedSample: failed.slice(0, 3) };
    await pg.getByRole('button', { name: BR.offlineEdit.propertiesLabel }).first().click(); await pg.waitForTimeout(400);
    await pg.getByRole('button', { name: BR.offlineEdit.launchLabel }).first().click(); await pg.waitForTimeout(500);
    await pg.locator(BR.offlineEdit.selector).fill(BR.offlineEdit.title); await pg.waitForTimeout(2500);
    await pg.reload(); await pg.waitForTimeout(2000);
    const stored = JSON.parse(await pg.evaluate((k) => localStorage.getItem(k), BR.workspaceKey)).find((x) => x.id === 'pilot1-roundtrip-document');
    const bodyAfter = await pg.locator('body').innerText();
    const edit = { storedTitle: stored && stored.draft && stored.draft.cover['cov-title'], visibleAfterReload: bodyAfter.includes(BR.offlineEdit.title) };
    await ctx.setOffline(false); await pg.waitForTimeout(500);
    const manifest = await pg.evaluate(async (p) => { const r = await fetch(p, { cache: 'no-store' }); return { status: r.status, json: await r.json() }; }, BR.reconnectManifestPath);
    await pg.reload(); await pg.waitForTimeout(1500);
    const stored2 = JSON.parse(await pg.evaluate((k) => localStorage.getItem(k), BR.workspaceKey)).find((x) => x.id === 'pilot1-roundtrip-document');
    const bodyRe = await pg.locator('body').innerText();
    const reconnect = { manifestStatus: manifest.status, manifestShortSha: manifest.json.shortSha, manifestSha: manifest.json.sha || manifest.json.buildSha || null, savedTitleRetained: stored2.draft.cover['cov-title'] === BR.offlineEdit.title, visibleAfterReconnect: bodyRe.includes(BR.offlineEdit.title) };
    const r = { expectedCache: BR.expectedCache, register: reg, warm, reload, edit, reconnect };
    await ctx.close(); return r;
  });
  console.log(JSON.stringify(out, null, 1));
  await br.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
