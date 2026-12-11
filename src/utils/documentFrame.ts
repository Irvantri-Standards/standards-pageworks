// Pure page-frame rules for formal document output (TPL-E01-06 master parity).
// Geometry follows E01 §5.1–§5.2 and B04 §5.1.2; status marking follows
// E02 §5.2.2 and §5.3.2. Kept free of React so it stays testable with node:test.

import type { DocumentCover, DocumentSection, FormalDocumentDraft } from '../types/pageworks';
import { extractHeadingAnchor, getAppendixLetter } from './crossReferences';

/** CSS pixels per millimetre (96 px per inch). */
export const PX_PER_MM = 96 / 25.4;

export const A4_WIDTH_MM = 210;
export const A4_HEIGHT_MM = 297;
export const A4_WIDTH_PX = A4_WIDTH_MM * PX_PER_MM;
export const A4_HEIGHT_PX = A4_HEIGHT_MM * PX_PER_MM;

/** Body-page margins (top, right, bottom, left) in mm: body box is 170 × 225 mm. */
export const MAIN_PAGE_MARGINS_MM = { top: 40, right: 20, bottom: 32, left: 20 } as const;
export const MAIN_BODY_WIDTH_MM =
  A4_WIDTH_MM - MAIN_PAGE_MARGINS_MM.left - MAIN_PAGE_MARGINS_MM.right;
export const MAIN_BODY_HEIGHT_MM =
  A4_HEIGHT_MM - MAIN_PAGE_MARGINS_MM.top - MAIN_PAGE_MARGINS_MM.bottom;

export type PageRole = 'cover' | 'main' | 'back';

/** Cover and back page carry no running header or footer (E01 §5.5.11). */
export function getPageRole(sec: Pick<DocumentSection, 'type'>): PageRole {
  if (sec.type === 'form') return 'cover';
  if (sec.type === 'backpage') return 'back';
  return 'main';
}

export { getStatusTone, STATUS_TONES } from './statusTones';
export type { StatusTone } from './statusTones';

/**
 * E02 §5.3.2 verbatim banner notice for every non-Approved status, or `null`
 * for Approved documents.
 */
export function getStatusBannerText(status: string, version: string): string | null {
  const st = String(status || '').trim() || 'Draft';
  if (st === 'Approved') return null;
  const ver = String(version || '').trim();
  return `${st} — ${ver} | Non-Binding Working Copy. Do not distribute as an Approved baseline.`;
}

/** A03 §5.6.1 copyright line, with the year taken from an ISO issue date when present. */
export function getCopyrightLine(isoDate: string): string {
  const m = /^(\d{4})-\d{2}-\d{2}$/.exec(String(isoDate || '').trim());
  return m
    ? `© ${m[1]} Irvantri Standards Pte. Ltd. All rights reserved.`
    : '© Irvantri Standards Pte. Ltd. All rights reserved.';
}

/** Running-header section name: chapter, appendix and back-matter prose pages only. */
export function getRunningSectionName(sec: DocumentSection): string | null {
  if (sec.type === 'revisions') return sec.label;
  if (sec.type !== 'prose' || sec.group === 'front') return null;
  const label = sec.label.trim();
  return label || null;
}

/**
 * Per-document running-header section-name option (#186). Only an explicit
 * `false` turns it off, so drafts saved or imported without the field keep the
 * section name exactly as before.
 */
export function resolveShowRunningHeaderSection(
  draft: Pick<FormalDocumentDraft, 'showRunningHeaderSection'> | null | undefined
): boolean {
  return draft?.showRunningHeaderSection !== false;
}

/** Section name the page frame receives: `null` omits it from the running header. */
export function getRunningHeaderSectionName(
  sec: DocumentSection,
  showRunningHeaderSection: boolean
): string | null {
  return showRunningHeaderSection ? getRunningSectionName(sec) : null;
}

export interface CoverMetaField {
  label: string;
  value: string;
  mono: boolean;
}

/** Cover metadata panel, in master order: three columns by two rows (E01 §5.1.3). */
export function getCoverMetaFields(cover: DocumentCover): CoverMetaField[] {
  const v = (key: keyof DocumentCover) => String(cover[key] ?? '').trim() || '—';
  return [
    { label: 'Identifier', value: v('cov-id'), mono: true },
    { label: 'Version', value: v('cov-version'), mono: true },
    { label: 'Status', value: v('cov-status'), mono: false },
    { label: 'Issue date', value: v('cov-date'), mono: true },
    { label: 'Owner', value: v('cov-owner'), mono: false },
    { label: 'Approver', value: v('cov-approver'), mono: false },
  ];
}

export interface ContentsRow {
  key: string;
  level: 1 | 2;
  number: string;
  title: string;
  sectionId: string;
  /** Line of an H2 row in the section's Markdown body, so flowed pages resolve its page. */
  line?: number;
}

/**
 * E05 §5.8.2 Table of Contents rows (default depth: chapters and H2 sections): every
 * chapter with its numbered `##` sections, then appendices and other back-section
 * prose (appendix sections numbered `A.1`), then the revision history.
 * Headings inside fenced code blocks are ignored.
 */
export function getContentsRows(sections: DocumentSection[]): ContentsRow[] {
  const rows: ContentsRow[] = [];
  for (const sec of sections) {
    if (sec.type === 'revisions') {
      rows.push({ key: sec.id, level: 1, number: '', title: sec.label, sectionId: sec.id });
      continue;
    }
    if (sec.type !== 'prose' || sec.group === 'front') continue;
    const prefix = getAppendixLetter(sec) || (sec.group === 'chapters' ? (sec.num || '').trim() : '');
    rows.push({
      key: sec.id,
      level: 1,
      number: sec.group === 'chapters' ? (sec.num || '').trim() : '',
      title: sec.label,
      sectionId: sec.id,
    });
    if (!prefix) continue;
    let inFence = false;
    let h2 = 0;
    const bodyLines = String(sec.body || '').split(/\r?\n/);
    for (let lineIdx = 0; lineIdx < bodyLines.length; lineIdx += 1) {
      const line = bodyLines[lineIdx].trim();
      if (/^```/.test(line)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
      const m = /^##\s+(.+)$/.exec(line);
      if (!m) continue;
      h2 += 1;
      rows.push({
        key: `${sec.id}-h2-${h2}`,
        level: 2,
        number: `${prefix}.${h2}`,
        title: extractHeadingAnchor(m[1]).title,
        sectionId: sec.id,
        line: lineIdx,
      });
    }
  }
  return rows;
}
