import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildFigureMarkdown,
  classifyFigureSrc,
  computeRasterDisplayWidthMm,
  deriveAltFromFilename,
  findRasterFiguresInSections,
  parseFigureLine,
  validateFigureFile,
} from './figures';
import { DocumentSection } from '../types/pageworks';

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
