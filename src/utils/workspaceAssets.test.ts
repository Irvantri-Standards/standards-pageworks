import test from 'node:test';
import assert from 'node:assert/strict';
import { FormalDocumentDraft, WorkspaceItem } from '../types/pageworks';
import { parseImportedFilesDetailed } from './workspaceImport';
import {
  createDefaultCover,
  createDefaultDistributionRows,
  createDefaultRevisionRows,
  createSamplePresentation,
} from './workspaceDefaults';
import {
  loadWorkspaceAssets,
  saveWorkspaceAssets,
  WORKSPACE_ASSETS_KEY,
} from './storage';
import {
  bundleReferencedAssetsForDraft,
  deleteWorkspaceAssets,
  filterWorkspaceAssets,
  indexWorkspaceAssets,
  mergeAssetsIntoWorkspace,
  migrateLegacyLibraryAssets,
  removeUnusedWorkspaceAssets,
  renameWorkspaceAsset,
  replaceWorkspaceAsset,
} from './workspaceAssets';

const PNG_A = 'data:image/png;base64,AAAA';
const PNG_B = 'data:image/png;base64,BBBB';
const CLEAN_SVG =
  'data:image/svg+xml;charset=utf-8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>');

function makeDocItem(params: {
  id: string;
  code: string;
  title: string;
  status?: string;
  body: string;
  assets?: Record<string, string>;
}): WorkspaceItem {
  const status = params.status || 'Draft';
  const draft: FormalDocumentDraft = {
    docId: params.id,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    activeId: 'ch1',
    cover: createDefaultCover({
      'cov-id': params.code,
      'cov-title': params.title,
      'cov-status': status,
    }),
    sections: [
      { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
      { id: 'ch1', group: 'chapters', num: '1', label: 'Overview', type: 'prose', body: params.body },
    ],
    distributionRows: createDefaultDistributionRows(),
    revisionRows: createDefaultRevisionRows(),
    ...(params.assets ? { assets: params.assets } : {}),
  };
  return {
    id: params.id,
    code: params.code,
    title: params.title,
    mode: 'Formal Document',
    status,
    createdAt: draft.createdAt,
    updatedAt: draft.updatedAt,
    draft,
  };
}

test('migrateLegacyLibraryAssets deduplicates identical assets and remaps colliding IDs safely', () => {
  const doc1 = makeDocItem({
    id: 'doc-1',
    code: 'SOP-001',
    title: 'Procedure One',
    body: '![Architecture](asset:diagram.png)',
    assets: { 'diagram.png': PNG_A },
  });
  const doc2 = makeDocItem({
    id: 'doc-2',
    code: 'SOP-002',
    title: 'Procedure Two',
    body: '![Same](asset:diagram.png)\n\n![Other](asset:chart.png)',
    assets: { 'diagram.png': PNG_A, 'chart.png': PNG_B },
  });
  const doc3 = makeDocItem({
    id: 'doc-3',
    code: 'SOP-003',
    title: 'Procedure Three',
    body: '![Different bytes same name](asset:diagram.png)',
    assets: { 'diagram.png': PNG_B },
  });

  const migrated = migrateLegacyLibraryAssets([doc1, doc2, doc3], {});
  assert.equal(migrated.migratedDocs, 3);
  assert.equal(migrated.items[0].draft?.assets, undefined);
  assert.equal(migrated.items[1].draft?.assets, undefined);
  assert.equal(migrated.items[2].draft?.assets, undefined);
  assert.equal(migrated.workspaceAssets['diagram.png'], PNG_A);
  assert.equal(migrated.workspaceAssets['chart.png'], PNG_B);
  // doc3 had PNG_B under diagram.png -> deduplicates directly to chart.png and rewrites link
  assert.equal(
    migrated.items[2].draft?.sections[1].body,
    '![Different bytes same name](asset:chart.png)'
  );
});

test('mergeAssetsIntoWorkspace suffixes colliding IDs with unique bytes and rewrites sections', () => {
  const sections = [
    {
      id: 'ch1',
      group: 'chapters' as const,
      num: '1',
      label: 'Body',
      type: 'prose' as const,
      body: '![Flow](asset:flow.png)',
    },
  ];
  const merged = mergeAssetsIntoWorkspace({ 'flow.png': PNG_A }, { 'flow.png': PNG_B }, sections);
  assert.equal(merged.workspaceAssets['flow.png'], PNG_A);
  assert.equal(merged.workspaceAssets['flow-2.png'], PNG_B);
  assert.equal(merged.remappedIds['flow.png'], 'flow-2.png');
  assert.equal(merged.sections?.[0].body, '![Flow](asset:flow-2.png)');
});

test('indexWorkspaceAssets tracks cross-document usages and Approved baseline counts', () => {
  const approvedDoc = makeDocItem({
    id: 'doc-1',
    code: 'STD-01',
    title: 'Approved Standard',
    status: 'Approved',
    body: '![Arch](asset:arch.svg)',
  });
  const draftDoc = makeDocItem({
    id: 'doc-2',
    code: 'SOP-02',
    title: 'Working Draft',
    status: 'Draft',
    body: '![Arch](asset:arch.svg)',
  });
  const idx = indexWorkspaceAssets([approvedDoc, draftDoc], {
    'arch.svg': CLEAN_SVG,
    'unused.png': PNG_A,
  });

  assert.equal(idx.totalCount, 2);
  assert.equal(idx.usedAcrossWorkspaceCount, 1);
  assert.equal(idx.unusedAcrossWorkspaceCount, 1);

  const arch = idx.entries.find((e) => e.id === 'arch.svg');
  assert.ok(arch);
  assert.equal(arch.usedInDocCount, 2);
  assert.equal(arch.approvedDocCount, 1);
  assert.equal(arch.totalWorkspaceUsages, 2);
});

test('renameWorkspaceAsset and replaceWorkspaceAsset update references across all documents', () => {
  const doc1 = makeDocItem({
    id: 'doc-1',
    code: 'SOP-001',
    title: 'Doc 1',
    body: '![Photo](asset:site-photo.png)',
  });
  const doc2 = makeDocItem({
    id: 'doc-2',
    code: 'SOP-002',
    title: 'Doc 2',
    body: '![Photo again](asset:site-photo.png)',
  });

  const renamed = renameWorkspaceAsset(
    [doc1, doc2],
    { 'site-photo.png': PNG_A },
    'site-photo.png',
    'campus-map'
  );
  assert.equal(renamed.ok, true);
  if (!renamed.ok) return;
  assert.equal(renamed.newId, 'campus-map.png');
  assert.equal(renamed.updatedDocs, 2);
  assert.equal(renamed.updatedRefs, 2);
  assert.equal(renamed.items[0].draft?.sections[1].body, '![Photo](asset:campus-map.png)');
  assert.equal(renamed.items[1].draft?.sections[1].body, '![Photo again](asset:campus-map.png)');

  // Replace PNG with vector SVG -> extension migrates across both documents
  const replaced = replaceWorkspaceAsset(
    renamed.items,
    renamed.workspaceAssets,
    'campus-map.png',
    CLEAN_SVG
  );
  assert.ok(replaced);
  assert.equal(replaced.nextId, 'campus-map.svg');
  assert.equal(replaced.extensionChanged, true);
  assert.equal(replaced.updatedDocs, 2);
  assert.equal(replaced.items[0].draft?.sections[1].body, '![Photo](asset:campus-map.svg)');
  assert.equal(replaced.items[1].draft?.sections[1].body, '![Photo again](asset:campus-map.svg)');
});

test('removeUnusedWorkspaceAssets never deletes assets referenced by other workspace documents', () => {
  const doc1 = makeDocItem({
    id: 'doc-1',
    code: 'SOP-001',
    title: 'Doc 1',
    body: 'No images here.',
  });
  const doc2 = makeDocItem({
    id: 'doc-2',
    code: 'SOP-002',
    title: 'Doc 2',
    body: '![Used in doc2](asset:shared.svg)',
  });

  const res = removeUnusedWorkspaceAssets(
    [doc1, doc2],
    { 'shared.svg': CLEAN_SVG, 'orphan.png': PNG_A },
    doc1.draft
  );
  assert.deepEqual(res.removedIds, ['orphan.png']);
  assert.deepEqual(res.workspaceAssets, { 'shared.svg': CLEAN_SVG });
});

test('bundleReferencedAssetsForDraft exports only assets referenced by that document', () => {
  const doc = makeDocItem({
    id: 'doc-1',
    code: 'SOP-001',
    title: 'Doc 1',
    body: '![Used](asset:arch.svg)',
  });
  const bundled = bundleReferencedAssetsForDraft(doc.draft!, {
    'arch.svg': CLEAN_SVG,
    'other-doc.png': PNG_A,
  });
  assert.deepEqual(bundled, { 'arch.svg': CLEAN_SVG });
});

test('deleteWorkspaceAssets and filterWorkspaceAssets handle bulk deletion and doc-code search', () => {
  const doc = makeDocItem({
    id: 'doc-1',
    code: 'SEC-09',
    title: 'Security Baseline',
    body: '![Arch](asset:arch.svg)',
  });
  const idx = indexWorkspaceAssets([doc], {
    'arch.svg': CLEAN_SVG,
    'raster.png': PNG_A,
  });

  assert.equal(filterWorkspaceAssets(idx.entries, { query: 'SEC-09', filter: 'all' }).length, 1);
  assert.equal(filterWorkspaceAssets(idx.entries, { query: '', filter: 'unused' }).length, 1);
  assert.equal(filterWorkspaceAssets(idx.entries, { query: '', filter: 'issues' }).length, 1);

  const afterDelete = deleteWorkspaceAssets(
    { 'arch.svg': CLEAN_SVG, 'raster.png': PNG_A },
    ['raster.png']
  );
  assert.deepEqual(afterDelete, { 'arch.svg': CLEAN_SVG });
});

test('mergeAssetsIntoWorkspace keeps references right when a new name is another old name (#359)', () => {
  const body = '![A](asset:a.png)\n![B](asset:b.png)';
  const doc = makeDocItem({ id: 'd', code: 'D', title: 'D', body });
  for (const order of [['a.png', 'b.png'], ['b.png', 'a.png']]) {
    const incoming: Record<string, string> = { 'a.png': PNG_B, 'b.png': PNG_A };
    const merged = mergeAssetsIntoWorkspace(
      { 'a.png': PNG_A },
      Object.fromEntries(order.map((id) => [id, incoming[id]])),
      doc.draft!.sections
    );
    assert.equal(merged.sections![1].body, '![A](asset:a-2.png)\n![B](asset:a.png)');
    assert.deepEqual(merged.workspaceAssets, { 'a.png': PNG_A, 'a-2.png': PNG_B });
  }
});

test('restored folios keep their own figures (#359)', async () => {
  const PNG_C = 'data:image/png;base64,CCCC';
  const bundle = (id: string, assets: Record<string, string>) =>
    new File(
      [
        JSON.stringify({
          items: [
            makeDocItem({ id, code: id, title: id, body: Object.keys(assets).map((a) => `![x](asset:${a})`).join('\n') }),
          ],
          workspaceAssets: { ...assets, [`unused-${id}.png`]: `data:image/png;base64,${id}00` },
        }),
      ],
      `${id}.json`
    );
  const parsed = await parseImportedFilesDetailed(
    [bundle('one', { 'chart.png': PNG_B, 'copy.png': PNG_B }), bundle('two', { 'chart.png': PNG_C })],
    0
  );
  // The same two steps as the workspace import.
  const existing = { 'chart.png': PNG_A };
  const top = mergeAssetsIntoWorkspace(existing, parsed.workspaceAssets);
  const { items, workspaceAssets } = migrateLegacyLibraryAssets(parsed.items, top.workspaceAssets);
  const pictures = items.map((item) =>
    [...item.draft!.sections[1].body!.matchAll(/asset:([^)]+)/g)].map((m) => workspaceAssets[m[1]])
  );
  assert.deepEqual(pictures, [[PNG_B, PNG_B], [PNG_C]]);
  assert.equal(workspaceAssets['chart.png'], PNG_A, 'the existing figure is unchanged');
  assert.ok(workspaceAssets['unused-one.png'] && workspaceAssets['unused-two.png']);
  assert.ok(items.every((item) => !item.draft!.assets));
});

test('replaceWorkspaceAsset updates shared refs across activeDraft and saved docs without corrupting unrelated docs or metadata (PW2a)', () => {
  const doc1Saved = makeDocItem({
    id: 'doc-1',
    code: 'SOP-001',
    title: 'Active Doc',
    status: 'Approved',
    body: '![Old](asset:diagram.png)',
  });
  const activeDraft: FormalDocumentDraft = {
    ...doc1Saved.draft!,
    sections: [
      doc1Saved.draft!.sections[0],
      {
        ...doc1Saved.draft!.sections[1],
        body: [
          '![Main](asset:diagram.png "Main View") {#fig-main}',
          '```markdown',
          '![Literal](asset:diagram.png)',
          '```',
        ].join('\n'),
      },
    ],
  };
  const doc2 = makeDocItem({
    id: 'doc-2',
    code: 'SOP-002',
    title: 'Shared Consumer',
    body: '![Ref](asset:diagram.png)\n![Existing SVG](asset:diagram.svg)',
  });
  const doc3Unrelated = makeDocItem({
    id: 'doc-3',
    code: 'SOP-003',
    title: 'Unrelated Doc',
    body: '![Other](asset:other.png)',
  });
  const initialAssets = { 'diagram.png': PNG_A, 'diagram.svg': CLEAN_SVG, 'other.png': PNG_B };
  const items = [doc1Saved, doc2, doc3Unrelated];

  const sameFmt = replaceWorkspaceAsset(items, initialAssets, 'diagram.png', PNG_B, activeDraft);
  assert.ok(sameFmt);
  assert.equal(sameFmt.nextId, 'diagram.png');
  assert.equal(sameFmt.extensionChanged, false);
  assert.equal(sameFmt.updatedRefs, 0);
  assert.equal(sameFmt.updatedDocs, 0);
  assert.equal(sameFmt.items, items);
  assert.equal(sameFmt.activeDraft, activeDraft);
  assert.equal(sameFmt.workspaceAssets['diagram.png'], PNG_B);
  assert.equal(sameFmt.workspaceAssets['diagram.svg'], CLEAN_SVG);
  assert.equal(sameFmt.workspaceAssets['other.png'], PNG_B);

  const crossFmt = replaceWorkspaceAsset(items, initialAssets, 'diagram.png', CLEAN_SVG, activeDraft);
  assert.ok(crossFmt);
  assert.equal(crossFmt.nextId, 'diagram-2.svg');
  assert.equal(crossFmt.extensionChanged, true);
  assert.equal(crossFmt.updatedDocs, 2);
  assert.equal(crossFmt.updatedRefs, 2);
  assert.equal('diagram.png' in crossFmt.workspaceAssets, false);
  assert.equal(crossFmt.workspaceAssets['diagram.svg'], CLEAN_SVG);
  assert.equal(crossFmt.workspaceAssets['diagram-2.svg'], CLEAN_SVG);
  assert.equal(crossFmt.workspaceAssets['other.png'], PNG_B);
  assert.equal(crossFmt.activeDraft?.sections[1].body, [
    '![Main](asset:diagram-2.svg "Main View") {#fig-main}',
    '```markdown',
    '![Literal](asset:diagram.png)',
    '```',
  ].join('\n'));
  assert.equal(crossFmt.items[0].draft, crossFmt.activeDraft);
  assert.equal(crossFmt.items[1].draft?.sections[1].body, '![Ref](asset:diagram-2.svg)\n![Existing SVG](asset:diagram.svg)');
  assert.equal(crossFmt.items[2], doc3Unrelated);
  assert.deepEqual(crossFmt.items[0].draft?.cover, activeDraft.cover);
  assert.equal(crossFmt.items[0].status, 'Approved');
  assert.deepEqual(crossFmt.items[1].draft?.cover, doc2.draft?.cover);
});

test('cancelled, invalid, and no-op asset operations leave documents, refs, and payloads byte-identical (PW2a)', () => {
  const doc1 = makeDocItem({ id: 'doc-1', code: 'SOP-001', title: 'One', body: '![D](asset:diagram.png)' });
  const doc2 = makeDocItem({ id: 'doc-2', code: 'SOP-002', title: 'Two', body: '![O](asset:other.png)' });
  const items = [doc1, doc2];
  const assets = { 'diagram.png': PNG_A, 'other.png': PNG_B };
  const activeDraft = doc1.draft!;
  const beforeItems = JSON.stringify(items);
  const beforeAssets = JSON.stringify(assets);
  const beforeActive = JSON.stringify(activeDraft);

  assert.equal(renameWorkspaceAsset(items, assets, 'missing.png', 'renamed', activeDraft).ok, false);
  assert.equal(renameWorkspaceAsset(items, assets, 'diagram.png', '   !!! ', activeDraft).ok, false);
  assert.equal(renameWorkspaceAsset(items, assets, 'diagram.png', 'other', activeDraft).ok, false);
  const noopRename = renameWorkspaceAsset(items, assets, 'diagram.png', 'Diagram.PNG', activeDraft);
  assert.equal(noopRename.ok, true);
  if (noopRename.ok) {
    assert.equal(noopRename.newId, 'diagram.png');
    assert.equal(noopRename.updatedRefs, 0);
    assert.equal(noopRename.updatedDocs, 0);
    assert.equal(noopRename.workspaceAssets, assets);
    assert.equal(noopRename.items, items);
    assert.equal(noopRename.activeDraft, activeDraft);
  }
  assert.equal(replaceWorkspaceAsset(items, assets, 'missing.png', PNG_B, activeDraft), null);
  assert.equal(replaceWorkspaceAsset(items, assets, 'diagram.png', '   ', activeDraft), null);
  assert.equal(deleteWorkspaceAssets(assets, []), assets);
  const noopClean = removeUnusedWorkspaceAssets(items, assets, activeDraft);
  assert.equal(noopClean.workspaceAssets, assets);
  assert.deepEqual(noopClean.removedIds, []);
  assert.equal(JSON.stringify(items), beforeItems);
  assert.equal(JSON.stringify(assets), beforeAssets);
  assert.equal(JSON.stringify(activeDraft), beforeActive);
});

test('removeUnusedWorkspaceAssets prunes only unreferenced assets and respects activeDraft and code fences (PW2a)', () => {
  const doc1Saved = makeDocItem({ id: 'doc-1', code: 'SOP-001', title: 'One', body: '![Saved](asset:saved-only.png)' });
  const activeDraft: FormalDocumentDraft = {
    ...doc1Saved.draft!,
    sections: [
      doc1Saved.draft!.sections[0],
      {
        ...doc1Saved.draft!.sections[1],
        body: '![Unsaved](asset:unsaved-active.png)\n```md\n![Code](asset:fence-only.png)\n```',
      },
    ],
  };
  const doc2 = makeDocItem({ id: 'doc-2', code: 'SOP-002', title: 'Two', body: '![Shared](asset:shared.svg)' });
  const deck = createSamplePresentation('2026-12-01T00:00:00.000Z');
  deck.presentation!.slides[0] = { ...deck.presentation!.slides[0], body: '![Slide](asset:slide-ref.svg)' };

  const res = removeUnusedWorkspaceAssets(
    [doc1Saved, doc2, deck],
    {
      'unsaved-active.png': PNG_A,
      'shared.svg': CLEAN_SVG,
      'saved-only.png': PNG_B,
      'fence-only.png': PNG_A,
      'orphan.png': PNG_B,
      'slide-ref.svg': CLEAN_SVG,
    },
    activeDraft
  );
  // Current behavior: scans Formal Document sections only (activeDraft supersedes saved copy);
  // presentation.slides are not scanned by removeUnusedWorkspaceAssets.
  assert.deepEqual(res.workspaceAssets, { 'unsaved-active.png': PNG_A, 'shared.svg': CLEAN_SVG });
  assert.deepEqual(res.removedIds.sort(), ['fence-only.png', 'orphan.png', 'saved-only.png', 'slide-ref.svg']);
  assert.equal(deck.presentation!.slides[0].body, '![Slide](asset:slide-ref.svg)');
});

test('workspace asset export/import bundling round-trip preserves IDs, payloads, and WORKSPACE_ASSETS_KEY schema (PW2a)', async () => {
  assert.equal(WORKSPACE_ASSETS_KEY, 'pageworks-workspace-assets-v1');
  const doc1 = makeDocItem({ id: 'doc-1', code: 'SOP-001', title: 'One', body: '![A](asset:arch.svg)\n![Miss](asset:missing.png)' });
  const doc2 = makeDocItem({ id: 'doc-2', code: 'SOP-002', title: 'Two', body: '![B](asset:photo.png)' });
  const noImgDoc = makeDocItem({ id: 'doc-3', code: 'SOP-003', title: 'Three', body: 'Plain text.' });
  const originalAssets = { 'arch.svg': CLEAN_SVG, 'photo.png': PNG_A, 'orphan.png': PNG_B };

  assert.deepEqual(bundleReferencedAssetsForDraft(doc1.draft!, originalAssets), { 'arch.svg': CLEAN_SVG });
  assert.equal(bundleReferencedAssetsForDraft(noImgDoc.draft!, originalAssets), undefined);

  const prevLocalStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, String(v)); },
      removeItem: (k: string) => { store.delete(k); },
    },
  });
  try {
    saveWorkspaceAssets(originalAssets);
    assert.deepEqual(JSON.parse(store.get(WORKSPACE_ASSETS_KEY)!), originalAssets);
    assert.deepEqual(loadWorkspaceAssets(), originalAssets);

    const payload = JSON.stringify({ exportedAt: '2026-12-25T00:00:00.000Z', items: [doc1, doc2, noImgDoc], workspaceAssets: originalAssets });
    const parsed = await parseImportedFilesDetailed([new File([payload], 'bundle.json')], 0);
    assert.deepEqual(parsed.errors, []);
    const top = mergeAssetsIntoWorkspace({}, parsed.workspaceAssets);
    const migrated = migrateLegacyLibraryAssets(parsed.items, top.workspaceAssets);
    saveWorkspaceAssets(migrated.workspaceAssets);

    assert.deepEqual(loadWorkspaceAssets(), originalAssets);
    assert.deepEqual(JSON.parse(store.get(WORKSPACE_ASSETS_KEY)!), originalAssets);
    assert.ok(migrated.items.every((item) => item.draft?.assets === undefined));
    assert.equal(migrated.items[0].draft?.sections[1].body, '![A](asset:arch.svg)\n![Miss](asset:missing.png)');
    assert.equal(migrated.items[1].draft?.sections[1].body, '![B](asset:photo.png)');

    saveWorkspaceAssets({});
    assert.equal(store.has(WORKSPACE_ASSETS_KEY), false);
    assert.deepEqual(loadWorkspaceAssets(), {});
  } finally {
    if (prevLocalStorage) Object.defineProperty(globalThis, 'localStorage', prevLocalStorage);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});
