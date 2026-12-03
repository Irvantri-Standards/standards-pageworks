import test from 'node:test';
import assert from 'node:assert/strict';
import type { DocumentSection } from '../types/pageworks';
import {
  buildCrossReferenceIndex,
  extractHeadingAnchor,
  isReservedDomId,
  parseFigureCaptionLine,
  resolveCrossReference,
} from './crossReferences';
import { expandSectionsToA4Pages, getFlowKey } from './markdownTable';

test('isReservedDomId blocks Standards Pageworks interface DOM IDs and reserved prefixes (D04 §5.3.1)', () => {
  assert.equal(isReservedDomId('root'), true);
  assert.equal(isReservedDomId('print-export-root'), true);
  assert.equal(isReservedDomId('pw-sheet'), true);
  assert.equal(isReservedDomId('cov-title'), true);
  assert.equal(isReservedDomId('btn-open-export'), true);
  assert.equal(isReservedDomId('export-dialog-title'), true);
  assert.equal(isReservedDomId('preview-anchor-1'), true);

  assert.equal(isReservedDomId('sec-scope'), false);
  assert.equal(isReservedDomId('tbl-sla'), false);
  assert.equal(isReservedDomId('fig-arch'), false);
  assert.equal(isReservedDomId('rev'), false);
});

test('extractHeadingAnchor and parseFigureCaptionLine strip {#id} cleanly', () => {
  assert.deepEqual(extractHeadingAnchor('Onboarding Workflow {#sec-workflow}'), {
    title: 'Onboarding Workflow',
    id: 'sec-workflow',
  });
  assert.deepEqual(extractHeadingAnchor('Plain Heading'), {
    title: 'Plain Heading',
    id: null,
  });
  assert.deepEqual(parseFigureCaptionLine('Figure: System Topology {#fig-topo}'), {
    caption: 'System Topology',
    id: 'fig-topo',
  });
  assert.deepEqual(parseFigureCaptionLine('Figure: Unanchored caption'), {
    caption: 'Unanchored caption',
    id: null,
  });
  assert.equal(parseFigureCaptionLine('Not a figure caption'), null);
});

test('buildCrossReferenceIndex numbers headings, portrait/landscape tables, figures, and appendices with exact page numbers', () => {
  const sections: DocumentSection[] = [
    { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
    { id: 'toc', group: 'front', label: 'Contents', type: 'auto', body: '' },
    {
      id: 'ch1',
      group: 'chapters',
      num: '1',
      label: 'Scope',
      type: 'prose',
      body: [
        '## Overview {#sec-overview}',
        '### Normative Boundaries {#sec-bounds}',
        '#### Unnumbered Detail {#sec-detail}',
        '',
        '![System chart](data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=)',
        'Figure: System overview {#fig-overview}',
      ].join('\n'),
    },
    {
      id: 'ch2',
      group: 'chapters',
      num: '2',
      label: 'Controls',
      type: 'prose',
      body: [
        '## SLA Targets {#sec-sla}',
        '',
        'Table: Portrait SLA {#tbl-sla}',
        '',
        '| Tier | SLA |',
        '| :--- | ---: |',
        '| Standard | 5 days |',
        '',
        'Source: Ops.',
        '',
        'Table: Wide Control Matrix {#tbl-matrix} {landscape}',
        '',
        '| C1 | C2 | C3 | C4 | C5 | C6 |',
        '| --- | --- | --- | --- | --- | --- |',
        '| A | B | C | D | E | F |',
        '',
        'Source: Audit.',
        '',
        '## Post-Matrix Verification {#sec-post}',
        '',
        '![Pipeline](data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=) {#fig-pipe}',
        'Figure: Pipeline flow',
      ].join('\n'),
    },
    {
      id: 'appA',
      group: 'back',
      label: 'Appendix A — Reference Data',
      type: 'prose',
      body: [
        '## Reference Codes {#sec-app-codes}',
        '',
        'Table: Appendix lookup {#tbl-app-lookup}',
        '',
        '| Code | Meaning |',
        '| :--- | :--- |',
        '| X1 | Active |',
        '',
        'Source: Registry.',
        '',
        '![Appendix diagram](data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=)',
        'Figure: Appendix topology {#fig-app-topo}',
      ].join('\n'),
    },
    { id: 'history', group: 'back', label: 'Revision history', type: 'revisions', body: '' },
  ];

  const expandedPages = expandSectionsToA4Pages(sections);
  const index = buildCrossReferenceIndex({ sections, expandedPages });

  assert.equal(index.duplicates.length, 0);
  assert.equal(index.reserved.length, 0);
  assert.equal(index.missingRefs.length, 0);

  // Page layout:
  // p1 cover, p2 toc, p3 ch1, p4 ch2 prose (pre-landscape), p5 ch2 landscape table,
  // p6 ch2 prose (post-landscape), p7 appA, p8 history
  assert.equal(index.anchors.get('sec-overview')?.label, 'Section 1.1');
  assert.equal(index.anchors.get('sec-overview')?.pageNum, 3);
  assert.equal(index.anchors.get('sec-bounds')?.label, 'Section 1.1.1');
  assert.equal(index.anchors.get('sec-detail')?.label, 'Unnumbered Detail');
  assert.equal(index.anchors.get('fig-overview')?.label, 'Figure 1');
  assert.equal(index.anchors.get('fig-overview')?.pageNum, 3);

  assert.equal(index.anchors.get('sec-sla')?.label, 'Section 2.1');
  assert.equal(index.anchors.get('sec-sla')?.pageNum, 4);
  assert.equal(index.anchors.get('tbl-sla')?.label, 'Table 1');
  assert.equal(index.anchors.get('tbl-sla')?.pageNum, 4);

  assert.equal(index.anchors.get('tbl-matrix')?.label, 'Table 2');
  assert.equal(index.anchors.get('tbl-matrix')?.pageNum, 5);

  assert.equal(index.anchors.get('sec-post')?.label, 'Section 2.2');
  assert.equal(index.anchors.get('sec-post')?.pageNum, 6);
  assert.equal(index.anchors.get('fig-pipe')?.label, 'Figure 2');
  assert.equal(index.anchors.get('fig-pipe')?.pageNum, 6);

  // Appendix A numbering (E05 §5.8.3)
  assert.equal(index.anchors.get('sec-app-codes')?.label, 'Section A.1');
  assert.equal(index.anchors.get('sec-app-codes')?.pageNum, 7);
  assert.equal(index.anchors.get('tbl-app-lookup')?.label, 'Table A1');
  assert.equal(index.anchors.get('tbl-app-lookup')?.pageNum, 7);
  assert.equal(index.anchors.get('fig-app-topo')?.label, 'Figure A1');
  assert.equal(index.anchors.get('fig-app-topo')?.pageNum, 7);

  // Built-in rev anchor
  assert.equal(index.anchors.get('rev')?.pageNum, 8);

  // Slice render counters for ch2 post-landscape prose page (ch2__p3)
  const postSlice = index.sliceCounters.get('ch2__p3');
  assert.deepEqual(postSlice, {
    figureStartIndex: 1,
    tableStartIndex: 2,
    h2Start: 1,
    h3Start: 0,
    appendixLetter: null,
  });

  // Resolve cross-reference tokens
  assert.deepEqual(
    resolveCrossReference(
      { label: '[tbl-matrix]', rawLabel: '', targetId: 'tbl-matrix', isPageRef: false },
      index
    ).text,
    'Table 2'
  );
  assert.deepEqual(
    resolveCrossReference(
      { label: '[tbl-matrix]', rawLabel: '', targetId: 'tbl-matrix', isPageRef: true },
      index
    ).text,
    '5'
  );
  assert.deepEqual(
    resolveCrossReference(
      { label: 'the SLA table', rawLabel: 'the SLA table', targetId: 'tbl-sla', isPageRef: false },
      index
    ).text,
    'the SLA table'
  );
  assert.deepEqual(
    resolveCrossReference(
      { label: 'SLA table', rawLabel: 'SLA table', targetId: 'tbl-sla', isPageRef: true },
      index
    ).text,
    'SLA table (p. 4)'
  );
  const missing = resolveCrossReference(
    { label: '[nope]', rawLabel: '', targetId: 'nope', isPageRef: false },
    index
  );
  assert.equal(missing.resolved, false);
  assert.equal(missing.text, '[?#nope]');
});

test('buildCrossReferenceIndex flags duplicates, reserved DOM IDs, and missing targets while ignoring fenced code blocks', () => {
  const sections: DocumentSection[] = [
    {
      id: 'ch1',
      group: 'chapters',
      num: '1',
      label: 'Checks',
      type: 'prose',
      body: [
        '## First {#sec-dup}',
        '## Second {#sec-dup}',
        '## Bad DOM {#btn-open-export}',
        'See [](#missing-target) and [](#sec-dup).',
        '```markdown',
        '## Example {#btn-open-export}',
        'See [](#not-checked-inside-code).',
        '```',
      ].join('\n'),
    },
  ];

  const index = buildCrossReferenceIndex({ sections });
  assert.deepEqual(index.duplicates, [{ id: 'sec-dup', sectionId: 'ch1', lineIdx: 1 }]);
  assert.deepEqual(index.reserved, [{ id: 'btn-open-export', sectionId: 'ch1', lineIdx: 2 }]);
  assert.deepEqual(index.missingRefs, [
    { targetId: 'missing-target', sectionId: 'ch1', lineIdx: 3 },
  ]);
});

test('flowed pages get their own counters and anchors resolve to the continued page', () => {
  const sections: DocumentSection[] = [
    {
      id: 'ch1',
      group: 'chapters',
      num: '1',
      label: 'Scope',
      type: 'prose',
      body: [
        '## Alpha {#sec-alpha}',
        '',
        'Table: First {#tbl-first}',
        '',
        '| K | V |',
        '| --- | --- |',
        '| a | 1 |',
        '| b | 2 |',
        '',
        '## Beta {#sec-beta}',
        '',
        'Table: Second {#tbl-second}',
        '',
        '| K | V |',
        '| --- | --- |',
        '| c | 3 |',
      ].join('\n'),
    },
  ];
  const flow = new Map([
    [getFlowKey('ch1', 0), { breaks: [{ line: 7, table: { headerLine: 4, delimiterLine: 5 } }, { line: 9 }], overflowPages: [] }],
  ]);
  const expandedPages = expandSectionsToA4Pages(sections, flow);
  const index = buildCrossReferenceIndex({ sections, expandedPages });
  assert.deepEqual(
    expandedPages.map((p) => [p.pageKey, index.sliceCounters.get(p.pageKey)?.tableStartIndex, index.sliceCounters.get(p.pageKey)?.h2Start]),
    [
      ['ch1__p1', 0, 0],
      // Starts mid-table: Table 1 is already counted, so its continuation is not renumbered.
      ['ch1__p2', 1, 1],
      ['ch1__p3', 1, 1],
    ]
  );
  assert.equal(index.anchors.get('tbl-first')?.pageNum, 1);
  assert.equal(index.anchors.get('sec-beta')?.pageNum, 3);
  assert.equal(index.anchors.get('tbl-second')?.label, 'Table 2');
  assert.equal(index.anchors.get('tbl-second')?.pageNum, 3);
});
