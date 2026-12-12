// Draft probe for the Pilot 1 C01 storage and C02 import rows. Not an accepted harness; acceptance is a freeze decision.
// Usage: NODE_PATH=<global node_modules> node probe-storage-import.cjs <subject>/dist <repoRoot>
const { chromium } = require('playwright');
const fs = require('fs'), http = require('http'), path = require('path');
const [root, repo] = process.argv.slice(2);
const FW = path.join(repo, 'docs/audits/framework'), FX = path.join(FW, 'pilot1-storage-import-inputs/fixtures');
const S = JSON.parse(fs.readFileSync(path.join(FX, 'storage-inputs.json')));
const RT = path.join(FW, 'pilot1-reconciliation/workspace-roundtrip.pageworks.json');
const rt = JSON.parse(fs.readFileSync(RT));
const K = S.keys;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(root, q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); } }); });
const out = {};
(async () => {
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch();
  const ls = (pg, key) => pg.evaluate((k) => localStorage.getItem(k), key);
  async function open(route, seed = {}, init = '') {
    const ctx = await br.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const pg = await ctx.newPage();
    const external = []; pg.on('request', (q) => { if (!q.url().startsWith(base) && !q.url().startsWith('data:') && !q.url().startsWith('blob:')) external.push(q.url()); });
    await pg.addInitScript(([seed, init, flag]) => {
      if (!sessionStorage.getItem(flag)) { for (const [k, v] of Object.entries(seed)) localStorage.setItem(k, v); localStorage.setItem('pageworks-theme-v1', 'light'); sessionStorage.setItem(flag, '1'); }
      if (init) new Function(init)();
    }, [seed, init, 'pw-seeded']);
    await pg.goto(base + route); await pg.waitForTimeout(1000);
    return { ctx, pg, external };
  }
  const T = async (n, f) => { try { out[n] = await f(); } catch (e) { out[n] = { error: String(e).split('\n')[0] }; } };
  const lib = async (pg) => JSON.parse((await ls(pg, K.library)) || '[]');
  const asJ = (o) => JSON.stringify(o);

  await T('C02-import/html-host', async () => {
    const { ctx, pg } = await open('/', { [K.library]: '[]' });
    await pg.locator('#workspace-file-input').setInputFiles(path.join(FX, 'synthetic-folio.html')); await pg.waitForTimeout(1200);
    const items = await lib(pg); const it = items[0];
    const notice = await pg.locator('body').innerText();
    await pg.goto(base + '/#' + (it && it.mode === 'Formal Document' ? 'doc' : 'deck') + '/' + (it && it.id)); await pg.waitForTimeout(1200);
    const visible = await pg.locator('body').innerText();
    const r = { count: items.length, title: it && it.title, mode: it && it.mode, bodyHasMarker: asJ(it).includes('Isolated Pilot 1 HTML body marker.'), noticeHasImported: /Imported "Synthetic HTML folio"/.test(notice), visibleHasMarker: visible.includes('Isolated Pilot 1 HTML body marker.') };
    await ctx.close(); return r;
  });

  await T('C02-import/json-round-trip', async () => {
    const a = await open('/', { [K.library]: '[]' });
    await a.pg.locator('#workspace-file-input').setInputFiles(RT); await a.pg.waitForTimeout(1500);
    const [dl] = await Promise.all([a.pg.waitForEvent('download'), a.pg.click('#btn-backup-json')]);
    const dlPath = await dl.path(); const exported = JSON.parse(fs.readFileSync(dlPath, 'utf8'));
    const keep = fs.mkdtempSync(path.join(require('os').tmpdir(), 'rt-')); const f2 = path.join(keep, 'export.json'); fs.writeFileSync(f2, JSON.stringify(exported));
    await a.ctx.close();
    const b = await open('/', { [K.library]: '[]' });
    await b.pg.locator('#workspace-file-input').setInputFiles(f2); await b.pg.waitForTimeout(1500);
    const items = await lib(b.pg); const assets = JSON.parse((await ls(b.pg, K.assets)) || '{}');
    const src = rt.items; const pick = (x) => ({ id: x.id, mode: x.mode, title: x.title });
    const doc = items.find((x) => x.id === 'pilot1-roundtrip-document'), srcDoc = src.find((x) => x.id === 'pilot1-roundtrip-document');
    const deck = items.find((x) => x.id === 'pilot1-roundtrip-deck'), srcDeck = src.find((x) => x.id === 'pilot1-roundtrip-deck');
    const body = (d, id) => d && d.draft && d.draft.sections.find((s) => s.id === id) && d.draft.sections.find((s) => s.id === id).body;
    const r = { exportedItemCount: exported.items.length, importedCount: items.length, ids: items.map((x) => x.id).sort(), srcIds: src.map((x) => x.id).sort(),
      identity: items.map(pick).sort((p, q) => p.id.localeCompare(q.id)).every((p, i) => asJ(p) === asJ(src.map(pick).sort((p, q) => p.id.localeCompare(q.id))[i])),
      docBodiesEqual: !!doc && src.length > 0 && asJ(doc.draft.sections.map((s) => s.body)) === asJ(srcDoc.draft.sections.map((s) => s.body)),
      deckSlidesEqual: !!deck && asJ((deck.presentation || deck.draft || {}).slides && (deck.presentation || deck.draft).slides.map((s) => [s.title, s.body])) === asJ(((srcDeck.presentation || srcDeck.draft || {}).slides || []).map((s) => [s.title, s.body])),
      ch1Ref: (body(doc, 'ch1') || '').includes('asset:pilot1-roundtrip.svg'), assetKeys: Object.keys(assets), assetEqualsSource: assets['pilot1-roundtrip.svg'] === (rt.workspaceAssets || {})['pilot1-roundtrip.svg'] };
    await b.ctx.close(); return r;
  });

  await T('C02-import/mixed-notice', async () => {
    const { ctx, pg } = await open('/', { [K.library]: '[]' });
    await pg.locator('#workspace-file-input').setInputFiles([path.join(FX, 'malformed.pageworks.json'), path.join(FX, 'synthetic-folio.md')]); await pg.waitForTimeout(900);
    const text = await pg.locator('body').innerText(); const items = await lib(pg);
    const line = text.split('\n').find((l) => /Imported/.test(l)) || null;
    const r = { count: items.length, titles: items.map((x) => x.title), noticeLine: line, noticeNamesAccepted: /Imported "Synthetic Markdown folio"/.test(text), noticeHasError: !!line && /(malformed|invalid|could not|failed|error|JSON)/i.test(line) };
    await ctx.close(); return r;
  });

  await T('C02-import/markdown-body', async () => {
    const { ctx, pg, external } = await open('/', { [K.library]: '[]' });
    await pg.locator('#workspace-file-input').setInputFiles(RT); await pg.waitForTimeout(1200);
    await pg.locator('#workspace-file-input').setInputFiles(path.join(FX, 'synthetic-figure-folio.md')); await pg.waitForTimeout(1500);
    const items = await lib(pg); const it = items.find((x) => /Synthetic local Figure folio/.test(x.title || ''));
    const assets = JSON.parse((await ls(pg, K.assets)) || '{}');
    let visible = null;
    if (it) { await pg.goto(base + '/#doc/' + it.id); await pg.waitForTimeout(1500); visible = await pg.locator('body').innerText(); }
    const body = it && it.draft ? it.draft.sections.map((s) => s.body).join('\n') : '';
    const r = { count: items.length, title: it && it.title, bodyHasMarker: body.includes('Isolated Pilot 1 Figure body marker.'), bodyHasAssetRef: body.includes('asset:pilot1-roundtrip.svg'), assetPresent: !!assets['pilot1-roundtrip.svg'], visibleHasMarker: !!visible && visible.includes('Isolated Pilot 1 Figure body marker.'), externalRequests: external };
    await ctx.close(); return r;
  });

  const seedDocs = asJ(S.sameCodeDocuments), seedDecks = asJ(S.sameCodeDecks);
  await T('C01-storage/reload-document', async () => {
    const { ctx, pg } = await open('/#doc/pilot1-roundtrip-document', { [K.library]: seedDocs });
    const ta = pg.locator('#writing-surface textarea').first(); await ta.click(); await ta.fill(S.editMarker); await pg.waitForTimeout(2500);
    await pg.reload(); await pg.waitForTimeout(1500);
    const items = await lib(pg); const first = items.find((x) => x.id === 'pilot1-roundtrip-document'), sib = items.find((x) => x.id === 'pilot1-roundtrip-document-sibling');
    const seed = S.sameCodeDocuments; const sibSeed = seed.find((x) => x.id === 'pilot1-roundtrip-document-sibling');
    const visible = await pg.locator('body').innerText();
    const r = { firstHasMarker: asJ(first && first.draft).includes(S.editMarker), siblingHasMarker: asJ(sib).includes(S.editMarker), siblingDraftUnchanged: asJ(sib && sib.draft && sib.draft.sections) === asJ(sibSeed.draft.sections), count: items.length, visibleHasMarkerAfterReload: visible.includes(S.editMarker) || (await pg.locator('#writing-surface textarea').first().inputValue()).includes(S.editMarker) };
    await ctx.close(); return r;
  });

  await T('C01-storage/reload-deck', async () => {
    const { ctx, pg } = await open('/#deck/pilot1-roundtrip-deck', { [K.library]: seedDecks });
    const ta = pg.locator('#slide-body-input'); await ta.click(); await ta.fill(S.editMarker); await pg.waitForTimeout(2500);
    await pg.reload(); await pg.waitForTimeout(1500);
    const items = await lib(pg); const first = items.find((x) => x.id === 'pilot1-roundtrip-deck'), sib = items.find((x) => x.id === 'pilot1-roundtrip-deck-sibling');
    const sibSeed = S.sameCodeDecks.find((x) => x.id === 'pilot1-roundtrip-deck-sibling');
    const r = { firstHasMarker: asJ(first).includes(S.editMarker), siblingHasMarker: asJ(sib).includes(S.editMarker), siblingUnchanged: asJ(sib) === asJ(sibSeed), count: items.length, visibleAfterReload: (await pg.locator('#slide-body-input').inputValue().catch(() => '')).includes(S.editMarker) };
    await ctx.close(); return r;
  });

  await T('C01-storage/quota-notice', async () => {
    const init = `const o=Storage.prototype.setItem;window.__fail=false;Storage.prototype.setItem=function(k,v){if(window.__fail&&k===${JSON.stringify(K.library)}){const e=new Error(${JSON.stringify(S.quotaFault.message)});e.name=${JSON.stringify(S.quotaFault.name)};throw e;}return o.apply(this,arguments);};`;
    const { ctx, pg } = await open('/#doc/pilot1-roundtrip-document', { [K.library]: seedDocs }, init);
    const before = await ls(pg, K.library);
    await pg.evaluate(() => { window.__fail = true; });
    const ta = pg.locator('#writing-surface textarea').first(); await ta.click(); await ta.fill(S.editMarker); await pg.waitForTimeout(2500);
    const alert = pg.locator('[role=alert]'); const shown = await alert.count(); const text = shown ? await alert.first().innerText() : null;
    const during = await ls(pg, K.library);
    await pg.waitForTimeout(3000); const stillShown = await alert.count();
    const hasDismiss = text ? /Dismiss/.test(text) : false;
    if (shown) await pg.getByRole('button', { name: 'Dismiss' }).click(); await pg.waitForTimeout(500);
    const afterDismiss = await alert.count();
    await pg.evaluate(() => { window.__fail = false; });
    const r = { alertShown: shown, alertText: text, hasDismissAction: hasDismiss, retainedBytesUnchanged: before === during, persistsWithoutAction: stillShown, goneAfterDismiss: afterDismiss === 0 };
    await ctx.close(); return r;
  });

  console.log(JSON.stringify(out, null, 1));
  await br.close(); srv.close();
})().catch((e) => { console.error(e); process.exit(1); });
