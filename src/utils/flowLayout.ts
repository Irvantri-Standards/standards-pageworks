// Pure page-flow arithmetic for formal document body pages (TPL-E01-06 master,
// E01 §5.2). A measurer renders each prose slice once in a single tall column,
// reports every breakable unit in millimetres, and this module decides where
// the 170 × 225 mm body boxes break. Rules follow the master's print CSS:
//
// - headings and table captions keep with the next unit (`break-after: avoid`)
// - table rows never split; a page that starts mid-table repeats the header
// - `\pagebreak` forces the next unit onto a new page
// - a unit taller than the body box sits alone and flags that page as overflowing

export interface FlowTableRow {
  /** Slice-relative line of the table's header row. */
  headerLine: number;
  /** Slice-relative line of the table's delimiter row. */
  delimiterLine: number;
  /** Height of the repeated header in mm. */
  headerHeight: number;
}

export interface FlowUnit {
  /** Slice-relative Markdown line where this unit starts. */
  line: number;
  /** Top of the unit's border box, in mm from the top of the column. */
  top: number;
  /** Bottom of the unit's border box, in mm from the top of the column. */
  bottom: number;
  /** Do not end a page after this unit (headings, captions, last row before a source line). */
  keepWithNext?: boolean;
  /** A forced break: the next unit starts a new page. */
  breakAfter?: boolean;
  /** Set on table body rows, so a continuation page can repeat the header. */
  table?: FlowTableRow;
}

export interface FlowBreak {
  /** Slice-relative line where the new page starts. */
  line: number;
  /** Present when the new page starts inside a table. */
  table?: { headerLine: number; delimiterLine: number };
}

export interface FlowLayoutResult {
  breaks: FlowBreak[];
  /** 0-based page indexes, within the slice, whose content is taller than the body box. */
  overflowPages: number[];
}

/** Rounding slack so sub-pixel measurement noise never pushes a fitting unit over. */
export const FLOW_TOLERANCE_MM = 0.5;

export function layoutFlow(units: FlowUnit[], capacityMm: number): FlowLayoutResult {
  const breaks: FlowBreak[] = [];
  const overflow = new Set<number>();
  const limit = capacityMm + FLOW_TOLERANCE_MM;

  let pageStart = 0;
  let pageTop = 0;
  let extra = 0;

  const startPage = (idx: number) => {
    const unit = units[idx];
    pageStart = idx;
    pageTop = unit.top;
    extra = unit.table ? unit.table.headerHeight : 0;
    breaks.push({
      line: unit.line,
      ...(unit.table
        ? { table: { headerLine: unit.table.headerLine, delimiterLine: unit.table.delimiterLine } }
        : {}),
    });
  };

  let idx = 0;
  while (idx < units.length) {
    const unit = units[idx];

    if (idx > pageStart && units[idx - 1].breakAfter) {
      startPage(idx);
    }

    if (unit.bottom - pageTop + extra <= limit) {
      idx += 1;
      continue;
    }

    if (idx === pageStart) {
      // Alone on its page and still too tall: keep it, flag the page.
      overflow.add(breaks.length);
      idx += 1;
      continue;
    }

    // Back up over a keep-with-next chain so a heading or caption moves with its content.
    let b = idx;
    while (b - 1 > pageStart && units[b - 1].keepWithNext) b -= 1;
    if (b - 1 === pageStart && units[pageStart].keepWithNext) {
      // The whole page is one keep chain; break where it overflows instead.
      b = idx;
    }
    startPage(b);
    idx = b;
  }

  return { breaks, overflowPages: [...overflow].sort((a, c) => a - c) };
}
