// Cover field rules for formal documents: one place for each field's label,
// placeholder and character limit (E01 §5.5.4), the explicit empty marker used
// in output instead of invented sample values (AGENTS.md §2), and the active
// waiver disclosure (E02 §5.3.5). Pure, so node:test can cover it.

import type { DocumentCover } from '../types/pageworks';
import { isValidCalendarIsoDate } from './dateRules';

/** Shown wherever a cover value is blank. Never a made-up sample value. */
export const EMPTY_MARK = '—';

export type CoverTextKey = Exclude<keyof DocumentCover, 'cov-status' | 'cov-waiver'>;

export interface CoverFieldSpec {
  label: string;
  placeholder: string;
  maxLength: number;
  mono?: boolean;
}

/**
 * Character limits fit each value's box on the A4 cover and running header
 * (E01 §5.5.4). Title and subtitle are also measured on the rendered cover
 * (E01 §5.5.5), since their fit depends on word lengths.
 */
export const COVER_FIELDS: Readonly<Record<CoverTextKey, CoverFieldSpec>> = {
  'cov-title': {
    label: 'Title',
    placeholder: 'e.g. Supplier Onboarding Procedure',
    maxLength: 120,
  },
  'cov-subtitle': {
    label: 'Subtitle',
    placeholder: 'One sentence on what the document covers',
    maxLength: 200,
  },
  'cov-id': { label: 'Identifier', placeholder: 'e.g. PRC-014', maxLength: 24, mono: true },
  'cov-version': {
    label: 'Version',
    placeholder: 'vMAJOR.MINOR.ERRATA, e.g. v1.0.0',
    maxLength: 16,
    mono: true,
  },
  'cov-category': {
    label: 'Category',
    placeholder: 'Standard, Procedure, Policy…',
    maxLength: 40,
  },
  'cov-date': { label: 'Issue date', placeholder: 'YYYY-MM-DD', maxLength: 10, mono: true },
  'cov-next-review': {
    label: 'Next review',
    placeholder: 'YYYY-MM-DD',
    maxLength: 10,
    mono: true,
  },
  'cov-owner': { label: 'Owner', placeholder: 'Full name of the Owner', maxLength: 60 },
  'cov-approver': {
    label: 'Approver',
    placeholder: 'Full name of the Approver',
    maxLength: 60,
  },
  'cov-classification': {
    label: 'Classification',
    placeholder: 'Internal, Confidential, Public…',
    maxLength: 40,
  },
  'cov-waiver-id': {
    label: 'Waiver identifier',
    placeholder: 'REC-A04-001',
    maxLength: 11,
    mono: true,
  },
  'cov-waiver-expiry': {
    label: 'Waiver expiry date',
    placeholder: 'YYYY-MM-DD',
    maxLength: 10,
    mono: true,
  },
};

/** Trimmed cover value, or an empty string. */
export function coverText(cover: Partial<DocumentCover>, key: CoverTextKey | 'cov-status'): string {
  return String(cover[key] ?? '').trim();
}

/** Trimmed cover value for display, or the explicit empty marker. */
export function coverDisplay(
  cover: Partial<DocumentCover>,
  key: CoverTextKey | 'cov-status'
): string {
  return coverText(cover, key) || EMPTY_MARK;
}

export interface CoverIssue {
  msg: string;
  standard: string;
  fieldId: string;
}

/** Values longer than their field allows (for example from an import) block export. */
export function getCoverLengthIssues(cover: Partial<DocumentCover>): CoverIssue[] {
  const issues: CoverIssue[] = [];
  for (const [key, spec] of Object.entries(COVER_FIELDS) as [CoverTextKey, CoverFieldSpec][]) {
    const len = coverText(cover, key).length;
    if (len > spec.maxLength) {
      issues.push({
        msg: `${spec.label} is ${len} characters; it fits ${spec.maxLength}. Shorten it.`,
        standard: 'E01 §5.5.4',
        fieldId: key,
      });
    }
  }
  return issues;
}

export const WAIVER_ID_RE = /^REC-A04-(?!000)\d{3}$/;

/**
 * E02 §5.3.5: a document released under an active A04 waiver discloses the
 * Waiver identifier (REC-A04-001 to 999) and its expiry date (YYYY-MM-DD).
 */
export function getWaiverIssues(cover: Partial<DocumentCover>): CoverIssue[] {
  if (!cover['cov-waiver']) return [];
  const issues: CoverIssue[] = [];
  const id = coverText(cover, 'cov-waiver-id');
  const expiry = coverText(cover, 'cov-waiver-expiry');
  const issued = coverText(cover, 'cov-date');
  if (!WAIVER_ID_RE.test(id)) {
    issues.push({
      msg: `Waiver identifier "${id || '(empty)'}" must be an A04 record, REC-A04-001 to REC-A04-999.`,
      standard: 'E02 §5.3.5',
      fieldId: 'cov-waiver-id',
    });
  }
  if (!isValidCalendarIsoDate(expiry)) {
    issues.push({
      msg: `Waiver expiry date "${expiry || '(empty)'}" must be a valid ISO 8601 date (YYYY-MM-DD).`,
      standard: 'E02 §5.3.5',
      fieldId: 'cov-waiver-expiry',
    });
  } else if (isValidCalendarIsoDate(issued) && expiry < issued) {
    issues.push({
      msg: `Waiver expired on ${expiry}, before the issue date (${issued}). Renew the waiver or remove it.`,
      standard: 'E02 §5.3.5',
      fieldId: 'cov-waiver-expiry',
    });
  }
  return issues;
}

/** Cover disclosure for an active waiver, or null when none applies. */
export function getWaiverDisclosure(cover: Partial<DocumentCover>): string | null {
  if (!cover['cov-waiver']) return null;
  return `Waiver ${coverDisplay(cover, 'cov-waiver-id')} · expires ${coverDisplay(cover, 'cov-waiver-expiry')}`;
}
