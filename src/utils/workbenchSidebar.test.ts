import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dismissFloatingSidebar,
  filterOmnisearchEntries,
  INITIAL_WORKBENCH_SIDEBAR_STATE,
  isDrawerFloating,
  openOmnisearchPanel,
  pinSidebarPanel,
  shouldAutoFocusOmnisearch,
  toggleSidebarPanel,
  toggleSidebarPin,
} from './workbenchSidebar';

test('toggleSidebarPanel opens a closed panel, switches panels, and collapses when clicking the active panel', () => {
  const s1 = toggleSidebarPanel(INITIAL_WORKBENCH_SIDEBAR_STATE, 'outline');
  assert.equal(s1.activePanel, null);
  assert.equal(s1.isPinned, true);

  const s2 = toggleSidebarPanel(s1, 'folios');
  assert.equal(s2.activePanel, 'folios');

  const s3 = toggleSidebarPanel(s2, 'figures');
  assert.equal(s3.activePanel, 'figures');
});

test('toggleSidebarPin collapses the drawer when unpinning and restores outline when pinning from collapsed', () => {
  const unpinned = toggleSidebarPin({ activePanel: 'outline', isPinned: true });
  assert.deepEqual(unpinned, { activePanel: null, isPinned: false });

  const repinnedFromClosed = toggleSidebarPin(unpinned);
  assert.deepEqual(repinnedFromClosed, { activePanel: 'outline', isPinned: true });

  const repinnedWithOpenPanel = toggleSidebarPin({ activePanel: 'figures', isPinned: false });
  assert.deepEqual(repinnedWithOpenPanel, { activePanel: 'figures', isPinned: true });
});

test('dismissFloatingSidebar only dismisses when unpinned and a panel is open', () => {
  const pinned = dismissFloatingSidebar({ activePanel: 'outline', isPinned: true });
  assert.deepEqual(pinned, { activePanel: 'outline', isPinned: true });

  const floating = dismissFloatingSidebar({ activePanel: 'search', isPinned: false });
  assert.deepEqual(floating, { activePanel: null, isPinned: false });
});

test('openOmnisearchPanel activates search while preserving pin state', () => {
  assert.deepEqual(openOmnisearchPanel({ activePanel: null, isPinned: false }), {
    activePanel: 'search',
    isPinned: false,
  });
  assert.deepEqual(openOmnisearchPanel({ activePanel: 'outline', isPinned: true }), {
    activePanel: 'search',
    isPinned: true,
  });
});

test('pinSidebarPanel pins the requested panel from collapsed, floating, or another active panel', () => {
  assert.deepEqual(pinSidebarPanel({ activePanel: null, isPinned: false }, 'search'), {
    activePanel: 'search',
    isPinned: true,
  });
  assert.deepEqual(pinSidebarPanel({ activePanel: 'folios', isPinned: false }, 'folios'), {
    activePanel: 'folios',
    isPinned: true,
  });
  assert.deepEqual(pinSidebarPanel({ activePanel: 'outline', isPinned: true }, 'document'), {
    activePanel: 'document',
    isPinned: true,
  });
});

test('isDrawerFloating reflects floating mode when unpinned or compact and false when collapsed', () => {
  assert.equal(isDrawerFloating({ activePanel: 'outline', isPinned: true }, false), false);
  assert.equal(isDrawerFloating({ activePanel: 'outline', isPinned: false }, false), true);
  assert.equal(isDrawerFloating({ activePanel: 'outline', isPinned: true }, true), true);
  assert.equal(isDrawerFloating({ activePanel: null, isPinned: false }, false), false);
});

test('filterOmnisearchEntries matches multi-token queries across code, title, subtitle, and searchText', () => {
  const entries = [
    {
      code: 'PRC-014',
      title: 'Supplier Onboarding Procedure',
      subtitle: 'A4 · Draft',
      searchText: 'folio',
    },
    {
      code: '{#tbl-sla}',
      title: 'Onboarding SLA targets',
      subtitle: 'Table 2.1 · E05 check',
      searchText: 'table clause',
    },
    {
      code: 'FIG-01',
      title: 'vendor-onboarding-flow.svg',
      subtitle: 'Vector',
      searchText: 'figure',
    },
  ];

  assert.equal(filterOmnisearchEntries(entries, '').length, 3);
  assert.deepEqual(
    filterOmnisearchEntries(entries, 'e05 sla').map((e) => e.code),
    ['{#tbl-sla}']
  );
  assert.deepEqual(
    filterOmnisearchEntries(entries, 'fig-01 vector').map((e) => e.code),
    ['FIG-01']
  );
  assert.equal(filterOmnisearchEntries(entries, 'nonexistent').length, 0);
});

test('shouldAutoFocusOmnisearch skips rAF refocus when opened by input focus or already active (#126)', () => {
  assert.equal(
    shouldAutoFocusOmnisearch({
      isOpen: true,
      activePanel: 'search',
      openedByInputFocus: true,
      searchInputIsActive: false,
    }),
    false
  );
  assert.equal(
    shouldAutoFocusOmnisearch({
      isOpen: true,
      activePanel: 'search',
      openedByInputFocus: false,
      searchInputIsActive: true,
    }),
    false
  );
  assert.equal(
    shouldAutoFocusOmnisearch({
      isOpen: false,
      activePanel: 'search',
      openedByInputFocus: false,
      searchInputIsActive: false,
    }),
    false
  );
  assert.equal(
    shouldAutoFocusOmnisearch({
      isOpen: true,
      activePanel: 'outline',
      openedByInputFocus: false,
      searchInputIsActive: false,
    }),
    false
  );
  assert.equal(
    shouldAutoFocusOmnisearch({
      isOpen: true,
      activePanel: 'search',
      openedByInputFocus: false,
      searchInputIsActive: false,
    }),
    true
  );
});
