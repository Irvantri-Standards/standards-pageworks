import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAssetSelection,
  ASSETS_VIEW_KEY,
  countAssetIssues,
  filterAssetEntries,
  getSavedAssetViewMode,
  hasAssetWarning,
  nextAssetFocusIndex,
  saveAssetViewMode,
} from './assetView';
import type { DocumentAssetEntry } from './figureAssets';
import { clearSelection } from './workspaceSelection';

const makeEntry = (overrides: Partial<DocumentAssetEntry> & { id: string }): DocumentAssetEntry => ({
  ref: `asset:${overrides.id}`,
  dataUri: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
  format: 'svg',
  isRaster: false,
  estimatedBytes: 512,
  storedChars: 640,
  svgNeedsSanitize: false,
  usages: [],
  totalUsages: 0,
  ...overrides,
});

test('applyAssetSelection supports uncapped click, Ctrl+Click, and Shift+Click in Asset Manager', () => {
  const ids = ['a.png', 'b.png', 'c.png', 'd.png'];
  let state = applyAssetSelection(clearSelection(), 'b.png', ids);
  assert.deepEqual([...state.selectedIds], ['b.png']);

  state = applyAssetSelection(state, 'd.png', ids, { shiftKey: true });
  assert.deepEqual([...state.selectedIds], ['b.png', 'c.png', 'd.png']);

  state = applyAssetSelection(state, 'a.png', ids, { ctrlKey: true });
  assert.deepEqual([...state.selectedIds], ['b.png', 'c.png', 'd.png', 'a.png']);

  state = applyAssetSelection(state, 'c.png', ids, { ctrlKey: true });
  assert.deepEqual([...state.selectedIds], ['b.png', 'd.png', 'a.png']);
});

test('applyAssetSelection enforces maxCount=2 for Figure picker and maxCount=1 for Diagram picker', () => {
  const ids = ['a.png', 'b.png', 'c.png'];
  let state = applyAssetSelection(clearSelection(), 'a.png', ids, {}, 2);
  state = applyAssetSelection(state, 'b.png', ids, { ctrlKey: true }, 2);
  assert.deepEqual([...state.selectedIds], ['a.png', 'b.png']);

  // Adding a 3rd via Ctrl+Click is ignored when capped at 2
  const capped = applyAssetSelection(state, 'c.png', ids, { ctrlKey: true }, 2);
  assert.deepEqual([...capped.selectedIds], ['a.png', 'b.png']);

  // Shift+Click range trims to 2 from anchor
  const ranged = applyAssetSelection(
    applyAssetSelection(clearSelection(), 'a.png', ids, {}, 2),
    'c.png',
    ids,
    { shiftKey: true },
    2
  );
  assert.deepEqual([...ranged.selectedIds], ['a.png', 'b.png']);

  // Diagram mode (maxCount=1) always single-selects clicked item
  const diagram = applyAssetSelection(
    applyAssetSelection(clearSelection(), 'a.png', ids, {}, 1),
    'c.png',
    ids,
    { ctrlKey: true },
    1
  );
  assert.deepEqual([...diagram.selectedIds], ['c.png']);
});

test('filterAssetEntries and countAssetIssues filter by status, filename, format, and section usage', () => {
  const entries = [
    makeEntry({
      id: 'architecture.svg',
      usages: [{ sectionId: 'ch1', sectionLabel: 'Ch. 1', lineIdx: 2, count: 1 }],
      totalUsages: 1,
    }),
    makeEntry({
      id: 'site-photo.png',
      format: 'png',
      isRaster: true,
      usages: [{ sectionId: 'ch2', sectionLabel: 'Ch. 2', lineIdx: 5, count: 2 }],
      totalUsages: 2,
    }),
    makeEntry({
      id: 'legacy-flow.svg',
      svgNeedsSanitize: true,
      svgIssueSummary: 'script tag',
      usages: [],
      totalUsages: 0,
    }),
  ];

  assert.equal(hasAssetWarning(entries[0]), false);
  assert.equal(hasAssetWarning(entries[1]), true);
  assert.equal(hasAssetWarning(entries[2]), true);
  assert.equal(countAssetIssues(entries), 2);

  assert.deepEqual(
    filterAssetEntries(entries, '', 'unused').map((e) => e.id),
    ['legacy-flow.svg']
  );
  assert.deepEqual(
    filterAssetEntries(entries, '', 'issues').map((e) => e.id),
    ['site-photo.png', 'legacy-flow.svg']
  );
  assert.deepEqual(
    filterAssetEntries(entries, 'Ch. 2', 'all').map((e) => e.id),
    ['site-photo.png']
  );
  assert.deepEqual(
    filterAssetEntries(entries, 'legacy', 'issues').map((e) => e.id),
    ['legacy-flow.svg']
  );
});

test('nextAssetFocusIndex handles ArrowDown, ArrowUp, Home, End, and empty lists', () => {
  assert.equal(nextAssetFocusIndex(0, 'ArrowDown', 0), -1);
  assert.equal(nextAssetFocusIndex(-1, 'ArrowDown', 3), 0);
  assert.equal(nextAssetFocusIndex(-1, 'ArrowUp', 3), 2);
  assert.equal(nextAssetFocusIndex(0, 'ArrowDown', 3), 1);
  assert.equal(nextAssetFocusIndex(2, 'ArrowDown', 3), 2);
  assert.equal(nextAssetFocusIndex(1, 'ArrowUp', 3), 0);
  assert.equal(nextAssetFocusIndex(0, 'ArrowUp', 3), 0);
  assert.equal(nextAssetFocusIndex(1, 'Home', 3), 0);
  assert.equal(nextAssetFocusIndex(1, 'End', 3), 2);
});

test('getSavedAssetViewMode and saveAssetViewMode round-trip with safe fallback', () => {
  const store = new Map<string, string>();
  const prevWindow = (globalThis as { window?: unknown }).window;
  (globalThis as { window?: unknown }).window = {
    localStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
    },
  };

  try {
    assert.equal(getSavedAssetViewMode(), 'list');
    saveAssetViewMode('grid');
    assert.equal(store.get(ASSETS_VIEW_KEY), 'grid');
    assert.equal(getSavedAssetViewMode(), 'grid');
    saveAssetViewMode('list');
    assert.equal(getSavedAssetViewMode(), 'list');
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = prevWindow;
    }
  }
});
