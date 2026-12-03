// Authoring snippets that adapt to the document instead of inserting fixed
// sample values (defect audit M5): clause numbers follow the current chapter,
// sign-off dates are today, and cross-references point at a real anchor (E05 §5.7.2).

import type { DocumentSection } from '../types/pageworks';
import { buildCrossReferenceIndex, getAppendixLetter } from './crossReferences';

/** Next requirement-clause number for a chapter or appendix body, e.g. "2.1.3" or "A.1.2". */
export function getNextClauseNumber(sec: Pick<DocumentSection, 'id' | 'label' | 'num' | 'body'>): string {
  const prefix = getAppendixLetter(sec) || (sec.num || '').trim() || '1';
  const esc = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\*\\*${esc}\\.(\\d+)\\.(\\d+)\\*\\*`, 'g');
  let best: [number, number] | null = null;
  for (const m of String(sec.body || '').matchAll(re)) {
    const cur: [number, number] = [Number(m[1]), Number(m[2])];
    if (!best || cur[0] > best[0] || (cur[0] === best[0] && cur[1] > best[1])) best = cur;
  }
  return best ? `${prefix}.${best[0]}.${best[1] + 1}` : `${prefix}.1.1`;
}

export function buildClauseSnippet(sec: Pick<DocumentSection, 'id' | 'label' | 'num' | 'body'>): string {
  return `**${getNextClauseNumber(sec)}** New requirement clause.`;
}

/** Sign-off block dated today (C04 §5.2 ISO date). */
export function buildSignoffSnippet(todayIso: string): string {
  return '```signoff\nName: Full name\nRole: Approver\nDate: ' + todayIso + '\n```';
}

export function buildXrefSnippet(targetId: string): string {
  return `See [](#${targetId}) on page [](#${targetId} "page").`;
}

export interface XrefTargetOption {
  id: string;
  label: string;
  title: string;
}

/** Every anchor a cross-reference can point at, in document order. */
export function listXrefTargets(sections: DocumentSection[]): XrefTargetOption[] {
  const { anchors } = buildCrossReferenceIndex({ sections });
  return [...anchors.values()]
    .sort((a, b) => a.pageNum - b.pageNum || (a.lineIdx ?? 0) - (b.lineIdx ?? 0))
    .map((t) => ({ id: t.id, label: t.label, title: t.title }));
}
