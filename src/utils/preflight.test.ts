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
