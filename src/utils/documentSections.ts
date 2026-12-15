import { DocumentSection, FigureAssetMap, PreflightIssue } from '../types/pageworks';
import { auditSvgFigureSrc, encodeSvgDataUri, sanitizeSvgFiguresInLine } from './diagramSvg';
import { getFigureAssetId, isFigureAssetRef } from './figures';

// Pure Formal Document section-list operations used by `DocumentEditor`:
// chapter renumbering, reordering, duplicate/delete, chapter & appendix
// insertion, and line-level preflight quick-fixes. Every function returns a
// new array/string and never mutates its input.

export type ChapterMoveAction = 'move-top' | 'move-up' | 'move-down' | 'move-bottom';
export type ChapterAction = ChapterMoveAction | 'duplicate' | 'delete';

/** Renumbers `chapters` group sections 1..n in list order. */
export function renumberChapters(list: DocumentSection[]): DocumentSection[] {
  let chNum = 0;
  return list.map((sec) => {
    if (sec.group === 'chapters') {
      chNum += 1;
      return { ...sec, num: String(chNum) };
    }
    return sec;
  });
}

/** List indices of every `chapters` group section. */
export function getChapterIndices(list: DocumentSection[]): number[] {
  return list.map((s, idx) => (s.group === 'chapters' ? idx : -1)).filter((i) => i >= 0);
}

/** Moves the section at `fromIdx` to `toIdx` and renumbers chapters. */
export function moveSection(
  list: DocumentSection[],
  fromIdx: number,
  toIdx: number
): DocumentSection[] {
  const next = [...list];
  const [moved] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, moved);
  return renumberChapters(next);
}

/**
 * Moves a chapter up, down, to top, or to bottom within the `chapters` group
 * and renumbers chapters. Returns `list` unchanged on boundary no-ops, unknown
 * ids, or non-chapter sections.
 */
export function moveChapter(
  list: DocumentSection[],
  chapterId: string,
  action: ChapterMoveAction
): DocumentSection[] {
  const chIndices = getChapterIndices(list);
  const curSecIdx = list.findIndex((s) => s.id === chapterId);
  const chapterPos = chIndices.indexOf(curSecIdx);
  if (chapterPos === -1) return list;

  let targetIdx = curSecIdx;
  if (action === 'move-top') {
    targetIdx = chIndices[0];
  } else if (action === 'move-up') {
    targetIdx = chapterPos > 0 ? chIndices[chapterPos - 1] : curSecIdx;
  } else if (action === 'move-down') {
    targetIdx = chapterPos < chIndices.length - 1 ? chIndices[chapterPos + 1] : curSecIdx;
  } else if (action === 'move-bottom') {
    targetIdx = chIndices[chIndices.length - 1];
  }

  if (targetIdx === curSecIdx) return list;
  return moveSection(list, curSecIdx, targetIdx);
}

/**
 * Drag-to-reorder: moves `draggedId` to `targetId`'s position.
 * Returns `null` when either id is missing or both are the same section.
 */
export function reorderSections(
  list: DocumentSection[],
  draggedId: string,
  targetId: string
): DocumentSection[] | null {
  const fromIdx = list.findIndex((s) => s.id === draggedId);
  const toIdx = list.findIndex((s) => s.id === targetId);
  if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return null;
  return moveSection(list, fromIdx, toIdx);
}

/** Inserts a `(Copy)` of `orig` right after `afterIdx` under `copyId`. */
export function duplicateChapterAt(
  list: DocumentSection[],
  afterIdx: number,
  orig: DocumentSection,
  copyId: string
): DocumentSection[] {
  const next = [...list];
  next.splice(afterIdx + 1, 0, {
    id: copyId,
    group: 'chapters',
    num: '',
    label: `${orig.label} (Copy)`,
    type: 'prose',
    body: orig.body,
  });
  return renumberChapters(next);
}

/**
 * Removes `sectionId`, renumbers chapters, and keeps a valid active section
 * (the next section at the same position when the active one was removed).
 * Returns `null` when the section does not exist.
 */
export function removeSection(
  list: DocumentSection[],
  sectionId: string,
  activeId: string
): { sections: DocumentSection[]; activeId: string } | null {
  const idx = list.findIndex((s) => s.id === sectionId);
  if (idx === -1) return null;
  const next = [...list];
  next.splice(idx, 1);
  const renumbered = renumberChapters(next);
  const nextActive =
    activeId === sectionId
      ? (renumbered[Math.min(idx, renumbered.length - 1)] || renumbered[0]).id
      : activeId;
  return { sections: renumbered, activeId: nextActive };
}

/** Inserts a numbered `New Chapter` before the first back-matter section. */
export function insertNewChapter(list: DocumentSection[], id: string): DocumentSection[] {
  const next = [...list];
  let insertIdx = next.findIndex((s) => s.group === 'back');
  if (insertIdx === -1) insertIdx = next.length;
  const chCount = next.filter((s) => s.group === 'chapters').length + 1;
  next.splice(insertIdx, 0, {
    id,
    group: 'chapters',
    num: String(chCount),
    label: 'New Chapter',
    type: 'prose',
    body: `**${chCount}.1.1** Write chapter requirements here.`,
  });
  return renumberChapters(next);
}

/** Next appendix letter (A, B, C…) from the count of `app*` section ids. */
export function nextAppendixLetter(list: DocumentSection[]): string {
  const existingApps = list.filter((s) => s.id.startsWith('app'));
  return String.fromCharCode(65 + existingApps.length);
}

/** Inserts `Appendix <letter>` before the revision history section. */
export function insertAppendix(
  list: DocumentSection[],
  id: string,
  letter: string
): DocumentSection[] {
  const next = [...list];
  let insertIdx = next.findIndex((s) => s.id === 'history');
  if (insertIdx === -1) insertIdx = next.length;
  next.splice(insertIdx, 0, {
    id,
    group: 'back',
    label: `Appendix ${letter} — Supporting Material`,
    type: 'prose',
    body: `- [ ] Supporting item for Appendix ${letter}`,
  });
  return next;
}

/** Preflight fix types that rewrite a section body line (`applyBodyLineFix`). */
export function isBodyLineFix(item: PreflightIssue): boolean {
  return (
    typeof item.lineIdx === 'number' &&
    (item.fixType === 'insert-table-source' ||
      item.fixType === 'demote-h1' ||
      item.fixType === 'sanitize-svg')
  );
}

/**
 * Applies a body-rewriting preflight quick-fix at `item.lineIdx`:
 * `insert-table-source` (E05 table source line), `demote-h1` (`#` → `##`),
 * and `sanitize-svg` (E05 §5.6.4 diagram SVG re-serialization).
 * Returns `body` unchanged for any other issue.
 */
export function applyBodyLineFix(body: string, item: PreflightIssue): string {
  if (!isBodyLineFix(item)) return body;
  const lineIdx = item.lineIdx as number;
  const lines = body.split('\n');

  if (item.fixType === 'insert-table-source') {
    lines.splice(lineIdx + 1, 0, '', 'Source: Internal register.');
    return lines.join('\n');
  }

  if (lines[lineIdx] !== undefined) {
    lines[lineIdx] =
      item.fixType === 'demote-h1'
        ? lines[lineIdx].replace(/^#\s+/, '## ')
        : sanitizeSvgFiguresInLine(lines[lineIdx]);
  }
  return lines.join('\n');
}

/**
 * Applies a body-rewriting preflight quick-fix at `item.lineIdx`, updating
 * `assets` in place when `sanitize-svg` targets an `asset:<id>` SVG figure.
 */
export function applyDraftLineFix(
  body: string,
  assets: FigureAssetMap | undefined,
  item: PreflightIssue
): { body: string; assets: FigureAssetMap | undefined } {
  if (!isBodyLineFix(item)) return { body, assets };
  if (item.fixType !== 'sanitize-svg') {
    return { body: applyBodyLineFix(body, item), assets };
  }

  const lineIdx = item.lineIdx as number;
  const lines = body.split('\n');
  const line = lines[lineIdx];
  if (line === undefined) return { body, assets };

  let nextAssets = assets;
  if (assets && /asset:/i.test(line)) {
    for (const m of line.matchAll(/!\[[^\]]*\]\(([^)\s]+)/g)) {
      const src = m[1];
      if (!isFigureAssetRef(src)) continue;
      const assetId = getFigureAssetId(src);
      if (!assetId) continue;
      const dataUri = nextAssets?.[assetId];
      if (!dataUri) continue;
      const audit = auditSvgFigureSrc(dataUri);
      if (audit && !audit.ok && audit.svg) {
        nextAssets = { ...nextAssets, [assetId]: encodeSvgDataUri(audit.svg) };
      }
    }
  }

  lines[lineIdx] = sanitizeSvgFiguresInLine(line);
  return { body: lines.join('\n'), assets: nextAssets };
}
