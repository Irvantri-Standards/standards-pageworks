import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  DIAGRAM_PALETTE_HEX,
  DIAGRAM_PRESET,
  applyDiagramPreset,
  auditSvgFigureSrc,
  decodeSvgDataUri,
  encodeSvgDataUri,
  getRenderableFigureSrc,
  isDiagramPaletteColor,
  sanitizeDiagramSvg,
  sanitizeSvgFiguresInLine,
  summarizeDiagramSvgIssues,
} from './diagramSvg';

const fixture = readFileSync(new URL('../../tests/fixtures/sample-diagram.svg', import.meta.url), 'utf8');

const wrap = (inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 100">${inner}</svg>`;

test('diagram palette mirrors the vendored irvantri-standards tokens (B02, REC-A04-031)', () => {
  const tokens = readFileSync(new URL('../styles/irvantri-tokens.css', import.meta.url), 'utf8').toUpperCase();
  for (const hex of DIAGRAM_PALETTE_HEX) {
    assert.equal(tokens.includes(hex), true, `${hex} missing from irvantri-tokens.css`);
  }
});

test('isDiagramPaletteColor accepts B02 palette values in any notation and rejects off-palette', () => {
  assert.equal(isDiagramPaletteColor('#5F6C7E'), true);
  assert.equal(isDiagramPaletteColor('#5f6c7e'), true);
  assert.equal(isDiagramPaletteColor('#fff'), true);
  assert.equal(isDiagramPaletteColor('white'), true);
  assert.equal(isDiagramPaletteColor('rgb(9, 43, 85)'), true);
  assert.equal(isDiagramPaletteColor('none'), true);
  assert.equal(isDiagramPaletteColor('currentColor'), true);
  assert.equal(isDiagramPaletteColor('url(#arrow)'), true);
  assert.equal(isDiagramPaletteColor('#FF0000'), false);
  assert.equal(isDiagramPaletteColor('red'), false);
  assert.equal(isDiagramPaletteColor('hsl(0, 100%, 50%)'), false);
  assert.equal(isDiagramPaletteColor('#5F6C7E80'), false);
});

test('sanitizeDiagramSvg passes the committed normative fixture with no issues (E05 §5.6.4)', () => {
  const result = sanitizeDiagramSvg(fixture);
  assert.deepEqual(result.issues, []);
  assert.equal(result.ok, true);
  assert.match(result.svg, /^<svg /);
  assert.match(result.svg, /aria-label="Standards Pageworks Export Pipeline Diagram"/);
  assert.match(result.svg, /2\. Preflight/);
});

test('sanitizeDiagramSvg strips scripts, event handlers, foreignObject, and SMIL and reports each', () => {
  const dirty = wrap(
    '<script>alert(1)</script>' +
      '<rect x="1" y="1" width="10" height="10" fill="#FFFFFF" onclick="alert(2)" onLoad="x()"/>' +
      '<foreignObject width="10" height="10"><div xmlns="http://www.w3.org/1999/xhtml">hi</div></foreignObject>' +
      '<circle cx="5" cy="5" r="2" fill="#092B55"><animate attributeName="r" to="4"/><set attributeName="fill" to="red"/></circle>'
  );
  const result = sanitizeDiagramSvg(dirty);
  assert.equal(result.ok, false);
  const kinds = result.issues.map((i) => i.kind).sort();
  assert.deepEqual(kinds, ['event-handler', 'event-handler', 'foreign-object', 'script', 'smil', 'smil']);
  assert.doesNotMatch(result.svg, /script|onclick|onload|foreignObject|animate|<set|alert/i);
  assert.match(result.svg, /<rect [^>]*fill="#FFFFFF"/);
  assert.match(result.svg, /<circle [^>]*fill="#092B55"/);
});

test('sanitizeDiagramSvg strips external references, javascript: links, and embedded raster images', () => {
  const dirty = wrap(
    '<use href="https://evil.example/sprite.svg#a"/>' +
      '<use xlink:href="#local"/>' +
      '<a href="javascript:alert(1)"><text x="1" y="9" fill="#0F172A">Go</text></a>' +
      '<image href="data:image/png;base64,AAAA" width="10" height="10"/>' +
      '<rect width="5" height="5" fill="url(https://evil.example/p.svg#g)"/>' +
      '<rect width="5" height="5" style="fill:#FFFFFF;stroke:url(http://x/y)"/>'
  );
  const result = sanitizeDiagramSvg(dirty);
  assert.equal(result.ok, false);
  const kinds = new Set(result.issues.map((i) => i.kind));
  assert.equal(kinds.has('external-ref'), true);
  assert.equal(kinds.has('raster-image'), true);
  assert.doesNotMatch(result.svg, /evil\.example|javascript:|http:\/\/x\/|<image/i);
  assert.match(result.svg, /<use xlink:href="#local"\/>/);
  assert.match(result.svg, /style="fill:#FFFFFF"/);
});

test('sanitizeDiagramSvg decodes entity-obfuscated attribute values before checking them', () => {
  const result = sanitizeDiagramSvg(wrap('<a href="&#106;avascript:alert(1)"><text>x</text></a>'));
  assert.equal(result.ok, false);
  assert.doesNotMatch(result.svg, /avascript/);
});

test('sanitizeDiagramSvg strips off-palette colors in attributes, inline styles, and stylesheets', () => {
  const dirty = wrap(
    '<style>.n{fill:#FFFFFF;stroke:#FF00AA}</style>' +
      '<rect class="n" width="5" height="5" fill="#FF0000" stroke="#5F6C7E"/>' +
      '<text style="fill:red;font-size:12px">Label</text>'
  );
  const result = sanitizeDiagramSvg(dirty);
  assert.equal(result.ok, false);
  const offPalette = result.issues.filter((i) => i.kind === 'off-palette');
  assert.equal(offPalette.length, 3);
  assert.doesNotMatch(result.svg, /#FF0000|#FF00AA|red/i);
  assert.match(result.svg, /stroke="#5F6C7E"/);
  assert.match(result.svg, /\.n\{fill:#FFFFFF\}/);
  assert.match(result.svg, /style="font-size:12px"/);
});

test('sanitizeDiagramSvg blocks gradients, DOCTYPE entity subsets, and non-SVG roots', () => {
  const grad = sanitizeDiagramSvg(
    wrap('<defs><linearGradient id="g"><stop offset="0" stop-color="#FFFFFF"/></linearGradient></defs>')
  );
  assert.equal(grad.ok, false);
  assert.equal(grad.issues[0].kind, 'disallowed-element');
  assert.doesNotMatch(grad.svg, /Gradient/);

  const doctype = sanitizeDiagramSvg(
    '<?xml version="1.0"?><!DOCTYPE svg [<!ENTITY a "aaaa">]>' + wrap('<text>&a;</text>')
  );
  assert.equal(doctype.ok, false);
  assert.equal(doctype.issues.some((i) => i.kind === 'doctype'), true);
  assert.doesNotMatch(doctype.svg, /ENTITY|DOCTYPE/);

  const html = sanitizeDiagramSvg('<html><body>nope</body></html>');
  assert.equal(html.ok, false);
  assert.equal(html.svg, '');
  assert.equal(html.issues[0].kind, 'parse');
});

test('sanitizeDiagramSvg drops editor metadata silently and escapes text safely', () => {
  const result = sanitizeDiagramSvg(
    '<svg xmlns="http://www.w3.org/2000/svg" xmlns:inkscape="x" inkscape:version="1.3">' +
      '<metadata><rdf:RDF/></metadata><sodipodi:namedview/>' +
      '<text x="1" y="1">A &amp; B &lt; C &bogus;</text></svg>'
  );
  assert.deepEqual(result.issues, []);
  assert.doesNotMatch(result.svg, /inkscape|sodipodi|metadata/);
  assert.match(result.svg, />A &amp; B &lt; C &amp;bogus;</);
});

test('sanitizeDiagramSvg is idempotent', () => {
  const once = sanitizeDiagramSvg(wrap('<rect width="5" height="5" fill="#F00" onclick="x"/>')).svg;
  const twice = sanitizeDiagramSvg(once);
  assert.equal(twice.ok, true);
  assert.equal(twice.svg, once);
});

test('encode/decode SVG data URIs round-trip UTF-8 text and percent-encoded payloads', () => {
  const svg = wrap('<text>Größe — ✓</text>');
  const uri = encodeSvgDataUri(svg);
  assert.match(uri, /^data:image\/svg\+xml;base64,/);
  assert.equal(decodeSvgDataUri(uri), svg);
  assert.equal(
    decodeSvgDataUri(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`),
    svg
  );
  assert.equal(decodeSvgDataUri('data:image/png;base64,AAAA'), null);
  assert.equal(decodeSvgDataUri('data:image/svg+xml;base64,@@@'), null);
});

test('auditSvgFigureSrc only audits embedded SVG data URIs', () => {
  assert.equal(auditSvgFigureSrc('data:image/png;base64,AAAA'), null);
  assert.equal(auditSvgFigureSrc('diagrams/flow.svg'), null);
  const clean = auditSvgFigureSrc(encodeSvgDataUri(fixture));
  assert.equal(clean?.ok, true);
  const dirty = auditSvgFigureSrc(encodeSvgDataUri(wrap('<script>x</script>')));
  assert.equal(dirty?.ok, false);
  assert.equal(summarizeDiagramSvgIssues(dirty!.issues), '1 active script');
});

test('getRenderableFigureSrc renders the stripped SVG and passes other sources through', () => {
  assert.equal(getRenderableFigureSrc('data:image/png;base64,AAAA'), 'data:image/png;base64,AAAA');
  const dirtyUri = encodeSvgDataUri(wrap('<rect width="5" height="5" fill="#FFFFFF" onclick="x"/>'));
  const rendered = getRenderableFigureSrc(dirtyUri);
  assert.ok(rendered);
  assert.doesNotMatch(decodeSvgDataUri(rendered!) || '', /onclick/);
  assert.equal(getRenderableFigureSrc('data:image/svg+xml;base64,PGh0bWw+PC9odG1sPg=='), null);
});

test('sanitizeSvgFiguresInLine rewrites only SVG data URIs on a figure line and keeps {#id}', () => {
  const dirtyUri = encodeSvgDataUri(wrap('<script>x</script><rect width="5" height="5"/>'));
  const line = `![Flow](${dirtyUri}) ![Photo](data:image/png;base64,AAAA) {#fig-flow}`;
  const next = sanitizeSvgFiguresInLine(line);
  assert.notEqual(next, line);
  assert.match(next, /^!\[Flow\]\(data:image\/svg\+xml;base64,[^)]+\) !\[Photo\]\(data:image\/png;base64,AAAA\) \{#fig-flow\}$/);
  const fixedUri = /\((data:image\/svg\+xml;base64,[^)]+)\)/.exec(next)![1];
  assert.equal(auditSvgFigureSrc(fixedUri)?.ok, true);
  assert.equal(sanitizeSvgFiguresInLine(next), next);
});

test('applyDiagramPreset styles nodes, the emphasized node, connectors, and labels (B05 §5.2.1)', () => {
  const raw = wrap(
    '<rect x="0" y="0" width="200" height="100" fill="#FFFFFF"/>' +
      '<rect x="10" y="10" width="60" height="30" fill="#F1F5F9" stroke="#0F172A" stroke-width="3"/>' +
      '<text x="40" y="28" font-size="8">Input</text>' +
      '<rect x="120" y="10" width="60" height="30" fill="#092B55" style="stroke:#000000;stroke-width:4"/>' +
      '<text x="150" y="28" font-size="9pt" fill="#0F172A">Core</text>' +
      '<line x1="70" y1="25" x2="120" y2="25" stroke="#5F6C7E" stroke-width="1"/>'
  );
  const { svg, changed } = applyDiagramPreset(raw);
  assert.equal(changed, true);
  assert.equal(sanitizeDiagramSvg(svg).ok, true);

  // Full-canvas background rect is left alone.
  assert.match(svg, /<rect x="0" y="0" width="200" height="100" fill="#FFFFFF"\/>/);
  // Standard node: Text Muted 1.5 px outline, 4 px radius, Pure White fill.
  assert.match(
    svg,
    /<rect x="10" y="10" width="60" height="30" fill="#FFFFFF" stroke="#5F6C7E" stroke-width="1.5" rx="4" ry="4"\/>/
  );
  // Emphasized node keeps Deep Navy fill and inline style conflicts are removed.
  assert.match(
    svg,
    /<rect x="120" y="10" width="60" height="30" fill="#092B55" stroke="#092B55" stroke-width="1.5" rx="4" ry="4"\/>/
  );
  // Labels: Noto Sans, >= 9 pt (12 px), white inside the emphasized node.
  assert.match(svg, /<text x="40" y="28" font-size="12" fill="#0F172A" font-family="Noto Sans, sans-serif">Input<\/text>/);
  assert.match(svg, /<text x="150" y="28" font-size="9pt" fill="#FFFFFF" font-family="Noto Sans, sans-serif">Core<\/text>/);
  // Connector: 1.5 px Deep Navy with a solid arrowhead marker.
  assert.match(svg, new RegExp(`<marker id="${DIAGRAM_PRESET.arrowMarkerId}"`));
  assert.match(
    svg,
    new RegExp(
      `<line x1="70" y1="25" x2="120" y2="25" stroke="#092B55" stroke-width="1.5" fill="none" marker-end="url\\(#${DIAGRAM_PRESET.arrowMarkerId}\\)"/>`
    )
  );
});

test('applyDiagramPreset keeps only one emphasized node and is idempotent', () => {
  const raw = wrap(
    '<rect x="10" y="10" width="40" height="20" fill="#092B55"/>' +
      '<rect x="60" y="10" width="40" height="20" fill="#092B55"/>'
  );
  const first = applyDiagramPreset(raw);
  assert.equal((first.svg.match(/fill="#092B55"/g) || []).length, 1);
  const second = applyDiagramPreset(first.svg);
  assert.equal(second.changed, false);
  assert.equal(second.svg, first.svg);
});

test('applyDiagramPreset on the fixture upgrades connectors to Deep Navy arrows', () => {
  const { svg } = applyDiagramPreset(fixture);
  assert.equal((svg.match(/marker-end="url\(#pw-diagram-arrow\)"/g) || []).length, 2);
  assert.equal((svg.match(/<line [^>]*stroke="#092B55"/g) || []).length, 2);
  assert.equal(sanitizeDiagramSvg(svg).ok, true);
});
