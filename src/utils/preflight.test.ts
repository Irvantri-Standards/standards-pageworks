import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addCoverOverflowIssues,
  addPageOverflowIssues,
  addSlideOverflowIssues,
  computeWatermarkBodyTextContrast,
  contrastRatioHex,
  dedupeIssues,
  getReviewWatermarkContrastIssue,
  isValidCalendarIsoDate,
  MIN_BODY_TEXT_CONTRAST_RATIO,
  parseExportPageRange,
  runDocumentPreflight,
  runPresentationPreflight,
} from './preflight';
import {
  DOC_BODY_TEXT_HEX,
  DOC_PAGE_BACKGROUND_HEX,
  REVIEW_WATERMARK_OPACITY,
  REVIEW_WATERMARK_TEXT_COLOR_HEX,
} from './documentFrame';
import { expandSectionsToA4Pages, getFlowKey } from './markdownTable';
import { encodeSvgDataUri } from './diagramSvg';
import { createSampleFormalDocument, createSamplePresentation } from './storage';

test('isValidCalendarIsoDate rejects impossible calendar dates and accepts leap days', () => {
  assert.equal(isValidCalendarIsoDate('2026-11-30'), true);
  assert.equal(isValidCalendarIsoDate('2024-02-29'), true);
  assert.equal(isValidCalendarIsoDate('2026-02-29'), false);
  assert.equal(isValidCalendarIsoDate('2026-02-31'), false);
  assert.equal(isValidCalendarIsoDate('2026-13-01'), false);
});

test('runDocumentPreflight rejects impossible calendar dates in revision history rows (BUG-04)', () => {
  const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const draft = sample.draft!;
  draft.revisionRows = [
    {
      version: 'v1.0.0',
      date: '2026-02-31',
      type: 'Major',
      summary: 'Impossible February date',
      approver: 'Hary Irfantri',
    },
  ];

  const result = runDocumentPreflight({
    cover: draft.cover,
    sections: draft.sections,
    distributionRows: draft.distributionRows,
    revisionRows: draft.revisionRows,
    distIncludePdf: true,
    revIncludePdf: true,
  });

  assert.equal(
    result.allIssues.some(
      ({ item }) => item.standard === 'C04 §5.2' && item.msg.includes('2026-02-31')
    ),
    true
  );
});

test('runDocumentPreflight flags # Heading inside additional app* appendices under E05 §5.2.2', () => {
  const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const draft = sample.draft!;
  draft.sections = [
    ...draft.sections,
    {
      id: 'appB-extra',
      group: 'back',
      label: 'Appendix B — Extra',
      type: 'prose',
      body: '# Rogue Heading',
    },
  ];

  const result = runDocumentPreflight({
    cover: draft.cover,
    sections: draft.sections,
    distributionRows: draft.distributionRows,
    revisionRows: draft.revisionRows,
    distIncludePdf: true,
    revIncludePdf: true,
  });

  assert.equal(
    result.allIssues.some(
      ({ sec, item }) =>
        sec.id === 'appB-extra' &&
        item.standard === 'E05 §5.2.2' &&
        item.fixType === 'demote-h1'
    ),
    true
  );
});

test('runDocumentPreflight enforces E05 §5.4.8 for wide portrait tables and {landscape} overflow', () => {
  const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const draft = sample.draft!;
  const chapter = draft.sections.find((s) => s.type === 'prose')!;

  // 1) Wide 8-column table WITHOUT {landscape} triggers E05 §5.4.8 Export Block
  chapter.body = [
    'Table: Wide Governance Matrix {#tbl-wide}',
    '',
    '| Control ID | Domain | Standard | Owner | Cadence | Evidence | Target SLA | Status |',
    '| :--- | :--- | :--- | :--- | :--- | :--- | ---: | :--- |',
    '| CTL-001 | Security | ISO-27001 | InfoSec | Quarterly | Audit Log | 5 days | Active |',
    '',
    'Source: Internal Audit.',
  ].join('\n');

  const portraitRes = runDocumentPreflight({
    cover: draft.cover,
    sections: draft.sections,
    distributionRows: draft.distributionRows,
    revisionRows: draft.revisionRows,
    distIncludePdf: true,
    revIncludePdf: true,
  });

  assert.equal(
    portraitRes.allIssues.some(
      ({ item }) => item.standard === 'E05 §5.4.8' && item.msg.includes('{landscape}')
    ),
    true
  );

  // 2) Marking the same 8-column table {landscape} clears the E05 §5.4.8 block
  chapter.body = chapter.body.replace(
    'Table: Wide Governance Matrix {#tbl-wide}',
    'Table: Wide Governance Matrix {#tbl-wide} {landscape}'
  );

  const landscapeOkRes = runDocumentPreflight({
    cover: draft.cover,
    sections: draft.sections,
    distributionRows: draft.distributionRows,
    revisionRows: draft.revisionRows,
    distIncludePdf: true,
    revIncludePdf: true,
  });

  assert.equal(
    landscapeOkRes.allIssues.some(({ item }) => item.standard === 'E05 §5.4.8'),
    false
  );

  // 3) Oversized {landscape} table exceeding 222 × 170 mm triggers split block
  chapter.body = [
    'Table: Oversized Matrix {#tbl-huge} {landscape}',
    '',
    '| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | C9 | C10 | C11 | C12 |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    '| AlphaData | BetaData | GammaData | DeltaData | EpsilonData | ZetaData | EtaData | ThetaData | IotaData | KappaData | LambdaData | MuData |',
    '',
    'Note: Too wide for single landscape page.',
  ].join('\n');

  const landscapeOverflowRes = runDocumentPreflight({
    cover: draft.cover,
    sections: draft.sections,
    distributionRows: draft.distributionRows,
    revisionRows: draft.revisionRows,
    distIncludePdf: true,
    revIncludePdf: true,
  });

  assert.equal(
    landscapeOverflowRes.allIssues.some(
      ({ item }) => item.standard === 'E05 §5.4.8' && item.msg.includes('split')
    ),
    true
  );
});

test('runDocumentPreflight enforces E05 §5.7.2 for missing targets, duplicate IDs, and reserved DOM IDs', () => {
  const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const draft = sample.draft!;
  const chapter = draft.sections.find((s) => s.type === 'prose')!;

  chapter.body = [
    '## First Section {#sec-a}',
    '## Duplicate Section {#sec-a}',
    '## Reserved Section {#print-export-root}',
    'See [](#sec-a) and [](#missing-ref) and [](#rev).',
    '```markdown',
    'Ignore [](#ghost-in-code) and {#root}.',
    '```',
  ].join('\n');

  const res = runDocumentPreflight({
    cover: draft.cover,
    sections: draft.sections,
    distributionRows: draft.distributionRows,
    revisionRows: draft.revisionRows,
    distIncludePdf: true,
    revIncludePdf: true,
  });

  const xrefIssues = res.allIssues.filter(({ item }) => item.standard === 'E05 §5.7.2');
  assert.equal(
    xrefIssues.some(({ item }) => item.msg.includes('"#missing-ref"')),
    true
  );
  assert.equal(
    xrefIssues.some(({ item }) => item.msg.includes('Duplicate element ID "#sec-a"')),
    true
  );
  assert.equal(
    xrefIssues.some(({ item }) => item.msg.includes('"#print-export-root"') && item.msg.includes('reserved')),
    true
  );
  assert.equal(
    xrefIssues.some(({ item }) => item.msg.includes('ghost-in-code') || item.msg.includes('"#root"')),
    false
  );
});



test('runDocumentPreflight blocks unsafe or off-palette diagram SVGs with a sanitize quick-fix (E05 §5.6.4)', () => {
  const svgUri = (inner: string) =>
    encodeSvgDataUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">${inner}</svg>`);
  const run = (body: string) => {
    const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
    const draft = sample.draft!;
    const chapter = draft.sections.find((s) => s.type === 'prose')!;
    chapter.body = body;
    return {
      chapter,
      result: runDocumentPreflight({
        cover: draft.cover,
        sections: draft.sections,
        distributionRows: draft.distributionRows,
        revisionRows: draft.revisionRows,
        distIncludePdf: true,
        revIncludePdf: true,
      }),
    };
  };

  const clean = run(`![Pipeline](${svgUri('<rect width="5" height="5" fill="#FFFFFF" stroke="#5F6C7E"/>')})\nFigure: Pipeline`);
  assert.equal(clean.result.allIssues.some(({ item }) => item.standard === 'E05 §5.6.4'), false);

  const dirty = run(
    `Intro paragraph.\n\n![Pipeline](${svgUri('<script>x</script><rect width="5" height="5" fill="#FF0000"/>')})\nFigure: Pipeline`
  );
  const issue = dirty.result.allIssues.find(
    ({ sec, item }) => sec.id === dirty.chapter.id && item.standard === 'E05 §5.6.4'
  );
  assert.ok(issue);
  assert.equal(issue.item.fixType, 'sanitize-svg');
  assert.equal(issue.item.lineIdx, 2);
  assert.match(issue.item.msg, /1 active script, 1 off-palette color/);

  const unusable = run(`![Broken](${encodeSvgDataUri('<html></html>')})\nFigure: Broken`);
  const broken = unusable.result.allIssues.find(({ item }) => item.standard === 'E05 §5.6.4');
  assert.ok(broken);
  assert.equal(broken.item.fixType, undefined);
});

test('a flowed page that still overflows becomes a blocking E01 §5.2 check on its section', () => {
  const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z').draft!;
  const base = runDocumentPreflight({
    cover: sample.cover,
    sections: sample.sections,
    distributionRows: sample.distributionRows,
    revisionRows: sample.revisionRows,
    distIncludePdf: true,
    revIncludePdf: true,
  });
  const target = sample.sections.find((s) => s.type === 'prose' && s.group === 'chapters')!;
  const flow = new Map([[getFlowKey(target.id, 0), { breaks: [], overflowPages: [0] }]]);
  const pages = expandSectionsToA4Pages(sample.sections, flow);
  const result = addPageOverflowIssues(base, pages);
  const added = result.allIssues.filter((e) => e.item.standard === 'E01 §5.2');
  const page = pages.find((p) => p.sec.id === target.id)!;
  assert.equal(added.length, 1);
  assert.equal(added[0].sec.id, target.id);
  assert.match(added[0].item.msg, new RegExp(`^Page ${page.pageNum} is taller`));
  assert.equal(result.allIssues.length, base.allIssues.length + 1);
  assert.equal(addPageOverflowIssues(base, expandSectionsToA4Pages(sample.sections)), base);
});

test('identical checks in one section are listed once (defect audit L10)', () => {
  const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z').draft!;
  const sections = sample.sections.map((s) =>
    s.type === 'prose' && s.group === 'chapters' && s.num === '1'
      ? { ...s, body: `${s.body}\n\nSee [](#tbl-missing) on page [](#tbl-missing "page").` }
      : s
  );
  const result = runDocumentPreflight({
    cover: sample.cover,
    sections,
    distributionRows: sample.distributionRows,
    revisionRows: sample.revisionRows,
    distIncludePdf: true,
    revIncludePdf: true,
  });
  const broken = result.allIssues.filter((e) => e.item.msg.includes('#tbl-missing'));
  assert.equal(broken.length, 1);
  assert.deepEqual(dedupeIssues([{ msg: 'a', standard: 's' }, { msg: 'a', standard: 's' }, { msg: 'a', standard: 's', lineIdx: 2 }]).length, 2);
});

test('cover overflow measured on the rendered cover blocks export and names the field (E01 §5.5.5)', () => {
  const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z').draft!;
  const base = runDocumentPreflight({
    cover: sample.cover,
    sections: sample.sections,
    distributionRows: sample.distributionRows,
    revisionRows: sample.revisionRows,
    distIncludePdf: true,
    revIncludePdf: true,
  });
  assert.equal(addCoverOverflowIssues(base, null), base);
  assert.equal(addCoverOverflowIssues(base, { titlesOverflow: false, panelOverlap: false }), base);
  const result = addCoverOverflowIssues(base, { titlesOverflow: true, panelOverlap: true });
  const added = result.allIssues.filter((e) => e.item.standard === 'E01 §5.5.5');
  assert.deepEqual(added.map((e) => e.item.fieldId), ['cov-title', 'cov-owner']);
  assert.ok(added.every((e) => e.sec.type === 'form'));
});

test('cover checks include the waiver disclosure and field limits', () => {
  const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z').draft!;
  const result = runDocumentPreflight({
    cover: { ...sample.cover, 'cov-waiver': true, 'cov-title': 'T'.repeat(130) },
    sections: sample.sections,
    distributionRows: sample.distributionRows,
    revisionRows: sample.revisionRows,
    distIncludePdf: true,
    revIncludePdf: true,
  });
  const fields = result.allIssues.map((e) => e.item.fieldId);
  assert.ok(fields.includes('cov-waiver-id'));
  assert.ok(fields.includes('cov-waiver-expiry'));
  assert.ok(fields.includes('cov-title'));
});

test('export page ranges accept single pages, ranges and comma lists (defect audit L10)', () => {
  assert.deepEqual(parseExportPageRange('2-3', 7), { valid: true, pages: [2, 3], label: '2–3' });
  assert.deepEqual(parseExportPageRange(' 2 – 4 ', 7), { valid: true, pages: [2, 3, 4], label: '2–4' });
  assert.deepEqual(parseExportPageRange('1,3', 7), { valid: true, pages: [1, 3], label: '1, 3' });
  assert.deepEqual(parseExportPageRange('5-6, 1, 2', 7), { valid: true, pages: [1, 2, 5, 6], label: '1–2, 5–6' });
  for (const bad of ['', '0', '99', '3-2', 'abc', '1,,3', '1,8']) {
    assert.equal(parseExportPageRange(bad, 7).valid, false, bad);
  }
});

test('measured 16:9 slide overflow adds a blocking E04 §5.2.3 issue even under 12 lines (defect audit H4)', () => {
  const sample = createSamplePresentation('2026-12-01T10:00:00.000Z').presentation!;
  const base = runPresentationPreflight(sample);
  assert.equal(addSlideOverflowIssues(base, sample.slides, new Set()), base);
  const target = sample.slides[sample.slides.length - 1];
  const merged = addSlideOverflowIssues(base, sample.slides, new Set([target.id]));
  const issues = merged.get(target.id) || [];
  assert.ok(
    issues.some((it) => it.standard === 'E04 §5.2.3' && it.msg.includes(`Slide ${target.num}`)),
    'expected blocking E04 §5.2.3 slide overflow issue'
  );
  assert.equal((merged.get(sample.slides[0].id) || []).length, (base.get(sample.slides[0].id) || []).length);
});

test('runDocumentPreflight validates asset:<id> figures for missing refs and unsafe SVGs (E05 §5.6.2 / §5.6.4)', () => {
  const dirtySvg = encodeSvgDataUri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>x</script><rect width="5" height="5" fill="#FF0000"/></svg>'
  );
  const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z').draft!;
  const chapter = sample.sections.find((s) => s.type === 'prose')!;
  chapter.body = [
    '![Chart](asset:chart.png)',
    'Figure: Chart',
    '',
    '![Missing](asset:deleted.png)',
    'Figure: Missing',
    '',
    '![Pipeline](asset:pipeline.svg)',
    'Figure: Pipeline',
  ].join('\n');

  const res = runDocumentPreflight({
    cover: sample.cover,
    sections: sample.sections,
    distributionRows: sample.distributionRows,
    revisionRows: sample.revisionRows,
    distIncludePdf: true,
    revIncludePdf: true,
    assets: {
      'chart.png': 'data:image/png;base64,AAAA',
      'pipeline.svg': dirtySvg,
    },
  });

  const missingIssue = res.allIssues.find(
    ({ item }) => item.standard === 'E05 §5.6.2' && item.msg.includes('asset:deleted.png')
  );
  assert.ok(missingIssue);
  assert.equal(missingIssue.item.lineIdx, 3);

  const svgIssue = res.allIssues.find(
    ({ item }) => item.standard === 'E05 §5.6.4' && item.fixType === 'sanitize-svg'
  );
  assert.ok(svgIssue);
  assert.equal(svgIssue.item.lineIdx, 6);

  // Valid PNG asset must not raise any E05 §5.6.2 error
  assert.equal(
    res.allIssues.some(({ item }) => item.msg.includes('asset:chart.png')),
    false
  );
});


test('contrastRatioHex matches the WCAG 2.2 formula for black on white and white on white (E02 §5.3.4)', () => {
  assert.ok(Math.abs(contrastRatioHex('#000000', '#FFFFFF') - 21) < 0.01);
  assert.equal(contrastRatioHex('#FFFFFF', '#FFFFFF'), 1);
});

test('computeWatermarkBodyTextContrast blends the watermark over the page background before comparing to body text', () => {
  // A watermark colour identical to the body text, at 100% opacity, fully replaces the
  // background with the text colour, so contrast collapses to 1:1 (no distinguishable text).
  const fullyOpaqueSameColor = computeWatermarkBodyTextContrast({
    pageBackgroundHex: '#FFFFFF',
    watermarkHex: '#0F172A',
    watermarkOpacity: 1,
    bodyTextHex: '#0F172A',
  });
  assert.equal(fullyOpaqueSameColor, 1);

  // At 0% opacity the watermark has no effect: contrast is just background vs text.
  const zeroOpacity = computeWatermarkBodyTextContrast({
    pageBackgroundHex: DOC_PAGE_BACKGROUND_HEX,
    watermarkHex: REVIEW_WATERMARK_TEXT_COLOR_HEX,
    watermarkOpacity: 0,
    bodyTextHex: DOC_BODY_TEXT_HEX,
  });
  assert.equal(zeroOpacity, contrastRatioHex(DOC_PAGE_BACKGROUND_HEX, DOC_BODY_TEXT_HEX));
});

test('getReviewWatermarkContrastIssue passes at the implementation 12% opacity and fails at an unsafe opacity (E02 §5.3.4)', () => {
  assert.equal(
    getReviewWatermarkContrastIssue({
      pageBackgroundHex: DOC_PAGE_BACKGROUND_HEX,
      watermarkHex: REVIEW_WATERMARK_TEXT_COLOR_HEX,
      watermarkOpacity: REVIEW_WATERMARK_OPACITY,
      bodyTextHex: DOC_BODY_TEXT_HEX,
    }),
    null
  );

  // A watermark close to the body text colour at a much higher opacity drops contrast
  // below the 4.5:1 minimum and must be flagged, citing E02 §5.3.4.
  const unsafe = getReviewWatermarkContrastIssue({
    pageBackgroundHex: '#FFFFFF',
    watermarkHex: '#334155',
    watermarkOpacity: 0.9,
    bodyTextHex: '#0F172A',
  });
  assert.ok(unsafe);
  assert.equal(unsafe?.standard, 'E02 §5.3.4');
  assert.ok(unsafe!.msg.includes('4.5:1'));
  assert.ok(
    computeWatermarkBodyTextContrast({
      pageBackgroundHex: '#FFFFFF',
      watermarkHex: '#334155',
      watermarkOpacity: 0.9,
      bodyTextHex: '#0F172A',
    }) < MIN_BODY_TEXT_CONTRAST_RATIO
  );
});

test('runDocumentPreflight only raises the E02 §5.3.4 watermark contrast check when the watermark is enabled', () => {
  const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const draft = sample.draft!;

  const withoutWatermark = runDocumentPreflight({
    cover: draft.cover,
    sections: draft.sections,
    distributionRows: draft.distributionRows,
    revisionRows: draft.revisionRows,
    distIncludePdf: true,
    revIncludePdf: true,
  });
  assert.equal(
    withoutWatermark.allIssues.some(({ item }) => item.standard === 'E02 §5.3.4'),
    false
  );

  // The fixed implementation colours/opacity never fail the check in practice, so this
  // only exercises that the flag wires through to the cover's checks without raising one.
  const withWatermark = runDocumentPreflight({
    cover: draft.cover,
    sections: draft.sections,
    distributionRows: draft.distributionRows,
    revisionRows: draft.revisionRows,
    distIncludePdf: true,
    revIncludePdf: true,
    reviewWatermarkEnabled: true,
  });
  assert.equal(
    withWatermark.allIssues.some(({ item }) => item.standard === 'E02 §5.3.4'),
    false
  );
});

test('an incomplete Sign-Off Block blocks export under E05 §5.5.7 (not the §5.8 part order)', () => {
  const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const draft = sample.draft!;
  const cases = ['```signoff\nRole: Reviewer\n```', '```signoff\nName: A. Signer\n```'];
  for (const block of cases) {
    const target = draft.sections.find((s) => s.type === 'prose' && s.id.startsWith('ch'))!.id;
    const sections = draft.sections.map((s) => (s.id === target ? { ...s, body: `${s.body}\n\n${block}` } : s));
    const result = runDocumentPreflight({
      cover: draft.cover,
      sections,
      distributionRows: draft.distributionRows,
      revisionRows: draft.revisionRows,
      distIncludePdf: true,
      revIncludePdf: true,
    });
    const hits = result.allIssues.filter(({ item }) => item.msg === 'Sign-off block entry must specify both Name and Role.');
    assert.equal(hits.length, 1);
    assert.equal(hits[0].item.standard, 'E05 §5.5.7');
  }
});

test('table Source-line and blank-cell checks cite E05 §5.4.6 and §5.4.5 (not §5.5)', () => {
  const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const draft = sample.draft!;
  const target = draft.sections.find((s) => s.type === 'prose' && s.id.startsWith('ch'))!.id;
  const run = (table: string) =>
    runDocumentPreflight({
      cover: draft.cover,
      sections: draft.sections.map((s) => (s.id === target ? { ...s, body: `${s.body}\n\n${table}` } : s)),
      distributionRows: draft.distributionRows,
      revisionRows: draft.revisionRows,
      distIncludePdf: true,
      revIncludePdf: true,
    }).allIssues.map(({ item }) => item);
  const caption = 'Table: Clause Probe {#tbl-clause-probe}';

  const missingSource = run([caption, '', '| A | B |', '| :--- | :--- |', '| 1 | 2 |'].join('\n')).filter((it) =>
    /^Table \d+ is missing a Source: line underneath\.$/.test(it.msg)
  );
  assert.equal(missingSource.length, 1);
  assert.equal(missingSource[0].standard, 'E05 §5.4.6');

  const blankCell = run([caption, '', '| A | B |', '| :--- | :--- |', '| 1 |  |', '', 'Source: Probe.'].join('\n'));
  const blankHits = blankCell.filter((it) => /^Table \d+ row 1, column 2 is blank/.test(it.msg));
  assert.equal(blankHits.length, 1);
  assert.equal(blankHits[0].standard, 'E05 §5.4.5');
  assert.equal(blankCell.some((it) => it.msg.includes('is missing a Source: line')), false);

  const control = run([caption, '', '| A | B |', '| :--- | :--- |', '| 1 | — |', '', 'Source: Probe.'].join('\n'));
  assert.equal(control.some((it) => it.standard === 'E05 §5.4.5' || it.standard === 'E05 §5.4.6'), false);
});
