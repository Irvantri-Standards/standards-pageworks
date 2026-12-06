import { DocumentSection } from '../types/pageworks';
import { ExpandedA4Page } from './markdownTable';
import { GlobalPreflightIssue, parseExportPageRange } from './preflight';

export type ExportScopeMode = 'all' | 'section' | 'pages';

export interface DocumentExportScopeInput {
  scopeMode: ExportScopeMode;
  selectedSectionId: string;
  pageRangeInput: string;
  printableSections: DocumentSection[];
  expandedPrintablePages: ExpandedA4Page[];
  allIssues: GlobalPreflightIssue[];
  excludedCount: number;
}

export interface DocumentExportScopeResult {
  invalidRange: boolean;
  scopedIssues: GlobalPreflightIssue[];
  scopeLabel: string;
  readyMsg: string;
  digitalDesc: string;
  printPages: ExpandedA4Page[];
  parsedPagesLabel: string;
  parsedPagesCount: number;
  sectionTitle: string;
  sectionPage: number;
}

/**
 * Pure computation of scoped pages, preflight checks, and status copy shared between
 * the docked DocumentExportPanel and the direct-child `#print-export-root`.
 */
export function computeDocumentExportScope({
  scopeMode,
  selectedSectionId,
  pageRangeInput,
  printableSections,
  expandedPrintablePages,
  allIssues,
  excludedCount,
}: DocumentExportScopeInput): DocumentExportScopeResult {
  const totalPages = expandedPrintablePages.length;

  if (scopeMode === 'section') {
    const sec =
      printableSections.find((s) => s.id === selectedSectionId) || printableSections[0];
    const secPages = sec
      ? expandedPrintablePages.filter((p) => p.sec.id === sec.id)
      : ([] as ExpandedA4Page[]);
    const firstPageNum = secPages[0]?.pageNum ?? 1;
    const pageRangeText =
      secPages.length > 1
        ? `${firstPageNum}–${secPages[secPages.length - 1].pageNum}`
        : `${firstPageNum}`;
    const secTitle = sec ? (sec.num ? `${sec.num}. ${sec.label}` : sec.label) : 'Section';
    const scopedIssues = sec
      ? allIssues.filter((entry) => entry.sec.id === sec.id)
      : [];
    return {
      invalidRange: false,
      scopedIssues,
      scopeLabel: `Excerpt · p. ${pageRangeText}`,
      readyMsg: `No open checks in ${secTitle} (p. ${pageRangeText}) — ready for excerpt export`,
      digitalDesc: `Prints ${secTitle} only with original page numbers.`,
      printPages: secPages,
      parsedPagesLabel: pageRangeText,
      parsedPagesCount: secPages.length,
      sectionTitle: secTitle,
      sectionPage: firstPageNum,
    };
  }

  if (scopeMode === 'pages') {
    const parsed = parseExportPageRange(pageRangeInput, Math.max(1, totalPages));
    if (!parsed.valid || totalPages === 0) {
      return {
        invalidRange: true,
        scopedIssues: [],
        scopeLabel: 'Invalid range',
        readyMsg: '',
        digitalDesc: 'Prints selected page(s) as an excerpt with original page numbers.',
        printPages: [],
        parsedPagesLabel: '',
        parsedPagesCount: 0,
        sectionTitle: '',
        sectionPage: 1,
      };
    }
    const selectedPages = parsed.pages
      .map((p) => expandedPrintablePages[p - 1])
      .filter((x): x is ExpandedA4Page => Boolean(x));
    const targetSecIds = new Set(selectedPages.map((p) => p.sec.id));
    const scopedIssues = allIssues.filter((entry) => targetSecIds.has(entry.sec.id));
    return {
      invalidRange: false,
      scopedIssues,
      scopeLabel: `Excerpt · p. ${parsed.label}`,
      readyMsg: `No open checks on page${parsed.pages.length > 1 ? 's' : ''} ${parsed.label} — ready for excerpt export`,
      digitalDesc: 'Prints selected page(s) as an excerpt with original page numbers.',
      printPages: selectedPages,
      parsedPagesLabel: parsed.label,
      parsedPagesCount: parsed.pages.length,
      sectionTitle: '',
      sectionPage: 1,
    };
  }

  const printableIdSet = new Set(printableSections.map((s) => s.id));
  const fullIssues = allIssues.filter((entry) => printableIdSet.has(entry.sec.id));
  return {
    invalidRange: false,
    scopedIssues: fullIssues,
    scopeLabel:
      excludedCount > 0
        ? `${totalPages} pages · ${excludedCount} excluded`
        : `Full (${totalPages} ${totalPages === 1 ? 'page' : 'pages'})`,
    readyMsg: 'All normative preflight checks pass — ready for Digital PDF export',
    digitalDesc: 'Choose Save as PDF, A4, Margins: None, Background graphics: On.',
    printPages: expandedPrintablePages,
    parsedPagesLabel: `1–${totalPages}`,
    parsedPagesCount: totalPages,
    sectionTitle: '',
    sectionPage: 1,
  };
}
