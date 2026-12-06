import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dismissFloatingRightSidebar,
  INITIAL_RIGHT_SIDEBAR_STATE,
  isRightDrawerFloating,
  openRightSidebarPanel,
  pinRightSidebarPanel,
  toggleRightSidebarPanel,
  toggleRightSidebarPin,
} from './workbenchRightSidebar';

test('toggleRightSidebarPanel opens a closed panel, switches panels, and collapses when clicking the active panel', () => {
  const s1 = toggleRightSidebarPanel(INITIAL_RIGHT_SIDEBAR_STATE, 'preview');
  assert.equal(s1.activePanel, null);
  assert.equal(s1.isPinned, true);

  const s2 = toggleRightSidebarPanel(s1, 'preflight');
  assert.equal(s2.activePanel, 'preflight');

  const s3 = toggleRightSidebarPanel(s2, 'export');
  assert.equal(s3.activePanel, 'export');
});

test('toggleRightSidebarPin collapses when unpinning and restores preview when pinning from collapsed', () => {
  const unpinned = toggleRightSidebarPin({ activePanel: 'preview', isPinned: true });
  assert.deepEqual(unpinned, { activePanel: null, isPinned: false });

  const repinnedFromClosed = toggleRightSidebarPin(unpinned);
  assert.deepEqual(repinnedFromClosed, { activePanel: 'preview', isPinned: true });

  const repinnedWithOpenPanel = toggleRightSidebarPin({ activePanel: 'export', isPinned: false });
  assert.deepEqual(repinnedWithOpenPanel, { activePanel: 'export', isPinned: true });
});

test('dismissFloatingRightSidebar only dismisses when unpinned and a panel is open', () => {
  const pinned = dismissFloatingRightSidebar({ activePanel: 'preflight', isPinned: true });
  assert.deepEqual(pinned, { activePanel: 'preflight', isPinned: true });

  const floating = dismissFloatingRightSidebar({ activePanel: 'export', isPinned: false });
  assert.deepEqual(floating, { activePanel: null, isPinned: false });
});

test('openRightSidebarPanel activates requested panel while preserving pin state', () => {
  assert.deepEqual(openRightSidebarPanel({ activePanel: null, isPinned: false }, 'export'), {
    activePanel: 'export',
    isPinned: false,
  });
  assert.deepEqual(openRightSidebarPanel({ activePanel: 'preview', isPinned: true }, 'preflight'), {
    activePanel: 'preflight',
    isPinned: true,
  });
});

test('pinRightSidebarPanel pins the requested panel from collapsed, floating, or another active panel', () => {
  assert.deepEqual(pinRightSidebarPanel({ activePanel: null, isPinned: false }, 'preflight'), {
    activePanel: 'preflight',
    isPinned: true,
  });
  assert.deepEqual(pinRightSidebarPanel({ activePanel: 'export', isPinned: false }, 'export'), {
    activePanel: 'export',
    isPinned: true,
  });
  assert.deepEqual(pinRightSidebarPanel({ activePanel: 'preview', isPinned: true }, 'export'), {
    activePanel: 'export',
    isPinned: true,
  });
});

test('isRightDrawerFloating reflects floating mode when unpinned or compact and false when collapsed', () => {
  assert.equal(isRightDrawerFloating({ activePanel: 'preview', isPinned: true }, false), false);
  assert.equal(isRightDrawerFloating({ activePanel: 'preview', isPinned: false }, false), true);
  assert.equal(isRightDrawerFloating({ activePanel: 'preview', isPinned: true }, true), true);
  assert.equal(isRightDrawerFloating({ activePanel: null, isPinned: false }, false), false);
});
