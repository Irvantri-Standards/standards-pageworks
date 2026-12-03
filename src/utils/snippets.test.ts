import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildClauseSnippet,
  buildSignoffSnippet,
  buildXrefSnippet,
  getNextClauseNumber,
  listXrefTargets,
} from './snippets';
import { createSampleFormalDocument } from './storage';

test('clause numbers continue the current chapter or appendix', () => {
  assert.equal(getNextClauseNumber({ id: 'ch2', label: 'Process', num: '2', body: '' }), '2.1.1');
  assert.equal(
    getNextClauseNumber({ id: 'ch2', label: 'Process', num: '2', body: '**2.1.1** a\n\n**2.3.4** b\n\n**2.1.9** c' }),
    '2.3.5'
  );
  assert.equal(getNextClauseNumber({ id: 'appA', label: 'Appendix A — X', body: '**A.1.2** x' }), 'A.1.3');
  assert.equal(buildClauseSnippet({ id: 'c', label: 'L', num: '3', body: '' }), '**3.1.1** New requirement clause.');
});

test('sign-off is dated with the date given, not a fixed sample date', () => {
  assert.match(buildSignoffSnippet('2027-01-05'), /\nDate: 2027-01-05\n/);
});

test('cross-reference targets come from the document, so the snippet resolves', () => {
  const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z').draft!;
  const targets = listXrefTargets(sample.sections);
  assert.ok(targets.length > 0);
  const ids = targets.map((t) => t.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(buildXrefSnippet('tbl-x'), 'See [](#tbl-x) on page [](#tbl-x "page").');
});
