import test from 'node:test';
import assert from 'node:assert/strict';
import { addPageOverflowIssues, isValidCalendarIsoDate, runDocumentPreflight } from './preflight';
import { expandSectionsToA4Pages, getFlowKey } from './markdownTable';
import { encodeSvgDataUri } from './diagramSvg';
import { createSampleFormalDocument } from './storage';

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
