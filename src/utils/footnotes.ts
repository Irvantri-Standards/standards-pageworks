import type { DocumentSection } from '../types/pageworks';

// Page-foot footnotes (`E05 §5.7.1`-`§5.7.2`, `ADR 0008` Consequence, issue #184): a
// footnote definition (`[^id]: text`) no longer renders inline at its Markdown source
// position. Instead `A4MarkdownRenderer` prints it in the footer of whichever physical
// page its `[^id]` reference marker lands on after pagination, in reference order, using
// the author's own `[^id]` label unchanged (no per-page renumbering). These pure helpers
// find the definitions and the reference ids on a page's rendered Markdown slice; the
// reserved footer height they feed into `layoutFlow` is computed by the caller from a
// measured per-id height map (`A4FlowMeasurer`), since that is DOM-dependent.

const FOOTNOTE_DEF_RE = /^\[\^([^\]\s]+)\]:\s*(.*)$/;
const FOOTNOTE_REF_RE = /\[\^([^\]\s]+)\](?!:)/g;

/**
 * Collects every `[^id]: text` definition across a document's prose sections into a
 * single id -> raw definition text map (first definition wins per id, matching the
 * duplicate-tolerant scan `runDocumentPreflight` already does for `E05 §5.7.1`).
 */
export function extractFootnoteDefinitions(sections: readonly DocumentSection[]): Map<string, string> {
  const defs = new Map<string, string>();
  for (const sec of sections) {
    if (sec.type !== 'prose') continue;
    for (const line of sec.body.split('\n')) {
      const m = FOOTNOTE_DEF_RE.exec(line.trim());
      if (m && !defs.has(m[1])) defs.set(m[1], m[2]);
    }
  }
  return defs;
}

/**
 * Finds every `[^id]` reference marker in a Markdown string (excluding `[^id]:`
 * definition lines themselves), in order of first appearance, with duplicates removed.
 */
export function extractFootnoteReferenceIds(markdown: string): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const line of String(markdown || '').split('\n')) {
    if (FOOTNOTE_DEF_RE.test(line.trim())) continue; // a definition line is not a reference
    for (const m of line.matchAll(FOOTNOTE_REF_RE)) {
      if (!seen.has(m[1])) {
        seen.add(m[1]);
        ids.push(m[1]);
      }
    }
  }
  return ids;
}

/**
 * The footnote ids that print in this page's footer: referenced on this page's own
 * rendered Markdown, in reference order, limited to ids with a resolvable definition
 * (a missing definition is already flagged by `E05 §5.7.1`; it prints nothing here).
 */
export function footnoteIdsReferencedOn(markdown: string, defsById: ReadonlyMap<string, string>): string[] {
  return extractFootnoteReferenceIds(markdown).filter((id) => defsById.has(id));
}

/**
 * The mm a page's footnote footer needs: one fixed rule/spacing overhead (paid once,
 * only when the page has any footnotes) plus each referenced id's own measured height.
 */
export function computeFootnoteFooterHeightMm(
  ids: readonly string[],
  heightById: ReadonlyMap<string, number>,
  ruleOverheadMm: number
): number {
  if (ids.length === 0) return 0;
  let total = ruleOverheadMm;
  for (const id of ids) total += heightById.get(id) ?? 0;
  return total;
}
