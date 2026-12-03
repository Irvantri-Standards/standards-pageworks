import test from 'node:test';
import assert from 'node:assert/strict';
import type { DocumentSection } from '../types/pageworks';
import {
  evaluateTableFit,
  expandSectionsToA4Pages,
  parseMarkdownTableLines,
  parseTableCaptionLine,
  splitProseForLandscapeTables,
} from './markdownTable';

test('parseMarkdownTableLines extracts headers, alignments, and multi-column rows', () => {
  const parsed = parseMarkdownTableLines([
    '| Control | Owner | Target SLA |',
    '| :--- | :---: | ---: |',
    '| Sanctions | Legal | 5 days |',
    '| Security | InfoSec | 12 days |',
  ]);

  assert.deepEqual(parsed, {
    headers: ['Control', 'Owner', 'Target SLA'],
    alignments: ['left', 'center', 'right'],
    rows: [
      ['Sanctions', 'Legal', '5 days'],
      ['Security', 'InfoSec', '12 days'],
    ],
  });
});

test('parseMarkdownTableLines normalizes ragged rows to uniform column count', () => {
  const parsed = parseMarkdownTableLines([
    '| Tier | SLA | Notes |',
    '| --- | ---: | --- |',
    '| Standard | 5d |',
    '| Critical | 12d | Dual sign-off |',
  ]);

  assert.deepEqual(parsed, {
    headers: ['Tier', 'SLA', 'Notes'],
    alignments: ['left', 'right', 'left'],
    rows: [
      ['Standard', '5d', ''],
      ['Critical', '12d', 'Dual sign-off'],
    ],
  });
});

test('parseMarkdownTableLines handles tables without a delimiter row and empty input', () => {
  assert.equal(parseMarkdownTableLines([]), null);

  const noDelim = parseMarkdownTableLines([
    '| Key | Value |',
    '| Scope | Global |',
  ]);
  assert.deepEqual(noDelim, {
    headers: ['Key', 'Value'],
    alignments: ['left', 'left'],
    rows: [['Scope', 'Global']],
  });
});

test('parseTableCaptionLine parses {landscape} and {#id} in either order', () => {
  assert.deepEqual(parseTableCaptionLine('Table: Control Matrix {#tbl-matrix} {landscape}'), {
    caption: 'Control Matrix',
    id: 'tbl-matrix',
    isLandscape: true,
  });

  assert.deepEqual(parseTableCaptionLine('Table: Regional Rollout {landscape} {#tbl-reg}'), {
    caption: 'Regional Rollout',
    id: 'tbl-reg',
    isLandscape: true,
  });

  assert.deepEqual(parseTableCaptionLine('Table: Standard Summary {#tbl-sum}'), {
    caption: 'Standard Summary',
    id: 'tbl-sum',
    isLandscape: false,
  });

  assert.equal(parseTableCaptionLine('Regular paragraph text'), null);
});

test('evaluateTableFit enforces E05 §5.4.8 portrait 170 mm and landscape 222 × 170 mm limits', () => {
  const wide8Col = parseMarkdownTableLines([
    '| Control ID | Domain | Standard | Owner | Cadence | Evidence | Target SLA | Status |',
    '| :--- | :--- | :--- | :--- | :--- | :--- | ---: | :--- |',
    '| CTL-001 | Security | ISO-27001 | InfoSec | Quarterly | Audit Log | 5 days | Active |',
  ])!;

  const portraitCheck = evaluateTableFit(wide8Col, { isLandscape: false, hasSourceLine: true });
  assert.equal(portraitCheck.fits, false);
  assert.equal(portraitCheck.reason, 'portrait-width');

  const landscapeCheck = evaluateTableFit(wide8Col, { isLandscape: true, hasSourceLine: true });
  assert.equal(landscapeCheck.fits, true);
  assert.equal(landscapeCheck.reason, null);

  const tooWide12Col = parseMarkdownTableLines([
    '| C1 | C2 | C3 | C4 | C5 | C6 | C7 | C8 | C9 | C10 | C11 | C12 |',
    '| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |',
    '| AlphaData | BetaData | GammaData | DeltaData | EpsilonData | ZetaData | EtaData | ThetaData | IotaData | KappaData | LambdaData | MuData |',
  ])!;
  const landscapeWidthFail = evaluateTableFit(tooWide12Col, {
    isLandscape: true,
    hasSourceLine: true,
  });
  assert.equal(landscapeWidthFail.fits, false);
  assert.equal(landscapeWidthFail.reason, 'landscape-width');

  const tooTallLandscape = parseMarkdownTableLines([
    '| ID | Control | Owner | Target | Status |',
    '| --- | --- | --- | ---: | --- |',
    ...Array.from({ length: 22 }, (_, idx) => `| C-${idx + 1} | Control ${idx + 1} | Team | 5 d | Active |`),
  ])!;
  const landscapeHeightFail = evaluateTableFit(tooTallLandscape, {
    isLandscape: true,
    hasSourceLine: true,
  });
  assert.equal(landscapeHeightFail.fits, false);
  assert.equal(landscapeHeightFail.reason, 'landscape-height');
});

test('splitProseForLandscapeTables isolates each {landscape} table onto its own portrait page slice', () => {
  const md = [
    'Opening paragraph before table.',
    '',
    'Table: Wide Matrix {#tbl-wide} {landscape}',
    '',
    '| A | B | C | D | E | F | G |',
    '| --- | --- | --- | --- | --- | --- | --- |',
    '| 1 | 2 | 3 | 4 | 5 | 6 | 7 |',
    '',
    'Source: Internal register.',
    '',
    'Closing paragraph after table.',
  ].join('\n');

  const { slices, nextTableNum } = splitProseForLandscapeTables(md, 1);
  assert.equal(nextTableNum, 2);
  assert.equal(slices.length, 3);
  assert.equal(slices[0].kind, 'prose');
  assert.equal(slices[0].showSectionHeading, true);
  assert.equal(slices[1].kind, 'landscape-table');
  if (slices[1].kind === 'landscape-table') {
    assert.equal(slices[1].landscape.tableNum, 2);
    assert.equal(slices[1].landscape.caption, 'Wide Matrix');
    assert.equal(slices[1].landscape.sourceLine, 'Source: Internal register.');
  }
  assert.equal(slices[2].kind, 'prose');
  assert.equal(slices[2].showSectionHeading, false);
});

test('expandSectionsToA4Pages numbers continuous portrait pages across landscape table inserts', () => {
  const sections: DocumentSection[] = [
    { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
    {
      id: 'sec-1',
      group: 'chapters',
      num: '1',
      label: 'Controls',
      type: 'prose',
      body: [
        'Intro text.',
        '',
        'Table: Wide Controls {landscape}',
        '| A | B | C |',
        '| --- | --- | --- |',
        '| 1 | 2 | 3 |',
        '',
        'Note: Annual cadence.',
      ].join('\n'),
    },
    { id: 'history', group: 'back', label: 'Revision History', type: 'revisions', body: '' },
  ];

  const expanded = expandSectionsToA4Pages(sections);
  assert.equal(expanded.length, 4);
  assert.deepEqual(
    expanded.map((p) => [p.sec.id, p.pageNum, p.slice.kind]),
    [
      ['cover', 1, 'default'],
      ['sec-1', 2, 'prose'],
      ['sec-1', 3, 'landscape-table'],
      ['history', 4, 'default'],
    ]
  );
});

