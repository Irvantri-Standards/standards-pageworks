export type TableColumnAlign = 'left' | 'center' | 'right';

export interface ParsedMarkdownTable {
  headers: string[];
  alignments: TableColumnAlign[];
  rows: string[][];
}

const DELIMITER_CELL_RE = /^:?-{2,}:?$/;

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
