export type InlineMarkdownToken =
  | { kind: 'text'; text: string }
  | { kind: 'strong'; text: string }
  | { kind: 'em'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'xref'; label: string; rawLabel: string; targetId: string; isPageRef: boolean }
  | { kind: 'footnote'; id: string };

export interface ParsedImageLine {
  alt: string;
  src: string;
  isAllowedLocal: boolean;
}

export interface ParsedSlideComparisonTable {
  headers: string[];
  rows: string[][];
}

const INLINE_TOKEN_RE =
  /`([^`\n]+)`|\*\*([^*]+)\*\*|\*([^*\n]+)\*|\[([^\]]*)\]\(#([A-Za-z0-9_-]+)(?:\s+"([^"]*)")?\)|\[\^([^\]\s]+)\]/g;

/**
 * Tokenizes inline Markdown syntax (code, bold, italic, internal cross-references, footnotes)
 * while stripping normative element ID anchors ({#id}).
 */
export function tokenizeInlineMarkdown(text: string): InlineMarkdownToken[] {
  const cleaned = String(text || '').replace(/\{#[A-Za-z0-9_-]+\}/g, '');
  const tokens: InlineMarkdownToken[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  INLINE_TOKEN_RE.lastIndex = 0;
  while ((match = INLINE_TOKEN_RE.exec(cleaned)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ kind: 'text', text: cleaned.slice(lastIndex, match.index) });
    }
    if (match[1] !== undefined) {
      tokens.push({ kind: 'code', text: match[1] });
    } else if (match[2] !== undefined) {
      tokens.push({ kind: 'strong', text: match[2] });
    } else if (match[3] !== undefined) {
      tokens.push({ kind: 'em', text: match[3] });
    } else if (match[5] !== undefined) {
      const rawLabel = match[4] || '';
      const refHint = (match[6] || '').trim().toLowerCase();
      tokens.push({
        kind: 'xref',
        label: rawLabel ? rawLabel : `[${match[5]}]`,
        rawLabel,
        targetId: match[5],
        isPageRef: refHint === 'page',
      });
    } else if (match[7] !== undefined) {
      tokens.push({ kind: 'footnote', id: match[7] });
    }
    lastIndex = INLINE_TOKEN_RE.lastIndex;
  }

  if (lastIndex < cleaned.length) {
    tokens.push({ kind: 'text', text: cleaned.slice(lastIndex) });
  }
  return tokens;
}

/**
 * Parses a standalone Markdown image line `![alt](src)` and enforces E05 §5.6.2
 * by allowing only local image data URIs or relative paths (disallowing remote HTTP(S) or script URLs).
 */
export function parseStandaloneImageLine(line: string): ParsedImageLine | null {
  const trimmed = String(line || '').trim();
  const match = /^!\[([^\]]*)\]\((.+)\)(?:\s*\{#[A-Za-z0-9_-]+\})?$/.exec(trimmed);
  if (!match) return null;

  const alt = match[1].trim();
  const rawTarget = match[2].trim();
  const src = rawTarget.split(/\s+/)[0] || '';
  if (!src) return null;

  const isDataImage = /^data:image\/(png|jpe?g|svg\+xml|webp|gif);/i.test(src);
  const isForbiddenScheme = /^(https?:|javascript:|vbscript:|file:|data:(?!image\/))/i.test(src);
  const isAllowedLocal = isDataImage || !isForbiddenScheme;

  return { alt, src, isAllowedLocal };
}

const SLIDE_DELIM_CELL_RE = /^:?-{2,}:?$/;

/**
 * Parses pipe-separated lines for a 16:9 Comparison Table slide into normalized
 * headers and multi-column body rows (supporting 2, 3, or more columns).
 */
export function parseSlideComparisonTable(lines: string[]): ParsedSlideComparisonTable | null {
  const splitRows = lines
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const inner = line.slice(
        line.startsWith('|') ? 1 : 0,
        line.endsWith('|') ? -1 : undefined
      );
      return inner.split('|').map((c) => c.trim());
    })
    .filter((cells) => !(cells.length > 0 && cells.every((c) => SLIDE_DELIM_CELL_RE.test(c))));

  if (splitRows.length === 0) return null;

  const colCount = Math.max(...splitRows.map((r) => r.length));
  const normalize = (row: string[]) =>
    Array.from({ length: colCount }, (_, idx) => row[idx] || '—');

  return {
    headers: normalize(splitRows[0]),
    rows: splitRows.slice(1).map(normalize),
  };
}
