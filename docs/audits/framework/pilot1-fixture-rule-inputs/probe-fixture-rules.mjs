// Draft probe: engine and panel for the status, approved-version, empty-chapter, table-source and table-empty-cell X01 rows,
// using the freeze package's trigger/control fixture drafts. Not an accepted harness; acceptance is a freeze decision.
// Run from the approved subject checkout: node --import tsx <this file> <subjectRoot> <repoRoot>
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';
const [subject, repo] = process.argv.slice(2);
const FW = path.join(repo, 'docs/audits/framework');
const bundle = JSON.parse(fs.readFileSync(path.join(FW, 'pilot1-reconciliation/workspace-roundtrip.pageworks.json')));
const { runDocumentPreflight } = await import(path.join(subject, 'src/utils/preflight.ts'));
const NAMES = ['status', 'approved-version', 'empty-chapter', 'table-source', 'table-empty-cell'];
const load = (n, v) => { const f = path.join(FW, 'pilot1-freeze-package/fixtures', `${n}-${v}.pageworks.json`); const raw = fs.readFileSync(f); return { draft: JSON.parse(raw), sha256: crypto.createHash('sha256').update(raw).digest('hex') }; };
const docId = 'pilot1-roundtrip-document';
const itemsWith = (draft) => { const items = JSON.parse(JSON.stringify(bundle.items)); items.find((x) => x.id === docId).draft = JSON.parse(JSON.stringify(draft)); return items; };
function engine(draft) {
  const r = runDocumentPreflight({ cover: draft.cover, sections: draft.sections, distributionRows: draft.distributionRows, revisionRows: draft.revisionRows, distIncludePdf: draft.distIncludePdf, revIncludePdf: draft.revIncludePdf });
  return [...r.allIssues.map((i) => `${i.standard ?? ''}|${i.msg}`), ...r.sectionsWithChecks.flatMap((s) => (s.checkItems ?? []).map((i) => `${s.id}:${i.standard ?? ''}|${i.msg}`))];
}
const req = createRequire(import.meta.url); const { chromium } = req('playwright');
const root = path.join(subject, 'dist');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(root, q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, b) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(b); } }); });
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${srv.address().port}`;
const br = await chromium.launch();
async function panel(draft) {
  const ctx = await br.newContext({ viewport: { width: 1440, height: 900 } }); const pg = await ctx.newPage();
  await pg.addInitScript(([k, v, tk]) => { localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem(tk, 'light'); }, ['pageworks-workspace-library-v1', itemsWith(draft), 'pageworks-theme-v1']);
  await pg.goto(base + '/#doc/' + docId);
  await pg.waitForSelector('#btn-pages-tab-preflight', { timeout: 8000 });
  await pg.click('#btn-pages-tab-preflight'); await pg.waitForSelector('#pw-doc-preflight-panel');
  const t = await pg.locator('#pw-doc-preflight-panel').innerText(); await ctx.close(); return t;
}
const out = {};
for (const n of NAMES) {
  const T = load(n, 'trigger'), C = load(n, 'control');
  const et = engine(T.draft), ec = engine(C.draft);
  const pt = await panel(T.draft), pc = await panel(C.draft);
  out[n] = { sha256: { trigger: T.sha256, control: C.sha256 }, engine: { onlyInTrigger: et.filter((x) => !ec.includes(x)), onlyInControl: ec.filter((x) => !et.includes(x)) },
    panel: { onlyInTriggerLines: pt.split('\n').map((s) => s.trim()).filter((s) => s && !pc.includes(s)), onlyInControlLines: pc.split('\n').map((s) => s.trim()).filter((s) => s && !pt.includes(s)) } };
}
console.log(JSON.stringify(out, null, 1));
await br.close(); srv.close();
