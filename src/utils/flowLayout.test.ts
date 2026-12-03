import test from 'node:test';
import assert from 'node:assert/strict';
import { FlowUnit, layoutFlow } from './flowLayout';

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
