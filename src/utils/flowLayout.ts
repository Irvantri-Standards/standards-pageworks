// Pure page-flow arithmetic for formal document body pages (TPL-E01-06 master,
// E01 §5.2). A measurer renders each prose slice once in a single tall column,
// reports every breakable unit in millimetres, and this module decides where
// the 170 × 225 mm body boxes break. Rules follow the master's print CSS:
//
// - headings and table captions keep with the next unit (`break-after: avoid`)
// - table rows never split; a page that starts mid-table repeats the header
// - `\pagebreak` forces the next unit onto a new page
// - a unit taller than the body box sits alone and flags that page as overflowing
// - a paragraph taller than the body box splits at a rendered line, never leaving
//   fewer than 2 lines (`orphans`/`widows: 2`) on either side; otherwise it moves
//   whole, same as any other unit (issue #183)

import { MAIN_BODY_HEIGHT_MM } from './documentFrame';
import { computeFootnoteFooterHeightMm, footnoteIdsReferencedOn } from './footnotes';
import { ProsePageSlice, splitProseSliceAtBreaks } from './markdownTable';

export interface FlowTableRow {
  /** Slice-relative line of the table's header row. */
  headerLine: number;
  /** Slice-relative line of the table's delimiter row. */
  delimiterLine: number;
  /** Height of the repeated header in mm. */
  headerHeight: number;
}

export interface ParagraphSplitResult {
  /** Raw Markdown offset (within the paragraph's own joined source text) where the tail fragment begins. */
  sourceOffset: number;
  /** Height (mm) of the head fragment that remains on the current page. */
  headHeightMm: number;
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
  /**
   * Height (mm) of each rendered line of a splittable paragraph, in order. Present only
   * on a plain paragraph unit; `breakOffsets` and `endLine` must also be set.
   */
  lineHeights?: number[];
  /**
   * Parallel to `lineHeights` minus one: `breakOffsets[i]` is the raw Markdown offset
   * (within this paragraph's own joined source text) where rendered line `i + 2` begins.
   */
  breakOffsets?: number[];
  /**
   * Optional lazy resolver for overflowing plain paragraphs: invoked by `layoutFlow()`
   * only when this unit exceeds the current page limit, given the mm remaining on the
   * current page. Requires `endLine` to be set.
   */
  resolveParagraphSplit?: (availableMm: number) => ParagraphSplitResult | null;
  /** Slice-relative Markdown line (exclusive) where this paragraph's source ends. */
  endLine?: number;
}

export interface FlowBreak {
  /** Slice-relative line where the new page starts. */
  line: number;
  /** Present when the new page starts inside a table. */
  table?: { headerLine: number; delimiterLine: number };
  /** Present when this break splits a paragraph instead of starting at a block boundary. */
  paragraphSplit?: {
    /** Raw Markdown offset (within the paragraph's own joined source text) where the tail fragment begins. */
    sourceOffset: number;
    /** Slice-relative Markdown line (exclusive) where the paragraph's source ends. */
    endLine: number;
  };
}

/**
 * Given a splittable paragraph's rendered line heights and the mm still available on
 * the current page, finds the largest head fragment that both fits and leaves at least
 * 2 lines on each side (`orphans`/`widows: 2`). Returns null when no such split exists
 * (fewer than 4 lines total, or not enough room for 2 lines), so the caller falls back
 * to moving the whole paragraph to the next page.
 */
export function findParagraphSplit(
  lineHeights: readonly number[],
  availableMm: number
): { headCount: number; headHeightMm: number } | null {
  const n = lineHeights.length;
  if (n < 4 || availableMm <= 0) return null;

  let headCount = 0;
  let headHeightMm = 0;
  while (headCount < n && headHeightMm + lineHeights[headCount] <= availableMm) {
    headHeightMm += lineHeights[headCount];
    headCount += 1;
  }
  if (headCount >= n) return null; // the whole paragraph fits; nothing to split.

  if (n - headCount < 2) {
    // Widow: too few lines left for the next page. Give it back some head lines.
    headCount = n - 2;
    headHeightMm = lineHeights.slice(0, headCount).reduce((sum, h) => sum + h, 0);
  }
  if (headCount < 2) return null; // Orphan: not enough room for 2 lines on this page.

  return { headCount, headHeightMm };
}

export interface FlowLayoutResult {
  breaks: FlowBreak[];
  /** 0-based page indexes, within the slice, whose content is taller than the body box. */
  overflowPages: number[];
}

/** Rounding slack so sub-pixel measurement noise never pushes a fitting unit over. */
export const FLOW_TOLERANCE_MM = 0.5;

/**
 * `units` lay out against `capacityMm`, the 225 mm body box height, minus (per 0-based
 * page index) `footerReserveMm[pageIndex]` — mm a page-foot footnote footer needs on
 * that page (issue #184). Reserving it here, before the last unit is placed, is what
 * keeps a footnote at the bottom of a nearly-full page from being clipped or silently
 * pushed to overflow: the page simply breaks earlier, same as any other unit that
 * would not fit. An index past the array, or no array at all, reserves nothing.
 */
export function layoutFlow(
  units: FlowUnit[],
  capacityMm: number,
  footerReserveMm?: readonly number[]
): FlowLayoutResult {
  const work = units.slice();
  const breaks: FlowBreak[] = [];
  const overflow = new Set<number>();
  const limitFor = (pageIndex: number) => capacityMm - (footerReserveMm?.[pageIndex] ?? 0) + FLOW_TOLERANCE_MM;

  let pageStart = 0;
  let pageTop = 0;
  let extra = 0;

  const startPage = (idx: number) => {
    const unit = work[idx];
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
  while (idx < work.length) {
    const unit = work[idx];

    if (idx > pageStart && work[idx - 1].breakAfter) {
      startPage(idx);
    }

    const limit = limitFor(breaks.length);
    if (unit.bottom - pageTop + extra <= limit) {
      idx += 1;
      continue;
    }

    if (unit.endLine !== undefined) {
      const availableMm = limit - (unit.top - pageTop) - extra;
      let resolved: ParagraphSplitResult | null = null;
      if (unit.resolveParagraphSplit) {
        resolved = unit.resolveParagraphSplit(availableMm);
      } else if (unit.lineHeights && unit.breakOffsets) {
        const split = findParagraphSplit(unit.lineHeights, availableMm);
        if (split) {
          resolved = {
            sourceOffset: unit.breakOffsets[split.headCount - 1],
            headHeightMm: split.headHeightMm,
          };
        }
      }
      if (resolved) {
        breaks.push({
          line: unit.line,
          paragraphSplit: {
            sourceOffset: resolved.sourceOffset,
            endLine: unit.endLine,
          },
        });
        // The tail becomes a fresh (and no longer splittable) unit at the top of the
        // next page; re-check it against the new page in the next iteration.
        const tailTop = unit.top + resolved.headHeightMm;
        pageStart = idx;
        pageTop = tailTop;
        extra = 0;
        work[idx] = { line: unit.line, top: tailTop, bottom: unit.bottom };
        continue;
      }
    }

    if (idx === pageStart) {
      // Alone on its page and still too tall: keep it, flag the page.
      overflow.add(breaks.length);
      idx += 1;
      continue;
    }

    // Back up over a keep-with-next chain so a heading or caption moves with its content.
    let b = idx;
    while (b - 1 > pageStart && work[b - 1].keepWithNext) b -= 1;
    if (b - 1 === pageStart && work[pageStart].keepWithNext) {
      // The whole page is one keep chain; break where it overflows instead.
      b = idx;
    }
    startPage(b);
    idx = b;
  }

  return { breaks, overflowPages: [...overflow].sort((a, c) => a - c) };
}

/** Bounds the footnote-reservation iteration (issue #184): footnote height depends on
 * which page a reference lands on, which depends on the reservation. Real documents
 * converge in one or two passes (footnote text is normally much shorter than the body
 * content around it); this caps the rare pathological case rather than looping forever. */
const MAX_FOOTNOTE_PASSES = 4;

function reserveMmEqual(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((v, idx) => Math.abs(v - b[idx]) < 0.01);
}

/**
 * Lays out one prose slice's units, reserving page-foot footnote footer height so a
 * footnote at the bottom of a nearly-full page is never clipped (issue #184). Each pass
 * re-derives, from the previous pass's own breaks, which footnote ids land on which
 * page (`splitProseSliceAtBreaks` + `footnoteIdsReferencedOn`) and the mm that page's
 * footer then needs; it stops once a pass asks for the same reservation as the last.
 *
 * Short-circuits immediately when the prose slice references zero resolvable footnotes,
 * avoiding a redundant second `layoutFlow()` pass.
 */
export function layoutFlowWithFootnotes(
  units: FlowUnit[],
  slice: Extract<ProsePageSlice, { kind: 'prose' }> | undefined,
  footnoteDefsById: ReadonlyMap<string, string>,
  footnoteHeightById: ReadonlyMap<string, number>,
  footnoteRuleOverheadMm: number,
  capacityMm: number = MAIN_BODY_HEIGHT_MM
): FlowLayoutResult {
  let result = layoutFlow(units, capacityMm);
  if (!slice || footnoteDefsById.size === 0) return result;
  if (footnoteIdsReferencedOn(slice.markdown, footnoteDefsById).length === 0) return result;

  let reserve: number[] = [];
  for (let pass = 0; pass < MAX_FOOTNOTE_PASSES; pass += 1) {
    const parts = splitProseSliceAtBreaks(slice, result.breaks);
    const nextReserve = parts.map((part) =>
      computeFootnoteFooterHeightMm(
        footnoteIdsReferencedOn(part.markdown, footnoteDefsById),
        footnoteHeightById,
        footnoteRuleOverheadMm
      )
    );
    if (reserveMmEqual(reserve, nextReserve)) break;
    reserve = nextReserve;
    result = layoutFlow(units, capacityMm, reserve);
  }
  return result;
}
