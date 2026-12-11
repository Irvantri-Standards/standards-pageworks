import test from 'node:test';
import assert from 'node:assert/strict';
import type { DocumentSection } from '../types/pageworks';
import {
  computeFootnoteFooterHeightMm,
  extractFootnoteDefinitions,
  extractFootnoteReferenceIds,
  footnoteIdsReferencedOn,
} from './footnotes';

const sec = (body: string): DocumentSection => ({ id: 'ch', group: 'chapters', num: '1', label: 'Body', type: 'prose', body });

test('extractFootnoteDefinitions collects id -> text and keeps the first on a duplicate id', () => {
  const body = ['Para one.[^1]', '', '[^1]: First definition.', '[^1]: Duplicate, ignored.', '[^2]: Second.'].join('\n');
  const defs = extractFootnoteDefinitions([sec(body)]);
  assert.deepEqual([...defs.entries()], [
    ['1', 'First definition.'],
    ['2', 'Second.'],
  ]);
});

test('extractFootnoteDefinitions skips non-prose sections', () => {
  const nonProse: DocumentSection = { id: 'rev', group: 'back', label: 'Revisions', type: 'revisions', body: '[^1]: Not scanned.' };
  assert.equal(extractFootnoteDefinitions([nonProse]).size, 0);
});

test('extractFootnoteReferenceIds finds references in appearance order, deduped, excluding definitions', () => {
  const md = ['See note.[^a] Another.[^b] Same again.[^a]', '', '[^a]: Text A.', '[^b]: Text B.'].join('\n');
  assert.deepEqual(extractFootnoteReferenceIds(md), ['a', 'b']);
});

test('extractFootnoteReferenceIds returns nothing for Markdown with no footnote markers', () => {
  assert.deepEqual(extractFootnoteReferenceIds('Plain paragraph, no footnotes here.'), []);
});

test('footnoteIdsReferencedOn drops a reference whose definition does not resolve (E05 §5.7.1 missing-definition case)', () => {
  const defs = new Map([['1', 'Defined.']]);
  const md = 'Has a defined note[^1] and an undefined one[^2].';
  assert.deepEqual(footnoteIdsReferencedOn(md, defs), ['1']);
});

test('computeFootnoteFooterHeightMm is zero with no referenced ids, even with a positive overhead', () => {
  assert.equal(computeFootnoteFooterHeightMm([], new Map(), 8), 0);
});

test('computeFootnoteFooterHeightMm sums the rule overhead once plus each id\'s own measured height', () => {
  const heightById = new Map([
    ['1', 5],
    ['2', 7.5],
  ]);
  assert.equal(computeFootnoteFooterHeightMm(['1', '2'], heightById, 8), 8 + 5 + 7.5);
});

test('computeFootnoteFooterHeightMm treats an unmeasured id as 0 mm rather than throwing', () => {
  assert.equal(computeFootnoteFooterHeightMm(['missing'], new Map(), 8), 8);
});
