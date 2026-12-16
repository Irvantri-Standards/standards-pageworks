import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMarqueeSelection,
  applyRowSelection,
  areSelectionsEqual,
  clearSelection,
  getMarqueeMode,
  normalizeRect,
  reconcileSelection,
  rectsIntersect,
  selectAllVisible,
} from './workspaceSelection.ts';

const VISIBLE = ['a', 'b', 'c', 'd', 'e'];

test('applyRowSelection handles single click, Ctrl/Cmd toggle, Shift range, and Ctrl+Shift additive range', () => {
  let state = clearSelection();

  // Single click selects exclusively and sets anchor
  state = applyRowSelection(state, 'b', VISIBLE);
  assert.deepEqual([...state.selectedIds], ['b']);
  assert.equal(state.anchorId, 'b');

  // Shift+Click selects contiguous range from anchor ('b' -> 'd')
  state = applyRowSelection(state, 'd', VISIBLE, { shiftKey: true });
  assert.deepEqual([...state.selectedIds], ['b', 'c', 'd']);
  assert.equal(state.anchorId, 'b');

  // Reverse Shift+Click adjusts range from original anchor ('b' -> 'a')
  state = applyRowSelection(state, 'a', VISIBLE, { shiftKey: true });
  assert.deepEqual([...state.selectedIds], ['a', 'b']);
  assert.equal(state.anchorId, 'b');

  // Ctrl+Click adds non-contiguous item and updates anchor
  state = applyRowSelection(state, 'e', VISIBLE, { ctrlKey: true });
  assert.deepEqual([...state.selectedIds].sort(), ['a', 'b', 'e']);
  assert.equal(state.anchorId, 'e');

  // Ctrl+Shift+Click adds range ('e' -> 'd') onto existing selection without losing 'a', 'b'
  state = applyRowSelection(state, 'd', VISIBLE, { ctrlKey: true, shiftKey: true });
  assert.deepEqual([...state.selectedIds].sort(), ['a', 'b', 'd', 'e']);
  assert.equal(state.anchorId, 'e');

  // Meta+Click (macOS Cmd) toggles item off
  state = applyRowSelection(state, 'b', VISIBLE, { metaKey: true });
  assert.deepEqual([...state.selectedIds].sort(), ['a', 'd', 'e']);
  assert.equal(state.anchorId, 'b');
});

test('marquee geometry and selection modes match desktop file explorer behavior', () => {
  const dragRect = normalizeRect(200, 300, 100, 120);
  assert.deepEqual(dragRect, { left: 100, top: 120, right: 200, bottom: 300 });

  assert.equal(
    rectsIntersect(dragRect, { left: 50, top: 150, right: 400, bottom: 200 }),
    true
  );
  assert.equal(
    rectsIntersect(dragRect, { left: 50, top: 310, right: 400, bottom: 360 }),
    false
  );

  assert.equal(getMarqueeMode({}), 'replace');
  assert.equal(getMarqueeMode({ shiftKey: true }), 'add');
  assert.equal(getMarqueeMode({ ctrlKey: true }), 'toggle');
  assert.equal(getMarqueeMode({ metaKey: true }), 'toggle');

  const base = new Set(['a', 'b']);
  assert.deepEqual([...applyMarqueeSelection(base, ['b', 'c'], 'replace')], ['b', 'c']);
  assert.deepEqual([...applyMarqueeSelection(base, ['b', 'c'], 'add')].sort(), ['a', 'b', 'c']);
  // Toggle flips 'b' off and 'c' on, leaving 'a' intact
  assert.deepEqual([...applyMarqueeSelection(base, ['b', 'c'], 'toggle')].sort(), ['a', 'c']);
});

test('selectAllVisible and reconcileSelection prune hidden items cleanly', () => {
  const all = selectAllVisible(VISIBLE);
  assert.equal(all.selectedIds.size, 5);
  assert.equal(all.anchorId, 'a');

  const pruned = reconcileSelection(all, ['c', 'e']);
  assert.deepEqual([...pruned.selectedIds].sort(), ['c', 'e']);
  assert.equal(pruned.anchorId, 'c');

  const empty = reconcileSelection(pruned, []);
  assert.equal(empty.selectedIds.size, 0);
  assert.equal(empty.anchorId, null);
});

test('areSelectionsEqual detects identical and changed marquee selection sets', () => {
  const selA = { selectedIds: new Set(['a', 'b', 'c']), anchorId: 'a' };
  const selB = { selectedIds: new Set(['c', 'a', 'b']), anchorId: 'a' };
  const diffAnchor = { selectedIds: new Set(['a', 'b', 'c']), anchorId: 'b' };
  const diffSize = { selectedIds: new Set(['a', 'b']), anchorId: 'a' };
  const diffMember = { selectedIds: new Set(['a', 'b', 'd']), anchorId: 'a' };

  assert.equal(areSelectionsEqual(selA, selB), true);
  assert.equal(areSelectionsEqual(clearSelection(), clearSelection()), true);
  assert.equal(areSelectionsEqual(selA, diffAnchor), false);
  assert.equal(areSelectionsEqual(selA, diffSize), false);
  assert.equal(areSelectionsEqual(selA, diffMember), false);
});
