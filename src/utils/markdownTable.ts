import type { DocumentSection } from '../types/pageworks';

export type TableColumnAlign = 'left' | 'center' | 'right';

export interface ParsedMarkdownTable {
  headers: string[];
  alignments: TableColumnAlign[];
  rows: string[][];
}

export interface ParsedTableCaption {
  caption: string;
  id: string | null;
  isLandscape: boolean;
}

export interface TableFitResult {
  fits: boolean;
  estimatedWidthMm: number;
  estimatedHeightMm: number;
  maxWidthMm: number;
  maxHeightMm: number | null;
  reason: 'portrait-width' | 'landscape-width' | 'landscape-height' | null;
}

export interface LandscapeTableBlock {
  caption: string;
  id: string | null;
  table: ParsedMarkdownTable;
  sourceLine: string;
  tableNum: number;
}

export type ProsePageSlice =
  | {
      kind: 'prose';
      markdown: string;
      showSectionHeading: boolean;
      tableStartIndex: number;
    }
  | {
      kind: 'landscape-table';
      landscape: LandscapeTableBlock;
    };

export interface ExpandedA4Page {
  pageKey: string;
  sec: DocumentSection;
  pageNum: number;
  slice:
    | { kind: 'default' }
    | ProsePageSlice;
}

export const PORTRAIT_TABLE_MAX_WIDTH_MM = 170;
export const LANDSCAPE_TABLE_MAX_WIDTH_MM = 222;
export const LANDSCAPE_TABLE_MAX_HEIGHT_MM = 170;

const DELIMITER_CELL_RE = /^:?-{2,}:?$/;
const TABLE_CAPTION_RE = /^Table:\s*(.+)$/i;
const LANDSCAPE_FLAG_RE = /\{landscape\}/gi;
const ANCHOR_ID_RE = /\{#([A-Za-z0-9_-]+)\}/;
const SOURCE_OR_NOTE_RE = /^(?:Source|Note)\s*:/i;

function splitPipeRow(line: string): string[] {
  const trimmed = line.trim();
  const inner = trimmed.slice(
    trimmed.startsWith('|') ? 1 : 0,
    trimmed.endsWith('|') ? -1 : undefined
  );
  return inner.split('|').map((c) => c.trim());
}

function isDelimiterRow(cells: string[]): boolean {
  return cells.length > 0 && cells.every((c) => DELIMITER_CELL_RE.test(c));
}

function parseAlignment(cell: string): TableColumnAlign {
  const startsColon = cell.startsWith(':');
  const endsColon = cell.endsWith(':');
  if (startsColon && endsColon) return 'center';
  if (endsColon) return 'right';
  return 'left';
}

function padRow(cells: string[], colCount: number): string[] {
  if (cells.length >= colCount) return cells.slice(0, colCount);
  return [...cells, ...Array.from({ length: colCount - cells.length }, () => '')];
}

function stripInlineSyntax(text: string): string {
  return text
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*([^*]+)\*/g, '$1')
    .replace(/~~([^~]+)~~/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]+\)/g, '$1')
    .trim();
}

/**
 * Parses a `Table: Caption {#id} {landscape}` line into clean caption text,
 * optional anchor ID, and `{landscape}` rotation flag (`E05 §5.4.8`).
 */
export function parseTableCaptionLine(line: string): ParsedTableCaption | null {
  const trimmed = line.trim();
  const match = TABLE_CAPTION_RE.exec(trimmed);
  if (!match) return null;

  const rawBody = match[1];
  const isLandscape = /\{landscape\}/i.test(rawBody);
  const idMatch = ANCHOR_ID_RE.exec(rawBody);
  const id = idMatch ? idMatch[1] : null;
  const caption = rawBody
    .replace(LANDSCAPE_FLAG_RE, '')
    .replace(/\{#[A-Za-z0-9_-]+\}/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return { caption, id, isLandscape };
}

/**
 * Parses pipe-delimited Markdown table lines into structured header cells,
 * column alignments, and normalized multi-column body rows.
 */
export function parseMarkdownTableLines(rawLines: string[]): ParsedMarkdownTable | null {
  const parsedRows = rawLines
    .map((line) => line.trim())
    .filter((line) => /^\|.+\|/.test(line))
    .map(splitPipeRow);

  if (parsedRows.length === 0) return null;

  const delimiterIdx = parsedRows.findIndex(isDelimiterRow);
  let rawHeaders: string[];
  let rawBody: string[][];
  let rawAlignments: TableColumnAlign[];

  if (delimiterIdx >= 1) {
    rawHeaders = parsedRows[delimiterIdx - 1];
    rawAlignments = parsedRows[delimiterIdx].map(parseAlignment);
    rawBody = parsedRows.slice(delimiterIdx + 1).filter((row) => !isDelimiterRow(row));
  } else {
    const nonDelimiters = parsedRows.filter((row) => !isDelimiterRow(row));
    if (nonDelimiters.length === 0) return null;
    rawHeaders = nonDelimiters[0];
    rawAlignments = rawHeaders.map(() => 'left');
    rawBody = nonDelimiters.slice(1);
  }

  const colCount = Math.max(
    rawHeaders.length,
    rawAlignments.length,
    ...rawBody.map((row) => row.length)
  );
  if (colCount === 0) return null;

  const headers = padRow(rawHeaders, colCount);
  const alignments: TableColumnAlign[] = Array.from(
    { length: colCount },
    (_, idx) => rawAlignments[idx] ?? 'left'
  );
  const rows = rawBody.map((row) => padRow(row, colCount));

  return { headers, alignments, rows };
}

/**
 * Estimates whether a parsed table fits within E05 §5.4.8 geometric bounds:
 * - Portrait: 170 mm text block width
 * - Landscape (`{landscape}`): 222 mm width × 170 mm height rotated area
 */
export function evaluateTableFit(
  table: ParsedMarkdownTable,
  options: { isLandscape: boolean; hasSourceLine?: boolean }
): TableFitResult {
  const colWidthsMm = table.headers.map((header, colIdx) => {
    const cleanHeader = stripInlineSyntax(header);
    const headerMinMm = Math.max(14, Math.min(36, cleanHeader.length * 1.85));

    let longestWordLen = 0;
    let maxCellLen = 0;
    for (const row of table.rows) {
      const cleanCell = stripInlineSyntax(row[colIdx] ?? '');
      if (cleanCell.length > maxCellLen) maxCellLen = cleanCell.length;
      for (const word of cleanCell.split(/\s+/)) {
        if (word.length > longestWordLen) longestWordLen = word.length;
      }
    }

    const wordMinMm = longestWordLen * 1.95;
    const cellComfortMm = Math.min(38, maxCellLen * 1.75);
    const contentMm = Math.min(58, Math.max(headerMinMm, wordMinMm, cellComfortMm));
    return contentMm + 7; // 7 mm horizontal cell padding budget (E05 §5.4.2)
  });

  const estimatedWidthMm = Math.round(
    colWidthsMm.reduce((acc, w) => acc + w, 0) * 10
  ) / 10;

  // Caption (~9 mm) + Header (~10 mm) + optional Source/Note (~7 mm) + wrapped data rows
  const captionAndChromeMm = 9 + 10 + (options.hasSourceLine ? 7 : 0);
  let rowsHeightMm = 0;
  for (const row of table.rows) {
    let maxLines = 1;
    for (let colIdx = 0; colIdx < table.headers.length; colIdx++) {
      const cleanCell = stripInlineSyntax(row[colIdx] ?? '');
      const usableColMm = Math.max(10, colWidthsMm[colIdx] - 5);
      const estLines = Math.max(1, Math.ceil((cleanCell.length * 1.75) / usableColMm));
      if (estLines > maxLines) maxLines = estLines;
    }
    rowsHeightMm += maxLines * 5.2 + 3.6;
  }
  const estimatedHeightMm = Math.round((captionAndChromeMm + rowsHeightMm) * 10) / 10;

  if (options.isLandscape) {
    if (estimatedWidthMm > LANDSCAPE_TABLE_MAX_WIDTH_MM) {
      return {
        fits: false,
        estimatedWidthMm,
        estimatedHeightMm,
        maxWidthMm: LANDSCAPE_TABLE_MAX_WIDTH_MM,
        maxHeightMm: LANDSCAPE_TABLE_MAX_HEIGHT_MM,
        reason: 'landscape-width',
      };
    }
    if (estimatedHeightMm > LANDSCAPE_TABLE_MAX_HEIGHT_MM) {
      return {
        fits: false,
        estimatedWidthMm,
        estimatedHeightMm,
        maxWidthMm: LANDSCAPE_TABLE_MAX_WIDTH_MM,
        maxHeightMm: LANDSCAPE_TABLE_MAX_HEIGHT_MM,
        reason: 'landscape-height',
      };
    }
    return {
      fits: true,
      estimatedWidthMm,
      estimatedHeightMm,
      maxWidthMm: LANDSCAPE_TABLE_MAX_WIDTH_MM,
      maxHeightMm: LANDSCAPE_TABLE_MAX_HEIGHT_MM,
      reason: null,
    };
  }

  if (estimatedWidthMm > PORTRAIT_TABLE_MAX_WIDTH_MM) {
    return {
      fits: false,
      estimatedWidthMm,
      estimatedHeightMm,
      maxWidthMm: PORTRAIT_TABLE_MAX_WIDTH_MM,
      maxHeightMm: null,
      reason: 'portrait-width',
    };
  }

  return {
    fits: true,
    estimatedWidthMm,
    estimatedHeightMm,
    maxWidthMm: PORTRAIT_TABLE_MAX_WIDTH_MM,
    maxHeightMm: null,
    reason: null,
  };
}

/**
 * Splits a prose section's Markdown into ordered A4 portrait page slices so that
 * every `{landscape}` table renders alone on its own portrait A4 page (`E05 §5.4.8`).
 */
export function splitProseForLandscapeTables(
  md: string,
  startingTableNum = 0
): { slices: ProsePageSlice[]; nextTableNum: number } {
  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
  const slices: ProsePageSlice[] = [];
  let proseBuffer: string[] = [];
  let proseTableStart = startingTableNum;
  let tableCounter = startingTableNum;
  let hasEmittedHeading = false;
  let inFence = false;
  let i = 0;

  const flushProseBuffer = () => {
    const joined = proseBuffer.join('\n').trim();
    if (joined.length > 0) {
      slices.push({
        kind: 'prose',
        markdown: joined,
        showSectionHeading: !hasEmittedHeading,
        tableStartIndex: proseTableStart,
      });
      hasEmittedHeading = true;
    }
    proseBuffer = [];
    proseTableStart = tableCounter;
  };

  while (i < lines.length) {
    const trimmed = lines[i].trim();

    if (/^```/.test(trimmed)) {
      inFence = !inFence;
      proseBuffer.push(lines[i]);
      i += 1;
      continue;
    }

    if (inFence) {
      proseBuffer.push(lines[i]);
      i += 1;
      continue;
    }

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
        tableCounter += 1;
        const currentNum = tableCounter;

        let sourceLine = '';
        let afterTable = look;
        while (afterTable < lines.length && !lines[afterTable].trim()) afterTable += 1;
        if (afterTable < lines.length && SOURCE_OR_NOTE_RE.test(lines[afterTable].trim())) {
          sourceLine = lines[afterTable].trim();
          afterTable += 1;
        } else {
          afterTable = look;
        }

        if (cap.isLandscape) {
          flushProseBuffer();
          slices.push({
            kind: 'landscape-table',
            landscape: {
              caption: cap.caption,
              id: cap.id,
              table: parsedTable,
              sourceLine,
              tableNum: currentNum,
            },
          });
          proseTableStart = tableCounter;
          i = afterTable;
          continue;
        }

        // Portrait table: keep in prose buffer and advance past its rows
        for (let k = i; k < afterTable; k++) {
          proseBuffer.push(lines[k]);
        }
        i = afterTable;
        continue;
      }
    }

    // Uncaptioned pipe table still increments sequential table counter
    if (/^\|.+\|/.test(trimmed)) {
      tableCounter += 1;
      while (i < lines.length && /^\|.+\|/.test(lines[i].trim())) {
        proseBuffer.push(lines[i]);
        i += 1;
      }
      continue;
    }

    proseBuffer.push(lines[i]);
    i += 1;
  }

  flushProseBuffer();

  if (slices.length === 0) {
    slices.push({
      kind: 'prose',
      markdown: String(md || ''),
      showSectionHeading: true,
      tableStartIndex: startingTableNum,
    });
  }

  return { slices, nextTableNum: tableCounter };
}

/**
 * Expands printable DocumentSections into concrete portrait A4 pages, giving each
 * `{landscape}` table its own dedicated portrait page with continuous page numbering.
 */
export function expandSectionsToA4Pages(sections: DocumentSection[]): ExpandedA4Page[] {
  const pages: ExpandedA4Page[] = [];
  let pageNum = 0;
  let tableCounter = 0;

  for (const sec of sections) {
    if (sec.type !== 'prose') {
      pageNum += 1;
      pages.push({
        pageKey: sec.id,
        sec,
        pageNum,
        slice: { kind: 'default' },
      });
      continue;
    }

    const { slices, nextTableNum } = splitProseForLandscapeTables(sec.body, tableCounter);
    tableCounter = nextTableNum;

    slices.forEach((slice, sliceIdx) => {
      pageNum += 1;
      pages.push({
        pageKey: slices.length === 1 ? sec.id : `${sec.id}__p${sliceIdx + 1}`,
        sec,
        pageNum,
        slice,
      });
    });
  }

  return pages;
}

