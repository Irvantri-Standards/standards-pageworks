import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidCalendarIsoDate, runDocumentPreflight } from './preflight';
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


