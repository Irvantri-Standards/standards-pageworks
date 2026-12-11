import test from 'node:test';
import assert from 'node:assert/strict';
import type { DocumentSection } from '../types/pageworks';
import {
  evaluateTableFit,
  expandSectionsToA4Pages,
  findPageNumForLine,
  getFlowKey,
  parseMarkdownTableLines,
  parseTableCaptionLine,
  splitProseForLandscapeTables,
  splitProseSliceAtBreaks,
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


test('prose slices record where they start in the section body', () => {
  const md = ['', 'Intro.', '', 'Table: Wide {#tbl-w} {landscape}', '', '| A | B |', '| --- | --- |', '| 1 | 2 |', '', '', 'After.'].join('\n');
  const { slices } = splitProseForLandscapeTables(md);
  assert.deepEqual(
    slices.map((s) => (s.kind === 'prose' ? s.startLine : 'landscape')),
    [1, 'landscape', 10]
  );
});

const flowSec = (body: string): DocumentSection => ({ id: 'ch', group: 'chapters', num: '1', label: 'Long', type: 'prose', body });

test('measured breaks split a prose section into continued pages with continuous numbering', () => {
  const body = ['First.', '', '## Second {#sec-two}', '', 'Third.', '', 'Fourth.'].join('\n');
  const sections: DocumentSection[] = [
    { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
    flowSec(body),
    { id: 'history', group: 'back', label: 'Revision history', type: 'revisions', body: '' },
  ];
  const flow = new Map([[getFlowKey('ch', 0), { breaks: [{ line: 2 }, { line: 6 }], overflowPages: [] }]]);
  const pages = expandSectionsToA4Pages(sections, flow);
  assert.deepEqual(
    pages.map((p) => [p.pageKey, p.pageNum, p.slice.kind === 'prose' ? p.slice.startLine : null]),
    [
      ['cover', 1, null],
      ['ch__p1', 2, 0],
      ['ch__p2', 3, 2],
      ['ch__p3', 4, 6],
      ['history', 5, null],
    ]
  );
  const prose = pages.filter((p) => p.slice.kind === 'prose').map((p) => (p.slice.kind === 'prose' ? p.slice : null)!);
  assert.deepEqual(prose.map((s) => s.showSectionHeading), [true, false, false]);
  assert.equal(prose[1].markdown, '## Second {#sec-two}\n\nThird.\n');
  assert.equal(findPageNumForLine(pages, 'ch', 4), 3);
  assert.equal(findPageNumForLine(pages, 'ch', 0), 2);
});

test('a break inside a table repeats the header rows on the next page', () => {
  const body = ['Table: Big {#tbl-big}', '', '| K | V |', '| --- | ---: |', '| a | 1 |', '| b | 2 |', '| c | 3 |'].join('\n');
  const flow = new Map([
    [getFlowKey('ch', 0), { breaks: [{ line: 5, table: { headerLine: 2, delimiterLine: 3 } }], overflowPages: [1] }],
  ]);
  const pages = expandSectionsToA4Pages([flowSec(body)], flow);
  assert.equal(pages.length, 2);
  const second = pages[1].slice;
  assert.ok(second.kind === 'prose');
  assert.equal(second.continuesTable, true);
  assert.equal(second.markdown, '| K | V |\n| --- | ---: |\n| b | 2 |\n| c | 3 |');
  assert.equal(second.startLine, 5);
  assert.deepEqual(pages.map((p) => !!p.overflow), [false, true]);
});

test('stale breaks past the end of the Markdown are ignored', () => {
  const flow = new Map([[getFlowKey('ch', 0), { breaks: [{ line: 40 }], overflowPages: [] }]]);
  const pages = expandSectionsToA4Pages([flowSec('Short.')], flow);
  assert.deepEqual(pages.map((p) => p.pageKey), ['ch']);
});

test('a paragraphSplit break carries the paragraph head onto this part and the tail onto the next', () => {
  const paraLines = ['Line one of a long paragraph that', 'continues onto line two and', 'then a third line here.'];
  const fullPara = paraLines.join(' ');
  const splitAt = fullPara.indexOf('line two'); // a word boundary partway through the paragraph

  const slice = {
    kind: 'prose' as const,
    markdown: ['First.', '', ...paraLines, '', 'After.'].join('\n'),
    showSectionHeading: true,
    tableStartIndex: 0,
    startLine: 0,
  };
  const breaks = [{ line: 2, paragraphSplit: { sourceOffset: splitAt, endLine: 5 } }];
  const parts = splitProseSliceAtBreaks(slice, breaks);

  assert.equal(parts.length, 2);
  const nonBlank = (md: string) => md.split('\n').filter((l) => l.trim() !== '');
  assert.deepEqual(nonBlank(parts[0].markdown), ['First.', fullPara.slice(0, splitAt).trimEnd()]);
  assert.deepEqual(nonBlank(parts[1].markdown), [fullPara.slice(splitAt).trimStart(), 'After.']);
  assert.equal(parts[0].showSectionHeading, true);
  assert.equal(parts[1].showSectionHeading, false);
  assert.equal(parts[0].startLine, 0);
  // The next part starts after the whole original paragraph span, not mid-paragraph,
  // so later cross-reference/Contents line lookups stay on the original raw lines.
  assert.equal(parts[1].startLine, 5);
});

test('a paragraphSplit break followed by a normal break keeps the tail and later content separate', () => {
  const paraLines = ['Line one of a long paragraph that', 'wraps across the page boundary.'];
  const fullPara = paraLines.join(' ');
  const splitAt = fullPara.indexOf('wraps');

  const slice = {
    kind: 'prose' as const,
    markdown: ['Intro.', '', ...paraLines, '', '## Next {#sec-next}', '', 'Tail body.'].join('\n'),
    showSectionHeading: true,
    tableStartIndex: 0,
    startLine: 0,
  };
  const breaks = [
    { line: 2, paragraphSplit: { sourceOffset: splitAt, endLine: 4 } },
    { line: 5 },
  ];
  const parts = splitProseSliceAtBreaks(slice, breaks);

  assert.equal(parts.length, 3);
  const nonBlank = (md: string) => md.split('\n').filter((l) => l.trim() !== '');
  assert.deepEqual(nonBlank(parts[0].markdown), ['Intro.', fullPara.slice(0, splitAt).trimEnd()]);
  assert.deepEqual(nonBlank(parts[1].markdown), [fullPara.slice(splitAt).trimStart()]);
  assert.deepEqual(nonBlank(parts[2].markdown), ['## Next {#sec-next}', 'Tail body.']);
  assert.equal(parts[1].startLine, 4);
  assert.equal(parts[2].startLine, 5);
});

// Page-foot footnotes (issue #184): `expandSectionsToA4Pages` attaches the footnote ids
// actually referenced on each final page's own Markdown, not wherever the `[^id]:`
// definition line happens to land.

test('a single footnote reference on one page attaches that page\'s footnoteIds', () => {
  const body = ['A note.[^1]', '', '[^1]: The definition.'].join('\n');
  const pages = expandSectionsToA4Pages([flowSec(body)]);
  assert.equal(pages.length, 1);
  assert.deepEqual(pages[0].footnoteIds, ['1']);
});

test('a footnote whose reference is the last line of a page prints on that page, never the next', () => {
  const lines = [
    'First.',
    '',
    '## Second {#sec-two}',
    '',
    'Reference here.[^1]',
    '',
    'Third.',
    '',
    '[^1]: Defined further down the source, after the page break.',
  ];
  const flow = new Map([[getFlowKey('ch', 0), { breaks: [{ line: 6 }], overflowPages: [] }]]);
  const pages = expandSectionsToA4Pages([flowSec(lines.join('\n'))], flow);
  assert.equal(pages.length, 2);
  // The reference is the last content line before the break: it prints on page 1.
  assert.deepEqual(pages[0].footnoteIds, ['1']);
  // Page 2 holds the `[^1]:` definition's source line, but no reference of its own.
  assert.deepEqual(pages[1].footnoteIds, []);
});

test('two footnote references on one page both attach, in reference order (not alphabetical, not per-page renumbered)', () => {
  const body = ['First note.[^b] and a second.[^a]', '', '[^a]: Definition A.', '[^b]: Definition B.'].join('\n');
  const pages = expandSectionsToA4Pages([flowSec(body)]);
  assert.equal(pages.length, 1);
  assert.deepEqual(pages[0].footnoteIds, ['b', 'a']);
});

test('a reference with no resolvable definition is left out of footnoteIds (E05 §5.7.1 missing-definition case)', () => {
  const body = 'A note with no definition.[^missing]';
  const pages = expandSectionsToA4Pages([flowSec(body)]);
  assert.deepEqual(pages[0].footnoteIds, []);
});
