import test from 'node:test';
import assert from 'node:assert/strict';
import { FormalDocumentDraft, WorkspaceItem } from '../types/pageworks';
import { parseImportedFilesDetailed } from './workspaceImport';
import { createDefaultCover, createDefaultDistributionRows, createDefaultRevisionRows } from './workspaceDefaults';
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
