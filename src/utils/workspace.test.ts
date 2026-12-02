import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSampleFormalDocument,
  createSamplePresentation,
} from './storage';
import {
  clampLeftRailWidth,
  computeLibraryStats,
  DEFAULT_LEFT_RAIL_WIDTH,
  filterAndSortWorkspaceItems,
  getWorkspaceItemSummary,
  parseWorkspacePanelPrefs,
} from './workspace';

test('filterAndSortWorkspaceItems filters by mode, status, query, and sorts reliably', () => {
  const doc = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const deck = createSamplePresentation('2026-12-01T12:00:00.000Z');
  const items = [doc, deck];

  const byUpdated = filterAndSortWorkspaceItems(items, {
    query: '',
    mode: 'all',
    status: 'all',
    sort: 'updated-desc',
  });
  assert.equal(byUpdated[0].item.code, 'DCK-004');
  assert.equal(byUpdated[1].item.code, 'IS-STD-001');

  const byTitle = filterAndSortWorkspaceItems(items, {
    query: '',
    mode: 'all',
    status: 'all',
    sort: 'title-asc',
  });
  assert.equal(byTitle[0].item.code, 'IS-STD-001');

  const decksOnly = filterAndSortWorkspaceItems(items, {
    query: 'governance',
    mode: '16:9 Presentation',
    status: 'In Review',
    sort: 'updated-desc',
  });
  assert.equal(decksOnly.length, 1);
  assert.equal(decksOnly[0].item.code, 'DCK-004');

  const slideContentMatch = filterAndSortWorkspaceItems(items, {
    query: 'rollout milestones',
    mode: 'all',
    status: 'all',
    sort: 'updated-desc',
  });
  assert.equal(slideContentMatch.length, 1);
  assert.equal(slideContentMatch[0].item.code, 'DCK-004');
});

test('getWorkspaceItemSummary and computeLibraryStats compute real preflight and status counts', () => {
  const doc = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const deck = createSamplePresentation('2026-12-01T12:00:00.000Z');

  const docSummary = getWorkspaceItemSummary(doc);
  assert.equal(docSummary.issueCount, 0);
  assert.equal(docSummary.version, 'v1.0.0');

  const deckSummary = getWorkspaceItemSummary(deck);
  assert.equal(deckSummary.issueCount, 0);
  assert.equal(deckSummary.unitCountLabel, '3 slides');

  // Remove approver on formal doc to verify live check detection
  if (doc.draft) {
    doc.draft.cover['cov-approver'] = '';
  }
  const updatedDocSummary = getWorkspaceItemSummary(doc);
  assert.equal(updatedDocSummary.issueCount, 1);

  const stats = computeLibraryStats([doc, deck]);
  assert.equal(stats.total, 2);
  assert.equal(stats.formalCount, 1);
  assert.equal(stats.deckCount, 1);
  assert.equal(stats.approvedCount, 1);
  assert.equal(stats.openCheckCount, 1);
  assert.equal(stats.statusCounts.Approved, 1);
  assert.equal(stats.statusCounts['In Review'], 1);
  assert.equal(stats.statusCounts.Draft, 0);
});

test('parseWorkspacePanelPrefs clamps widths and handles malformed storage safely', () => {
  assert.deepEqual(parseWorkspacePanelPrefs(null), {
    leftAutoHide: false,
    leftWidth: DEFAULT_LEFT_RAIL_WIDTH,
  });
  assert.deepEqual(parseWorkspacePanelPrefs('not-json'), {
    leftAutoHide: false,
    leftWidth: DEFAULT_LEFT_RAIL_WIDTH,
  });
  assert.deepEqual(
    parseWorkspacePanelPrefs(JSON.stringify({ leftAutoHide: true, leftWidth: 500 })),
    { leftAutoHide: true, leftWidth: 360 }
  );
  assert.equal(clampLeftRailWidth(120), 200);
  assert.equal(clampLeftRailWidth(Number.NaN), DEFAULT_LEFT_RAIL_WIDTH);
});
