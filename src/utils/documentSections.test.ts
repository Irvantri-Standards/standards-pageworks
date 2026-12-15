import assert from 'node:assert/strict';
import test from 'node:test';
import { DocumentSection } from '../types/pageworks';
import {
  applyBodyLineFix,
  applyDraftLineFix,
  duplicateChapterAt,
  getChapterIndices,
  insertAppendix,
  insertNewChapter,
  isBodyLineFix,
  moveChapter,
  moveSection,
  nextAppendixLetter,
  removeSection,
  renumberChapters,
  reorderSections,
} from './documentSections';
import { auditSvgFigureSrc, encodeSvgDataUri, sanitizeSvgFiguresInLine } from './diagramSvg';

function fixture(): DocumentSection[] {
  return [
    { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
    { id: 'toc', group: 'front', label: 'Contents', type: 'auto', body: '' },
    { id: 'ch1', group: 'chapters', num: '1', label: 'Scope', type: 'prose', body: 'a' },
    { id: 'ch2', group: 'chapters', num: '2', label: 'Terms', type: 'prose', body: 'b' },
    { id: 'ch3', group: 'chapters', num: '3', label: 'Rules', type: 'prose', body: 'c' },
    { id: 'history', group: 'back', label: 'Revision history', type: 'revisions', body: '' },
    { id: 'backpage', group: 'back', label: 'Back page', type: 'backpage', body: '' },
  ];
}

const ids = (list: DocumentSection[]) => list.map((s) => s.id);
const chapterNums = (list: DocumentSection[]) =>
  list.filter((s) => s.group === 'chapters').map((s) => `${s.id}:${s.num}`);

test('renumberChapters numbers only chapters, in order, without mutating input', () => {
  const input = fixture().map((s) => (s.group === 'chapters' ? { ...s, num: '9' } : s));
  const out = renumberChapters(input);
  assert.deepEqual(chapterNums(out), ['ch1:1', 'ch2:2', 'ch3:3']);
  assert.equal(input[2].num, '9');
  assert.equal(out[0], input[0]);
});

test('getChapterIndices returns list positions of chapter sections', () => {
  assert.deepEqual(getChapterIndices(fixture()), [2, 3, 4]);
});

test('moveSection and reorderSections move a chapter and renumber', () => {
  const moved = moveSection(fixture(), 4, 2);
  assert.deepEqual(ids(moved).slice(2, 5), ['ch3', 'ch1', 'ch2']);
  assert.deepEqual(chapterNums(moved), ['ch3:1', 'ch1:2', 'ch2:3']);

  const reordered = reorderSections(fixture(), 'ch1', 'ch3');
  assert.ok(reordered);
  assert.deepEqual(chapterNums(reordered), ['ch2:1', 'ch3:2', 'ch1:3']);
});

test('reorderSections returns null for unknown or identical ids', () => {
  assert.equal(reorderSections(fixture(), 'ch1', 'ch1'), null);
  assert.equal(reorderSections(fixture(), 'nope', 'ch1'), null);
  assert.equal(reorderSections(fixture(), 'ch1', 'nope'), null);
});

test('moveChapter moves chapters up, down, to top, and to bottom while preserving front and back matter', () => {
  const movedUp = moveChapter(fixture(), 'ch3', 'move-up');
  assert.deepEqual(ids(movedUp), ['cover', 'toc', 'ch1', 'ch3', 'ch2', 'history', 'backpage']);
  assert.deepEqual(chapterNums(movedUp), ['ch1:1', 'ch3:2', 'ch2:3']);

  const movedDown = moveChapter(fixture(), 'ch1', 'move-down');
  assert.deepEqual(ids(movedDown), ['cover', 'toc', 'ch2', 'ch1', 'ch3', 'history', 'backpage']);
  assert.deepEqual(chapterNums(movedDown), ['ch2:1', 'ch1:2', 'ch3:3']);

  const movedTop = moveChapter(fixture(), 'ch3', 'move-top');
  assert.deepEqual(ids(movedTop), ['cover', 'toc', 'ch3', 'ch1', 'ch2', 'history', 'backpage']);
  assert.deepEqual(chapterNums(movedTop), ['ch3:1', 'ch1:2', 'ch2:3']);

  const movedBottom = moveChapter(fixture(), 'ch1', 'move-bottom');
  assert.deepEqual(ids(movedBottom), ['cover', 'toc', 'ch2', 'ch3', 'ch1', 'history', 'backpage']);
  assert.deepEqual(chapterNums(movedBottom), ['ch2:1', 'ch3:2', 'ch1:3']);
});

test('moveChapter is a no-op at chapter boundaries, for single-chapter docs, and for unknown or non-chapter ids', () => {
  const list = fixture();
  assert.equal(moveChapter(list, 'ch1', 'move-top'), list);
  assert.equal(moveChapter(list, 'ch1', 'move-up'), list);
  assert.equal(moveChapter(list, 'ch3', 'move-down'), list);
  assert.equal(moveChapter(list, 'ch3', 'move-bottom'), list);
  assert.equal(moveChapter(list, 'nope', 'move-up'), list);
  assert.equal(moveChapter(list, 'cover', 'move-down'), list);
  assert.equal(moveChapter(list, 'history', 'move-up'), list);

  const singleChapter = list.filter((s) => s.group !== 'chapters' || s.id === 'ch1');
  assert.equal(moveChapter(singleChapter, 'ch1', 'move-top'), singleChapter);
  assert.equal(moveChapter(singleChapter, 'ch1', 'move-up'), singleChapter);
  assert.equal(moveChapter(singleChapter, 'ch1', 'move-down'), singleChapter);
  assert.equal(moveChapter(singleChapter, 'ch1', 'move-bottom'), singleChapter);
});

test('duplicateChapterAt inserts a renumbered (Copy) after the original', () => {
  const list = fixture();
  const out = duplicateChapterAt(list, 3, list[3], 'ch-copy');
  assert.deepEqual(ids(out).slice(2, 6), ['ch1', 'ch2', 'ch-copy', 'ch3']);
  const copy = out[4];
  assert.equal(copy.label, 'Terms (Copy)');
  assert.equal(copy.body, 'b');
  assert.equal(copy.type, 'prose');
  assert.deepEqual(chapterNums(out), ['ch1:1', 'ch2:2', 'ch-copy:3', 'ch3:4']);
});

test('removeSection renumbers and moves the active section forward when it is removed', () => {
  const removedActive = removeSection(fixture(), 'ch2', 'ch2');
  assert.ok(removedActive);
  assert.equal(removedActive.activeId, 'ch3');
  assert.deepEqual(chapterNums(removedActive.sections), ['ch1:1', 'ch3:2']);

  const removedOther = removeSection(fixture(), 'ch2', 'cover');
  assert.equal(removedOther?.activeId, 'cover');

  const removedLast = removeSection(fixture(), 'backpage', 'backpage');
  assert.equal(removedLast?.activeId, 'history');

  assert.equal(removeSection(fixture(), 'nope', 'cover'), null);
});

test('insertNewChapter adds a numbered chapter before back matter', () => {
  const out = insertNewChapter(fixture(), 'ch-new');
  assert.deepEqual(ids(out).slice(4, 7), ['ch3', 'ch-new', 'history']);
  const added = out[5];
  assert.equal(added.num, '4');
  assert.equal(added.label, 'New Chapter');
  assert.equal(added.body, '**4.1.1** Write chapter requirements here.');

  const noBack = insertNewChapter(fixture().filter((s) => s.group !== 'back'), 'x');
  assert.equal(noBack[noBack.length - 1].id, 'x');
});

test('nextAppendixLetter and insertAppendix place appendices before revision history', () => {
  const list = fixture();
  assert.equal(nextAppendixLetter(list), 'A');
  const withA = insertAppendix(list, 'appA-1', 'A');
  assert.deepEqual(ids(withA).slice(5, 7), ['appA-1', 'history']);
  assert.equal(withA[5].label, 'Appendix A — Supporting Material');
  assert.equal(withA[5].group, 'back');
  assert.equal(nextAppendixLetter(withA), 'B');

  const noHistory = insertAppendix(list.filter((s) => s.id !== 'history'), 'appA-2', 'A');
  assert.equal(noHistory[noHistory.length - 1].id, 'appA-2');
});

test('applyBodyLineFix inserts a table source line after the table', () => {
  const body = '| A |\n| - |\n| 1 |\nNext';
  const out = applyBodyLineFix(body, { msg: '', fixType: 'insert-table-source', lineIdx: 2 });
  assert.equal(out, '| A |\n| - |\n| 1 |\n\nSource: Internal register.\nNext');
});

test('applyBodyLineFix demotes an H1 to H2 on the flagged line only', () => {
  const body = '# Title\n# Other';
  assert.equal(applyBodyLineFix(body, { msg: '', fixType: 'demote-h1', lineIdx: 1 }), '# Title\n## Other');
  assert.equal(applyBodyLineFix(body, { msg: '', fixType: 'demote-h1', lineIdx: 5 }), body);
});

test('applyBodyLineFix re-serializes embedded SVG figures on the flagged line (E05 §5.6.4)', () => {
  const dirty = encodeSvgDataUri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>x</script><rect width="5" height="5"/></svg>'
  );
  const figure = `![Flow](${dirty}) {#fig-flow}`;
  const body = `Intro\n${figure}`;
  const out = applyBodyLineFix(body, { msg: '', fixType: 'sanitize-svg', lineIdx: 1 });
  assert.equal(out, `Intro\n${sanitizeSvgFiguresInLine(figure)}`);
  assert.notEqual(out, body);
});

test('applyBodyLineFix leaves bodies unchanged for non-line fixes', () => {
  const body = '# Title';
  assert.equal(applyBodyLineFix(body, { msg: '', fieldId: 'cov-approver' }), body);
  assert.equal(applyBodyLineFix(body, { msg: '', fixType: 'demote-h1' }), body);
  assert.equal(isBodyLineFix({ msg: '', lineIdx: 0 }), false);
  assert.equal(isBodyLineFix({ msg: '', fixType: 'sanitize-svg', lineIdx: 0 }), true);
});

test('applyDraftLineFix sanitizes asset:<id> SVG figures inside draft.assets while keeping prose compact', () => {
  const dirty = encodeSvgDataUri(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><script>x</script><rect width="5" height="5" fill="#FF0000"/></svg>'
  );
  const body = 'Intro\n![Flow](asset:flow.svg) {#fig-flow}';
  const assets = { 'flow.svg': dirty };

  const fixed = applyDraftLineFix(body, assets, {
    msg: '',
    fixType: 'sanitize-svg',
    lineIdx: 1,
  });

  assert.equal(fixed.body, body);
  assert.ok(fixed.assets);
  assert.notEqual(fixed.assets['flow.svg'], dirty);
  assert.equal(auditSvgFigureSrc(fixed.assets['flow.svg'])?.ok, true);
});
