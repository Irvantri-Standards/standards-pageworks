import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAnchoredPopoverPosition,
  extractActiveSlashQuery,
  filterSlashMenuItems,
} from './popoverPosition';

test('computeAnchoredPopoverPosition opens below anchor and clamps horizontally', () => {
  const pos = computeAnchoredPopoverPosition({
    anchorRect: { left: 40, top: 100, right: 64, bottom: 124 },
    popoverWidth: 320,
    popoverHeight: 400,
    viewportWidth: 1024,
    viewportHeight: 768,
    gap: 4,
    margin: 8,
  });

  assert.equal(pos.placement, 'bottom');
  assert.equal(pos.left, 40);
  assert.equal(pos.top, 128);
  assert.ok(pos.maxHeight >= 400);
});

test('computeAnchoredPopoverPosition flips above when bottom space overflows and above has more room', () => {
  const pos = computeAnchoredPopoverPosition({
    anchorRect: { left: 32, top: 520, right: 56, bottom: 544 },
    popoverWidth: 320,
    popoverHeight: 454,
    viewportWidth: 862,
    viewportHeight: 746,
    gap: 4,
    margin: 8,
    maxCapHeight: 460,
  });

  assert.equal(pos.placement, 'top');
  assert.equal(pos.left, 32);
  assert.equal(pos.top, 520 - 4 - 454);
  assert.equal(pos.maxHeight, 460);
});

test('computeAnchoredPopoverPosition clamps maxHeight and top on constrained viewports', () => {
  const pos = computeAnchoredPopoverPosition({
    anchorRect: { left: 780, top: 290, right: 810, bottom: 320 },
    popoverWidth: 208,
    popoverHeight: 280,
    viewportWidth: 862,
    viewportHeight: 500,
    align: 'end',
    gap: 4,
    margin: 8,
  });

  assert.equal(pos.left, 810 - 208);
  assert.equal(pos.placement, 'top');
  assert.equal(pos.maxHeight, 290 - 4 - 8);
  assert.equal(pos.top, 8);
});

test('extractActiveSlashQuery matches / and /query at line start or after whitespace only', () => {
  assert.deepEqual(extractActiveSlashQuery('/', 1), { slashIndex: 0, query: '' });
  assert.deepEqual(extractActiveSlashQuery('Intro\n/fig', 10), { slashIndex: 6, query: 'fig' });
  assert.deepEqual(extractActiveSlashQuery('See /tab', 8), { slashIndex: 4, query: 'tab' });
  assert.equal(extractActiveSlashQuery('https://a.b', 11), null);
  assert.equal(extractActiveSlashQuery('/fig ', 5), null);
  assert.equal(extractActiveSlashQuery('plain text', 10), null);
});

test('filterSlashMenuItems filters case-insensitively across keywords', () => {
  const items = [
    { id: 'figure', keywords: 'figure png jpeg svg image' },
    { id: 'table', keywords: 'table with caption' },
    { id: 'callout', keywords: 'callout note tip warning' },
  ];

  assert.deepEqual(
    filterSlashMenuItems(items, 'FIG').map((i) => i.id),
    ['figure']
  );
  assert.deepEqual(
    filterSlashMenuItems(items, '').map((i) => i.id),
    ['figure', 'table', 'callout']
  );
});
