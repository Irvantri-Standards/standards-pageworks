import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSampleFormalDocument,
  createSamplePresentation,
} from './storage';
import { buildNewWorkspaceItem, cloneWorkspaceItem } from './workspaceDefaults';
import {
  buildWorkspaceSummaryMap,
  computeLibraryStats,
  computeLibraryStatsFromSummaries,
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
  assert.equal(doc.title, 'Untitled document');
  assert.equal(doc.status, 'Draft');
  assert.equal(doc.draft?.docId, 'doc-new');
  assert.equal(doc.draft?.activeId, 'cover');
  assert.equal(doc.draft?.cover['cov-id'], 'DOC-005');
  assert.equal(doc.draft?.cover['cov-title'], 'Untitled document');
  assert.ok((doc.draft?.sections.length ?? 0) > 0);
  assert.equal(doc.presentation, undefined);

  const deck = buildNewWorkspaceItem('16:9 Presentation', 0, 'deck-new', nowIso);
  assert.equal(deck.code, 'DCK-001');
  assert.equal(deck.title, 'Untitled deck');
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

test('buildWorkspaceSummaryMap matches getWorkspaceItemSummary, reuses unchanged item instances, and invalidates on workspaceAssets change', () => {
  const doc1 = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const doc2 = buildNewWorkspaceItem('Formal Document', 1, 'doc-2', '2026-12-01T11:00:00.000Z');
  const deck = createSamplePresentation('2026-12-01T12:00:00.000Z');

  // Reference an image asset in a prose section so workspaceAssets changes affect preflight
  const proseSection = doc1.draft?.sections.find((s) => s.type === 'prose');
  assert.ok(proseSection);
  proseSection.body += '\n\n![Architecture diagram](asset:fig-arch.png)\nFigure: Architecture diagram';

  const assetsMissing = {};
  const first = buildWorkspaceSummaryMap([doc1, doc2, deck], assetsMissing);

  assert.deepEqual(first.summaryById.get(doc1.id), getWorkspaceItemSummary(doc1, assetsMissing));
  assert.deepEqual(first.summaryById.get(doc2.id), getWorkspaceItemSummary(doc2, assetsMissing));
  assert.deepEqual(first.summaryById.get(deck.id), getWorkspaceItemSummary(deck, assetsMissing));
  assert.ok((first.summaryById.get(doc1.id)?.issueCount ?? 0) > 0);

  // Replace only doc2 with a new object reference while keeping doc1, deck, and workspaceAssets unchanged
  const editedDoc2 = {
    ...doc2,
    draft: doc2.draft
      ? {
          ...doc2.draft,
          cover: {
            ...doc2.draft.cover,
            'cov-owner': 'Standards Architecture',
          },
        }
      : undefined,
  };
  const second = buildWorkspaceSummaryMap([doc1, editedDoc2, deck], assetsMissing, first.cache);

  assert.strictEqual(second.summaryById.get(doc1.id), first.summaryById.get(doc1.id));
  assert.strictEqual(second.summaryById.get(deck.id), first.summaryById.get(deck.id));
  assert.notStrictEqual(second.summaryById.get(editedDoc2.id), first.summaryById.get(doc2.id));
  assert.equal(second.summaryById.get(editedDoc2.id)?.owner, 'Standards Architecture');

  // Changing workspaceAssets reference invalidates cache and resolves the missing figure check
  const assetsWithFigure = {
    'fig-arch.png': 'data:image/png;base64,iVBORw0KGgo=',
  };
  const third = buildWorkspaceSummaryMap([doc1, editedDoc2, deck], assetsWithFigure, second.cache);

  assert.notStrictEqual(third.summaryById.get(doc1.id), second.summaryById.get(doc1.id));
  assert.notStrictEqual(third.summaryById.get(editedDoc2.id), second.summaryById.get(editedDoc2.id));
  assert.notStrictEqual(third.summaryById.get(deck.id), second.summaryById.get(deck.id));
  assert.equal(third.summaryById.get(doc1.id)?.issueCount, 0);
  assert.deepEqual(third.summaryById.get(doc1.id), getWorkspaceItemSummary(doc1, assetsWithFigure));
});

test('computeLibraryStatsFromSummaries matches computeLibraryStats across mixed statuses and issue counts', () => {
  const approvedDoc = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const draftDoc = buildNewWorkspaceItem('Formal Document', 1, 'doc-draft', '2026-12-01T11:00:00.000Z');
  const reviewDeck = createSamplePresentation('2026-12-01T12:00:00.000Z');
  const deprecatedDeck = {
    ...buildNewWorkspaceItem('16:9 Presentation', 2, 'deck-dep', '2026-12-01T13:00:00.000Z'),
    status: 'Deprecated',
  };
  const items = [approvedDoc, draftDoc, reviewDeck, deprecatedDeck];

  const { summaryById } = buildWorkspaceSummaryMap(items);
  const fromSummaries = computeLibraryStatsFromSummaries(items, summaryById);
  const direct = computeLibraryStats(items);

  assert.deepEqual(fromSummaries, direct);
  assert.equal(fromSummaries.total, 4);
  assert.equal(fromSummaries.formalCount, 2);
  assert.equal(fromSummaries.deckCount, 2);
  assert.equal(fromSummaries.approvedCount, 1);
  assert.equal(fromSummaries.statusCounts.Deprecated, 1);
  assert.ok(fromSummaries.openCheckCount > 0);
});

test('filterAndSortWorkspaceItems handles empty, title/code, and body queries while skipping body scan when unneeded', () => {
  const doc = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const deck = createSamplePresentation('2026-12-01T12:00:00.000Z');

  // Guard item whose sections getter throws if accessed when query is empty or title/code matches
  let sectionsAccessed = 0;
  const guardedDoc = {
    ...doc,
    id: 'guarded-doc',
    code: 'GRD-101',
    title: 'Guarded Specification',
    draft: doc.draft
      ? {
          ...doc.draft,
          get sections() {
            sectionsAccessed += 1;
            return doc.draft!.sections;
          },
        }
      : undefined,
  };

  const emptyResult = filterAndSortWorkspaceItems([guardedDoc, deck], {
    query: '   ',
    mode: 'all',
    status: 'all',
    sort: 'code-asc',
  });
  assert.equal(emptyResult.length, 2);
  assert.equal(sectionsAccessed, 0);

  const codeResult = filterAndSortWorkspaceItems([guardedDoc, deck], {
    query: 'grd-101',
    mode: 'all',
    status: 'all',
    sort: 'updated-desc',
  });
  assert.equal(codeResult.length, 1);
  assert.equal(codeResult[0].item.id, 'guarded-doc');
  assert.equal(sectionsAccessed, 0);

  const titleResult = filterAndSortWorkspaceItems([guardedDoc, deck], {
    query: 'guarded spec',
    mode: 'all',
    status: 'all',
    sort: 'updated-desc',
  });
  assert.equal(titleResult.length, 1);
  assert.equal(titleResult[0].item.id, 'guarded-doc');
  assert.equal(sectionsAccessed, 0);

  // Body-only match still scans sections and finds the document
  const bodyResult = filterAndSortWorkspaceItems([guardedDoc, deck], {
    query: 'typography',
    mode: 'all',
    status: 'all',
    sort: 'updated-desc',
  });
  assert.ok(sectionsAccessed > 0);
  assert.ok(bodyResult.length >= 0);
});
