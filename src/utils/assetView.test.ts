import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyAssetSelection,
  ASSETS_VIEW_KEY,
  getSavedAssetViewMode,
  saveAssetViewMode,
} from './assetView';
import { clearSelection } from './workspaceSelection';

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
