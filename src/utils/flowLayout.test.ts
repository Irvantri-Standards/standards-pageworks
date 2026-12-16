import test from 'node:test';
import assert from 'node:assert/strict';
import {
  findParagraphSplit,
  FlowUnit,
  layoutFlow,
  layoutFlowWithFootnotes,
  ParagraphSplitResult,
} from './flowLayout';
import type { ProsePageSlice } from './markdownTable';

// Stack units of the given heights with a 4 mm gap, as the body column would.
const stack = (specs: Array<Partial<FlowUnit> & { h: number }>, startTop = 0): FlowUnit[] => {
  let top = startTop;
  return specs.map(({ h, ...rest }, idx) => {
    const unit: FlowUnit = { line: rest.line ?? idx * 2, top, bottom: top + h, ...rest };
    top += h + 4;
    return unit;
  });
};

test('content that fits stays on one page', () => {
  assert.deepEqual(layoutFlow(stack([{ h: 50 }, { h: 50 }, { h: 50 }]), 225), { breaks: [], overflowPages: [] });
});

test('a unit that crosses the body box bottom starts the next page', () => {
  const units = stack([{ h: 100 }, { h: 100 }, { h: 100 }, { h: 10 }]);
  assert.deepEqual(layoutFlow(units, 225).breaks, [{ line: 4 }]);
});

test('the first page counts from the column top so the section heading is included', () => {
  // Section H1 takes the first 30 mm; the first unit starts below it.
  const units = stack([{ h: 100 }, { h: 100 }], 30);
  assert.deepEqual(layoutFlow(units, 225).breaks, [{ line: 2 }]);
});

test('a heading keeps with the next unit', () => {
  const units = stack([{ h: 150 }, { h: 10, keepWithNext: true }, { h: 60 }]);
  assert.deepEqual(layoutFlow(units, 225).breaks, [{ line: 2 }]);
});

test('a keep chain that fills the page breaks where it overflows', () => {
  const units = stack([
    { h: 100, keepWithNext: true },
    { h: 100, keepWithNext: true },
    { h: 100 },
  ]);
  assert.deepEqual(layoutFlow(units, 225).breaks, [{ line: 4 }]);
});

test('a page that starts inside a table repeats its header height', () => {
  const table = { headerLine: 10, delimiterLine: 11, headerHeight: 20 };
  const units = stack([
    { h: 150 },
    { line: 9, h: 15, keepWithNext: true },
    ...Array.from({ length: 30 }, (_, k) => ({ line: 12 + k, h: 8, table })),
  ]);
  const { breaks } = layoutFlow(units, 225);
  assert.equal(breaks.length, 2);
  assert.deepEqual(breaks[0].table, { headerLine: 10, delimiterLine: 11 });
  // Second page: 20 mm header plus rows of 8 mm with 4 mm gaps -> rows end at 20 + 12n - 4.
  const firstOnPage2 = units.findIndex((u) => u.line === breaks[0].line);
  const firstOnPage3 = units.findIndex((u) => u.line === breaks[1].line);
  const page2Height = 20 + units[firstOnPage3 - 1].bottom - units[firstOnPage2].top;
  assert.ok(page2Height <= 225.5, `page 2 is ${page2Height} mm`);
  assert.ok(page2Height + 12 > 225.5, 'page 2 is filled before breaking');
});

test('\\pagebreak forces the next unit onto a new page', () => {
  const units = stack([{ h: 20 }, { h: 0, breakAfter: true }, { h: 20 }]);
  assert.deepEqual(layoutFlow(units, 225).breaks, [{ line: 4 }]);
});

test('a unit taller than the body box sits alone and flags its page', () => {
  const units = stack([{ h: 30 }, { h: 300 }, { h: 10 }]);
  assert.deepEqual(layoutFlow(units, 225), {
    breaks: [{ line: 2 }, { line: 4 }],
    overflowPages: [1],
  });
});

test('an oversized first unit overflows page 0 without an empty page before it', () => {
  assert.deepEqual(layoutFlow(stack([{ h: 260 }]), 225), { breaks: [], overflowPages: [0] });
});

// A splittable paragraph carries one rendered-line height per entry in `lineHeights`
// plus `breakOffsets` (one shorter: the raw-text offset where each later line begins)
// and `endLine` (where its Markdown source ends). `top`/`bottom` must still span the
// whole paragraph, as the real measurer reports them (issue #183).
const paragraph = (over: {
  line: number;
  top: number;
  lineHeights: number[];
  breakOffsets: number[];
  endLine: number;
}): FlowUnit => ({
  line: over.line,
  top: over.top,
  bottom: over.top + over.lineHeights.reduce((sum, h) => sum + h, 0),
  lineHeights: over.lineHeights,
  breakOffsets: over.breakOffsets,
  endLine: over.endLine,
});

test('a long paragraph splits across the page boundary, leaving 2+ lines on each side', () => {
  const units = [
    ...stack([{ h: 170 }]), // fills most of the page; next unit starts at 174 mm
    paragraph({
      line: 2,
      top: 174,
      lineHeights: [10, 10, 10, 10, 10, 10], // 60 mm; only 51.5 mm remain on this page
      breakOffsets: [101, 102, 103, 104, 105],
      endLine: 9,
    }),
  ];
  const { breaks, overflowPages } = layoutFlow(units, 225);
  // Greedy fit allows 5 lines (50 mm <= 51.5 mm), leaving 1 orphan line for the next
  // page; the widow rule gives one line back so both sides keep at least 2.
  assert.deepEqual(breaks, [{ line: 2, paragraphSplit: { sourceOffset: 104, endLine: 9 } }]);
  assert.deepEqual(overflowPages, []);
});

test('a paragraph of exactly 4 lines splits evenly 2+2 when only 2 lines fit', () => {
  const units = [
    ...stack([{ h: 170 }]), // next unit starts at 174 mm; 51.5 mm remain
    paragraph({
      line: 3,
      top: 174,
      lineHeights: [20, 20, 20, 20], // 2 lines (40 mm) fit; a 3rd (60 mm) would not
      breakOffsets: [11, 22, 33],
      endLine: 8,
    }),
  ];
  assert.deepEqual(layoutFlow(units, 225).breaks, [{ line: 3, paragraphSplit: { sourceOffset: 22, endLine: 8 } }]);
});

test('a paragraph of exactly 4 lines never leaves a single widow line at the bottom of a page', () => {
  const units = [
    ...stack([{ h: 186 }]), // next unit starts at 190 mm; 35.5 mm remain
    paragraph({
      line: 4,
      top: 190,
      lineHeights: [10, 10, 10, 10], // 3 lines (30 mm) fit, leaving a single orphan line
      breakOffsets: [7, 14, 21],
      endLine: 6,
    }),
  ];
  // Without the widow rule this would split 3+1; the rule gives one line back for 2+2.
  assert.deepEqual(layoutFlow(units, 225).breaks, [{ line: 4, paragraphSplit: { sourceOffset: 14, endLine: 6 } }]);
});

test('a paragraph of exactly 3 lines still moves whole: no split leaves 2 lines on both sides', () => {
  const units = [
    ...stack([{ h: 170 }]), // next unit starts at 174 mm; 51.5 mm remain
    paragraph({
      line: 2,
      top: 174,
      lineHeights: [20, 20, 20], // 60 mm total: 3 lines is below the 4-line minimum to split
      breakOffsets: [50, 100],
      endLine: 9,
    }),
  ];
  assert.deepEqual(layoutFlow(units, 225).breaks, [{ line: 2 }]);
});

test('a paragraph of exactly 2 lines still moves whole: no split leaves 2 lines on both sides', () => {
  const units = [
    ...stack([{ h: 170 }]),
    paragraph({
      line: 2,
      top: 174,
      lineHeights: [40, 40],
      breakOffsets: [40],
      endLine: 5,
    }),
  ];
  assert.deepEqual(layoutFlow(units, 225).breaks, [{ line: 2 }]);
});

test('a paragraph moves whole when fewer than 2 lines would fit at the top of the next page', () => {
  const units = [
    ...stack([{ h: 206 }]), // next unit starts at 210 mm; only 15.5 mm remain
    paragraph({
      line: 5,
      top: 210,
      lineHeights: [10, 10, 10, 10], // only 1 line (10 mm) fits in 15.5 mm: an orphan
      breakOffsets: [7, 14, 21],
      endLine: 9,
    }),
  ];
  // The orphan rule refuses the split; the whole paragraph moves to the next page.
  assert.deepEqual(layoutFlow(units, 225).breaks, [{ line: 5 }]);
});

// `footerReserveMm` (issue #184): mm subtracted from `capacityMm` for a given 0-based
// page index, reserving room for that page's page-foot footnote footer before the
// last body unit is placed, so it never gets clipped or silently overflows.
test("footerReserveMm shrinks a page's capacity, moving a unit that would now overflow to the next page", () => {
  const units = stack([{ h: 100 }, { h: 100 }, { h: 15 }]); // 223 mm total: fits in 225 mm unreserved
  const unreserved = layoutFlow(units, 225);
  assert.deepEqual(unreserved.breaks, []);
  // Reserve 10 mm on page 0 for a footnote footer: 223 mm no longer fits in 215 mm.
  const reserved = layoutFlow(units, 225, [10]);
  assert.deepEqual(reserved.breaks, [{ line: 4 }]);
  assert.deepEqual(reserved.overflowPages, []);
});

test('footerReserveMm applies per page index, not to every page', () => {
  const units = stack([{ h: 20 }, { h: 0, breakAfter: true }, { h: 100 }, { h: 100 }, { h: 15 }]);
  const unreserved = layoutFlow(units, 225);
  assert.deepEqual(unreserved.breaks, [{ line: 4 }]); // the forced break; page 1 (223 mm) fits whole
  // No reserve on page 0 (index 0); reserve 10 mm on page 1 (index 1), where the
  // footnote footer actually prints — the 223 mm of content there no longer fits.
  const reserved = layoutFlow(units, 225, [0, 10]);
  assert.deepEqual(reserved.breaks, [{ line: 4 }, { line: 8 }]);
});

test('a footerReserveMm array shorter than the page count reserves 0 mm for the pages past its length', () => {
  const units = stack([{ h: 150 }, { h: 100 }, { h: 121 }]);
  const onlyPage0Reserved = layoutFlow(units, 225, [20]); // array covers page 0 only
  assert.equal(onlyPage0Reserved.breaks.length, 1); // page 1 (index 1, defaults to 0 mm) still fits whole
  const bothReserved = layoutFlow(units, 225, [20, 1]); // page 1 now has its own (small) reserve
  assert.equal(bothReserved.breaks.length, 2); // 1 mm is already enough for it to no longer fit
});

test('a paragraph needing more than one more page splits once; the still-oversized tail is flagged, not re-split', () => {
  const units = [
    paragraph({
      line: 1,
      top: 0,
      lineHeights: Array.from({ length: 20 }, () => 30), // 600 mm: far more than 2 pages
      breakOffsets: Array.from({ length: 19 }, (_, k) => k + 1),
      endLine: 21,
    }),
  ];
  const { breaks, overflowPages } = layoutFlow(units, 225);
  assert.deepEqual(breaks, [{ line: 1, paragraphSplit: { sourceOffset: 7, endLine: 21 } }]);
  // The tail (390 mm of the original 600 mm) still does not fit a fresh page alone;
  // it is flagged as overflowing rather than split a second time (issue #183 scope).
  assert.deepEqual(overflowPages, [1]);
});

// Lazy paragraph split helper mirroring A4FlowMeasurer's resolver contract.
const lazyParagraph = (
  over: {
    line: number;
    top: number;
    lineHeights: number[];
    breakOffsets: number[];
    endLine: number;
  },
  onResolve: () => void
): FlowUnit => ({
  line: over.line,
  top: over.top,
  bottom: over.top + over.lineHeights.reduce((sum, h) => sum + h, 0),
  endLine: over.endLine,
  resolveParagraphSplit: (availableMm: number): ParagraphSplitResult | null => {
    onResolve();
    const split = findParagraphSplit(over.lineHeights, availableMm);
    if (!split) return null;
    return {
      sourceOffset: over.breakOffsets[split.headCount - 1],
      headHeightMm: split.headHeightMm,
    };
  },
});

test('regression guard: lazy resolver is invoked ONLY on overflowing paragraphs, never on fitting paragraphs', () => {
  const callsByLine = new Map<number, number>();
  const track = (line: number) => () => {
    callsByLine.set(line, (callsByLine.get(line) ?? 0) + 1);
  };

  // 5 paragraphs on page 1: first 4 fit easily (4 * 45 = 180 mm + gaps), 5th overflows 225 mm.
  const units: FlowUnit[] = [
    lazyParagraph({ line: 0, top: 0, lineHeights: [9, 9, 9, 9, 9], breakOffsets: [10, 20, 30, 40], endLine: 2 }, track(0)),
    lazyParagraph({ line: 2, top: 49, lineHeights: [9, 9, 9, 9, 9], breakOffsets: [10, 20, 30, 40], endLine: 4 }, track(2)),
    lazyParagraph({ line: 4, top: 98, lineHeights: [9, 9, 9, 9, 9], breakOffsets: [10, 20, 30, 40], endLine: 6 }, track(4)),
    lazyParagraph({ line: 6, top: 147, lineHeights: [9, 9, 9, 9, 9], breakOffsets: [10, 20, 30, 40], endLine: 8 }, track(6)),
    lazyParagraph({ line: 8, top: 196, lineHeights: [10, 10, 10, 10, 10], breakOffsets: [11, 22, 33, 44], endLine: 10 }, track(8)),
  ];

  const result = layoutFlow(units, 225);
  assert.deepEqual(result.breaks, [{ line: 8, paragraphSplit: { sourceOffset: 22, endLine: 10 } }]);
  assert.deepEqual(result.overflowPages, []);

  // Non-overflowing paragraphs must have 0 resolver invocations; overflowing paragraph has exactly 1.
  assert.equal(callsByLine.get(0) ?? 0, 0);
  assert.equal(callsByLine.get(2) ?? 0, 0);
  assert.equal(callsByLine.get(4) ?? 0, 0);
  assert.equal(callsByLine.get(6) ?? 0, 0);
  assert.equal(callsByLine.get(8) ?? 0, 1);
});

test('lazy resolver matches eager lineHeights/breakOffsets byte-for-byte across 4-line, 3-line, 2-line, widow, orphan, and footerReserveMm cases', () => {
  const cases: Array<{
    name: string;
    leadHeight: number;
    para: { line: number; top: number; lineHeights: number[]; breakOffsets: number[]; endLine: number };
    footerReserveMm?: number[];
  }> = [
    {
      name: '6-line widow adjustment',
      leadHeight: 170,
      para: { line: 2, top: 174, lineHeights: [10, 10, 10, 10, 10, 10], breakOffsets: [101, 102, 103, 104, 105], endLine: 9 },
    },
    {
      name: '4-line 2+2 split',
      leadHeight: 170,
      para: { line: 3, top: 174, lineHeights: [20, 20, 20, 20], breakOffsets: [11, 22, 33], endLine: 8 },
    },
    {
      name: '4-line widow gives back line for 2+2',
      leadHeight: 186,
      para: { line: 4, top: 190, lineHeights: [10, 10, 10, 10], breakOffsets: [7, 14, 21], endLine: 6 },
    },
    {
      name: '3-line moves whole',
      leadHeight: 170,
      para: { line: 2, top: 174, lineHeights: [20, 20, 20], breakOffsets: [50, 100], endLine: 9 },
    },
    {
      name: '2-line moves whole',
      leadHeight: 170,
      para: { line: 2, top: 174, lineHeights: [40, 40], breakOffsets: [40], endLine: 5 },
    },
    {
      name: 'orphan moves whole',
      leadHeight: 206,
      para: { line: 5, top: 210, lineHeights: [10, 10, 10, 10], breakOffsets: [7, 14, 21], endLine: 9 },
    },
    {
      name: 'footerReserveMm triggers split earlier',
      leadHeight: 160,
      para: { line: 2, top: 164, lineHeights: [12, 12, 12, 12, 12], breakOffsets: [10, 20, 30, 40], endLine: 7 },
      footerReserveMm: [25],
    },
  ];

  for (const c of cases) {
    const eager = layoutFlow([...stack([{ h: c.leadHeight }]), paragraph(c.para)], 225, c.footerReserveMm);
    let resolveCalls = 0;
    const lazy = layoutFlow(
      [...stack([{ h: c.leadHeight }]), lazyParagraph(c.para, () => { resolveCalls += 1; })],
      225,
      c.footerReserveMm
    );
    assert.deepEqual(lazy, eager, `lazy mismatch for case: ${c.name}`);
    assert.equal(resolveCalls, 1, `expected exactly 1 resolver call for overflowing case: ${c.name}`);
  }
});

test('layoutFlowWithFootnotes skips the second footnote pass when a slice references zero footnotes', () => {
  let resolveCalls = 0;
  const units: FlowUnit[] = [
    ...stack([{ h: 170 }]),
    lazyParagraph(
      { line: 2, top: 174, lineHeights: [10, 10, 10, 10, 10, 10], breakOffsets: [10, 20, 30, 40, 50], endLine: 8 },
      () => {
        resolveCalls += 1;
      }
    ),
  ];
  const slice: Extract<ProsePageSlice, { kind: 'prose' }> = {
    kind: 'prose',
    markdown: 'Intro paragraph.\n\nA long paragraph with no footnote references at all.',
    showSectionHeading: false,
    tableStartIndex: 0,
    startLine: 0,
  };
  // Document DOES have footnote definitions elsewhere, but this slice references none.
  const footnoteDefsById = new Map([['1', 'Footnote defined in another chapter.']]);
  const footnoteHeightById = new Map([['1', 12]]);

  const result = layoutFlowWithFootnotes(units, slice, footnoteDefsById, footnoteHeightById, 5, 225);
  assert.deepEqual(result.breaks, [{ line: 2, paragraphSplit: { sourceOffset: 40, endLine: 8 } }]);
  // Only 1 pass ran (not 2), so the overflowing paragraph's lazy resolver was called exactly once.
  assert.equal(resolveCalls, 1);
});

test('layoutFlowWithFootnotes still converges and reserves footer height when a slice references a footnote', () => {
  const units = stack([{ h: 100 }, { h: 100 }, { h: 15 }]); // 223 mm total: fits in 225 mm, overflows 225 - 15 = 210 mm
  const slice: Extract<ProsePageSlice, { kind: 'prose' }> = {
    kind: 'prose',
    markdown: 'Block one[^1].\n\nBlock two.\n\nBlock three.',
    showSectionHeading: false,
    tableStartIndex: 0,
    startLine: 0,
  };
  const footnoteDefsById = new Map([['1', 'Important normative footnote.']]);
  const footnoteHeightById = new Map([['1', 10]]);

  const result = layoutFlowWithFootnotes(units, slice, footnoteDefsById, footnoteHeightById, 5, 225);
  assert.deepEqual(result.breaks, [{ line: 4 }]);
  assert.deepEqual(result.overflowPages, []);
});
