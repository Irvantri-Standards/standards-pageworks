// Draft capability probe for Pilot 1 PDF rows (print capture, Finish, measurement). Not an accepted harness.
// Usage: NODE_PATH=<global node_modules> node probe-pdf.cjs <subjectRoot> <repoRoot> <outDir>
// Measurement: pdf-lib (from the subject's node_modules) for boxes, metadata, /Lang and outlines; pdftotext for text.
const { chromium } = require('playwright');
const fs = require('fs'), http = require('http'), path = require('path'), cp = require('child_process');
const [root, repo, outDir] = process.argv.slice(2);
const { PDFDocument, PDFName, PDFDict, PDFArray, PDFHexString, PDFString } = require(path.join(root, 'node_modules/pdf-lib'));
const F = (p) => path.join(repo, 'docs/audits/framework', p);
const docB = JSON.parse(fs.readFileSync(F('pilot1-approved-document-inputs/approved-document.pageworks.json')));
const deckB = JSON.parse(fs.readFileSync(F('pilot1-approved-document-inputs/approved-deck.pageworks.json')));
const mm = (pt) => Math.round((pt * 25.4 / 72) * 100) / 100;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(root, 'dist', q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); r.end(d); } }); });
const box = (b) => b && { x: mm(b.x), y: mm(b.y), w: mm(b.width), h: mm(b.height) };
async function measure(bytes) {
  const d = await PDFDocument.load(bytes);
  const pages = d.getPages().map((p) => ({ media: box(p.getMediaBox()), trim: p.node.has(PDFName.of('TrimBox')) ? box(p.getTrimBox()) : null, bleed: p.node.has(PDFName.of('BleedBox')) ? box(p.getBleedBox()) : null }));
  const lang = d.catalog.get(PDFName.of('Lang')); const oroot = d.catalog.lookup(PDFName.of('Outlines'));
  const outlines = [];
  if (oroot instanceof PDFDict) { let ref = oroot.get(PDFName.of('First')); while (ref) { const it = d.context.lookup(ref); const t = it.lookup(PDFName.of('Title')); const dest = it.lookup(PDFName.of('Dest')); let pg = null; if (dest instanceof PDFArray) { const target = dest.get(0); pg = d.getPages().findIndex((p) => p.ref === target) + 1; } outlines.push({ title: t.decodeText(), page: pg }); ref = it.get(PDFName.of('Next')); } }
  return { pageCount: pages.length, pages, title: d.getTitle(), author: d.getAuthor(), subject: d.getSubject(), keywords: d.getKeywords(), lang: lang && lang.decodeText(), outlines };
}
const text = (f) => cp.execFileSync('pdftotext', ['-layout', f, '-'], { encoding: 'utf8' });
(async () => {
  fs.mkdirSync(outDir, { recursive: true });
  await new Promise((r) => srv.listen(0, '127.0.0.1', r));
  const base = 'http://127.0.0.1:' + srv.address().port;
  const br = await chromium.launch();
  const open = async (bundle, route) => {
    const ctx = await br.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: true });
    const pg = await ctx.newPage();
    await pg.addInitScript(([k, v, tk, ak, av]) => { window.print = () => { window.__printCalled = true; }; localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem(tk, 'light'); localStorage.setItem(ak, JSON.stringify(av)); }, ['pageworks-workspace-library-v1', bundle.items, 'pageworks-theme-v1', 'pageworks-workspace-assets-v1', bundle.workspaceAssets]);
    await pg.goto(base + route); await pg.waitForTimeout(900);
    return { ctx, pg };
  };
  const out = {};
  const capture = async (pg, btn, name, deck) => {
    await pg.click(btn); await pg.waitForFunction(() => window.__printCalled === true); await pg.waitForTimeout(300);
    const iso = await pg.evaluate(() => { const r = document.getElementById('print-export-root'); return { rootExists: !!r, rootParent: r && r.parentElement.className, shellChildren: [...document.querySelector('.pw-print-shell').children].map((c) => c.id || c.className) }; });
    await pg.emulateMedia({ media: 'print' }); await pg.waitForTimeout(200);
    const visible = await pg.evaluate(() => [...document.querySelector('.pw-print-shell').children].map((c) => (c.id || c.className.toString().split(' ')[0]) + ':' + getComputedStyle(c).display + ':' + Math.round(c.getBoundingClientRect().height)));
    const file = path.join(outDir, name + '.pdf');
    fs.writeFileSync(file, await pg.pdf({ preferCSSPageSize: true, printBackground: true }));
    await pg.emulateMedia({ media: 'screen' });
    return { file, iso, shellChildrenUnderPrint: visible };
  };
  // Document: digital and press.
  for (const [kind, btn] of [['digital', '#btn-print-digital-pdf'], ['press', '#btn-print-press-pdf']]) {
    const { ctx, pg } = await open(docB, '/#doc/pilot1-approved-document');
    await pg.click('#btn-pages-tab-export'); await pg.waitForTimeout(400);
    const c = await capture(pg, btn, 'document-' + kind);
    const m = await measure(fs.readFileSync(c.file));
    out['document-' + kind] = { iso: c.iso, shellChildrenUnderPrint: c.shellChildrenUnderPrint, pageCount: m.pageCount, firstPage: m.pages[0], allMedia: [...new Set(m.pages.map((p) => p.media.w + 'x' + p.media.h))] };
    // Finish the browser-saved PDF through the real control.
    const fin = await open(docB, '/#doc/pilot1-approved-document');
    await fin.pg.click('#btn-pages-tab-export'); await fin.pg.waitForTimeout(400);
    const [dl] = await Promise.all([fin.pg.waitForEvent('download'), (async () => { const [chooser] = await Promise.all([fin.pg.waitForEvent('filechooser'), fin.pg.click('#btn-finish-pdf')]); await chooser.setFiles(c.file); })()]);
    const fpath = path.join(outDir, 'document-' + kind + '-finished.pdf'); await dl.saveAs(fpath);
    const fm = await measure(fs.readFileSync(fpath));
    out['document-' + kind].finished = { name: dl.suggestedFilename(), title: fm.title, author: fm.author, subject: fm.subject, keywords: fm.keywords, lang: fm.lang, outlines: fm.outlines, firstPage: fm.pages[0], boxesAllPages: [...new Set(fm.pages.map((p) => JSON.stringify([p.media, p.trim, p.bleed])))].length };
    // Malformed input: not a PDF.
    const bad = path.join(outDir, 'malformed.pdf'); fs.writeFileSync(bad, 'This is not a PDF.\n');
    let downloaded = false; fin.pg.on('download', () => { downloaded = true; });
    const [chooser] = await Promise.all([fin.pg.waitForEvent('filechooser'), fin.pg.click('#btn-finish-pdf')]);
    await chooser.setFiles(bad); await fin.pg.waitForTimeout(1200);
    out['document-' + kind].malformed = { downloaded, notice: (await fin.pg.locator('text=Could not read that PDF').first().innerText().catch(() => null)) };
    await ctx.close(); await fin.ctx.close();
    out['document-' + kind].chromeTextInPdf = /Choose saved PDF|Print to digital PDF|Print to press PDF|Press preview/.test(text(c.file));
  }
  // Deck.
  { const { ctx, pg } = await open(deckB, '/#deck/pilot1-approved-deck');
    await pg.click('#btn-deck-tab-export'); await pg.waitForTimeout(400);
    const c = await capture(pg, '#btn-print-deck-pdf', 'deck');
    const m = await measure(fs.readFileSync(c.file)); const t = text(c.file);
    out.deck = { iso: c.iso, shellChildrenUnderPrint: c.shellChildrenUnderPrint, pageCount: m.pageCount, media: [...new Set(m.pages.map((p) => p.media.w + 'x' + p.media.h))], ratio: m.pages.map((p) => Math.round((p.media.w / p.media.h) * 1000) / 1000), chromeTextInPdf: /Choose saved PDF|Print to deck PDF|Print to PDF/.test(t), headlinesInOrder: deckB.items[0].presentation.slides.map((s) => t.indexOf(s.title)) };
    const fin = await open(deckB, '/#deck/pilot1-approved-deck');
    await fin.pg.click('#btn-deck-tab-export'); await fin.pg.waitForTimeout(400);
    const [dl] = await Promise.all([fin.pg.waitForEvent('download'), (async () => { const [ch] = await Promise.all([fin.pg.waitForEvent('filechooser'), fin.pg.click('#btn-finish-deck-pdf')]); await ch.setFiles(c.file); })()]);
    const fpath = path.join(outDir, 'deck-finished.pdf'); await dl.saveAs(fpath);
    const fm = await measure(fs.readFileSync(fpath));
    out.deck.finished = { name: dl.suggestedFilename(), title: fm.title, author: fm.author, subject: fm.subject, keywords: fm.keywords, lang: fm.lang, outlines: fm.outlines };
    const bad = path.join(outDir, 'malformed.pdf'); let downloaded = false; fin.pg.on('download', () => { downloaded = true; });
    const [ch2] = await Promise.all([fin.pg.waitForEvent('filechooser'), fin.pg.click('#btn-finish-deck-pdf')]); await ch2.setFiles(bad); await fin.pg.waitForTimeout(1200);
    out.deck.malformed = { downloaded, notice: (await fin.pg.locator('text=Could not read that PDF').first().innerText().catch(() => null)) };
    await ctx.close(); await fin.ctx.close(); }
  console.log(JSON.stringify(out, null, 1));
  await br.close(); srv.close();
})();
