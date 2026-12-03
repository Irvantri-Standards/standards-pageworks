/**
 * Normative diagram SVG validation, sanitization, and styling preset.
 *
 * - `E05 §5.6.4`: embedded `SVG` figures SHALL contain only safe static vector
 *   elements. Active scripts, inline event handlers, `<foreignObject>`, `SMIL`
 *   animation, external resource references, and off-palette colors SHALL be
 *   stripped and SHALL cause an Export Block (`E01 §5.5.8`).
 * - `E05 §5.6.4` / `B05 §5.2.1`: nodes use a `1.5 px` Text Muted outline and a
 *   `4 px` radius on Pure White; one emphasized node MAY use a Deep Navy fill
 *   with Pure White text; connectors are `1.5 px` Deep Navy lines with solid
 *   arrowheads; labels use the Text Typeface at `9 pt` minimum.
 *
 * Pure string logic (no DOM) so it runs identically in the browser and in
 * `node:test`. The sanitizer never passes input through: it parses the SVG
 * into a small tree and re-serializes only allowlisted elements/attributes.
 */

// ---------------------------------------------------------------------------
// B02 palette (light document surfaces): §5.1.1 brand, §5.2.1 neutrals,
// §5.3.1 semantic. Mirrors `src/styles/irvantri-tokens.css` (REC-A04-031).
// ---------------------------------------------------------------------------

export const DIAGRAM_PALETTE_HEX: readonly string[] = [
  // B02 §5.1.1
  '#074C96', // Brand Blue
  '#DE0029', // Signal Red
  '#092B55', // Deep Navy
  '#102F60', // Royal Navy
  // B02 §5.2.1
  '#FFFFFF', // Pure White
  '#F8FAFC', // Canvas Subtle
  '#F1F5F9', // Surface Muted
  '#EFF6FF', // Surface Tint
  '#E2E8F0', // Border Subtle
  '#CBD5E1', // Border Default
  '#5F6C7E', // Text Muted
  '#0F172A', // Text Primary
  '#000000', // Pure Black
  // B02 §5.3.1
  '#166534',
  '#F0FDF4',
  '#BBF7D0',
  '#92400E',
  '#FFFBEB',
  '#FDE68A',
  '#A42332',
  '#FEF2F2',
  '#FECACA',
  '#475569',
  '#BFDBFE',
];

const PALETTE_SET = new Set(DIAGRAM_PALETTE_HEX);

export const DIAGRAM_PRESET = {
  nodeStroke: '#5F6C7E', // Text Muted
  nodeFill: '#FFFFFF', // Pure White
  nodeStrokeWidth: '1.5',
  nodeRadius: '4',
  emphasisFill: '#092B55', // Deep Navy
  emphasisText: '#FFFFFF', // Pure White
  connectorStroke: '#092B55', // Deep Navy
  connectorStrokeWidth: '1.5',
  labelFill: '#0F172A', // Text Primary
  labelFontFamily: 'Noto Sans, sans-serif', // B03 §5.1.1 Text Typeface
  labelMinFontPx: 12, // 9 pt
  arrowMarkerId: 'pw-diagram-arrow',
} as const;

const SVG_NS = 'http://www.w3.org/2000/svg';
const XLINK_NS = 'http://www.w3.org/1999/xlink';

// ---------------------------------------------------------------------------
// Issues
// ---------------------------------------------------------------------------

export type DiagramSvgIssueKind =
  | 'parse'
  | 'doctype'
  | 'script'
  | 'event-handler'
  | 'foreign-object'
  | 'smil'
  | 'external-ref'
  | 'raster-image'
  | 'disallowed-element'
  | 'off-palette';

export interface DiagramSvgIssue {
  kind: DiagramSvgIssueKind;
  detail: string;
}

export interface DiagramSvgSanitizeResult {
  /** True when the input needed no stripping (no Export Block). */
  ok: boolean;
  /** Re-serialized safe SVG ('' when no usable `<svg>` root was found). */
  svg: string;
  issues: DiagramSvgIssue[];
}

const ISSUE_LABELS: Record<DiagramSvgIssueKind, [string, string]> = {
  parse: ['malformed SVG structure', 'malformed SVG structures'],
  doctype: ['DOCTYPE entity declaration', 'DOCTYPE entity declarations'],
  script: ['active script', 'active scripts'],
  'event-handler': ['inline event handler', 'inline event handlers'],
  'foreign-object': ['<foreignObject> element', '<foreignObject> elements'],
  smil: ['SMIL animation element', 'SMIL animation elements'],
  'external-ref': ['external resource reference', 'external resource references'],
  'raster-image': ['embedded <image> element', 'embedded <image> elements'],
  'disallowed-element': ['non-diagram element', 'non-diagram elements'],
  'off-palette': ['off-palette color', 'off-palette colors'],
};

export function summarizeDiagramSvgIssues(issues: DiagramSvgIssue[]): string {
  const counts = new Map<DiagramSvgIssueKind, number>();
  for (const issue of issues) counts.set(issue.kind, (counts.get(issue.kind) || 0) + 1);
  return Array.from(counts.entries())
    .map(([kind, n]) => `${n} ${ISSUE_LABELS[kind][n === 1 ? 0 : 1]}`)
    .join(', ');
}

// ---------------------------------------------------------------------------
// Colors
// ---------------------------------------------------------------------------

const COLOR_KEYWORDS = new Set([
  'none',
  'transparent',
  'currentcolor',
  'inherit',
  'initial',
  'unset',
  'context-fill',
  'context-stroke',
]);
const NAMED_PALETTE: Record<string, string> = { white: '#FFFFFF', black: '#000000' };
const COLOR_PROPS = new Set([
  'fill',
  'stroke',
  'color',
  'stop-color',
  'flood-color',
  'lighting-color',
  'background',
  'background-color',
]);

function hexByte(n: number): string {
  return Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0').toUpperCase();
}

/** True when `value` is a B02 palette color, a neutral keyword, or a local `url(#id)` paint. */
export function isDiagramPaletteColor(value: string): boolean {
  const v = String(value ?? '').trim();
  if (!v) return true;
  const lower = v.toLowerCase();
  if (COLOR_KEYWORDS.has(lower)) return true;
  const urlM = /^url\(\s*(['"]?)#[A-Za-z_][\w.:-]*\1\s*\)(?:\s+(.+))?$/i.exec(v);
  if (urlM) return urlM[2] ? isDiagramPaletteColor(urlM[2]) : true;
  if (NAMED_PALETTE[lower]) return true;

  const hexM = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(v);
  if (hexM) {
    let h = hexM[1].toUpperCase();
    if (h.length <= 4) h = h.split('').map((c) => c + c).join('');
    if (h.length === 8) {
      const alpha = h.slice(6);
      if (alpha === '00') return true;
      if (alpha !== 'FF') return false;
      h = h.slice(0, 6);
    }
    return PALETTE_SET.has(`#${h}`);
  }

  const rgbM = /^rgba?\(\s*([^)]*)\)$/i.exec(v);
  if (rgbM) {
    const parts = rgbM[1].split(/\s*[,/]\s*|\s+/).filter(Boolean);
    if (parts.length < 3 || parts.length > 4) return false;
    const channel = (p: string) => (p.endsWith('%') ? (parseFloat(p) / 100) * 255 : parseFloat(p));
    const [r, g, b] = parts.slice(0, 3).map(channel);
    if ([r, g, b].some((n) => !Number.isFinite(n))) return false;
    if (parts[3] !== undefined) {
      const a = parts[3].endsWith('%') ? parseFloat(parts[3]) / 100 : parseFloat(parts[3]);
      if (a === 0) return true;
      if (a !== 1) return false;
    }
    return PALETTE_SET.has(`#${hexByte(r)}${hexByte(g)}${hexByte(b)}`);
  }
  return false;
}

// ---------------------------------------------------------------------------
// Minimal XML tree
// ---------------------------------------------------------------------------

interface SvgElement {
  type: 'el';
  name: string;
  attrs: Array<[string, string]>;
  children: SvgNode[];
}
interface SvgText {
  type: 'text';
  value: string;
}
type SvgNode = SvgElement | SvgText;

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
};

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, ent: string) => {
    if (ent[0] === '#') {
      const code = ent[1] === 'x' || ent[1] === 'X' ? parseInt(ent.slice(2), 16) : parseInt(ent.slice(1), 10);
      if (!Number.isFinite(code) || code <= 0 || code > 0x10ffff) return whole;
      try {
        return String.fromCodePoint(code);
      } catch {
        return whole;
      }
    }
    return NAMED_ENTITIES[ent.toLowerCase()] ?? whole;
  });
}

function escapeText(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function escapeAttr(s: string): string {
  return escapeText(s).replace(/"/g, '&quot;');
}

const TAG_NAME_RE = /<([^\s/>]+)/y;
const ATTR_NAME_RE = /[^\s=/>]+/y;
const UNQUOTED_VALUE_RE = /[^\s>]*/y;

function parseXml(input: string): { roots: SvgNode[]; issues: DiagramSvgIssue[] } {
  const issues: DiagramSvgIssue[] = [];
  const doc: SvgElement = { type: 'el', name: '#document', attrs: [], children: [] };
  const stack: SvgElement[] = [doc];
  const top = () => stack[stack.length - 1];
  const src = String(input ?? '');
  let i = 0;

  while (i < src.length) {
    const lt = src.indexOf('<', i);
    if (lt === -1) {
      top().children.push({ type: 'text', value: decodeEntities(src.slice(i)) });
      break;
    }
    if (lt > i) top().children.push({ type: 'text', value: decodeEntities(src.slice(i, lt)) });
    i = lt;

    if (src.startsWith('<!--', i)) {
      const end = src.indexOf('-->', i + 4);
      if (end === -1) {
        issues.push({ kind: 'parse', detail: 'unterminated comment' });
        break;
      }
      i = end + 3;
      continue;
    }
    if (src.startsWith('<![CDATA[', i)) {
      const end = src.indexOf(']]>', i + 9);
      if (end === -1) {
        issues.push({ kind: 'parse', detail: 'unterminated CDATA section' });
        break;
      }
      top().children.push({ type: 'text', value: src.slice(i + 9, end) });
      i = end + 3;
      continue;
    }
    if (src.startsWith('<!', i)) {
      const bracket = src.indexOf('[', i);
      const close = src.indexOf('>', i);
      if (close === -1) {
        issues.push({ kind: 'parse', detail: 'unterminated declaration' });
        break;
      }
      if (bracket !== -1 && bracket < close) {
        issues.push({ kind: 'doctype', detail: 'internal DTD subset' });
        const subsetEnd = src.indexOf(']', bracket);
        const end = subsetEnd === -1 ? -1 : src.indexOf('>', subsetEnd);
        if (end === -1) {
          issues.push({ kind: 'parse', detail: 'unterminated DOCTYPE' });
          break;
        }
        i = end + 1;
      } else {
        i = close + 1;
      }
      continue;
    }
    if (src.startsWith('<?', i)) {
      const end = src.indexOf('?>', i + 2);
      if (end === -1) {
        issues.push({ kind: 'parse', detail: 'unterminated processing instruction' });
        break;
      }
      i = end + 2;
      continue;
    }
    if (src.startsWith('</', i)) {
      const end = src.indexOf('>', i);
      if (end === -1) {
        issues.push({ kind: 'parse', detail: 'unterminated closing tag' });
        break;
      }
      const name = src.slice(i + 2, end).trim();
      let idx = stack.length - 1;
      while (idx > 0 && stack[idx].name !== name) idx--;
      if (idx === 0) {
        issues.push({ kind: 'parse', detail: `unexpected </${name}>` });
      } else {
        if (idx !== stack.length - 1) issues.push({ kind: 'parse', detail: `unclosed <${top().name}>` });
        stack.length = idx;
      }
      i = end + 1;
      continue;
    }

    // Start tag
    TAG_NAME_RE.lastIndex = i;
    const nameM = TAG_NAME_RE.exec(src);
    if (!nameM) {
      top().children.push({ type: 'text', value: '<' });
      issues.push({ kind: 'parse', detail: 'stray "<"' });
      i += 1;
      continue;
    }
    const el: SvgElement = { type: 'el', name: nameM[1], attrs: [], children: [] };
    let j = i + nameM[0].length;
    let selfClosing = false;
    let terminated = false;
    while (j < src.length) {
      while (j < src.length && /\s/.test(src[j])) j++;
      if (src.startsWith('/>', j)) {
        selfClosing = true;
        terminated = true;
        j += 2;
        break;
      }
      if (src[j] === '>') {
        terminated = true;
        j += 1;
        break;
      }
      ATTR_NAME_RE.lastIndex = j;
      const attrM = ATTR_NAME_RE.exec(src);
      if (!attrM) {
        j += 1;
        continue;
      }
      const attrName = attrM[0];
      j += attrName.length;
      while (j < src.length && /\s/.test(src[j])) j++;
      let value = '';
      if (src[j] === '=') {
        j += 1;
        while (j < src.length && /\s/.test(src[j])) j++;
        const q = src[j];
        if (q === '"' || q === "'") {
          const end = src.indexOf(q, j + 1);
          if (end === -1) {
            j = src.length;
            break;
          }
          value = src.slice(j + 1, end);
          j = end + 1;
        } else {
          UNQUOTED_VALUE_RE.lastIndex = j;
          const raw = UNQUOTED_VALUE_RE.exec(src)![0];
          value = raw.replace(/\/$/, '');
          j += value.length;
        }
      }
      el.attrs.push([attrName, decodeEntities(value)]);
    }
    if (!terminated) {
      issues.push({ kind: 'parse', detail: `unterminated <${el.name}> tag` });
      break;
    }
    top().children.push(el);
    if (!selfClosing) stack.push(el);
    i = j;
  }

  if (stack.length > 1) issues.push({ kind: 'parse', detail: `unclosed <${top().name}>` });
  return { roots: doc.children, issues };
}

function serialize(node: SvgNode): string {
  if (node.type === 'text') return escapeText(node.value);
  const attrs = node.attrs.map(([k, v]) => ` ${k}="${escapeAttr(v)}"`).join('');
  if (node.children.length === 0) return `<${node.name}${attrs}/>`;
  return `<${node.name}${attrs}>${node.children.map((c) => serialize(c)).join('')}</${node.name}>`;
}

const getAttr = (el: SvgElement, name: string): string | undefined =>
  el.attrs.find(([k]) => k === name)?.[1];

function setAttr(el: SvgElement, name: string, value: string): void {
  const entry = el.attrs.find(([k]) => k === name);
  if (entry) entry[1] = value;
  else el.attrs.push([name, value]);
}

function removeAttr(el: SvgElement, name: string): void {
  el.attrs = el.attrs.filter(([k]) => k !== name);
}

// ---------------------------------------------------------------------------
// Sanitizer
// ---------------------------------------------------------------------------

const ALLOWED_ELEMENTS = new Set([
  'svg',
  'g',
  'defs',
  'symbol',
  'use',
  'title',
  'desc',
  'rect',
  'circle',
  'ellipse',
  'line',
  'polyline',
  'polygon',
  'path',
  'text',
  'tspan',
  'marker',
  'clippath',
  'style',
]);
const SMIL_ELEMENTS = new Set(['animate', 'animatemotion', 'animatetransform', 'animatecolor', 'set', 'discard', 'mpath']);
const SILENT_DROP_ELEMENTS = new Set(['metadata']);

const ALLOWED_ATTRS = new Set([
  'id', 'class', 'style', 'viewbox', 'preserveaspectratio', 'version', 'width', 'height',
  'x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'd', 'points', 'dx', 'dy',
  'transform', 'fill', 'fill-opacity', 'fill-rule', 'clip-rule', 'stroke', 'stroke-width',
  'stroke-opacity', 'stroke-linecap', 'stroke-linejoin', 'stroke-dasharray', 'stroke-dashoffset',
  'stroke-miterlimit', 'opacity', 'color', 'font-family', 'font-size', 'font-weight', 'font-style',
  'text-anchor', 'dominant-baseline', 'alignment-baseline', 'letter-spacing', 'word-spacing',
  'role', 'aria-label', 'aria-labelledby', 'aria-describedby', 'aria-hidden', 'focusable',
  'marker-start', 'marker-mid', 'marker-end', 'markerwidth', 'markerheight', 'markerunits',
  'refx', 'refy', 'orient', 'clip-path', 'clippathunits', 'display', 'visibility',
  'vector-effect', 'shape-rendering', 'text-rendering', 'href', 'xlink:href', 'xml:space', 'lang',
]);

const LOCAL_REF_RE = /^#[A-Za-z_][\w.:-]*$/;

function hasExternalUrl(value: string): boolean {
  for (const m of value.matchAll(/url\(\s*(['"]?)([^)'"]*)\1\s*\)/gi)) {
    if (!LOCAL_REF_RE.test(m[2].trim())) return true;
  }
  return /url\(\s*['"]?\s*$/i.test(value);
}

function sanitizeDeclarations(css: string, issues: DiagramSvgIssue[], where: string): string {
  const kept: string[] = [];
  for (const raw of css.split(';')) {
    const colon = raw.indexOf(':');
    if (colon === -1) continue;
    const prop = raw.slice(0, colon).trim().toLowerCase();
    const value = raw.slice(colon + 1).trim();
    if (!prop || !value) continue;
    if (/expression\s*\(|javascript:|vbscript:/i.test(value) || prop === 'behavior' || prop === '-moz-binding') {
      issues.push({ kind: 'script', detail: `${where} ${prop}` });
      continue;
    }
    if (hasExternalUrl(value)) {
      issues.push({ kind: 'external-ref', detail: `${where} ${prop}: ${value}` });
      continue;
    }
    if (COLOR_PROPS.has(prop) && !isDiagramPaletteColor(value.replace(/\s*!important\s*$/i, ''))) {
      issues.push({ kind: 'off-palette', detail: `${where} ${prop}: ${value}` });
      continue;
    }
    kept.push(`${prop}:${value}`);
  }
  return kept.join(';');
}

function sanitizeStylesheet(css: string, issues: DiagramSvgIssue[]): string | null {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  if (text.includes('@')) {
    if (/@import/i.test(text) || hasExternalUrl(text)) {
      issues.push({ kind: 'external-ref', detail: '<style> @import or external url()' });
    } else {
      issues.push({ kind: 'disallowed-element', detail: '<style> at-rule' });
    }
    return null;
  }
  const rules: string[] = [];
  for (const chunk of text.split('}')) {
    const brace = chunk.indexOf('{');
    if (brace === -1) continue;
    const selector = chunk.slice(0, brace).trim().replace(/\s+/g, ' ');
    if (!selector) continue;
    const decls = sanitizeDeclarations(chunk.slice(brace + 1), issues, `<style> ${selector}`);
    if (decls) rules.push(`${selector}{${decls}}`);
  }
  return rules.join('');
}

function sanitizeElement(el: SvgElement, issues: DiagramSvgIssue[], isRoot: boolean): SvgNode[] {
  const rawName = el.name;
  if (rawName.includes(':')) return []; // editor namespaces (inkscape:, sodipodi:, rdf:, …)
  const name = rawName.toLowerCase();

  if (name === 'script') {
    issues.push({ kind: 'script', detail: '<script>' });
    return [];
  }
  if (name === 'foreignobject') {
    issues.push({ kind: 'foreign-object', detail: '<foreignObject>' });
    return [];
  }
  if (SMIL_ELEMENTS.has(name)) {
    issues.push({ kind: 'smil', detail: `<${rawName}>` });
    return [];
  }
  if (name === 'image' || name === 'feimage') {
    issues.push({ kind: 'raster-image', detail: `<${rawName}>` });
    return [];
  }
  if (SILENT_DROP_ELEMENTS.has(name)) return [];

  const sanitizeChildren = () =>
    el.children.flatMap((child) =>
      child.type === 'text' ? [child] : sanitizeElement(child, issues, false)
    );

  if (name === 'a') {
    // Links are unwrapped: diagrams are static, so only the drawn children survive.
    const href = (getAttr(el, 'href') ?? getAttr(el, 'xlink:href') ?? '').trim();
    if (href && !LOCAL_REF_RE.test(href)) {
      issues.push({
        kind: /^(javascript|vbscript):/i.test(href.replace(/\s+/g, '')) ? 'script' : 'external-ref',
        detail: `<a href="${href}">`,
      });
    }
    return sanitizeChildren();
  }
  if (!ALLOWED_ELEMENTS.has(name)) {
    issues.push({ kind: 'disallowed-element', detail: `<${rawName}>` });
    return [];
  }

  if (name === 'style') {
    const css = el.children.map((c) => (c.type === 'text' ? c.value : '')).join('');
    const cleaned = sanitizeStylesheet(css, issues);
    if (!cleaned) return [];
    return [{ type: 'el', name: rawName, attrs: [], children: [{ type: 'text', value: cleaned }] }];
  }

  const attrs: Array<[string, string]> = [];
  for (const [rawAttr, value] of el.attrs) {
    const attr = rawAttr.toLowerCase();
    if (attr.startsWith('on')) {
      issues.push({ kind: 'event-handler', detail: `${rawAttr} on <${rawName}>` });
      continue;
    }
    if (attr === 'xmlns' || attr.startsWith('xmlns:')) continue; // re-declared on the root
    if (!ALLOWED_ATTRS.has(attr)) continue; // presentational/editor noise: dropped
    if (attr === 'href' || attr === 'xlink:href') {
      const ref = value.trim();
      if (!LOCAL_REF_RE.test(ref)) {
        issues.push({
          kind: /^(javascript|vbscript):/i.test(ref.replace(/\s+/g, '')) ? 'script' : 'external-ref',
          detail: `${rawAttr}="${ref}" on <${rawName}>`,
        });
        continue;
      }
    }
    if (attr === 'style') {
      const cleaned = sanitizeDeclarations(value, issues, `<${rawName}> style`);
      if (cleaned) attrs.push([rawAttr, cleaned]);
      continue;
    }
    if (hasExternalUrl(value)) {
      issues.push({ kind: 'external-ref', detail: `${rawAttr}="${value}" on <${rawName}>` });
      continue;
    }
    if (COLOR_PROPS.has(attr) && !isDiagramPaletteColor(value)) {
      issues.push({ kind: 'off-palette', detail: `${rawAttr}="${value}" on <${rawName}>` });
      continue;
    }
    attrs.push([rawAttr, value]);
  }

  const out: SvgElement = { type: 'el', name: rawName, attrs, children: sanitizeChildren() };
  if (isRoot) {
    out.attrs = [['xmlns', SVG_NS], ...out.attrs];
  }
  return [out];
}

function usesXlink(node: SvgNode): boolean {
  if (node.type === 'text') return false;
  return node.attrs.some(([k]) => k === 'xlink:href') || node.children.some(usesXlink);
}

function parseAndSanitize(svgText: string): { root: SvgElement | null; issues: DiagramSvgIssue[] } {
  const { roots, issues } = parseXml(svgText);
  const elements = roots.filter((n): n is SvgElement => n.type === 'el');
  const strayText = roots.some((n) => n.type === 'text' && n.value.trim() !== '');
  if (elements.length !== 1 || strayText) {
    issues.push({ kind: 'parse', detail: elements.length === 0 ? 'no root element' : 'content outside the root element' });
  }
  const rootEl = elements[0];
  if (!rootEl || rootEl.name !== 'svg') {
    if (rootEl) issues.push({ kind: 'parse', detail: `root element is <${rootEl.name}>, not <svg>` });
    return { root: null, issues };
  }
  const [root] = sanitizeElement(rootEl, issues, true) as SvgElement[];
  if (usesXlink(root)) root.attrs.splice(1, 0, ['xmlns:xlink', XLINK_NS]);
  return { root, issues };
}

/**
 * Parses an SVG document and re-serializes only safe static vector content
 * (E05 §5.6.4). Any stripped content is reported as an issue (Export Block).
 */
export function sanitizeDiagramSvg(svgText: string): DiagramSvgSanitizeResult {
  const { root, issues } = parseAndSanitize(svgText);
  return { ok: issues.length === 0, svg: root ? serialize(root) : '', issues };
}

// ---------------------------------------------------------------------------
// Data URIs
// ---------------------------------------------------------------------------

const SVG_DATA_URI_RE = /^data:image\/svg\+xml((?:;[^,;]+)*?)(;base64)?,/i;

export function isSvgDataUri(src: string): boolean {
  return SVG_DATA_URI_RE.test(String(src || '').trim());
}

export function decodeSvgDataUri(src: string): string | null {
  const s = String(src || '').trim();
  const m = SVG_DATA_URI_RE.exec(s);
  if (!m) return null;
  const payload = s.slice(m[0].length);
  try {
    if (m[2]) {
      const clean = payload.replace(/\s+/g, '');
      if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) return null;
      const bin = atob(clean);
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    }
    return decodeURIComponent(payload);
  } catch {
    return null;
  }
}

export function encodeSvgDataUri(svg: string): string {
  const bytes = new TextEncoder().encode(svg);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return `data:image/svg+xml;base64,${btoa(bin)}`;
}

// Small cache: preflight and preview re-run on every keystroke with the same
// (often large) data URIs.
const AUDIT_CACHE = new Map<string, DiagramSvgSanitizeResult>();
const AUDIT_CACHE_LIMIT = 32;

/** Audits an embedded SVG figure `data:` URI. Returns null for any other source. */
export function auditSvgFigureSrc(src: string): DiagramSvgSanitizeResult | null {
  if (!isSvgDataUri(src)) return null;
  const cached = AUDIT_CACHE.get(src);
  if (cached) return cached;
  const decoded = decodeSvgDataUri(src);
  const result: DiagramSvgSanitizeResult =
    decoded === null
      ? { ok: false, svg: '', issues: [{ kind: 'parse', detail: 'undecodable SVG data URI' }] }
      : sanitizeDiagramSvg(decoded);
  if (AUDIT_CACHE.size >= AUDIT_CACHE_LIMIT) {
    AUDIT_CACHE.delete(AUDIT_CACHE.keys().next().value as string);
  }
  AUDIT_CACHE.set(src, result);
  return result;
}

/**
 * Source to render for a figure in preview and print: embedded SVGs are
 * rendered only in their stripped form; null when nothing safe remains.
 */
export function getRenderableFigureSrc(src: string): string | null {
  const audit = auditSvgFigureSrc(src);
  if (!audit) return src;
  if (!audit.svg) return null;
  return audit.ok ? src : encodeSvgDataUri(audit.svg);
}

/** Quick-fix: replaces every embedded SVG data URI on a Markdown line with its sanitized form. */
export function sanitizeSvgFiguresInLine(line: string): string {
  return String(line ?? '').replace(/(!\[[^\]]*\]\()([^)\s]+)/g, (whole, head: string, src: string) => {
    const audit = auditSvgFigureSrc(src);
    if (!audit || audit.ok || !audit.svg) return whole;
    return `${head}${encodeSvgDataUri(audit.svg)}`;
  });
}

// ---------------------------------------------------------------------------
// Styling preset (B05 §5.2.1, E05 §5.6.4)
// ---------------------------------------------------------------------------

const NODE_ELEMENTS = new Set(['rect', 'circle', 'ellipse', 'polygon']);
const CONNECTOR_ELEMENTS = new Set(['line', 'polyline']);
const DEFINITION_CONTAINERS = new Set(['defs', 'marker', 'clippath', 'symbol']);

function num(value: string | undefined, fallback = 0): number {
  const n = parseFloat(String(value ?? ''));
  return Number.isFinite(n) ? n : fallback;
}

function stripStyleProps(el: SvgElement, props: string[]): void {
  const style = getAttr(el, 'style');
  if (style === undefined) return;
  const kept = style
    .split(';')
    .filter((decl) => {
      const prop = decl.split(':')[0]?.trim().toLowerCase();
      return prop && !props.includes(prop);
    })
    .join(';');
  if (kept) setAttr(el, 'style', kept);
  else removeAttr(el, 'style');
}

function effectiveFill(el: SvgElement): string {
  const styleFill = /(?:^|;)\s*fill\s*:\s*([^;]+)/i.exec(getAttr(el, 'style') || '')?.[1];
  return (styleFill ?? getAttr(el, 'fill') ?? '').trim();
}

function isDeepNavy(color: string): boolean {
  const c = color.trim().toUpperCase();
  return c === '#092B55' || c.replace(/\s+/g, '') === 'RGB(9,43,85)';
}

function fontSizePx(value: string | undefined): number | null {
  const m = /^\s*([\d.]+)\s*(px|pt)?\s*$/i.exec(String(value ?? ''));
  if (!m) return null;
  const n = parseFloat(m[1]);
  return m[2]?.toLowerCase() === 'pt' ? (n * 96) / 72 : n;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function isBackgroundRect(el: SvgElement, root: SvgElement): boolean {
  if (el.name.toLowerCase() !== 'rect') return false;
  if (num(getAttr(el, 'x')) !== 0 || num(getAttr(el, 'y')) !== 0) return false;
  const w = getAttr(el, 'width') || '';
  const h = getAttr(el, 'height') || '';
  if (w === '100%' && h === '100%') return true;
  const vb = (getAttr(root, 'viewBox') || '').trim().split(/[\s,]+/).map(Number);
  const rootW = vb.length === 4 ? vb[2] : num(getAttr(root, 'width'), NaN);
  const rootH = vb.length === 4 ? vb[3] : num(getAttr(root, 'height'), NaN);
  return num(w, NaN) === rootW && num(h, NaN) === rootH;
}

function nodeBox(el: SvgElement): Box | null {
  const name = el.name.toLowerCase();
  if (name === 'rect') {
    return { x: num(getAttr(el, 'x')), y: num(getAttr(el, 'y')), w: num(getAttr(el, 'width')), h: num(getAttr(el, 'height')) };
  }
  if (name === 'circle' || name === 'ellipse') {
    const rx = num(getAttr(el, name === 'circle' ? 'r' : 'rx'));
    const ry = num(getAttr(el, name === 'circle' ? 'r' : 'ry'));
    return { x: num(getAttr(el, 'cx')) - rx, y: num(getAttr(el, 'cy')) - ry, w: rx * 2, h: ry * 2 };
  }
  return null;
}

function arrowMarker(): SvgElement {
  return {
    type: 'el',
    name: 'marker',
    attrs: [
      ['id', DIAGRAM_PRESET.arrowMarkerId],
      ['viewBox', '0 0 8 8'],
      ['refX', '8'],
      ['refY', '4'],
      ['markerWidth', '8'],
      ['markerHeight', '8'],
      ['markerUnits', 'userSpaceOnUse'],
      ['orient', 'auto-start-reverse'],
    ],
    children: [{ type: 'el', name: 'path', attrs: [['d', 'M0,0 L8,4 L0,8 Z'], ['fill', DIAGRAM_PRESET.connectorStroke]], children: [] }],
  };
}

function hasElementWithId(node: SvgNode, id: string): boolean {
  if (node.type === 'text') return false;
  return getAttr(node, 'id') === id || node.children.some((c) => hasElementWithId(c, id));
}

/**
 * Applies the optional normative diagram styling preset. The input is always
 * sanitized first, so the output is safe even for untrusted SVG text.
 * `changed` is false when the sanitized input already matched the preset.
 */
export function applyDiagramPreset(svgText: string): { svg: string; changed: boolean; issues: DiagramSvgIssue[] } {
  const { root, issues } = parseAndSanitize(svgText);
  if (!root) return { svg: '', changed: false, issues };
  const before = serialize(root);
  const P = DIAGRAM_PRESET;

  let emphasized: Box | null | undefined;
  const emphasisBoxes: Box[] = [];
  let needsArrow = false;

  // Stylesheet rules would override presentation attributes: drop preset-owned props.
  const presetProps = ['fill', 'stroke', 'stroke-width', 'font-size', 'font-family', 'marker-end'];
  const walkStyles = (node: SvgNode) => {
    if (node.type === 'text') return;
    if (node.name.toLowerCase() === 'style') {
      const css = node.children.map((c) => (c.type === 'text' ? c.value : '')).join('');
      const rules = css
        .split('}')
        .map((chunk) => {
          const brace = chunk.indexOf('{');
          if (brace === -1) return '';
          const decls = chunk
            .slice(brace + 1)
            .split(';')
            .filter((d) => !presetProps.includes(d.split(':')[0]?.trim().toLowerCase()))
            .join(';');
          return decls ? `${chunk.slice(0, brace)}{${decls}}` : '';
        })
        .join('');
      node.children = rules ? [{ type: 'text', value: rules }] : [];
      return;
    }
    node.children.forEach(walkStyles);
  };
  walkStyles(root);
  root.children = root.children.filter((c) => c.type === 'text' || c.name.toLowerCase() !== 'style' || c.children.length > 0);

  const styleShapes = (node: SvgNode, inDefs: boolean, inMarker: boolean) => {
    if (node.type === 'text') return;
    const name = node.name.toLowerCase();
    const childInDefs = inDefs || DEFINITION_CONTAINERS.has(name);
    const childInMarker = inMarker || name === 'marker';

    if (inMarker && (name === 'path' || name === 'polygon')) {
      // Solid arrowheads in Deep Navy.
      stripStyleProps(node, ['fill', 'stroke']);
      setAttr(node, 'fill', P.connectorStroke);
      if (getAttr(node, 'stroke') !== undefined && getAttr(node, 'stroke') !== 'none') {
        setAttr(node, 'stroke', P.connectorStroke);
      }
    } else if (!inDefs) {
      const isClosedPath = name === 'path' && /z\s*$/i.test(getAttr(node, 'd') || '');
      if ((NODE_ELEMENTS.has(name) || isClosedPath) && !isBackgroundRect(node, root)) {
        const wantsEmphasis = isDeepNavy(effectiveFill(node)) && emphasized === undefined;
        stripStyleProps(node, ['fill', 'stroke', 'stroke-width']);
        if (wantsEmphasis) {
          emphasized = nodeBox(node);
          if (emphasized) emphasisBoxes.push(emphasized);
        }
        setAttr(node, 'fill', wantsEmphasis ? P.emphasisFill : P.nodeFill);
        setAttr(node, 'stroke', wantsEmphasis ? P.emphasisFill : P.nodeStroke);
        setAttr(node, 'stroke-width', P.nodeStrokeWidth);
        if (name === 'rect') {
          setAttr(node, 'rx', P.nodeRadius);
          setAttr(node, 'ry', P.nodeRadius);
        }
      } else if (CONNECTOR_ELEMENTS.has(name) || (name === 'path' && !isClosedPath)) {
        stripStyleProps(node, ['stroke', 'stroke-width', 'fill', 'marker-end']);
        setAttr(node, 'stroke', P.connectorStroke);
        setAttr(node, 'stroke-width', P.connectorStrokeWidth);
        setAttr(node, 'fill', 'none');
        const marker = getAttr(node, 'marker-end');
        if (!marker || marker === 'none') {
          setAttr(node, 'marker-end', `url(#${P.arrowMarkerId})`);
          needsArrow = true;
        }
      }
    }
    node.children.forEach((c) => styleShapes(c, childInDefs, childInMarker));
  };
  styleShapes(root, false, false);

  const styleLabels = (node: SvgNode, inDefs: boolean) => {
    if (node.type === 'text') return;
    const name = node.name.toLowerCase();
    const childInDefs = inDefs || DEFINITION_CONTAINERS.has(name);
    if (name === 'text' && !inDefs) {
      stripStyleProps(node, ['fill', 'font-size', 'font-family']);
      const px = fontSizePx(getAttr(node, 'font-size'));
      if (px === null || px < P.labelMinFontPx - 0.01) setAttr(node, 'font-size', String(P.labelMinFontPx));
      const x = num(getAttr(node, 'x'));
      const y = num(getAttr(node, 'y'));
      const inEmphasis = emphasisBoxes.some((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
      const fill = inEmphasis ? P.emphasisText : P.labelFill;
      setAttr(node, 'fill', fill);
      setAttr(node, 'font-family', P.labelFontFamily);
      const recolorSpans = (n: SvgNode) => {
        if (n.type === 'text') return;
        if (n.name.toLowerCase() === 'tspan') {
          stripStyleProps(n, ['fill', 'font-size', 'font-family']);
          if (getAttr(n, 'fill') !== undefined) setAttr(n, 'fill', fill);
          const spanPx = fontSizePx(getAttr(n, 'font-size'));
          if (getAttr(n, 'font-size') !== undefined && (spanPx === null || spanPx < P.labelMinFontPx - 0.01)) {
            setAttr(n, 'font-size', String(P.labelMinFontPx));
          }
          removeAttr(n, 'font-family');
        }
        n.children.forEach(recolorSpans);
      };
      node.children.forEach(recolorSpans);
      return;
    }
    node.children.forEach((c) => styleLabels(c, childInDefs));
  };
  styleLabels(root, false);

  if (needsArrow && !hasElementWithId(root, P.arrowMarkerId)) {
    root.children.unshift({ type: 'el', name: 'defs', attrs: [], children: [arrowMarker()] });
  }

  const svg = serialize(root);
  return { svg, changed: svg !== before, issues };
}
