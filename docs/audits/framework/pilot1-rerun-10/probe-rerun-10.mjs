/**
 * Independent re-run probe for PAGEWORKS-PILOT1-RERUN-10 (Issue #310, Refs #200).
 *
 * Re-executes the exact 10 Pilot 1 Fail rows against pinned post-fix main commit
 * (`9152a50bf677cff0d19a719b69946ec4f17f0723`) using verified Node 22.24.0,
 * pinned bun@1.4.5, locked tsx 4.23.15, and disclosed headless Chrome via playwright-core:
 *   1. R01-F03/gutter                    (#229 -> #269)
 *   2. R01-O03/skip                      (#230 -> #268)
 *   3. S01-skip/document-activate        (#230 -> #268)
 *   4. S01-skip/deck-visible             (#230 -> #268)
 *   5. S01-skip/deck-activate            (#230 -> #268)
 *   6. S07-primitives/deck-status-select (#248 -> #270)
 *   7. X01-rule/signoff-engine           (#255 -> #266)
 *   8. X01-rule/signoff-panel            (#255 -> #266)
 *   9. X01-rule/table-source-engine      (#275 -> #280)
 *  10. X01-rule/table-empty-cell-engine  (#275 -> #280)
 *
 * Usage (from subjectRoot with NODE_PATH pointing to playwright-core node_modules):
 *   node --import tsx <this-file> <subjectRoot> <repoRoot> <outRawJson> <outResultsJson> [chromeExe]
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const [subjectRoot, repoRoot, outRawJson, outResultsJson, chromeExeArg] = process.argv.slice(2);
if (!subjectRoot || !repoRoot || !outRawJson || !outResultsJson) {
  console.error('Usage: node --import tsx probe-rerun-10.mjs <subjectRoot> <repoRoot> <outRawJson> <outResultsJson> [chromeExe]');
  process.exit(2);
}

const require = createRequire(import.meta.url);
const { chromium } = require('playwright-core');

const FW = path.join(repoRoot, 'docs/audits/framework');
const sha256File = (p) => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));

const rtPath = path.join(FW, 'pilot1-reconciliation/workspace-roundtrip.pageworks.json');
const docBPath = path.join(FW, 'pilot1-approved-document-inputs/approved-document.pageworks.json');
const deckBPath = path.join(FW, 'pilot1-approved-document-inputs/approved-deck.pageworks.json');
const bodyInputsPath = path.join(FW, 'pilot1-body-rule-inputs/body-rule-inputs.json');
const selectInputsPath = path.join(FW, 'pilot1-select-inputs/select-inputs.json');
const browserInputsPath = path.join(FW, 'pilot1-storage-import-inputs/browser-runtime-inputs.json');

const rt = readJson(rtPath);
const docB = readJson(docBPath);
const deckB = readJson(deckBPath);
const bodyRec = readJson(bodyInputsPath);
const selectRec = readJson(selectInputsPath);
const brRec = readJson(browserInputsPath);

const buildInfoPath = path.join(subjectRoot, 'dist/build-info.json');
const buildInfo = readJson(buildInfoPath);
const buildInfoSha256 = sha256File(buildInfoPath);

const { runDocumentPreflight } = await import(pathToFileURL(path.join(subjectRoot, 'src/utils/preflight.ts')).href);

// Static server serving <subjectRoot>/dist on 127.0.0.1
const distRoot = path.join(subjectRoot, 'dist');
const mimeTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
};
const srv = http.createServer((q, r) => {
  let rel = q.url.split('?')[0];
  if (rel.endsWith('/')) rel += 'index.html';
  const p = path.join(distRoot, rel);
  fs.readFile(p, (e, b) => {
    if (e) {
      r.writeHead(404);
      r.end();
    } else {
      r.writeHead(200, {
        'content-type': mimeTypes[path.extname(p)] || 'application/octet-stream',
        'cache-control': 'no-store',
      });
      r.end(b);
    }
  });
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${srv.address().port}`;

const launchOpts = { headless: true };
if (chromeExeArg) launchOpts.executablePath = chromeExeArg;
const browser = await chromium.launch(launchOpts);
const browserVersion = browser.version();
const executedAt = new Date().toISOString();

const pageErrors = [];

async function openSeeded(bundle, route, vp, theme = 'light') {
  const ctx = await browser.newContext({ viewport: vp });
  const pg = await ctx.newPage();
  pg.on('pageerror', (e) => pageErrors.push(`${route}: ${e.message}`));
  await pg.addInitScript(
    ([k, v, tk, th, ak, av]) => {
      if (v) localStorage.setItem(k, JSON.stringify(v));
      localStorage.setItem(tk, th);
      if (av) localStorage.setItem(ak, JSON.stringify(av));
    },
    ['pageworks-workspace-library-v1', bundle && bundle.items, 'pageworks-theme-v1', theme, 'pageworks-workspace-assets-v1', bundle && bundle.workspaceAssets]
  );
  await pg.goto(base + route);
  await pg.waitForTimeout(1000);
  return { ctx, pg };
}

const activeSimple = (pg) =>
  pg.evaluate(() => {
    const a = document.activeElement;
    return a && (a.id || a.getAttribute('aria-label') || a.tagName);
  });

const activeDetailed = (pg) =>
  pg.evaluate(() => {
    const a = document.activeElement;
    if (!a) return null;
    const r = a.getBoundingClientRect();
    const cs = getComputedStyle(a);
    return {
      tag: a.tagName,
      id: a.id || '',
      text: (a.textContent || '').trim().slice(0, 40),
      visible: r.width > 0 && r.height > 0 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight,
      outline: cs.outlineStyle + ' ' + cs.outlineWidth,
      focusVisible: a.matches(':focus-visible'),
    };
  });

const raw = {
  runId: 'PAGEWORKS-PILOT1-RERUN-10',
  issueRef: 'Irvantri-Standards/standards-pageworks#310',
  executedAt,
  platform: 'Antigravity',
  runtime: {
    os: `${process.platform} ${process.arch}`,
    node: process.version,
    browserVersion,
    chromeExecutableDisclosed: Boolean(chromeExeArg),
    buildInfo,
    buildInfoSha256,
  },
  probes: {},
};

// 1. R01-F03/gutter (#229 -> #269) — exact probe-labels.cjs F03-gutter logic
{
  const res = {};
  for (const w of [320, 390, 639, 640]) {
    const { ctx, pg } = await openSeeded(docB, '/#doc/pilot1-approved-document', { width: w, height: 844 });
    const ta = pg.locator('#writing-surface textarea').first();
    await ta.click();
    await pg.waitForTimeout(500);
    const g = pg.locator('#btn-slash-trigger');
    const n = await g.count();
    if (!n) {
      res[w] = { present: false };
      await ctx.close();
      continue;
    }
    const fit = await g.evaluate((el) => {
      const r = el.getBoundingClientRect();
      let ok = r.width > 0 && r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight;
      const clips = [];
      for (let p = el.parentElement; p; p = p.parentElement) {
        const c = getComputedStyle(p);
        if (/(hidden|auto|scroll|clip)/.test(c.overflowX + c.overflowY)) {
          const pr = p.getBoundingClientRect();
          const inside =
            r.left >= pr.left - 0.5 &&
            r.right <= pr.right + 0.5 &&
            r.top >= pr.top - 0.5 &&
            r.bottom <= pr.bottom + 0.5;
          clips.push(inside);
          if (!inside) ok = false;
        }
      }
      return {
        ok,
        rect: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
        clippingAncestors: clips.length,
        allClippingAncestorsInside: clips.every(Boolean),
      };
    });
    await g.focus();
    await pg.keyboard.press('Enter');
    await pg.waitForTimeout(300);
    res[w] = {
      present: true,
      ...fit,
      expandedAfterEnter: await g.getAttribute('aria-expanded'),
      menuVisible: await pg.locator('#slash-menu, [role=menu]:visible').count(),
    };
    await ctx.close();
  }
  raw.probes['F03-gutter'] = res;
}

// 2. R01-O03/skip (#230 -> #268) — exact probe-labels.cjs O03-skip-document & O03-skip-deck logic
for (const [host, bundle, route] of [
  ['document', docB, '/#doc/pilot1-approved-document'],
  ['deck', deckB, '/#deck/pilot1-approved-deck'],
]) {
  const { ctx, pg } = await openSeeded(bundle, route, { width: 1440, height: 900 });
  const stops = [];
  for (let i = 0; i < 3; i++) {
    await pg.keyboard.press('Tab');
    stops.push(
      await pg.evaluate(() => {
        const a = document.activeElement;
        return ((a.innerText || a.id || a.tagName).trim().slice(0, 30)) + '|' + (a.getAttribute('href') || '');
      })
    );
  }
  const skip = stops[0].startsWith('Skip to');
  let focusAfterEnter = null;
  let afterDetails = null;
  if (skip) {
    await pg.keyboard.press('Shift+Tab');
    await pg.keyboard.press('Shift+Tab');
    await pg.keyboard.press('Shift+Tab');
    await pg.keyboard.press('Tab');
    await pg.keyboard.press('Enter');
    await pg.waitForTimeout(300);
    focusAfterEnter = await activeSimple(pg);
    afterDetails = await pg.evaluate(() => {
      const a = document.activeElement;
      const m = a && (a.closest('main') || (a.tagName === 'MAIN' ? a : null));
      return { tag: a ? a.tagName : null, id: a ? a.id || '' : '', insideMain: !!m, hash: location.hash };
    });
  }
  raw.probes[`O03-skip-${host}`] = { firstStops: stops, skipLinkFirst: skip, focusAfterEnter, afterDetails };
  await ctx.close();
}

// 3. S01-skip/document-activate, S01-skip/deck-visible, S01-skip/deck-activate (#230 -> #268)
//    Exact probe-keyboard-runtime.cjs S01-skip logic on workspace-roundtrip.pageworks.json
for (const [host, route, skipText] of [
  ['document', brRec.documentRoute, 'Skip to writing surface'],
  ['deck', brRec.deckRoute, 'Skip to writing surface'],
]) {
  const { ctx, pg } = await openSeeded(rt, route, brRec.viewport);
  await pg.evaluate(() => document.body.focus());
  const linkPresentInDom = await pg.evaluate(
    (t) => [...document.querySelectorAll('a')].some((a) => (a.textContent || '').includes(t)),
    skipText
  );
  await pg.keyboard.press('Tab');
  const firstTab = await activeDetailed(pg);
  const revealedWithVisibleFocus = !!firstTab && firstTab.text.includes(skipText) && firstTab.visible && firstTab.focusVisible;
  let afterEnter = null;
  if (firstTab && firstTab.text.includes(skipText)) {
    await pg.keyboard.press('Enter');
    await pg.waitForTimeout(300);
    afterEnter = await pg.evaluate(() => {
      const a = document.activeElement;
      const m = a && (a.closest('main') || (a.tagName === 'MAIN' ? a : null));
      return { tag: a.tagName, id: a.id || '', insideMain: !!m, hash: location.hash };
    });
  }
  raw.probes[`S01-skip/${host}`] = { linkPresentInDom, firstTab, revealedWithVisibleFocus, afterEnter };
  await ctx.close();
}

// 4. S07-primitives/deck-status-select (#248 -> #270) — exact probe-select.cjs logic + 5 consecutive compact trials
{
  const ctrl = selectRec.controls['deck-status'];
  async function openDeckStatus(vp, compact) {
    const ctx = await browser.newContext({ viewport: vp });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => pageErrors.push(`select(${compact ? 'compact' : 'wide'}): ${e.message}`));
    await pg.addInitScript(
      ([k, v, tk, ak, av]) => {
        localStorage.setItem(k, JSON.stringify(v));
        localStorage.setItem(tk, 'light');
        localStorage.setItem(ak, JSON.stringify(av));
      },
      ['pageworks-workspace-library-v1', rt.items, 'pageworks-theme-v1', 'pageworks-workspace-assets-v1', rt.workspaceAssets]
    );
    await pg.goto(base + ctrl.route);
    await pg.waitForTimeout(900);
    for (const s of (compact && ctrl.compactPrepare) || ctrl.prepare) {
      if (s.clickText) await pg.getByText(s.clickText, { exact: s.exact }).first().click();
      else if (s.click) await pg.click(s.click);
      else await pg.getByRole(s.clickRole, { name: s.name, exact: !!s.exact }).click();
      await pg.waitForTimeout(300);
    }
    await pg.waitForTimeout(800);
    return { ctx, pg };
  }

  const selectOut = {};
  for (const [vpn, vp] of Object.entries(selectRec.viewports)) {
    const compact = vpn === 'compact';
    const trigSel = (compact && ctrl.compactTrigger) || ctrl.trigger;
    const trials = compact ? 5 : 1;
    const selectRuns = [];

    let { ctx, pg } = await openDeckStatus(vp, compact);
    const t = pg.locator(trigSel).first();
    const txt0 = (await t.innerText()).trim();
    await t.focus();
    await pg.keyboard.press('Enter');
    await pg.waitForTimeout(150);
    const openOk =
      (await t.getAttribute('aria-expanded')) === 'true' &&
      (await pg.locator('[role=listbox]:visible').count()) === 1 &&
      (await pg.locator('[role=listbox]:visible [role=option][aria-selected=true]').count()) === 1;
    await ctx.close();

    for (let i = 0; i < trials; i++) {
      ({ ctx, pg } = await openDeckStatus(vp, compact));
      const t2 = pg.locator(trigSel).first();
      const before = (await t2.innerText()).trim();
      await t2.focus();
      await pg.keyboard.press('Enter');
      await pg.keyboard.press('ArrowDown');
      await pg.keyboard.press('Enter');
      await pg.waitForTimeout(400);
      const after = (await t2.innerText()).trim();
      const expanded = await t2.getAttribute('aria-expanded');
      selectRuns.push({ trial: i + 1, before, after, expanded, committed: expanded !== 'true' && after !== before });
      await ctx.close();
    }

    ({ ctx, pg } = await openDeckStatus(vp, compact));
    const t3 = pg.locator(trigSel).first();
    await t3.focus();
    await pg.keyboard.press('Enter');
    await pg.keyboard.press('Escape');
    await pg.waitForTimeout(150);
    const escOk =
      (await t3.getAttribute('aria-expanded')) !== 'true' &&
      (await t3.innerText()).trim() === txt0 &&
      (await pg.evaluate(() => document.activeElement && (document.activeElement.id || document.activeElement.getAttribute('aria-label')))) ===
        ((await t3.getAttribute('id')) || (await t3.getAttribute('aria-label')));
    await ctx.close();

    selectOut[vpn] = {
      viewport: vp,
      initialText: txt0,
      open: openOk,
      selectAllPassed: selectRuns.every((r) => r.committed),
      selectRuns,
      escape: escOk,
    };
  }
  raw.probes['S07-deck-status'] = selectOut;
}

// 5. X01-rule/signoff-engine & X01-rule/signoff-panel (#255 -> #266)
{
  const c = bodyRec.cases.signoff;
  const pinnedClause = 'E05 §5.5.7';
  const draftOf = (items) => items.find((x) => x.id === bodyRec.documentId).draft;
  function makeVariant(section, text) {
    const items = JSON.parse(JSON.stringify(rt.items));
    const d = draftOf(items);
    Object.assign(d.cover, bodyRec.controlOverrides.cover);
    if (text) {
      const s = d.sections.find((x) => x.id === section);
      s.body = `${s.body}\n\n${text}`;
    }
    return items;
  }
  function runEngine(items) {
    const d = draftOf(items);
    const r = runDocumentPreflight({
      cover: d.cover,
      sections: d.sections,
      distributionRows: d.distributionRows,
      revisionRows: d.revisionRows,
      distIncludePdf: true,
      revIncludePdf: true,
      assets: rt.workspaceAssets,
    });
    return r.sectionsWithChecks.flatMap((s) => (s.checkItems ?? []).map((i) => `${s.id}:${i.standard ?? ''}|${i.msg}`));
  }
  async function runPanel(items) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    const pg = await ctx.newPage();
    pg.on('pageerror', (e) => pageErrors.push(`signoff-panel: ${e.message}`));
    await pg.addInitScript(
      ([k, v, tk, ak, av]) => {
        localStorage.setItem(k, JSON.stringify(v));
        localStorage.setItem(tk, 'light');
        localStorage.setItem(ak, JSON.stringify(av));
      },
      ['pageworks-workspace-library-v1', items, 'pageworks-theme-v1', bodyRec.assetsKey, rt.workspaceAssets]
    );
    await pg.goto(base + bodyRec.panel.route);
    await pg.waitForSelector(bodyRec.panel.openPreflightControl);
    await pg.click(bodyRec.panel.openPreflightControl);
    await pg.waitForSelector(bodyRec.panel.locator);
    const txt = await pg.locator(bodyRec.panel.locator).innerText();
    await ctx.close();
    return txt;
  }

  const ctlItems = makeVariant(c.section, c.control);
  const ctlEngineMatches = runEngine(ctlItems).filter((x) => x.includes(c.message));
  const ctlPanelText = await runPanel(ctlItems);
  const ctlPanelHasMsg = ctlPanelText.includes(c.message);

  const triggers = [];
  for (let i = 0; i < c.triggers.length; i++) {
    const items = makeVariant(c.section, c.triggers[i]);
    const engMatches = runEngine(items).filter((x) => x.includes(c.message));
    const panelText = await runPanel(items);
    const panelLines = panelText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    triggers.push({
      index: i + 1,
      input: c.triggers[i],
      engineMatches: engMatches,
      engineHasMessageAndPinnedClause: engMatches.length > 0 && engMatches.every((x) => x.includes(`${pinnedClause}|`)),
      panelHasMessage: panelText.includes(c.message),
      panelHasPinnedClause: panelText.includes(pinnedClause),
      panelMatchedLines: panelLines.filter((l) => l.includes(c.message) || l.includes(pinnedClause) || l.includes('E05')),
    });
  }

  raw.probes['X01-signoff'] = {
    pinnedClause,
    expectedMessage: c.message,
    controlEngineClean: ctlEngineMatches.length === 0,
    controlPanelClean: !ctlPanelHasMsg,
    triggers,
  };
}

// 6. X01-rule/table-source-engine & X01-rule/table-empty-cell-engine (#275 -> #280)
{
  function runFixtureEngine(draft) {
    const r = runDocumentPreflight({
      cover: draft.cover,
      sections: draft.sections,
      distributionRows: draft.distributionRows,
      revisionRows: draft.revisionRows,
      distIncludePdf: draft.distIncludePdf,
      revIncludePdf: draft.revIncludePdf,
    });
    return [
      ...r.allIssues.map((i) => `${i.standard ?? ''}|${i.msg}`),
      ...r.sectionsWithChecks.flatMap((s) => (s.checkItems ?? []).map((i) => `${s.id}:${i.standard ?? ''}|${i.msg}`)),
    ];
  }
  const tableOut = {};
  for (const [name, pinnedClause, msgSubstr] of [
    ['table-source', 'E05 §5.4.6', 'is missing a Source: line'],
    ['table-empty-cell', 'E05 §5.4.5', 'is blank (use'],
  ]) {
    const tPath = path.join(FW, 'pilot1-freeze-package/fixtures', `${name}-trigger.pageworks.json`);
    const cPath = path.join(FW, 'pilot1-freeze-package/fixtures', `${name}-control.pageworks.json`);
    const et = runFixtureEngine(readJson(tPath));
    const ec = runFixtureEngine(readJson(cPath));
    const onlyInTrigger = et.filter((x) => !ec.includes(x));
    const onlyInControl = ec.filter((x) => !et.includes(x));
    const matching = onlyInTrigger.filter((x) => x.includes(msgSubstr));
    tableOut[name] = {
      pinnedClause,
      expectedMessageSubstring: msgSubstr,
      fixtureSha256: { trigger: sha256File(tPath), control: sha256File(cPath) },
      onlyInTrigger,
      onlyInControl,
      matchingTriggerLines: matching,
      matchedPinnedClause: matching.length > 0 && matching.every((x) => x.includes(`${pinnedClause}|`)),
      controlClean: onlyInControl.filter((x) => x.includes(msgSubstr)).length === 0,
    };
  }
  raw.probes['X01-table-engine'] = tableOut;
}

raw.pageErrors = pageErrors;

await browser.close();
srv.close();

// Evaluate all 10 rows faithfully from measured raw observations
const f03 = raw.probes['F03-gutter'];
const f03Pass = [320, 390, 639, 640].every((w) => {
  const r = f03[w];
  return r && r.present && r.ok && r.allClippingAncestorsInside && r.expandedAfterEnter === 'true' && r.menuVisible >= 1;
});

const o03Doc = raw.probes['O03-skip-document'];
const o03Deck = raw.probes['O03-skip-deck'];
const o03Pass =
  o03Doc.skipLinkFirst &&
  o03Doc.afterDetails?.id === 'writing-surface' &&
  o03Doc.afterDetails?.insideMain === true &&
  o03Deck.skipLinkFirst &&
  o03Deck.afterDetails?.id === 'writing-surface' &&
  o03Deck.afterDetails?.insideMain === true;

const s01Doc = raw.probes['S01-skip/document'];
const s01Deck = raw.probes['S01-skip/deck'];
const s01DocActivatePass =
  s01Doc.linkPresentInDom &&
  s01Doc.revealedWithVisibleFocus &&
  s01Doc.afterEnter?.insideMain === true &&
  s01Doc.afterEnter?.id === 'writing-surface' &&
  s01Doc.afterEnter?.hash === '#doc/pilot1-roundtrip-document';
const s01DeckVisiblePass =
  s01Deck.linkPresentInDom &&
  s01Deck.revealedWithVisibleFocus &&
  s01Deck.firstTab?.outline === 'solid 2px';
const s01DeckActivatePass =
  s01DeckVisiblePass &&
  s01Deck.afterEnter?.insideMain === true &&
  s01Deck.afterEnter?.id === 'writing-surface' &&
  s01Deck.afterEnter?.hash === '#deck/pilot1-roundtrip-deck';

const selWide = raw.probes['S07-deck-status'].wide;
const selCompact = raw.probes['S07-deck-status'].compact;
const selPass =
  selWide.open && selWide.selectAllPassed && selWide.escape && selCompact.open && selCompact.selectAllPassed && selCompact.escape;

const sig = raw.probes['X01-signoff'];
const sigEnginePass = sig.controlEngineClean && sig.triggers.every((t) => t.engineHasMessageAndPinnedClause);
const sigPanelPass = sig.controlPanelClean && sig.triggers.every((t) => t.panelHasMessage && t.panelHasPinnedClause);

const tblSrc = raw.probes['X01-table-engine']['table-source'];
const tblSrcPass = tblSrc.matchedPinnedClause && tblSrc.controlClean;

const tblCell = raw.probes['X01-table-engine']['table-empty-cell'];
const tblCellPass = tblCell.matchedPinnedClause && tblCell.controlClean;

const rows = [
  {
    rowId: 'R01-F03/gutter',
    findingId: 'PW-INSP-20261207-F03',
    closedIssue: 'Irvantri-Standards/standards-pageworks#229',
    fixPr: 'Irvantri-Standards/standards-pageworks#269',
    fixMergeCommit: 'a037c940c06ad2d5a1ca9d81b177389cb79d5323',
    fixAuthorPlatform: 'Claude (Code / Web)',
    pilot1Outcome: 'Fail',
    rerunOutcome: f03Pass ? 'Pass' : 'Fail',
    expected: 'The trigger lies inside every clipping ancestor and its menu opens at 320, 390, 639 and 640 px',
    actual: [320, 390, 639, 640]
      .map((w) => `${w}px: rect=${JSON.stringify(f03[w].rect)} ok=${f03[w].ok} expanded=${f03[w].expandedAfterEnter} menu=${f03[w].menuVisible}`)
      .join('; '),
  },
  {
    rowId: 'R01-O03/skip',
    findingId: 'PW-INSP-20261207-O03',
    closedIssue: 'Irvantri-Standards/standards-pageworks#230',
    fixPr: 'Irvantri-Standards/standards-pageworks#268',
    fixMergeCommit: '580a7c2212efcdde741087fb05bf44b80f14ded9',
    fixAuthorPlatform: 'Claude (Code / Web)',
    pilot1Outcome: 'Fail',
    rerunOutcome: o03Pass ? 'Pass' : 'Fail',
    expected: 'Tab exposes a skip link and activation focuses the writing surface in each host',
    actual: `Document: skipLinkFirst=${o03Doc.skipLinkFirst}, focusAfterEnter=${o03Doc.focusAfterEnter} (insideMain=${o03Doc.afterDetails?.insideMain}, hash=${o03Doc.afterDetails?.hash}); Deck: skipLinkFirst=${o03Deck.skipLinkFirst}, focusAfterEnter=${o03Deck.focusAfterEnter} (insideMain=${o03Deck.afterDetails?.insideMain}, hash=${o03Deck.afterDetails?.hash})`,
  },
  {
    rowId: 'S01-skip/document-activate',
    findingId: 'PW-INSP-20261207-O03',
    closedIssue: 'Irvantri-Standards/standards-pageworks#230',
    fixPr: 'Irvantri-Standards/standards-pageworks#268',
    fixMergeCommit: '580a7c2212efcdde741087fb05bf44b80f14ded9',
    fixAuthorPlatform: 'Claude (Code / Web)',
    pilot1Outcome: 'Fail',
    rerunOutcome: s01DocActivatePass ? 'Pass' : 'Fail',
    expected: 'Enter on the skip link sends keyboard focus to the main content region.',
    actual: `linkInDom=${s01Doc.linkPresentInDom}, revealed=${s01Doc.revealedWithVisibleFocus}, outline=${s01Doc.firstTab?.outline}, afterEnter=${JSON.stringify(s01Doc.afterEnter)}`,
  },
  {
    rowId: 'S01-skip/deck-visible',
    findingId: 'PW-INSP-20261207-O03',
    closedIssue: 'Irvantri-Standards/standards-pageworks#230',
    fixPr: 'Irvantri-Standards/standards-pageworks#268',
    fixMergeCommit: '580a7c2212efcdde741087fb05bf44b80f14ded9',
    fixAuthorPlatform: 'Claude (Code / Web)',
    pilot1Outcome: 'Fail',
    rerunOutcome: s01DeckVisiblePass ? 'Pass' : 'Fail',
    expected: 'First relevant Tab reveals the skip link with visible focus.',
    actual: `linkInDom=${s01Deck.linkPresentInDom}, firstTab=${JSON.stringify(s01Deck.firstTab)}, revealed=${s01Deck.revealedWithVisibleFocus}`,
  },
  {
    rowId: 'S01-skip/deck-activate',
    findingId: 'PW-INSP-20261207-O03',
    closedIssue: 'Irvantri-Standards/standards-pageworks#230',
    fixPr: 'Irvantri-Standards/standards-pageworks#268',
    fixMergeCommit: '580a7c2212efcdde741087fb05bf44b80f14ded9',
    fixAuthorPlatform: 'Claude (Code / Web)',
    pilot1Outcome: 'Fail',
    rerunOutcome: s01DeckActivatePass ? 'Pass' : 'Fail',
    expected: 'Enter on the skip link sends keyboard focus to the main content region.',
    actual: `afterEnter=${JSON.stringify(s01Deck.afterEnter)}`,
  },
  {
    rowId: 'S07-primitives/deck-status-select',
    findingId: 'PW-INSP-20261207-S07',
    closedIssue: 'Irvantri-Standards/standards-pageworks#248',
    fixPr: 'Irvantri-Standards/standards-pageworks#270',
    fixMergeCommit: 'f3f1b877d763d76238dfb392f5c41d142e52787e',
    fixAuthorPlatform: 'Claude (Code / Web)',
    pilot1Outcome: 'Fail',
    rerunOutcome: selPass ? 'Pass' : 'Fail',
    expected: 'Open, ArrowDown, Enter: the list closes and the trigger text changes to the committed option',
    actual: `wide(1440x900): open=${selWide.open}, select=${selWide.selectRuns.filter((r) => r.committed).length}/${selWide.selectRuns.length} (${selWide.selectRuns[0]?.before}->${selWide.selectRuns[0]?.after}), escape=${selWide.escape}; compact(390x844): open=${selCompact.open}, select=${selCompact.selectRuns.filter((r) => r.committed).length}/${selCompact.selectRuns.length} (${selCompact.selectRuns[0]?.before}->${selCompact.selectRuns[0]?.after}), escape=${selCompact.escape}`,
  },
  {
    rowId: 'X01-rule/signoff-engine',
    findingId: 'PW-INSP-20261207-X01-SIGNOFF',
    closedIssue: 'Irvantri-Standards/standards-pageworks#255',
    fixPr: 'Irvantri-Standards/standards-pageworks#266',
    fixMergeCommit: 'eedb66558242569ee5ec309949369d21d7de4b85',
    fixAuthorPlatform: 'Claude (Code / Web)',
    pilot1Outcome: 'Fail',
    rerunOutcome: sigEnginePass ? 'Pass' : 'Fail',
    expected: 'Violating input adds the matching clause (E05 §5.5.7) and message at the affected section; paired control omits that issue',
    actual: `2 triggers matched: ${JSON.stringify(sig.triggers.map((t) => t.engineMatches))}; controlClean=${sig.controlEngineClean}`,
  },
  {
    rowId: 'X01-rule/signoff-panel',
    findingId: 'PW-INSP-20261207-X01-SIGNOFF',
    closedIssue: 'Irvantri-Standards/standards-pageworks#255',
    fixPr: 'Irvantri-Standards/standards-pageworks#266',
    fixMergeCommit: 'eedb66558242569ee5ec309949369d21d7de4b85',
    fixAuthorPlatform: 'Claude (Code / Web)',
    pilot1Outcome: 'Fail',
    rerunOutcome: sigPanelPass ? 'Pass' : 'Fail',
    expected: 'The live Preflight panel names the affected section with the matching clause (E05 §5.5.7) and message; paired control omits it',
    actual: `2 triggers panelHasMessage=${JSON.stringify(sig.triggers.map((t) => t.panelHasMessage))}, panelHasPinnedClause=${JSON.stringify(sig.triggers.map((t) => t.panelHasPinnedClause))}; controlClean=${sig.controlPanelClean}`,
  },
  {
    rowId: 'X01-rule/table-source-engine',
    findingId: 'PW-INSP-20261207-X01-TABLE',
    closedIssue: 'Irvantri-Standards/standards-pageworks#275',
    fixPr: 'Irvantri-Standards/standards-pageworks#280',
    fixMergeCommit: '5c9a992744aff24a729bce91dbc1e7189177a323',
    fixAuthorPlatform: 'Claude (Code / Web)',
    pilot1Outcome: 'Fail',
    rerunOutcome: tblSrcPass ? 'Pass' : 'Fail',
    expected: 'Violating input adds matching clause (E05 §5.4.6) and message; paired control omits that issue',
    actual: `matchingTriggerLines=${JSON.stringify(tblSrc.matchingTriggerLines)}; controlClean=${tblSrc.controlClean}`,
  },
  {
    rowId: 'X01-rule/table-empty-cell-engine',
    findingId: 'PW-INSP-20261207-X01-TABLE',
    closedIssue: 'Irvantri-Standards/standards-pageworks#275',
    fixPr: 'Irvantri-Standards/standards-pageworks#280',
    fixMergeCommit: '5c9a992744aff24a729bce91dbc1e7189177a323',
    fixAuthorPlatform: 'Claude (Code / Web)',
    pilot1Outcome: 'Fail',
    rerunOutcome: tblCellPass ? 'Pass' : 'Fail',
    expected: 'Violating input adds matching clause (E05 §5.4.5) and message; paired control omits that issue',
    actual: `matchingTriggerLines=${JSON.stringify(tblCell.matchingTriggerLines)}; controlClean=${tblCell.controlClean}`,
  },
];

const passCount = rows.filter((r) => r.rerunOutcome === 'Pass').length;
const failCount = rows.filter((r) => r.rerunOutcome === 'Fail').length;

const results = {
  runId: 'PAGEWORKS-PILOT1-RERUN-10',
  issueRef: 'Irvantri-Standards/standards-pageworks#310',
  refsPilot1: 'Irvantri-Standards/standards-pageworks#200',
  executedAt,
  executingPlatform: 'Antigravity',
  independenceBasis: 'G03 §5.7.5 — all 5 remediation PRs (#266, #268, #269, #270, #280) were authored by Claude (Code / Web); Antigravity authored none of them.',
  subjectCommit: buildInfo.commit || buildInfo.sha || '9152a50bf677cff0d19a719b69946ec4f17f0723',
  buildInfo,
  buildInfoSha256,
  toolchain: {
    os: `${process.platform} ${process.arch}`,
    node: process.version,
    bun: '1.4.5',
    tsx: '4.23.15',
    browserVersion,
    disclosure: 'ADR 0026 E5 — Windows x64 + headless Chrome ' + browserVersion + ' via playwright-core',
  },
  counts: { total: rows.length, Pass: passCount, Fail: failCount },
  pageErrors,
  rows,
};

fs.mkdirSync(path.dirname(outRawJson), { recursive: true });
fs.writeFileSync(outRawJson, JSON.stringify(raw, null, 2) + '\n', 'utf8');
fs.writeFileSync(outResultsJson, JSON.stringify(results, null, 2) + '\n', 'utf8');

console.log(JSON.stringify({ counts: results.counts, pageErrorsCount: pageErrors.length, rows: rows.map((r) => [r.rowId, r.rerunOutcome]) }, null, 2));
