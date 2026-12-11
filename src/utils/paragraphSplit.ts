import type { CrossReferenceIndex } from './crossReferences';
import { resolveCrossReference } from './crossReferences';
import { tokenizeInlineMarkdownWithOffsets } from './markdownInline';

// Maps a point in a paragraph's RENDERED text (after `**bold**`, `*em*`, `` `code` ``,
// cross-references and footnotes are resolved to the text actually on the page) back to
// the matching offset in the paragraph's raw Markdown source. `A4FlowMeasurer` finds a
// rendered line-break point in the live DOM (`el.textContent` coordinates); this turns it
// into a place to literally slice the paragraph's own Markdown text for `layoutFlow`'s
// line-level paragraph splitting (ADR 0008 / issue #183).
//
// The split always lands on a word boundary and never inside a `**bold**`, `*em*`,
// `` `code` ``, cross-reference or footnote token — if the rendered offset falls inside
// one of those, the whole token moves to the tail fragment instead of being cut in half.

/**
 * Converts an offset into a paragraph's rendered text into the matching offset in its
 * raw Markdown source `paraText`. `xrefIndex` must be the same index used to render the
 * paragraph, so a resolved cross-reference's rendered length matches exactly.
 */
export function mapRenderedOffsetToSourceOffset(
  paraText: string,
  renderedOffset: number,
  xrefIndex?: CrossReferenceIndex
): number {
  const raw = String(paraText || '');
  if (renderedOffset <= 0) return 0;

  const tokens = tokenizeInlineMarkdownWithOffsets(raw);
  let rendered = 0;

  for (const tok of tokens) {
    const text =
      tok.kind === 'xref' ? resolveCrossReference(tok, xrefIndex).text : tok.kind === 'footnote' ? tok.id : tok.text;
    const tokRenderedStart = rendered;
    const tokRenderedEnd = rendered + text.length;

    if (renderedOffset <= tokRenderedStart) return tok.start;
    if (renderedOffset >= tokRenderedEnd) {
      rendered = tokRenderedEnd;
      continue;
    }

    // The offset lands inside this token.
    if (tok.kind !== 'text') {
      // Keep a formatted run, cross-reference or footnote marker atomic: move it whole
      // to the tail fragment rather than splitting it.
      return tok.start;
    }
    const local = renderedOffset - tokRenderedStart;
    const spaceAt = text.lastIndexOf(' ', local - 1);
    return spaceAt >= 0 ? tok.start + spaceAt + 1 : tok.start;
  }

  return raw.length;
}

/**
 * Splits a paragraph's raw Markdown text at a source offset (from
 * `mapRenderedOffsetToSourceOffset`) into a head fragment (kept on the current page)
 * and a tail fragment (continued on the next page), trimming the shared boundary
 * whitespace from each side.
 */
export function splitParagraphSource(paraText: string, sourceOffset: number): { head: string; tail: string } {
  const raw = String(paraText || '');
  const clamped = Math.max(0, Math.min(raw.length, sourceOffset));
  return {
    head: raw.slice(0, clamped).trimEnd(),
    tail: raw.slice(clamped).trimStart(),
  };
}
