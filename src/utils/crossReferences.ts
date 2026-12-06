import type { DocumentSection } from '../types/pageworks';
import { parseFigureLine } from './figures';
import {
  ExpandedA4Page,
  expandSectionsToA4Pages,
  parseMarkdownTableLines,
  parseTableCaptionLine,
} from './markdownTable';

export type CrossReferenceKind = 'section' | 'table' | 'figure';

export interface CrossReferenceTarget {
  id: string;
  kind: CrossReferenceKind;
  /** Normative display label, e.g. "Section 2.1", "Table 3", "Figure 2", "Table A1" */
  label: string;
  /** Compact number label, e.g. "2.1", "3", "2", "A1" */
  numberLabel: string;
  /** Clean title or caption without {#id} / {landscape} markers */
  title: string;
  sectionId: string;
  pageNum: number;
  lineIdx?: number;
}

export interface AnchorConflict {
  id: string;
  sectionId: string;
  lineIdx: number;
}

export interface MissingCrossRef {
  targetId: string;
  sectionId: string;
  lineIdx: number;
}

export interface SliceRenderCounters {
  figureStartIndex: number;
  tableStartIndex: number;
  h2Start: number;
  h3Start: number;
  appendixLetter: string | null;
}

export interface CrossReferenceIndex {
  anchors: Map<string, CrossReferenceTarget>;
  duplicates: AnchorConflict[];
  reserved: AnchorConflict[];
  missingRefs: MissingCrossRef[];
  /** Keyed by ExpandedA4Page.pageKey so A4PreviewPane and ExportDialog stay in sync */
  sliceCounters: Map<string, SliceRenderCounters>;
}

export interface ResolvedCrossRef {
  resolved: boolean;
  text: string;
  target?: CrossReferenceTarget;
}

/**
 * Exact DOM identifiers owned by the Standards Pageworks UI shell (`D04 §5.3.1`, `E05 §5.7.2`).
 * Author-defined `{#id}` anchors colliding with these trigger an Export Block.
 */
const RESERVED_DOM_IDS: ReadonlySet<string> = new Set([
  'root',
  'print-export-root',
  'writing-surface',
  'outline-resizer',
  'pages-resizer',
  'section-title-input',
  'section-group-label',
  'section-checks-strip',
  'section-checks-list',
  'section-word-count',
  'status-word-count',
  'checks-dot',
  'checks-summary-text',
  'editor-options-popover',
  'distribution-panel',
  'contents-panel',
  'revisions-panel',
  'backpage-panel',
  'digital-pdf-card',
  'digital-pdf-desc',
  'toc-depth-label',
  'dist-include-pdf',
  'rev-include-pdf',
  'back-include-pdf',
  'back-notice',
  'back-include-colophon',
]);

const RESERVED_DOM_ID_PREFIXES: readonly string[] = [
  'pw-',
  'cov-',
  'btn-',
  'export-',
  'input-',
  'topbar-',
  'toggle-',
  'preview-anchor-',
];

const ANCHOR_ID_RE = /\{#([A-Za-z0-9_-]+)\}/;
const ANCHOR_ID_GLOBAL_RE = /\{#([A-Za-z0-9_-]+)\}/g;
const FIGURE_CAPTION_RE = /^Figure:\s*(.+)$/i;
const SOURCE_OR_NOTE_RE = /^(?:Source|Note)\s*:/i;
const XREF_RE = /\[([^\]]*)\]\(#([A-Za-z0-9_-]+)(?:\s+"([^"]*)")?\)/g;

/**
 * Returns true if `id` collides with an HTML Authoring Master interface DOM identifier
 * (`E05 §5.7.2`, `D04 §5.3.1`).
 */
export function isReservedDomId(id: string): boolean {
  const normalized = String(id || '').trim().toLowerCase();
  if (!normalized) return false;
  if (RESERVED_DOM_IDS.has(normalized)) return true;
  return RESERVED_DOM_ID_PREFIXES.some((prefix) => normalized.startsWith(prefix));
}

/**
 * Extracts an appendix letter (`A`–`Z`) from an appendix section label or id (`E05 §5.8.3`).
 */
export function getAppendixLetter(sec: Pick<DocumentSection, 'id' | 'label'>): string | null {
  const labelMatch = /^Appendix\s+([A-Z])\b/i.exec((sec.label || '').trim());
  if (labelMatch) return labelMatch[1].toUpperCase();
  const idMatch = /^app([A-Z])(?:$|[^a-z])/i.exec((sec.id || '').trim());
  if (idMatch) return idMatch[1].toUpperCase();
  return null;
}

/**
 * Strips any `{#id}` anchor from a heading string and returns clean title + optional ID.
 */
export function extractHeadingAnchor(rawHeading: string): { title: string; id: string | null } {
  const idMatch = ANCHOR_ID_RE.exec(rawHeading);
  const id = idMatch ? idMatch[1] : null;
  const title = rawHeading
    .replace(ANCHOR_ID_GLOBAL_RE, '')
    .replace(/\s+/g, ' ')
    .trim();
  return { title, id };
}

/**
 * Parses a `Figure: Caption {#id}` line into clean caption text and optional anchor ID.
 */
export function parseFigureCaptionLine(
  line: string
): { caption: string; id: string | null } | null {
  const trimmed = String(line || '').trim();
  const match = FIGURE_CAPTION_RE.exec(trimmed);
  if (!match) return null;
  const rawBody = match[1];
  const idMatch = ANCHOR_ID_RE.exec(rawBody);
  const id = idMatch ? idMatch[1] : null;
  const caption = rawBody
    .replace(ANCHOR_ID_GLOBAL_RE, '')
    .replace(/\s+/g, ' ')
    .trim();
  return { caption, id };
}

/**
 * Extracts a trailing `{#id}` anchor from a line (e.g. `![alt](src) {#fig-arch}`).
 */
export function extractTrailingAnchorId(line: string): string | null {
  const match = /\{#([A-Za-z0-9_-]+)\}\s*$/.exec(String(line || '').trim());
  return match ? match[1] : null;
}

/**
 * Builds the live cross-reference index across all sections and expanded A4 pages:
 * - Auto-numbers headings (`1.1`, `1.1.1`, `A.1`, `A.1.1`), tables (`Table 1`, `Table A1`),
 *   and figures (`Figure 1`, `Figure A1`) per `E05 §5.2.3`, `§5.4.1`, `§5.6.1`, `§5.8.3`.
 * - Tracks exact page numbers (including dedicated `{landscape}` table pages).
 * - Detects duplicate `{#id}` anchors, reserved DOM IDs (`D04 §5.3.1`), and broken `[](#id)` targets.
 * - Ignores `{#id}` and `[](#id)` inside fenced code blocks.
 */
export function buildCrossReferenceIndex(params: {
  sections: DocumentSection[];
  expandedPages?: ExpandedA4Page[];
}): CrossReferenceIndex {
  const { sections } = params;
  const expandedPages = params.expandedPages ?? expandSectionsToA4Pages(sections);

  const anchors = new Map<string, CrossReferenceTarget>();
  const duplicates: AnchorConflict[] = [];
  const reserved: AnchorConflict[] = [];
  const missingRefs: MissingCrossRef[] = [];
  const sliceCounters = new Map<string, SliceRenderCounters>();

  // Register built-in structured anchors (`rev`, `tbl-history`)
  const historyPage = expandedPages.find((p) => p.sec.id === 'history' || p.sec.type === 'revisions');
  const historyPageNum = historyPage?.pageNum ?? Math.max(1, expandedPages.length);
  const historySectionId = historyPage?.sec.id ?? 'history';
  anchors.set('rev', {
    id: 'rev',
    kind: 'section',
    label: 'Revision History',
    numberLabel: '',
    title: 'Revision History',
    sectionId: historySectionId,
    pageNum: historyPageNum,
  });
  anchors.set('tbl-history', {
    id: 'tbl-history',
    kind: 'table',
    label: 'Revision History',
    numberLabel: '',
    title: 'Revision History',
    sectionId: historySectionId,
    pageNum: historyPageNum,
  });

  const registerAnchor = (target: CrossReferenceTarget, lineIdx: number) => {
    if (isReservedDomId(target.id)) {
      reserved.push({ id: target.id, sectionId: target.sectionId, lineIdx });
      return;
    }
    if (anchors.has(target.id)) {
      duplicates.push({ id: target.id, sectionId: target.sectionId, lineIdx });
      return;
    }
    anchors.set(target.id, { ...target, lineIdx });
  };

  let bodyTableCounter = 0;
  let bodyFigureCounter = 0;

  // Pass 1: Collect all anchors and compute live numbering + per-slice render offsets
  for (const sec of sections) {
    if (sec.type !== 'prose') continue;

    const appendixLetter = getAppendixLetter(sec);
    const chapterPrefix = appendixLetter || (sec.num ? sec.num.trim() : null);
    let secTableCounter = appendixLetter ? 0 : bodyTableCounter;
    let secFigureCounter = appendixLetter ? 0 : bodyFigureCounter;
    let h2Counter = 0;
    let h3Counter = 0;

    const secSlices = expandedPages.filter((p) => p.sec.id === sec.id);
    let sliceCursor = 0;

    const snapshotProseSlice = (cursor: number) => {
      const page = secSlices[cursor];
      if (!page || page.slice.kind !== 'prose') return;
      sliceCounters.set(page.pageKey, {
        figureStartIndex: secFigureCounter,
        tableStartIndex: secTableCounter,
        h2Start: h2Counter,
        h3Start: h3Counter,
        appendixLetter,
      });
    };

    const currentPageNum = (): number => {
      const page = secSlices[sliceCursor] ?? secSlices[secSlices.length - 1];
      return page ? page.pageNum : 1;
    };

    snapshotProseSlice(sliceCursor);

    const lines = String(sec.body || '').replace(/\r\n/g, '\n').split('\n');
    let inFence = false;
    let i = 0;

    while (i < lines.length) {
      // Flowed pages: step onto the next prose page once its first line is reached.
      while (true) {
        const next = secSlices[sliceCursor + 1]?.slice;
        if (!next || next.kind !== 'prose' || next.startLine > i) break;
        sliceCursor += 1;
        snapshotProseSlice(sliceCursor);
      }

      const trimmed = lines[i].trim();

      if (/^```/.test(trimmed)) {
        inFence = !inFence;
        i += 1;
        continue;
      }
      if (inFence) {
        i += 1;
        continue;
      }

      // 1) Headings (# to ####)
      const headingMatch = /^(#{1,4})\s+(.+)$/.exec(trimmed);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const { title, id } = extractHeadingAnchor(headingMatch[2]);
        let numberLabel = '';
        let displayLabel = title || sec.label;

        if (level === 2 && chapterPrefix) {
          h2Counter += 1;
          h3Counter = 0;
          numberLabel = `${chapterPrefix}.${h2Counter}`;
          displayLabel = `Section ${numberLabel}`;
        } else if (level === 3 && chapterPrefix) {
          if (h2Counter === 0) h2Counter = 1;
          h3Counter += 1;
          numberLabel = `${chapterPrefix}.${h2Counter}.${h3Counter}`;
          displayLabel = `Section ${numberLabel}`;
        } else if (level === 1 && chapterPrefix) {
          numberLabel = chapterPrefix;
          displayLabel = appendixLetter ? `Appendix ${appendixLetter}` : `Section ${chapterPrefix}`;
        }

        if (id) {
          registerAnchor(
            {
              id,
              kind: 'section',
              label: displayLabel,
              numberLabel,
              title: title || sec.label,
              sectionId: sec.id,
              pageNum: currentPageNum(),
            },
            i
          );
        }
        i += 1;
        continue;
      }

      // 2) Tables (with caption or uncaptioned)
      const cap = parseTableCaptionLine(trimmed);
      if (cap) {
        let look = i + 1;
        while (look < lines.length && !lines[look].trim()) look += 1;
        const rawTableLines: string[] = [];
        while (look < lines.length && /^\|.+\|/.test(lines[look].trim())) {
          rawTableLines.push(lines[look]);
          look += 1;
        }
        const parsedTable = parseMarkdownTableLines(rawTableLines);
        if (parsedTable) {
          secTableCounter += 1;
          if (!appendixLetter) bodyTableCounter = secTableCounter;
          const numLabel = appendixLetter ? `${appendixLetter}${secTableCounter}` : `${secTableCounter}`;

          let afterTable = look;
          while (afterTable < lines.length && !lines[afterTable].trim()) afterTable += 1;
          if (afterTable < lines.length && SOURCE_OR_NOTE_RE.test(lines[afterTable].trim())) {
            afterTable += 1;
          } else {
            afterTable = look;
          }

          let tablePageNum = currentPageNum();
          if (cap.isLandscape) {
            // Advance to the dedicated landscape-table slice if currently on prose
            if (secSlices[sliceCursor]?.slice.kind !== 'landscape-table') {
              const nextLandscapeIdx = secSlices.findIndex(
                (p, idx) => idx >= sliceCursor && p.slice.kind === 'landscape-table'
              );
              if (nextLandscapeIdx !== -1) {
                sliceCursor = nextLandscapeIdx;
              }
            }
            tablePageNum = currentPageNum();
          }

          if (cap.id) {
            registerAnchor(
              {
                id: cap.id,
                kind: 'table',
                label: `Table ${numLabel}`,
                numberLabel: numLabel,
                title: cap.caption || `Table ${numLabel}`,
                sectionId: sec.id,
                pageNum: tablePageNum,
              },
              i
            );
          }

          if (cap.isLandscape) {
            sliceCursor += 1;
            snapshotProseSlice(sliceCursor);
          }

          i = afterTable;
          continue;
        }
      }

      if (/^\|.+\|/.test(trimmed)) {
        secTableCounter += 1;
        if (!appendixLetter) bodyTableCounter = secTableCounter;
        while (i < lines.length && /^\|.+\|/.test(lines[i].trim())) {
          i += 1;
        }
        continue;
      }

      // 3) Figures (single or side-by-side)
      const figBlock = parseFigureLine(trimmed);
      if (figBlock) {
        secFigureCounter += 1;
        if (!appendixLetter) bodyFigureCounter = secFigureCounter;
        const numLabel = appendixLetter ? `${appendixLetter}${secFigureCounter}` : `${secFigureCounter}`;

        const nextLine = lines[i + 1] || '';
        const figCap = parseFigureCaptionLine(nextLine);
        const imageLineId = extractTrailingAnchorId(trimmed);
        const captionLineId = figCap?.id ?? null;

        // If both image line and Figure: caption define an ID, register both so duplicates are caught
        const resolvedTitle =
          figCap?.caption ||
          figBlock.items[0]?.title ||
          (figBlock.items.length === 2
            ? `${figBlock.items[0]?.alt || 'Left'} and ${figBlock.items[1]?.alt || 'Right'}`
            : figBlock.items[0]?.alt || `Figure ${numLabel}`);

        if (imageLineId) {
          registerAnchor(
            {
              id: imageLineId,
              kind: 'figure',
              label: `Figure ${numLabel}`,
              numberLabel: numLabel,
              title: resolvedTitle,
              sectionId: sec.id,
              pageNum: currentPageNum(),
            },
            i
          );
        }
        if (captionLineId) {
          registerAnchor(
            {
              id: captionLineId,
              kind: 'figure',
              label: `Figure ${numLabel}`,
              numberLabel: numLabel,
              title: resolvedTitle,
              sectionId: sec.id,
              pageNum: currentPageNum(),
            },
            i + 1
          );
        }

        i += figCap ? 2 : 1;
        continue;
      }

      // 4) Any standalone {#id} anchor on prose / requirement clause lines
      ANCHOR_ID_GLOBAL_RE.lastIndex = 0;
      let m: RegExpExecArray | null;
      while ((m = ANCHOR_ID_GLOBAL_RE.exec(lines[i])) !== null) {
        const id = m[1];
        const fallbackNum =
          chapterPrefix && h2Counter > 0
            ? h3Counter > 0
              ? `${chapterPrefix}.${h2Counter}.${h3Counter}`
              : `${chapterPrefix}.${h2Counter}`
            : chapterPrefix || '';
        const fallbackLabel = fallbackNum
          ? appendixLetter && !fallbackNum.includes('.')
            ? `Appendix ${fallbackNum}`
            : `Section ${fallbackNum}`
          : sec.label;

        registerAnchor(
          {
            id,
            kind: 'section',
            label: fallbackLabel,
            numberLabel: fallbackNum,
            title: sec.label,
            sectionId: sec.id,
            pageNum: currentPageNum(),
          },
          i
        );
      }

      i += 1;
    }
  }

  // Pass 2: Validate all cross-references across prose sections (skipping fenced code blocks)
  for (const sec of sections) {
    if (sec.type !== 'prose') continue;
    const lines = String(sec.body || '').replace(/\r\n/g, '\n').split('\n');
    let inFence = false;

    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (/^```/.test(trimmed)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;

      XREF_RE.lastIndex = 0;
      let match: RegExpExecArray | null;
      while ((match = XREF_RE.exec(lines[i])) !== null) {
        const targetId = match[2];
        if (!anchors.has(targetId)) {
          missingRefs.push({
            targetId,
            sectionId: sec.id,
            lineIdx: i,
          });
        }
      }
    }
  }

  return {
    anchors,
    duplicates,
    reserved,
    missingRefs,
    sliceCounters,
  };
}

/**
 * Resolves an inline cross-reference token against the document's `CrossReferenceIndex`.
 * - `[](#id)` → `Section 2.1`, `Table 3`, `Figure 2`, etc.
 * - `[](#id "page")` → bare target page numeral (e.g. `4`)
 * - `[Custom](#id)` → `Custom`
 * - `[Custom](#id "page")` → `Custom (p. 4)`
 * - Missing target → `{ resolved: false, text: '[?#id]' }`
 */
export function resolveCrossReference(
  tok: { label: string; rawLabel?: string; targetId: string; isPageRef?: boolean },
  index?: CrossReferenceIndex
): ResolvedCrossRef {
  if (!index) {
    return { resolved: true, text: tok.label };
  }
  const target = index.anchors.get(tok.targetId);
  if (!target) {
    return { resolved: false, text: `[?#${tok.targetId}]` };
  }
  const customLabel = (tok.rawLabel ?? '').trim();
  if (tok.isPageRef) {
    return {
      resolved: true,
      text: customLabel ? `${customLabel} (p. ${target.pageNum})` : String(target.pageNum),
      target,
    };
  }
  return {
    resolved: true,
    text: customLabel || target.label,
    target,
  };
}
