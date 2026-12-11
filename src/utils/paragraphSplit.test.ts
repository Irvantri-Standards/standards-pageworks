import test from 'node:test';
import assert from 'node:assert/strict';
import type { DocumentSection } from '../types/pageworks';
import { buildCrossReferenceIndex } from './crossReferences';
import { mapRenderedOffsetToSourceOffset, splitParagraphSource } from './paragraphSplit';

test('mapRenderedOffsetToSourceOffset snaps to a word boundary in plain text', () => {
  const text = 'The quick brown fox jumps over the lazy dog.';
  const rendered = text.indexOf('fox'); // exact word boundary, no inline tokens involved
  assert.equal(mapRenderedOffsetToSourceOffset(text, rendered), rendered);

  // A mid-word offset backs up to the start of that word, not into the previous one.
  const midWord = text.indexOf('fox') + 1; // inside "fox"
  assert.equal(mapRenderedOffsetToSourceOffset(text, midWord), text.indexOf('fox'));
});

test('mapRenderedOffsetToSourceOffset keeps a **bold** run atomic', () => {
  const text = 'Plain words then **a bold run** and more words.';
  const renderedBoldStart = 'Plain words then '.length; // rendered text drops the ** markers
  const insideBold = renderedBoldStart + 3; // lands inside "a bold run"
  assert.equal(mapRenderedOffsetToSourceOffset(text, insideBold), text.indexOf('**a bold run**'));
});

test('mapRenderedOffsetToSourceOffset keeps a footnote marker atomic and sized by its id', () => {
  const text = 'See the note[^12] for detail.';
  const renderedBefore = 'See the note'.length;
  // The footnote renders as just its id ("12"), two characters, not the full [^12] markup.
  assert.equal(mapRenderedOffsetToSourceOffset(text, renderedBefore + 1), text.indexOf('[^12]'));
  assert.equal(mapRenderedOffsetToSourceOffset(text, renderedBefore + 2), text.indexOf(' for'));
});

test('mapRenderedOffsetToSourceOffset accounts for a resolved cross-reference\'s rendered length', () => {
  const sections: DocumentSection[] = [
    {
      id: 'sec-1',
      group: 'chapters',
      num: '1',
      label: 'Controls',
      type: 'prose',
      body: '## Scope {#sec-scope}\n\nText.',
    },
  ];
  const xrefIndex = buildCrossReferenceIndex({ sections });

  const text = 'See [](#sec-scope) for the full scope statement here.';
  const resolvedLabel = xrefIndex.anchors.get('sec-scope')!.label; // e.g. "Section 1.1"
  const renderedAfterXref = 'See '.length + resolvedLabel.length;
  const rawXrefEnd = text.indexOf('[](#sec-scope)') + '[](#sec-scope)'.length;
  // Right after the resolved xref text: the split lands cleanly at the xref's raw end
  // (before the space that precedes "for"), not mid-token.
  assert.equal(mapRenderedOffsetToSourceOffset(text, renderedAfterXref), rawXrefEnd);
  // Inside the resolved xref text: the whole `[](#sec-scope)` token moves to the tail.
  assert.equal(mapRenderedOffsetToSourceOffset(text, renderedAfterXref - 1), text.indexOf('[](#sec-scope)'));
});

test('mapRenderedOffsetToSourceOffset clamps to the paragraph length past the end', () => {
  const text = 'Short paragraph.';
  assert.equal(mapRenderedOffsetToSourceOffset(text, text.length + 50), text.length);
  assert.equal(mapRenderedOffsetToSourceOffset(text, 0), 0);
});

test('splitParagraphSource trims the shared boundary whitespace from each side', () => {
  const text = 'Head words here tail words follow.';
  const at = text.indexOf('tail');
  assert.deepEqual(splitParagraphSource(text, at), {
    head: 'Head words here',
    tail: 'tail words follow.',
  });
});
