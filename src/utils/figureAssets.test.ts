import assert from 'node:assert/strict';
import test from 'node:test';
import { DocumentSection } from '../types/pageworks';
import { encodeSvgDataUri } from './diagramSvg';
import {
  buildInsertAssetMarkdown,
  dataUriToBlob,
  deleteDocumentAsset,
  estimateDataUriDecodedBytes,
  filterFigureEntries,
  formatAssetBytes,
  indexDocumentAssets,
  insertMarkdownBlockAtPosition,
  normalizeRenamedAssetId,
  prepareVectorPresetAssetUpdates,
  removeUnusedDocumentAssets,
  renameDocumentAsset,
  replaceDocumentAsset,
} from './figureAssets';

const PNG_A = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAAB';
const CLEAN_SVG = encodeSvgDataUri(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="8" height="8" fill="#FFFFFF" stroke="#5F6C7E"/></svg>'
);
const DIRTY_SVG = encodeSvgDataUri(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>alert(1)</script><rect width="8" height="8" fill="#FF00FF"/></svg>'
);

function sampleSections(): DocumentSection[] {
  return [
    { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
    {
      id: 'ch1',
      group: 'chapters',
      num: '1',
      label: 'Architecture',
      type: 'prose',
      body: [
        'Overview paragraph.',
        '![Site photo](asset:site-photo.png) {#fig-site}',
        'Figure: Site photo',
        '',
        '```markdown',
        '![Code example](asset:unused-chart.png)',
        '```',
      ].join('\n'),
    },
    {
      id: 'appA',
      group: 'back',
      label: 'Appendix A — Diagrams',
      type: 'prose',
      body: '![Photo repeat](asset:site-photo.png "Repeat") ![Flow](asset:flow.svg)\nFigure: Combined',
    },
  ];
}

test('indexDocumentAssets tracks usages across sections, ignores code fences, and flags raster/SVG issues', () => {
  const index = indexDocumentAssets(sampleSections(), {
    'site-photo.png': PNG_A,
    'flow.svg': DIRTY_SVG,
    'unused-chart.png': PNG_A,
  });

  assert.equal(index.totalCount, 3);
  assert.equal(index.unusedCount, 1);

  const photo = index.entries.find((e) => e.id === 'site-photo.png')!;
  assert.equal(photo.format, 'png');
  assert.equal(photo.isRaster, true);
  assert.equal(photo.totalUsages, 2);
  assert.deepEqual(
    photo.usages.map((u) => [u.sectionId, u.sectionLabel, u.lineIdx, u.count]),
    [
      ['ch1', 'Ch. 1', 1, 1],
      ['appA', 'App. A', 0, 1],
    ]
  );

  const flow = index.entries.find((e) => e.id === 'flow.svg')!;
  assert.equal(flow.format, 'svg');
  assert.equal(flow.isRaster, false);
  assert.equal(flow.svgNeedsSanitize, true);
  assert.match(flow.svgIssueSummary || '', /active script/);
  assert.equal(flow.totalUsages, 1);

  const unused = index.entries.find((e) => e.id === 'unused-chart.png')!;
  assert.equal(unused.totalUsages, 0);
});

test('normalizeRenamedAssetId preserves canonical extension and rejects empty or colliding names', () => {
  const assets = { 'site-photo.png': PNG_A, 'other.png': PNG_A };

  const ok = normalizeRenamedAssetId('Hero Banner (Final)', 'site-photo.png', PNG_A, assets);
  assert.deepEqual(ok, { ok: true, id: 'hero-banner-final.png', unchanged: false });

  // Typing a different extension still preserves canonical PNG extension
  const forceExt = normalizeRenamedAssetId('hero.svg', 'site-photo.png', PNG_A, assets);
  assert.deepEqual(forceExt, { ok: true, id: 'hero.png', unchanged: false });

  const same = normalizeRenamedAssetId('site-photo', 'site-photo.png', PNG_A, assets);
  assert.deepEqual(same, { ok: true, id: 'site-photo.png', unchanged: true });

  const empty = normalizeRenamedAssetId('   !!! ', 'site-photo.png', PNG_A, assets);
  assert.equal(empty.ok, false);

  const collision = normalizeRenamedAssetId('other', 'site-photo.png', PNG_A, assets);
  assert.equal(collision.ok, false);
});

test('renameDocumentAsset rewrites asset:<id> references across all prose sections while keeping code fences intact', () => {
  const sections = sampleSections();
  const assets = { 'site-photo.png': PNG_A, 'unused-chart.png': PNG_A };

  const res = renameDocumentAsset(sections, assets, 'site-photo.png', 'Campus Entrance');
  assert.equal(res.ok, true);
  if (!res.ok) return;

  assert.equal(res.newId, 'campus-entrance.png');
  assert.equal(res.updatedRefs, 2);
  assert.equal(res.assets['campus-entrance.png'], PNG_A);
  assert.equal('site-photo.png' in res.assets, false);
  assert.match(res.sections[1].body, /!\[Site photo\]\(asset:campus-entrance\.png\) \{#fig-site\}/);
  assert.match(res.sections[2].body, /!\[Photo repeat\]\(asset:campus-entrance\.png "Repeat"\)/);
  // Fenced code sample must stay untouched
  assert.match(res.sections[1].body, /!\[Code example\]\(asset:unused-chart\.png\)/);
});

test('replaceDocumentAsset keeps ID for same format and migrates extension + links when replacing PNG with SVG', () => {
  const sections = sampleSections();
  const assets = { 'site-photo.png': PNG_A, 'flow.svg': CLEAN_SVG };

  // Same format: updates payload in place without changing ID
  const sameFmt = replaceDocumentAsset(sections, assets, 'site-photo.png', 'data:image/png;base64,BBBB');
  assert.ok(sameFmt);
  assert.equal(sameFmt.nextId, 'site-photo.png');
  assert.equal(sameFmt.extensionChanged, false);
  assert.equal(sameFmt.assets['site-photo.png'], 'data:image/png;base64,BBBB');
  assert.equal(sameFmt.sections, sections);

  // Cross format (PNG -> SVG): updates ID to .svg and rewrites all references across sections
  const crossFmt = replaceDocumentAsset(sections, assets, 'site-photo.png', CLEAN_SVG);
  assert.ok(crossFmt);
  assert.equal(crossFmt.nextId, 'site-photo.svg');
  assert.equal(crossFmt.extensionChanged, true);
  assert.equal(crossFmt.updatedRefs, 2);
  assert.equal(crossFmt.assets['site-photo.svg'], CLEAN_SVG);
  assert.equal('site-photo.png' in crossFmt.assets, false);
  assert.match(crossFmt.sections[1].body, /!\[Site photo\]\(asset:site-photo\.svg\) \{#fig-site\}/);
  assert.match(crossFmt.sections[2].body, /!\[Photo repeat\]\(asset:site-photo\.svg "Repeat"\)/);
});

test('deleteDocumentAsset and removeUnusedDocumentAssets clean up assets safely', () => {
  const assets = { 'site-photo.png': PNG_A, 'unused-chart.png': PNG_A };

  const afterSingle = deleteDocumentAsset(assets, 'unused-chart.png');
  assert.deepEqual(afterSingle, { 'site-photo.png': PNG_A });
  assert.equal(deleteDocumentAsset(afterSingle, 'site-photo.png'), undefined);

  const cleaned = removeUnusedDocumentAssets(sampleSections(), assets);
  assert.deepEqual(cleaned.removedIds, ['unused-chart.png']);
  assert.deepEqual(cleaned.assets, { 'site-photo.png': PNG_A });
});

test('buildInsertAssetMarkdown and insertMarkdownBlockAtPosition produce clean single and 2-up blocks', () => {
  const single = buildInsertAssetMarkdown([{ id: 'system-flow.svg', ref: 'asset:system-flow.svg' }]);
  assert.equal(single, '![System flow](asset:system-flow.svg)\nFigure: System flow');

  const pair = buildInsertAssetMarkdown([
    { id: 'before.png', ref: 'asset:before.png' },
    { id: 'after.png', ref: 'asset:after.png' },
  ]);
  assert.equal(
    pair,
    '![Before](asset:before.png) ![After](asset:after.png)\nFigure: Before and After'
  );

  const inserted = insertMarkdownBlockAtPosition('First paragraph.\n\nSecond paragraph.', 16, 16, single);
  assert.equal(
    inserted.nextBody,
    'First paragraph.\n\n![System flow](asset:system-flow.svg)\nFigure: System flow\n\nSecond paragraph.'
  );
  assert.equal(inserted.nextCursorPos, 18 + single.length);
});

test('estimateDataUriDecodedBytes, formatAssetBytes, and dataUriToBlob decode payloads accurately', async () => {
  assert.equal(formatAssetBytes(0), '0 B');
  assert.equal(formatAssetBytes(512), '512 B');
  assert.equal(formatAssetBytes(2048), '2.0 KB');
  assert.equal(formatAssetBytes(25 * 1024), '25 KB');
  assert.equal(formatAssetBytes(1.5 * 1024 * 1024), '1.50 MB');

  assert.ok(estimateDataUriDecodedBytes(CLEAN_SVG) > 40);
  const blob = dataUriToBlob(CLEAN_SVG);
  assert.ok(blob);
  assert.equal(blob.type, 'image/svg+xml');
  assert.match(await blob.text(), /^<svg /);
  assert.equal(dataUriToBlob('not-a-data-uri'), null);
});

test('filterFigureEntries filters entries by all, image (PNG/JPEG), and vector (SVG)', () => {
  const JPEG_A = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/';
  const index = indexDocumentAssets(sampleSections(), {
    'site-photo.png': PNG_A,
    'scan.jpg': JPEG_A,
    'flow.svg': CLEAN_SVG,
    'bad.txt': 'data:text/plain;base64,SGVsbG8=',
  });

  const all = filterFigureEntries(index.entries, 'all');
  assert.deepEqual(
    all.map((e) => e.id),
    ['bad.txt', 'flow.svg', 'scan.jpg', 'site-photo.png']
  );

  const images = filterFigureEntries(index.entries, 'image');
  assert.deepEqual(
    images.map((e) => e.id),
    ['scan.jpg', 'site-photo.png']
  );

  const vectors = filterFigureEntries(index.entries, 'vector');
  assert.deepEqual(
    vectors.map((e) => e.id),
    ['flow.svg']
  );
});

test('prepareVectorPresetAssetUpdates transforms changed SVGs, detects Approved usages, and rejects invalid SVGs', () => {
  const rawSvg = encodeSvgDataUri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 60"><rect width="40" height="20" fill="#FF00FF"/></svg>'
  );
  const alreadyPresetUri = indexDocumentAssets(sampleSections(), {
    'clean.svg': encodeSvgDataUri(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="8" height="8" fill="#FFFFFF" stroke="#5F6C7E" stroke-width="1.5" rx="4" ry="4"/></svg>'
    ),
  }).entries[0].dataUri;
  const brokenSvg = encodeSvgDataUri('<not-svg/>');

  const baseAssets = {
    'diagram.svg': rawSvg,
    'photo.png': PNG_A,
    'broken.svg': brokenSvg,
    'already.svg': alreadyPresetUri,
  };

  // Non-SVG + already-matching SVG produce no asset mutations
  const noChange = prepareVectorPresetAssetUpdates(
    [
      {
        id: 'photo.png',
        ref: 'asset:photo.png',
        dataUri: PNG_A,
        format: 'png',
        isRaster: true,
        estimatedBytes: 10,
        storedChars: 20,
        svgNeedsSanitize: false,
        usages: [],
        totalUsages: 0,
      },
    ],
    baseAssets
  );
  assert.equal(noChange.ok, true);
  if (noChange.ok) {
    assert.equal(noChange.changedEntries.length, 0);
    assert.equal(noChange.approvedEntries.length, 0);
  }

  // Raw SVG changes and flags Approved folio usage when approvedDocCount > 0
  const changed = prepareVectorPresetAssetUpdates(
    [
      {
        id: 'diagram.svg',
        ref: 'asset:diagram.svg',
        dataUri: rawSvg,
        format: 'svg',
        isRaster: false,
        estimatedBytes: 100,
        storedChars: 120,
        svgNeedsSanitize: true,
        usages: [],
        totalUsages: 1,
        approvedDocCount: 1,
        docUsages: [{ code: 'STD-01', isApproved: true }],
      },
    ],
    baseAssets
  );
  assert.equal(changed.ok, true);
  if (changed.ok) {
    assert.equal(changed.changedEntries.length, 1);
    assert.equal(changed.approvedEntries.length, 1);
    assert.notEqual(changed.nextAssets['diagram.svg'], rawSvg);
    assert.equal(changed.issueNotices.length, 1);
  }

  // Invalid SVG returns error without mutating
  const invalid = prepareVectorPresetAssetUpdates(
    [
      {
        id: 'broken.svg',
        ref: 'asset:broken.svg',
        dataUri: brokenSvg,
        format: 'svg',
        isRaster: false,
        estimatedBytes: 20,
        storedChars: 30,
        svgNeedsSanitize: true,
        usages: [],
        totalUsages: 0,
      },
    ],
    baseAssets
  );
  assert.equal(invalid.ok, false);
});
