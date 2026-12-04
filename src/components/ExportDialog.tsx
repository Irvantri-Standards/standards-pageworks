import { coverText } from '../utils/coverFields';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BackpageSettings,
  DistributionRow,
  DocumentCover,
  DocumentSection,
  FormalDocumentDraft,
  PreflightIssue,
  RevisionRow,
} from '../types/pageworks';
import {
  buildDraftExportPayload,
  buildFormalDocumentMarkdown,
  downloadBlobFile,
  downloadJsonFile,
  downloadTextFile,
  getPrintableSections,
  sanitizeFilenamePart,
  triggerScopedPrint,
} from '../utils/exportFiles';
import { buildCrossReferenceIndex } from '../utils/crossReferences';
import { findRasterFiguresInSections } from '../utils/figures';
import { DocumentFlow, ExpandedA4Page, expandSectionsToA4Pages } from '../utils/markdownTable';
import { GlobalPreflightIssue, parseExportPageRange } from '../utils/preflight';
import { getPageRole, getRunningSectionName } from '../utils/documentFrame';
import { A4PageFrame } from './A4PageFrame';
import { A4SheetContent } from './A4SheetContent';
import { CustomSelect } from './CustomSelect';
import { CheckCircleIcon, CloseIcon, WarningIcon } from './Icons';

export type ExportScopeMode = 'all' | 'section' | 'pages';

interface ExportDialogProps {
  open: boolean;
  onClose: () => void;
  draft?: FormalDocumentDraft;
  sections: DocumentSection[];
  cover: DocumentCover;
  distributionRows: DistributionRow[];
  revisionRows: RevisionRow[];
  backpageSettings: BackpageSettings;
  allIssues: GlobalPreflightIssue[];
  onFixIssue: (sec: DocumentSection, item: PreflightIssue) => void;
  /** Measured page breaks from A4FlowMeasurer (the same ones the preview uses). */
  flow?: DocumentFlow;
}

export function ExportDialog({
  open,
  onClose,
  draft,
  sections,
  cover,
  distributionRows,
  revisionRows,
  backpageSettings,
  allIssues,
  onFixIssue,
  flow,
}: ExportDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const finishInputRef = useRef<HTMLInputElement>(null);
  const [scopeMode, setScopeMode] = useState<ExportScopeMode>('all');
  const [selectedSectionId, setSelectedSectionId] = useState<string>(
    sections[0]?.id || 'cover'
  );
  const [pageRangeInput, setPageRangeInput] = useState<string>('1');
  const [confirmedMsg, setConfirmedMsg] = useState<string | null>(null);
  const [lastPrintVariant, setLastPrintVariant] = useState<'doc' | 'doc-press'>('doc');
  const [finishNotice, setFinishNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [isFinishing, setIsFinishing] = useState(false);
  const [pressPreviewOpen, setPressPreviewOpen] = useState(false);
  const [pressPreviewIdx, setPressPreviewIdx] = useState(0);

  // Only include sections enabled via "Include in PDF" (matches A4PreviewPane)
  const printableSections = useMemo(
    () =>
      getPrintableSections(sections, {
        distIncludePdf: draft?.distIncludePdf,
        revIncludePdf: draft?.revIncludePdf,
        backpageIncludePdf: backpageSettings.includeInPdf,
      }),
    [sections, draft?.distIncludePdf, draft?.revIncludePdf, backpageSettings.includeInPdf]
  );
  const excludedCount = sections.length - printableSections.length;

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      setConfirmedMsg(null);
      setFinishNotice(null);
      setPressPreviewOpen(false);
      setPressPreviewIdx(0);
      if (!printableSections.some((s) => s.id === selectedSectionId)) {
        setSelectedSectionId(printableSections[0]?.id || sections[0]?.id || 'cover');
      }
      dlg.showModal();
    } else if (!open && dlg.open) {
      setPressPreviewOpen(false);
      dlg.close();
    }
  }, [open, printableSections, sections, selectedSectionId]);

  useEffect(() => {
    setConfirmedMsg(null);
    setPressPreviewIdx(0);
  }, [scopeMode, selectedSectionId, pageRangeInput, allIssues]);

  const expandedPrintablePages = useMemo(
    () => expandSectionsToA4Pages(printableSections, flow),
    [printableSections, flow]
  );

  const xrefIndex = useMemo(
    () =>
      buildCrossReferenceIndex({
        sections: printableSections,
        expandedPages: expandedPrintablePages,
      }),
    [printableSections, expandedPrintablePages]
  );

  const totalPages = expandedPrintablePages.length;

  const sectionOptions = useMemo(
    () =>
      printableSections.map((s) => {
        const title = s.num ? `${s.num}. ${s.label}` : s.label;
        const secPages = expandedPrintablePages.filter((p) => p.sec.id === s.id);
        const pageLabel =
          secPages.length > 1
            ? `p. ${secPages[0].pageNum}–${secPages[secPages.length - 1].pageNum}`
            : `p. ${secPages[0]?.pageNum ?? 1}`;
        return {
          value: s.id,
          label: `${title} (${pageLabel})`,
        };
      }),
    [printableSections, expandedPrintablePages]
  );

  const printableIdSet = useMemo(
    () => new Set(printableSections.map((s) => s.id)),
    [printableSections]
  );

  const scopeComputation = useMemo(() => {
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
        readyMsg: `No open checks in ${secTitle} (p. ${pageRangeText}) — ready for excerpt export (real page numbers preserved)`,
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
          scopedIssues: [] as GlobalPreflightIssue[],
          scopeLabel: 'Invalid range',
          readyMsg: '',
          digitalDesc: 'Prints selected page(s) as an excerpt with original page numbers.',
          printPages: [] as ExpandedA4Page[],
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
      const scopedIssues = allIssues.filter((entry) =>
        targetSecIds.has(entry.sec.id)
      );
      return {
        invalidRange: false,
        scopedIssues,
        scopeLabel: `Excerpt · p. ${parsed.label}`,
        readyMsg: `No open checks on page${parsed.pages.length > 1 ? 's' : ''} ${parsed.label} — ready for excerpt export (real page numbers preserved)`,
        digitalDesc: 'Prints selected page(s) as an excerpt with original page numbers.',
        printPages: selectedPages,
        parsedPagesLabel: parsed.label,
        parsedPagesCount: parsed.pages.length,
        sectionTitle: '',
        sectionPage: 1,
      };
    }

    const fullIssues = allIssues.filter((entry) => printableIdSet.has(entry.sec.id));
    return {
      invalidRange: false,
      scopedIssues: fullIssues,
      scopeLabel:
        excludedCount > 0
          ? `Full document (${totalPages} pages · ${excludedCount} excluded)`
          : `Full document (${totalPages} pages)`,
      readyMsg: 'All normative preflight checks pass — ready for Digital PDF export',
      digitalDesc: 'In the print dialog choose Save as PDF, A4, Margins: None, Background graphics: On.',
      printPages: expandedPrintablePages,
      parsedPagesLabel: `1–${totalPages}`,
      parsedPagesCount: totalPages,
      sectionTitle: '',
      sectionPage: 1,
    };
  }, [
    scopeMode,
    selectedSectionId,
    pageRangeInput,
    printableSections,
    expandedPrintablePages,
    printableIdSet,
    excludedCount,
    allIssues,
    totalPages,
  ]);

  const { invalidRange, scopedIssues, scopeLabel, readyMsg, digitalDesc } =
    scopeComputation;
  const scopedTotal = scopedIssues.length;
  const digitalBlocked = invalidRange || scopedTotal > 0 || scopeComputation.printPages.length === 0;
  const isApproved = (cover['cov-status'] || '').trim() === 'Approved';
  const rasterFigures = useMemo(() => {
    const seen = new Set<string>();
    const uniqueSections: DocumentSection[] = [];
    for (const page of scopeComputation.printPages) {
      if (!seen.has(page.sec.id)) {
        seen.add(page.sec.id);
        uniqueSections.push(page.sec);
      }
    }
    return findRasterFiguresInSections(uniqueSections, draft?.assets);
  }, [scopeComputation.printPages, draft?.assets]);
  const hasRasterFigures = rasterFigures.length > 0;
  const pressBlocked = digitalBlocked || !isApproved || hasRasterFigures;

  // Export is blocked until these are filled in (preflight), so no stand-in values are needed.
  const title = coverText(cover, 'cov-title');
  const code = coverText(cover, 'cov-id');
  const ver = coverText(cover, 'cov-version');
  const status = (cover['cov-status'] || 'Draft').trim();
  const owner = coverText(cover, 'cov-owner');
  const fileStem = sanitizeFilenamePart(code || title, 'document');

  const handlePrintPdf = (kind: 'digital' | 'press') => {
    if (kind === 'digital' && digitalBlocked) return;
    if (kind === 'press' && pressBlocked) return;

    const variant = kind === 'press' ? 'doc-press' : 'doc';
    setLastPrintVariant(variant);

    const prefix = kind === 'press' ? 'Press A4 PDF (3 mm bleed)' : 'Digital A4 PDF';
    let msg = `${prefix} print dialog opened for ${code} ${ver}. Choose Save as PDF, Margins: None, Background graphics: On.`;
    if (scopeMode === 'section') {
      msg = `${prefix} excerpt (${scopeComputation.sectionTitle}, p. ${scopeComputation.parsedPagesLabel} of ${totalPages}) sent to print dialog.`;
    } else if (scopeMode === 'pages') {
      msg = `${prefix} excerpt (page${scopeComputation.parsedPagesCount > 1 ? 's' : ''} ${scopeComputation.parsedPagesLabel} of ${totalPages}) sent to print dialog.`;
    }
    setConfirmedMsg(msg);
    triggerScopedPrint(variant);
  };

  const handleFinishSavedPdf = async (file: File) => {
    setIsFinishing(true);
    setFinishNotice(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const seenBookmarkSecIds = new Set<string>();
      const bookmarks: { title: string; pageNumber: number }[] = [];
      scopeComputation.printPages.forEach((page, idx) => {
        if (seenBookmarkSecIds.has(page.sec.id)) return;
        seenBookmarkSecIds.add(page.sec.id);
        bookmarks.push({
          title: page.sec.num ? `${page.sec.num}. ${page.sec.label}` : page.sec.label,
          pageNumber: idx + 1,
        });
      });
      const { finishPdfBytes } = await import('../utils/pdfFinish');
      const finishedBytes = await finishPdfBytes(bytes, {
        title: `${code} · ${title}`,
        author: owner,
        subject: `${status} · ${ver} · ${coverText(cover, 'cov-classification')}`,
        keywords: ['Irvantri Standards', code, ver, status],
        language: 'en-US',
        bookmarks,
      });
      const outName = `${fileStem}-${sanitizeFilenamePart(ver, 'v1')}-finished.pdf`;
      downloadBlobFile(new Blob([new Uint8Array(finishedBytes)], { type: 'application/pdf' }), outName);
      setFinishNotice({
        kind: 'ok',
        text: `Downloaded "${outName}" with ISO 32000-1 metadata, language tag, and ${bookmarks.length} bookmarks.`,
      });
    } catch {
      setFinishNotice({
        kind: 'err',
        text: 'Could not read that PDF file. Please choose a PDF saved from the Print dialog.',
      });
    } finally {
      setIsFinishing(false);
    }
  };

  const handleDownloadJson = () => {
    const payload = draft
      ? buildDraftExportPayload(draft, backpageSettings)
      : {
          docId: `doc-${Date.now()}`,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          activeId: sections[0]?.id || 'cover',
          cover,
          sections,
          distributionRows,
          revisionRows,
          backpageSettings,
        };
    const filename = `${fileStem}.pageworks.json`;
    downloadJsonFile(payload, filename);
    setFinishNotice({ kind: 'ok', text: `Saved "${filename}".` });
  };

  const handleDownloadMarkdown = () => {
    const md = buildFormalDocumentMarkdown({
      cover,
      sections,
      distributionRows,
      revisionRows,
      backpageSettings,
      distIncludePdf: draft?.distIncludePdf,
      revIncludePdf: draft?.revIncludePdf,
      assets: draft?.assets,
    });
    const filename = `${fileStem}.md`;
    downloadTextFile(md, filename, 'text/markdown;charset=utf-8');
    setFinishNotice({ kind: 'ok', text: `Exported "${filename}".` });
  };

  return (
    <>
      <dialog
        ref={dialogRef}
        id="export-dialog"
        aria-labelledby="export-dialog-title"
        aria-describedby="export-dialog-desc"
        onClick={(e) => {
          if (e.target === dialogRef.current) onClose();
        }}
        onCancel={(e) => {
          e.preventDefault();
          onClose();
        }}
        className="m-auto w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-lg bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted shadow-dialog p-space-6"
      >
        <div className="flex items-start justify-between gap-space-4 mb-space-4">
          <div>
            <h2
              id="export-dialog-title"
              className="font-headline text-headline-md text-light-deep dark:text-dark-deep"
            >
              Export Document
            </h2>
            <p
              id="export-dialog-desc"
              className="text-body-md text-text-muted dark:text-dark-on-surface-muted mt-space-1"
            >
              Choose export scope, print to PDF, finish metadata &amp; bookmarks, or save local copies.
            </p>
          </div>
          <button
            id="btn-close-export"
            type="button"
            onClick={onClose}
            aria-label="Close export dialog"
            className="min-h-space-11 min-w-space-11 inline-flex items-center justify-center rounded-sm hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

        <input
          ref={finishInputRef}
          id="input-finish-pdf"
          type="file"
          accept="application/pdf,.pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              void handleFinishSavedPdf(file);
            }
            e.target.value = '';
          }}
        />

        <div className="flex flex-col gap-space-4">
          <div className="p-space-4 bg-light-canvas dark:bg-dark-canvas border border-border-subtle dark:border-dark-surface-muted rounded-md flex flex-col gap-space-3">
            <div className="flex items-center justify-between gap-space-2">
              <span className="text-label-lg text-light-deep dark:text-dark-deep">
                Export scope
              </span>
              <span
                id="export-scope-badge"
                className="font-code text-code-md text-text-muted dark:text-dark-on-surface-muted"
              >
                {scopeLabel}
              </span>
            </div>

            <div
              role="radiogroup"
              aria-label="Export scope"
              className="grid grid-cols-3 gap-space-1 p-space-1 bg-light-surface-muted dark:bg-dark-surface-muted rounded-sm"
            >
              {(
                [
                  { id: 'all', label: 'All sections' },
                  { id: 'section', label: 'Section only' },
                  { id: 'pages', label: 'Page(s) only' },
                ] as const
              ).map((opt) => {
                const active = scopeMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setScopeMode(opt.id)}
                    className={
                      active
                        ? 'min-h-space-11 px-space-2 rounded-sm bg-light-surface dark:bg-dark-surface text-light-primary dark:text-dark-primary text-label-lg shadow-sm focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary focus-visible:outline-offset-[1px]'
                        : 'min-h-space-11 px-space-2 rounded-sm text-text-muted dark:text-dark-on-surface-muted text-label-lg hover:text-light-on-surface dark:hover:text-dark-on-surface focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary focus-visible:outline-offset-[1px]'
                    }
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {scopeMode === 'section' && (
              <div
                id="export-scope-section-wrap"
                className="flex flex-col gap-space-2 pt-space-1"
              >
                <span
                  id="export-section-label"
                  className="text-label-sm text-text-muted dark:text-dark-on-surface-muted"
                >
                  Section to export
                </span>
                <CustomSelect
                  triggerId="export-section-trigger"
                  ariaLabelledBy="export-section-label"
                  value={selectedSectionId}
                  options={sectionOptions}
                  onChange={(val) => setSelectedSectionId(val)}
                  triggerClassName="bg-light-surface dark:bg-dark-surface"
                  listboxClassName="max-h-56 overflow-y-auto z-50"
                />
                <p className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                  Exports as an excerpt with original page numbers preserved.
                </p>
              </div>
            )}

            {scopeMode === 'pages' && (
              <div
                id="export-scope-pages-wrap"
                className="flex flex-col gap-space-2 pt-space-1"
              >
                <div className="flex items-center justify-between gap-space-2">
                  <label
                    htmlFor="export-page-range"
                    className="text-label-sm text-text-muted dark:text-dark-on-surface-muted"
                  >
                    Pages
                  </label>
                  <span
                    id="export-pages-hint"
                    className="font-code text-code-md text-text-muted dark:text-dark-on-surface-muted tabular-nums"
                  >
                    Pages 1–{totalPages}
                  </span>
                </div>
                <input
                  id="export-page-range"
                  type="text"
                  value={pageRangeInput}
                  placeholder="e.g. 6, 6–7 or 1, 3"
                  autoComplete="off"
                  spellCheck={false}
                  aria-invalid={invalidRange || undefined}
                  aria-describedby={invalidRange ? 'export-pages-hint export-pages-error' : 'export-pages-hint'}
                  onChange={(e) => setPageRangeInput(e.target.value)}
                  className={`min-h-space-11 px-space-3 bg-light-surface dark:bg-dark-surface border rounded-sm font-code text-code-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] ${
                    invalidRange
                      ? 'border-status-danger dark:border-dark-danger'
                      : 'border-border-default dark:border-dark-surface-muted'
                  }`}
                />
                {invalidRange && (
                  <p
                    id="export-pages-error"
                    className="text-label-sm text-status-danger dark:text-dark-danger"
                  >
                    Enter pages between 1 and {totalPages}: a page, a range or a comma list (e.g. 1, 2–4).
                  </p>
                )}
                <p className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                  Exports selected pages as an excerpt with original page numbers preserved.
                </p>
              </div>
            )}
          </div>

          {invalidRange ? (
            <div
              id="export-checks-box"
              role="alert"
              className="p-space-4 bg-light-warning-bg dark:bg-dark-warning-bg rounded-md border border-status-warning/20 flex items-center gap-space-2"
            >
              <WarningIcon className="w-4 h-4 text-status-warning shrink-0" />
              <p className="text-label-lg text-light-on-warning-bg dark:text-dark-on-warning-bg">
                Enter valid pages (1–{totalPages}) to run scoped checks
              </p>
            </div>
          ) : confirmedMsg ? (
            <div
              id="export-checks-box"
              role="status"
              className="p-space-4 bg-light-success-bg dark:bg-dark-success-bg rounded-md border border-status-success/25 flex items-center justify-between gap-space-3"
            >
              <div className="flex items-center gap-space-2 min-w-0">
                <CheckCircleIcon className="w-4 h-4 text-status-success shrink-0" />
                <p className="text-body-md text-light-on-success-bg dark:text-dark-on-success-bg">
                  {confirmedMsg}
                </p>
              </div>
              <button
                type="button"
                onClick={() => triggerScopedPrint(lastPrintVariant)}
                className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 px-space-3 rounded-sm bg-light-surface dark:bg-dark-surface border border-status-success/30 text-label-lg text-light-on-success-bg dark:text-dark-on-success-bg whitespace-nowrap shrink-0 hover:opacity-90"
              >
                Print again
              </button>
            </div>
          ) : scopedTotal === 0 ? (
            <div
              id="export-checks-box"
              role="status"
              className="p-space-4 bg-light-success-bg dark:bg-dark-success-bg rounded-md border border-status-success/25 flex items-center gap-space-2"
            >
              <CheckCircleIcon className="w-4 h-4 text-status-success shrink-0" />
              <p className="text-label-lg text-light-on-success-bg dark:text-dark-on-success-bg">
                {readyMsg}
              </p>
            </div>
          ) : (
            <div
              id="export-checks-box"
              role="alert"
              className="p-space-4 bg-light-warning-bg dark:bg-dark-warning-bg rounded-md border border-status-warning/20 flex flex-col gap-space-2 max-h-48 overflow-y-auto"
            >
              <p className="text-label-lg text-light-on-warning-bg dark:text-dark-on-warning-bg">
                {scopedTotal} check{scopedTotal === 1 ? '' : 's'} remaining in selected scope
              </p>
              {scopedIssues.map(({ sec, item }, idx) => (
                <div key={idx} className="flex items-center justify-between gap-space-2">
                  <span className="text-body-md text-light-on-surface dark:text-dark-on-surface">
                    {sec.num ? `Chapter ${sec.num}` : sec.label}: {item.msg}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      setTimeout(() => onFixIssue(sec, item), 30);
                    }}
                    className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 px-space-3 text-label-lg text-light-primary dark:text-dark-primary hover:underline shrink-0"
                  >
                    Fix
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Step 1: Digital PDF Print */}
          <div
            id="digital-pdf-card"
            className={`p-space-4 bg-light-canvas dark:bg-dark-canvas border border-border-subtle dark:border-dark-surface-muted rounded-md flex items-center justify-between gap-space-4`}
          >
            <div>
              <p className="text-label-lg text-light-deep dark:text-dark-deep">
                Step 1 · Print Digital PDF (A4)
              </p>
              <p
                id="digital-pdf-desc"
                className="text-body-md text-text-muted dark:text-dark-on-surface-muted"
              >
                {digitalDesc}
              </p>
            </div>
            <button
              id="btn-print-digital-pdf"
              type="button"
              disabled={digitalBlocked}
              onClick={() => handlePrintPdf('digital')}
              className={`focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] ${
                digitalBlocked
                  ? 'min-h-space-11 px-space-4 bg-light-surface-muted dark:bg-dark-surface-muted text-text-muted rounded-sm text-label-lg shrink-0 cursor-not-allowed whitespace-nowrap'
                  : 'min-h-space-11 px-space-4 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary rounded-sm text-label-lg shrink-0 hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover whitespace-nowrap'
              }`}
            >
              {invalidRange ? 'Invalid range' : digitalBlocked ? 'Blocked' : 'Print to PDF'}
            </button>
          </div>

          {/* Step 2: Finish Saved PDF (ISO 32000-1 Metadata & Bookmarks) */}
          <div className="p-space-4 bg-light-canvas dark:bg-dark-canvas border border-border-subtle dark:border-dark-surface-muted rounded-md flex items-center justify-between gap-space-4">
            <div>
              <p className="text-label-lg text-light-deep dark:text-dark-deep">
                Step 2 · Finish saved PDF
              </p>
              <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                Adds ISO 32000-1 title, author, language, section bookmarks, and PDF TrimBox/BleedBox on 230 × 317 mm press sheets.
              </p>
            </div>
            <button
              id="btn-finish-pdf"
              type="button"
              disabled={isFinishing || digitalBlocked}
              onClick={() => finishInputRef.current?.click()}
              className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 px-space-4 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted rounded-sm text-label-lg shrink-0 hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint whitespace-nowrap"
            >
              {isFinishing ? 'Finishing…' : 'Choose saved PDF…'}
            </button>
          </div>

          {/* Commercial Press PDF */}
          <div className="p-space-4 bg-light-canvas dark:bg-dark-canvas border border-border-subtle dark:border-dark-surface-muted rounded-md flex flex-col gap-space-3">
            <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-space-4">
              <div>
                <p className="text-label-lg text-light-deep dark:text-dark-deep">
                  Press PDF (3 mm bleed)
                </p>
                <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                  {!isApproved
                    ? 'Available only when document status is Approved.'
                    : hasRasterFigures
                      ? `Blocked for Press PDF (E05 §5.6.2): replace raster PNG/JPEG figure${rasterFigures.length === 1 ? '' : 's'} (${rasterFigures.map((r) => r.alt).slice(0, 2).join(', ')}) with vector SVG.`
                      : '230 × 317 mm sRGB press proof (A4 trim, 3 mm bleed, 3 mm-offset crop marks). Finish in Step 2 for PDF TrimBox/BleedBox, or use tools/press_export.py for CMYK PDF/X-4.'}
                </p>
              </div>
              <div className="flex items-center gap-space-2 shrink-0">
                <button
                  id="btn-press-preview"
                  type="button"
                  disabled={scopeComputation.printPages.length === 0}
                  aria-expanded={pressPreviewOpen}
                  onClick={() => setPressPreviewOpen((prev) => !prev)}
                  className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 px-space-3 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted rounded-sm text-label-lg hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {pressPreviewOpen ? 'Hide Press Preview' : 'Press Preview'}
                </button>
                <button
                  id="btn-print-press-pdf"
                  type="button"
                  disabled={pressBlocked}
                  onClick={() => handlePrintPdf('press')}
                  className={`focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] ${
                    pressBlocked
                      ? 'min-h-space-11 px-space-4 bg-light-surface-muted dark:bg-dark-surface-muted text-text-muted rounded-sm text-label-lg shrink-0 cursor-not-allowed whitespace-nowrap'
                      : 'min-h-space-11 px-space-4 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted rounded-sm text-label-lg shrink-0 hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint whitespace-nowrap'
                  }`}
                >
                  {!isApproved ? 'Locked' : digitalBlocked || hasRasterFigures ? 'Blocked' : 'Print Press PDF'}
                </button>
              </div>
            </div>

            {pressPreviewOpen && scopeComputation.printPages.length > 0 && (() => {
              const clampedIdx = Math.min(pressPreviewIdx, scopeComputation.printPages.length - 1);
              const previewPage = scopeComputation.printPages[clampedIdx];
              const pressScale = 0.38;
              const sheetW = Math.round(230 * (96 / 25.4) * pressScale);
              const sheetH = Math.round(317 * (96 / 25.4) * pressScale);
              return (
                <div
                  id="press-preview-panel"
                  className="pt-space-3 border-t border-border-subtle dark:border-dark-surface-muted flex flex-col items-center gap-space-2"
                >
                  <div className="w-full flex items-center justify-between gap-space-2">
                    <span className="font-code text-code-md text-text-muted dark:text-dark-on-surface-muted">
                      230 × 317 mm · Trim 210 × 297 mm · Bleed 3 mm
                    </span>
                    {scopeComputation.printPages.length > 1 && (
                      <div className="flex items-center gap-space-1">
                        <button
                          type="button"
                          disabled={clampedIdx <= 0}
                          onClick={() => setPressPreviewIdx((i) => Math.max(0, i - 1))}
                          className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 px-space-2 rounded-sm border border-border-default dark:border-dark-surface-muted text-label-sm disabled:opacity-40"
                        >
                          Prev
                        </button>
                        <span className="font-code text-code-md text-text-muted dark:text-dark-on-surface-muted tabular-nums px-space-1">
                          {clampedIdx + 1}/{scopeComputation.printPages.length}
                        </span>
                        <button
                          type="button"
                          disabled={clampedIdx >= scopeComputation.printPages.length - 1}
                          onClick={() =>
                            setPressPreviewIdx((i) =>
                              Math.min(scopeComputation.printPages.length - 1, i + 1)
                            )
                          }
                          className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 px-space-2 rounded-sm border border-border-default dark:border-dark-surface-muted text-label-sm disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="w-full py-space-3 bg-light-surface-muted dark:bg-dark-surface-muted rounded-sm flex justify-center overflow-x-auto">
                    <div
                      className="pw-press-preview relative shrink-0 overflow-hidden shadow-md border border-border-default bg-light-surface"
                      style={{ width: `${sheetW}px`, height: `${sheetH}px` }}
                    >
                      <A4PageFrame
                        role={getPageRole(previewPage.sec)}
                        status={status}
                        version={ver}
                        title={title}
                        sectionName={getRunningSectionName(previewPage.sec)}
                        pageNum={previewPage.pageNum}
                        totalPages={totalPages}
                        style={{ transform: `scale(${pressScale})`, transformOrigin: 'top left' }}
                      >
                        <A4SheetContent
                          sec={previewPage.sec}
                          sections={sections}
                          cover={cover}
                          distributionRows={distributionRows}
                          revisionRows={revisionRows}
                          backpageSettings={backpageSettings}
                          assets={draft?.assets}
                          pageSlice={previewPage.slice}
                          pageKey={previewPage.pageKey}
                          expandedPages={expandedPrintablePages}
                          xrefIndex={xrefIndex}
                          isPrintMode={false}
                        />
                      </A4PageFrame>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Local Copies */}
          <div className="pt-space-2 border-t border-border-subtle dark:border-dark-surface-muted flex flex-col gap-space-2">
            <div className="flex flex-wrap items-center justify-between gap-space-2">
              <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                Save local copies
              </span>
              <div className="flex flex-wrap items-center gap-space-2">
                <button
                  id="btn-export-doc-json"
                  type="button"
                  onClick={handleDownloadJson}
                  className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 px-space-3 rounded-sm bg-light-surface dark:bg-dark-surface border border-border-default dark:border-dark-surface-muted text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint whitespace-nowrap"
                >
                  Export JSON (.pageworks.json)
                </button>
                <button
                  id="btn-export-doc-md"
                  type="button"
                  onClick={handleDownloadMarkdown}
                  className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 px-space-3 rounded-sm bg-light-surface dark:bg-dark-surface border border-border-default dark:border-dark-surface-muted text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint whitespace-nowrap"
                >
                  Export Markdown (.md)
                </button>
              </div>
            </div>

            {finishNotice && (
              <p
                role={finishNotice.kind === 'err' ? 'alert' : 'status'}
                className={`text-body-md ${
                  finishNotice.kind === 'err'
                    ? 'text-status-danger dark:text-dark-danger'
                    : 'text-status-success dark:text-dark-on-success-bg'
                }`}
              >
                {finishNotice.text}
              </p>
            )}
          </div>
        </div>
      </dialog>

      {/* Hidden-on-screen Print Target for Real Browser PDF Saving (Preserves Normative .a4-sheet Scale) */}
      <div id="print-export-root" className="hidden print:block bg-light-surface text-light-on-surface">
        {scopeComputation.printPages.map((page) => (
          <A4PageFrame
            key={page.pageKey}
            role={getPageRole(page.sec)}
            status={status}
            version={ver}
            title={title}
            sectionName={getRunningSectionName(page.sec)}
            pageNum={page.pageNum}
            totalPages={totalPages}
            className="pw-print-page pw-print-a4"
          >
            <A4SheetContent
              sec={page.sec}
              sections={sections}
              cover={cover}
              distributionRows={distributionRows}
              revisionRows={revisionRows}
              backpageSettings={backpageSettings}
              assets={draft?.assets}
              pageSlice={page.slice}
              pageKey={page.pageKey}
              expandedPages={expandedPrintablePages}
              xrefIndex={xrefIndex}
              isPrintMode={true}
            />
          </A4PageFrame>
        ))}
      </div>
    </>
  );
}
