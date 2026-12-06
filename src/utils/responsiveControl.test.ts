import assert from 'node:assert/strict';
import test from 'node:test';
import {
  resolveDualControlModes,
  resolveEditorChromeState,
  resolveSingleControlMode,
  shouldShowTopBarExport,
} from './responsiveControl';

test('resolveSingleControlMode stays inline when control, sibling, and tidy gap fit', () => {
  assert.equal(
    resolveSingleControlMode({
      availableWidth: 204,
      controlWidth: 118,
      siblingWidth: 42,
      gapPx: 12,
      isCurrentlyCollapsed: false,
    }),
    'inline'
  );
});

test('resolveSingleControlMode collapses to dropdown when space is tighter than tidy gap', () => {
  assert.equal(
    resolveSingleControlMode({
      availableWidth: 170,
      controlWidth: 132,
      siblingWidth: 38,
      gapPx: 12,
      isCurrentlyCollapsed: false,
    }),
    'dropdown'
  );
});

test('resolveSingleControlMode applies hysteresis before expanding back to inline', () => {
  // Exact fit (182px) stays collapsed until availableWidth >= 182 + 6 = 188px
  assert.equal(
    resolveSingleControlMode({
      availableWidth: 184,
      controlWidth: 132,
      siblingWidth: 38,
      gapPx: 12,
      isCurrentlyCollapsed: true,
      hysteresisPx: 6,
    }),
    'dropdown'
  );
  assert.equal(
    resolveSingleControlMode({
      availableWidth: 188,
      controlWidth: 132,
      siblingWidth: 38,
      gapPx: 12,
      isCurrentlyCollapsed: true,
      hysteresisPx: 6,
    }),
    'inline'
  );
});

test('resolveDualControlModes progressively collapses primary first, then secondary when very tight', () => {
  const base = {
    hasPrimary: true,
    primaryExpandedWidth: 126,
    primaryCollapsedWidth: 82,
    secondaryExpandedWidth: 58,
    gapPx: 12,
    hysteresisPx: 6,
  };

  // 204px >= 126 + 58 + 12 (196px): both inline
  assert.deepEqual(
    resolveDualControlModes({
      ...base,
      availableWidth: 204,
      current: { primary: 'inline', secondary: 'inline' },
    }),
    { primary: 'inline', secondary: 'inline' }
  );

  // 176px < 196px, but >= 82 + 58 + 12 (152px): primary collapses, secondary stays inline
  assert.deepEqual(
    resolveDualControlModes({
      ...base,
      availableWidth: 176,
      current: { primary: 'inline', secondary: 'inline' },
    }),
    { primary: 'dropdown', secondary: 'inline' }
  );

  // Mobile touch targets (secondary = 94px) at 176px: 82 + 94 + 12 = 188px > 176px -> both collapse
  assert.deepEqual(
    resolveDualControlModes({
      ...base,
      secondaryExpandedWidth: 94,
      availableWidth: 176,
      current: { primary: 'dropdown', secondary: 'inline' },
    }),
    { primary: 'dropdown', secondary: 'dropdown' }
  );
});

test('resolveDualControlModes collapses secondary alone when primary is absent and width is tiny', () => {
  assert.deepEqual(
    resolveDualControlModes({
      availableWidth: 80,
      hasPrimary: false,
      primaryExpandedWidth: 0,
      primaryCollapsedWidth: 0,
      secondaryExpandedWidth: 94,
      current: { primary: 'inline', secondary: 'inline' },
    }),
    { primary: 'inline', secondary: 'dropdown' }
  );
});

test('shouldShowTopBarExport hides trigger when desktop right rail is pinned and shows when hidden or compact', () => {
  assert.equal(shouldShowTopBarExport({ compact: false, rightAutoHide: false }), false);
  assert.equal(shouldShowTopBarExport({ compact: false, rightAutoHide: true }), true);
  assert.equal(shouldShowTopBarExport({ compact: true, rightAutoHide: false }), true);
  assert.equal(shouldShowTopBarExport({ compact: true, rightAutoHide: true }), true);
});

test('resolveEditorChromeState keeps zero top chrome on pinned desktop and enables dock/quick-export when auto-hidden', () => {
  assert.deepEqual(
    resolveEditorChromeState({ compact: false, leftAutoHide: false, rightAutoHide: false }),
    {
      showCollapsedLeftDock: false,
      showCompactHeader: false,
      showQuickExportInLeftChrome: false,
      showRightEdgeCheckBadge: false,
    }
  );

  assert.deepEqual(
    resolveEditorChromeState({ compact: false, leftAutoHide: true, rightAutoHide: false }),
    {
      showCollapsedLeftDock: true,
      showCompactHeader: false,
      showQuickExportInLeftChrome: false,
      showRightEdgeCheckBadge: false,
    }
  );

  assert.deepEqual(
    resolveEditorChromeState({ compact: false, leftAutoHide: true, rightAutoHide: true }),
    {
      showCollapsedLeftDock: true,
      showCompactHeader: false,
      showQuickExportInLeftChrome: true,
      showRightEdgeCheckBadge: true,
    }
  );

  assert.deepEqual(
    resolveEditorChromeState({ compact: true, leftAutoHide: true, rightAutoHide: true }),
    {
      showCollapsedLeftDock: false,
      showCompactHeader: true,
      showQuickExportInLeftChrome: false,
      showRightEdgeCheckBadge: false,
    }
  );
});

