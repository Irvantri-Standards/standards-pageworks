// Draft capability probe for Pilot 1 C04-offline/cache-update. Not an accepted harness.
// Usage: NODE_PATH=<global node_modules> node probe-cache-update.cjs <approvedSubjectRoot> <candidateRoot> <repoRoot>
const { chromium } = require('playwright');
const fs = require('fs'), http = require('http'), path = require('path'), crypto = require('crypto');
const [approved, candidate, repo] = process.argv.slice(2);
const bundle = JSON.parse(fs.readFileSync(path.join(repo, 'docs/audits/framework/pilot1-approved-document-inputs/approved-document.pageworks.json')));
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json' };
let served = approved;
const srv = http.createServer((q, r) => { let p = path.join(served, 'dist', q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d); } }); });
const tree = (dir) => { const out = []; (function w(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); e.isDirectory() ? w(f) : out.push([path.relative(dir, f), crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')]); } })(dir); out.sort(); return out; };
(async () => {
  const A = tree(path.join(approved, 'dist')), C = tree(path.join(candidate, 'dist'));
  const differ = A.filter(([n, h]) => (C.find(([m]) => m === n) || [])[1] !== h).map(([n]) => n);
  const out = { filesDifferingBetweenBuilds: differ, treeDigestApproved: crypto.createHash('sha256').update(JSON.stringify(A)).digest('hex'), treeDigestCandidate: crypto.createHash('sha256').update(JSON.stringify(C)).digest('hex') };
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch(); const ctx = await br.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'allow' }); const pg = await ctx.newPage();
  const caches = () => pg.evaluate(() => caches.keys());
  const swInfo = () => pg.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); const t = r && (r.active || r.waiting || r.installing); return { active: !!(r && r.active), waiting: !!(r && r.waiting), url: t && t.scriptURL, state: t && t.state }; });
  await pg.addInitScript(([k, v, tk, ak, av]) => { if (!localStorage.getItem(k)) { localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem(tk, 'light'); localStorage.setItem(ak, JSON.stringify(av)); } }, ['pageworks-workspace-library-v1', bundle.items, 'pageworks-theme-v1', 'pageworks-workspace-assets-v1', bundle.workspaceAssets]);
  await pg.goto(base + '/#doc/pilot1-approved-document'); await pg.waitForFunction(() => navigator.serviceWorker.controller || true); await pg.waitForTimeout(2500); await pg.reload(); await pg.waitForTimeout(1500);
  out.warm = { caches: await caches(), sw: await swInfo(), controlled: await pg.evaluate(() => !!navigator.serviceWorker.controller), folios: await pg.evaluate(() => JSON.parse(localStorage.getItem('pageworks-workspace-library-v1')).map((i) => i.title)) };
  served = candidate;
  out.updateCall = await pg.evaluate(async () => { const r = await navigator.serviceWorker.getRegistration(); await r.update(); return { installing: !!r.installing, waiting: !!r.waiting }; });
  await pg.waitForTimeout(3000);
  out.afterUpdate = { caches: await caches(), sw: await swInfo(), folios: await pg.evaluate(() => JSON.parse(localStorage.getItem('pageworks-workspace-library-v1')).map((i) => i.title)) };
  await pg.reload(); await pg.waitForTimeout(1500);
  await ctx.setOffline(true); await pg.reload(); await pg.waitForTimeout(1500);
  out.offlineAfterUpdate = { loaded: await pg.evaluate(() => !!document.querySelector('#root')?.children.length), folios: await pg.evaluate(() => JSON.parse(localStorage.getItem('pageworks-workspace-library-v1')).map((i) => i.title)), route: await pg.evaluate(() => location.hash) };
  console.log(JSON.stringify(out, null, 1)); await br.close(); srv.close();
})();
