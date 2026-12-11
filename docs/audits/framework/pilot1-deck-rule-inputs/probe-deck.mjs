// Draft capability probe for Pilot 1 Deck rule rows. Not an accepted harness.
// Run from the approved subject checkout: node --import tsx <this file> <subjectRoot> <repoRoot>
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
const [subject, repo] = process.argv.slice(2);
const rec = JSON.parse(fs.readFileSync(path.join(repo, 'docs/audits/framework/pilot1-deck-rule-inputs/deck-rule-inputs.json')));
const bundle = JSON.parse(fs.readFileSync(path.join(repo, 'docs/audits/framework/pilot1-reconciliation/workspace-roundtrip.pageworks.json')));
const { runPresentationPreflight, addSlideOverflowIssues } = await import(path.join(subject, 'src/utils/preflight.ts'));
function variant(mut) {
  const items = JSON.parse(JSON.stringify(bundle.items));
  const d = items.find((x) => x.id === rec.deckId);
  for (const [p, v] of Object.entries(mut)) {
    const parts = p.split('.'); let o = d;
    for (const k of parts.slice(0, -1)) o = o[k];
    o[parts.at(-1)] = v;
  }
  return items;
}
const deckOf = (items) => items.find((x) => x.id === rec.deckId).presentation;
function engine(items, overflow = []) {
  const deck = deckOf(items);
  let m = runPresentationPreflight(deck);
  m = addSlideOverflowIssues(m, deck.slides, new Set(overflow));
  return [...m.values()].flat().map((i) => `${i.standard}|${i.msg}`);
}
const req = createRequire(import.meta.url);
const { chromium } = req('playwright');
const root = path.join(subject, 'dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(root, q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(b); } }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${srv.address().port}`;
const br = await chromium.launch();
async function panel(items) {
  const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } });
  const pg = await ctx.newPage();
  await pg.addInitScript(([k, v, tk]) => { localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem(tk, 'light'); }, ['pageworks-workspace-library-v1', items, 'pageworks-theme-v1']);
  await pg.goto(base + rec.panel.route);
  await pg.waitForSelector(rec.panel.openPreflightControl);
  await pg.click(rec.panel.openPreflightControl);
  await pg.waitForSelector(rec.panel.locator);
  await pg.waitForTimeout(500);
  const t = await pg.locator(rec.panel.locator).innerText();
  await ctx.close(); return t;
}
const out = {};
for (const [name, c] of Object.entries(rec.cases)) {
  let ctlClean = true;
  for (const m of c.controls) {
    const items = variant(m);
    ctlClean = ctlClean && !engine(items, c.engineOverflowSlideIds?.control).some((x) => x.includes(c.message)) && !(await panel(items)).includes(c.message);
  }
  let i = 0;
  for (const m of c.triggers) {
    const items = variant(m);
    const e = engine(items, c.engineOverflowSlideIds?.trigger).filter((x) => x.includes(c.message));
    const pt = await panel(items);
    out[`${name}#${++i}`] = { engine: e.length > 0 && e.every((x) => x.startsWith(c.rule)), panel: pt.includes(c.message) && pt.includes(c.rule), controlsClean: ctlClean };
  }
}
console.log(JSON.stringify(out, null, 1));
await br.close(); srv.close();
