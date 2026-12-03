import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSampleFormalDocument,
  createSamplePresentation,
} from './storage';
import { buildNewWorkspaceItem, cloneWorkspaceItem } from './workspaceDefaults';
import {
  computeLibraryStats,
  filterAndSortWorkspaceItems,
  getWorkspaceItemSummary,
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


test('buildNewWorkspaceItem creates numbered blank Formal Document and 16:9 drafts', () => {
  const nowIso = '2026-12-03T10:00:00.000Z';
  const doc = buildNewWorkspaceItem('Formal Document', 4, 'doc-new', nowIso);
  assert.equal(doc.code, 'DOC-005');
  assert.equal(doc.title, 'Untitled Formal Document');
  assert.equal(doc.status, 'Draft');
  assert.equal(doc.draft?.docId, 'doc-new');
  assert.equal(doc.draft?.activeId, 'cover');
  assert.equal(doc.draft?.cover['cov-id'], 'DOC-005');
  assert.equal(doc.draft?.cover['cov-title'], 'Untitled Formal Document');
  assert.ok((doc.draft?.sections.length ?? 0) > 0);
  assert.equal(doc.presentation, undefined);

  const deck = buildNewWorkspaceItem('16:9 Presentation', 0, 'deck-new', nowIso);
  assert.equal(deck.code, 'DCK-001');
  assert.equal(deck.title, 'Untitled 16:9 Presentation');
  assert.equal(deck.presentation?.docId, 'deck-new');
  assert.equal(deck.presentation?.slides.length, 2);
  assert.equal(deck.draft, undefined);
});

test('cloneWorkspaceItem deep-copies as a Draft with a unique copy code', () => {
  const nowIso = '2026-12-03T10:00:00.000Z';
  const source = createSampleFormalDocument('2026-01-01T00:00:00.000Z');
  const used = new Set([source.code, `${source.code}-COPY`]);
  const clone = cloneWorkspaceItem(source, 'doc-clone', nowIso, used);
  assert.equal(clone.id, 'doc-clone');
  assert.equal(clone.code, `${source.code}-COPY-2`);
  assert.ok(used.has(`${source.code}-COPY-2`));
  assert.equal(clone.title, `${source.title} (Copy)`);
  assert.equal(clone.status, 'Draft');
  assert.equal(clone.createdAt, nowIso);
  assert.equal(clone.draft?.docId, 'doc-clone');
  assert.equal(clone.draft?.cover['cov-id'], clone.code);
  assert.equal(clone.draft?.cover['cov-status'], 'Draft');
  assert.notEqual(clone.draft?.sections, source.draft?.sections);
  assert.equal(source.draft?.docId, source.id);

  const deck = createSamplePresentation('2026-01-01T00:00:00.000Z');
  const deckClone = cloneWorkspaceItem(deck, 'deck-clone', nowIso, new Set());
  assert.equal(deckClone.presentation?.docId, 'deck-clone');
  assert.equal(deckClone.presentation?.code, `${deck.code}-COPY`);
  assert.equal(deckClone.presentation?.title, `${deck.title} (Copy)`);
});
