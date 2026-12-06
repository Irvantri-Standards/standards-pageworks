import assert from 'node:assert/strict';
import test from 'node:test';
import { DocumentSection } from '../types/pageworks';
import { ExpandedA4Page } from './markdownTable';
import { GlobalPreflightIssue } from './preflight';
import { computeDocumentExportScope } from './exportScope';

function makeSection(id: string, label: string, num = ''): DocumentSection {
  return {
    id,
    group: num ? 'chapters' : 'front',
    type: 'prose',
    num,
    label,
    body: '',
  };
}

function makePage(sec: DocumentSection, pageNum: number): ExpandedA4Page {
  return {
    sec,
    pageNum,
    pageKey: `${sec.id}-p${pageNum}`,
    slice: { kind: 'default' },
    flowKey: `${sec.id}:0`,
  };
}

const secCover = makeSection('cover', 'Cover');
const secCh1 = makeSection('ch1', 'Purpose', '1');
const secCh2 = makeSection('ch2', 'Scope', '2');
const secHidden = makeSection('dist', 'Distribution');

const printableSections = [secCover, secCh1, secCh2];
const expandedPages = [
  makePage(secCover, 1),
  makePage(secCh1, 2),
  makePage(secCh1, 3),
  makePage(secCh2, 4),
];

const allIssues: GlobalPreflightIssue[] = [
  { sec: secCover, item: { msg: 'Missing approver' } },
  { sec: secCh1, item: { msg: 'Empty paragraph' } },
  { sec: secHidden, item: { msg: 'Excluded issue' } },
];

test('computeDocumentExportScope returns full printable pages and filters out excluded section issues', () => {
  const res = computeDocumentExportScope({
    scopeMode: 'all',
    selectedSectionId: 'cover',
    pageRangeInput: '1',
    printableSections,
    expandedPrintablePages: expandedPages,
    allIssues,
    excludedCount: 1,
  });

  assert.equal(res.invalidRange, false);
  assert.equal(res.printPages.length, 4);
  assert.equal(res.scopedIssues.length, 2);
  assert.equal(res.scopeLabel, '4 pages · 1 excluded');
  assert.equal(res.readyMsg, 'All preflight checks pass — ready to print to digital PDF');
});

test('computeDocumentExportScope narrows to selected section pages and issues', () => {
  const res = computeDocumentExportScope({
    scopeMode: 'section',
    selectedSectionId: 'ch1',
    pageRangeInput: '1',
    printableSections,
    expandedPrintablePages: expandedPages,
    allIssues,
    excludedCount: 0,
  });

  assert.equal(res.invalidRange, false);
  assert.equal(res.printPages.length, 2);
  assert.equal(res.parsedPagesLabel, '2–3');
  assert.equal(res.scopedIssues.length, 1);
  assert.equal(res.scopedIssues[0].sec.id, 'ch1');
});

test('computeDocumentExportScope parses page ranges and flags invalid ranges', () => {
  const valid = computeDocumentExportScope({
    scopeMode: 'pages',
    selectedSectionId: 'cover',
    pageRangeInput: '4',
    printableSections,
    expandedPrintablePages: expandedPages,
    allIssues,
    excludedCount: 0,
  });
  assert.equal(valid.invalidRange, false);
  assert.equal(valid.printPages.length, 1);
  assert.equal(valid.printPages[0].pageNum, 4);
  assert.equal(valid.scopedIssues.length, 0);

  const invalid = computeDocumentExportScope({
    scopeMode: 'pages',
    selectedSectionId: 'cover',
    pageRangeInput: '99',
    printableSections,
    expandedPrintablePages: expandedPages,
    allIssues,
    excludedCount: 0,
  });
  assert.equal(invalid.invalidRange, true);
  assert.equal(invalid.printPages.length, 0);
  assert.equal(invalid.scopeLabel, 'Invalid range');
});
