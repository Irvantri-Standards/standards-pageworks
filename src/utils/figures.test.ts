import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildFigureMarkdown,
  classifyFigureSrc,
  computeRasterDisplayWidthMm,
  deriveAltFromFilename,
  expandFigureAssetsForMarkdownExport,
  extractInlineFiguresFromDraft,
  extractInlineFiguresFromMarkdown,
  findRasterFiguresInSections,
  parseFigureLine,
  pruneUnusedFigureAssets,
  registerFigureAsset,
  resolveFigureSrc,
  validateFigureFile,
} from './figures';
import { DocumentSection, FormalDocumentDraft } from '../types/pageworks';

test('validateFigureFile allows PNG, JPEG, and SVG under 2 MB', () => {
  assert.equal(validateFigureFile({ name: 'chart.png', type: 'image/png', size: 1200 }).ok, true);
  assert.equal(validateFigureFile({ name: 'photo.jpg', type: 'image/jpeg', size: 1200 }).ok, true);
  assert.equal(validateFigureFile({ name: 'diagram.svg', type: 'image/svg+xml', size: 800 }).ok, true);
});

test('validateFigureFile rejects GIF, WebP, empty, and oversized (> 2 MB) files (E05 §5.6.2, M7)', () => {
  const gif = validateFigureFile({ name: 'anim.gif', type: 'image/gif', size: 500 });
  assert.equal(gif.ok, false);
  assert.match(gif.error || '', /E05 §5\.6\.2/);

  const webp = validateFigureFile({ name: 'shot.webp', type: 'image/webp', size: 500 });
  assert.equal(webp.ok, false);

  const empty = validateFigureFile({ name: 'empty.png', type: 'image/png', size: 0 });
  assert.equal(empty.ok, false);

  const huge = validateFigureFile({ name: 'huge.png', type: 'image/png', size: 2.5 * 1024 * 1024 });
  assert.equal(huge.ok, false);
  assert.match(huge.error || '', /2 MB/);
});

test('deriveAltFromFilename cleans separators and capitalizes', () => {
  assert.equal(deriveAltFromFilename('system_architecture-v2.svg'), 'System architecture v2');
  assert.equal(deriveAltFromFilename(''), 'Embedded figure');
});

test('buildFigureMarkdown builds single and side-by-side figure blocks', () => {
  const single = buildFigureMarkdown(
    [{ alt: 'System diagram', dataUri: 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=' }],
    'System overview'
  );
  assert.equal(
    single,
    '![System diagram](data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=)\nFigure: System overview'
  );

  const pair = buildFigureMarkdown([
    { alt: 'Before', dataUri: 'data:image/png;base64,AAAA' },
    { alt: 'After', dataUri: 'data:image/png;base64,BBBB' },
  ]);
  assert.equal(
    pair,
    '![Before](data:image/png;base64,AAAA) ![After](data:image/png;base64,BBBB)\nFigure: Before and After'
  );
});

test('parseFigureLine parses single, side-by-side, and detects >2 images (E05 §5.6.3)', () => {
  const single = parseFigureLine('![Diagram](data:image/svg+xml;base64,PHN2Zz4= "System")');
  assert.ok(single);
  assert.equal(single.items.length, 1);
  assert.equal(single.items[0].format, 'svg');
  assert.equal(single.items[0].isRaster, false);
  assert.equal(single.items[0].title, 'System');
  assert.equal(single.tooManyImages, false);

  const pair = parseFigureLine(
    '![Left](data:image/png;base64,AAA) ![Right](data:image/jpeg;base64,BBB)'
  );
  assert.ok(pair);
  assert.equal(pair.items.length, 2);
  assert.equal(pair.items[0].isRaster, true);
  assert.equal(pair.items[1].isRaster, true);
  assert.equal(pair.tooManyImages, false);

  const triple = parseFigureLine(
    '![A](data:image/png;base64,A) ![B](data:image/png;base64,B) ![C](data:image/png;base64,C)'
  );
  assert.ok(triple);
  assert.equal(triple.tooManyImages, true);

  // Inline prose around an image returns null
  assert.equal(parseFigureLine('See ![icon](a.png) here'), null);
});

test('classifyFigureSrc rejects gif/webp/malformed/remote', () => {
  assert.equal(classifyFigureSrc('data:image/gif;base64,R0lGOD==').isAllowed, false);
  assert.equal(classifyFigureSrc('data:image/webp;base64,UklGR==').isAllowed, false);
  assert.equal(classifyFigureSrc('data:image/png;base64,').isAllowed, false);
  assert.equal(classifyFigureSrc('https://example.com/a.png').isAllowed, false);
  assert.equal(classifyFigureSrc('data:image/png;base64,AAAA').isAllowed, true);
});

test('computeRasterDisplayWidthMm places at 300 ppi and caps at 170 mm', () => {
  // 1500 px at 300 ppi = 5 in = 127 mm
  assert.equal(computeRasterDisplayWidthMm(1500), 127);
  // 3000 px at 300 ppi = 254 mm -> capped to 170 mm
  assert.equal(computeRasterDisplayWidthMm(3000), 170);
});

test('findRasterFiguresInSections detects PNG/JPEG but ignores vector SVG (E05 §5.6.2)', () => {
  const sections: DocumentSection[] = [
    {
      id: 'sec-1',
      label: 'Architecture',
      num: '1',
      type: 'prose',
      group: 'chapters',
      body: '![Vector](data:image/svg+xml;base64,PHN2Zz4=)\nFigure: Vector diagram\n\n![Photo](data:image/png;base64,AAAA)\nFigure: Site photo',
    },
  ];
  const rasters = findRasterFiguresInSections(sections);
  assert.equal(rasters.length, 1);
  assert.equal(rasters[0].alt, 'Photo');
  assert.equal(rasters[0].sectionLabel, 'Chapter 1');
});

test('registerFigureAsset generates compact readable IDs, deduplicates identical URIs, and disambiguates collisions', () => {
  const pngA = 'data:image/png;base64,AAAA';
  const pngB = 'data:image/png;base64,BBBB';
  const first = registerFigureAsset({
    name: 'Code Generated Image (1).png',
    alt: 'Code Generated Image (1)',
    dataUri: pngA,
  });
  assert.equal(first.assetId, 'code-generated-image-1.png');
  assert.equal(first.ref, 'asset:code-generated-image-1.png');
  assert.equal(first.reused, false);
  assert.equal(first.assets['code-generated-image-1.png'], pngA);

  // Exact same data URI reuses existing asset ID
  const dup = registerFigureAsset({
    name: 'Another Name.png',
    dataUri: pngA,
    assets: first.assets,
  });
  assert.equal(dup.assetId, 'code-generated-image-1.png');
  assert.equal(dup.reused, true);
  assert.equal(dup.assets, first.assets);

  // Different content with same name receives -2 suffix
  const second = registerFigureAsset({
    name: 'Code Generated Image (1).png',
    dataUri: pngB,
    assets: first.assets,
  });
  assert.equal(second.assetId, 'code-generated-image-1-2.png');
  assert.equal(second.ref, 'asset:code-generated-image-1-2.png');
  assert.equal(second.assets['code-generated-image-1-2.png'], pngB);
});

test('asset:<id> references resolve, classify, and enforce Press PDF raster blocking', () => {
  const assets = {
    'diagram.svg': 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
    'photo.png': 'data:image/png;base64,AAAA',
  };
  assert.equal(resolveFigureSrc('asset:photo.png', assets), assets['photo.png']);
  assert.equal(resolveFigureSrc('asset:missing.png', assets), null);
  assert.equal(resolveFigureSrc('data:image/png;base64,AAAA', assets), 'data:image/png;base64,AAAA');

  assert.deepEqual(classifyFigureSrc('asset:diagram.svg', assets), {
    format: 'svg',
    isAllowed: true,
    isRaster: false,
  });
  assert.deepEqual(classifyFigureSrc('asset:photo.png', assets), {
    format: 'png',
    isAllowed: true,
    isRaster: true,
  });
  assert.deepEqual(classifyFigureSrc('asset:missing.png', assets), {
    format: 'missing',
    isAllowed: false,
    isRaster: false,
  });

  const sections: DocumentSection[] = [
    {
      id: 'sec-1',
      label: 'Design',
      num: '1',
      type: 'prose',
      group: 'chapters',
      body: '![Vector](asset:diagram.svg)\nFigure: Vector\n\n![Photo](asset:photo.png)\nFigure: Photo',
    },
  ];
  const rasters = findRasterFiguresInSections(sections, assets);
  assert.equal(rasters.length, 1);
  assert.equal(rasters[0].alt, 'Photo');
});

test('extractInlineFiguresFromMarkdown hoists inline and reference data URIs while preserving code fences', () => {
  const pngA = 'data:image/png;base64,iVBORw0KGgo=';
  const svgA = 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=';
  const input = [
    'Intro text.',
    '',
    `![Code Generated Image (1)](${pngA}) {#fig-gen}`,
    'Figure: Code Generated Image (1)',
    '',
    '![Architecture][arch-diagram]',
    'Figure: Architecture',
    '',
    '```markdown',
    `![Example](${pngA})`,
    '```',
    '',
    `[arch-diagram]: ${svgA}`,
  ].join('\n');

  const extracted = extractInlineFiguresFromMarkdown(input);
  assert.equal(extracted.extractedCount, 2);
  assert.ok(extracted.assets);
  assert.equal(extracted.assets['code-generated-image-1.png'], pngA);
  assert.equal(extracted.assets['arch-diagram.svg'], svgA);
  assert.match(extracted.markdown, /!\[Code Generated Image \(1\)\]\(asset:code-generated-image-1\.png\) \{#fig-gen\}/);
  assert.match(extracted.markdown, /!\[Architecture\]\(asset:arch-diagram\.svg\)/);
  assert.doesNotMatch(extracted.markdown, /^\[arch-diagram\]:/m);
  // Fenced code sample must stay untouched
  assert.match(extracted.markdown, /```markdown\n!\[Example\]\(data:image\/png;base64,iVBORw0KGgo=\)\n```/);
});

test('extractInlineFiguresFromDraft migrates legacy inline figures and is a no-op when already clean', () => {
  const baseDraft = {
    docId: 'doc-1',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    activeId: 'ch1',
    cover: {
      'cov-title': 'Test',
      'cov-subtitle': '',
      'cov-id': 'DOC-001',
      'cov-version': 'v1.0.0',
      'cov-status': 'Draft',
      'cov-category': 'Standard',
      'cov-date': '2026-12-01',
      'cov-next-review': '2027-12-01',
      'cov-owner': 'Owner',
      'cov-approver': '',
      'cov-classification': 'Internal',
      'cov-waiver': false,
    },
    sections: [
      {
        id: 'ch1',
        group: 'chapters' as const,
        num: '1',
        label: 'Chapter 1',
        type: 'prose' as const,
        body: '![Chart](data:image/png;base64,AAAA)\nFigure: Chart',
      },
    ],
    distributionRows: [],
    revisionRows: [],
  } satisfies FormalDocumentDraft;

  const first = extractInlineFiguresFromDraft(baseDraft);
  assert.equal(first.extractedCount, 1);
  assert.equal(first.draft.sections[0].body, '![Chart](asset:chart.png)\nFigure: Chart');
  assert.equal(first.draft.assets?.['chart.png'], 'data:image/png;base64,AAAA');
  assert.equal(first.draft.updatedAt, baseDraft.updatedAt);

  // Running again is a reference-preserving no-op
  const second = extractInlineFiguresFromDraft(first.draft);
  assert.equal(second.extractedCount, 0);
  assert.equal(second.draft, first.draft);
});

test('expandFigureAssetsForMarkdownExport and pruneUnusedFigureAssets handle refs cleanly', () => {
  const assets = {
    'used.png': 'data:image/png;base64,AAAA',
    'unused.svg': 'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
  };
  const body = '![Used](asset:used.png)\nFigure: Used\n\n```\n![Code](asset:unused.svg)\n```';
  const expanded = expandFigureAssetsForMarkdownExport(body, assets);
  assert.match(expanded.markdown, /!\[Used\]\[used\.png\]/);
  assert.match(expanded.markdown, /!\[Code\]\(asset:unused\.svg\)/);
  assert.equal(expanded.definitions.get('used.png'), assets['used.png']);
  assert.equal(expanded.definitions.has('unused.svg'), false);

  const sections: DocumentSection[] = [
    { id: 'ch1', group: 'chapters', num: '1', label: 'One', type: 'prose', body },
  ];
  const pruned = pruneUnusedFigureAssets(sections, assets);
  assert.deepEqual(pruned, { 'used.png': assets['used.png'] });
  assert.equal(pruneUnusedFigureAssets(sections, pruned), pruned);
  assert.equal(
    pruneUnusedFigureAssets([{ ...sections[0], body: 'Plain prose.' }], assets),
    undefined
  );
});
