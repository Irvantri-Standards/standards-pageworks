import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  BackpageSettings,
  DistributionRow,
  DocumentCover,
  DocumentSection,
  FigureAssetMap,
  FormalDocumentDraft,
  PreflightIssue,
  RevisionRow,
} from '../types/pageworks';
import { coverText } from '../utils/coverFields';
import { CrossReferenceIndex } from '../utils/crossReferences';
import {
  getPageRole,
  getReviewWatermarkText,
  getRunningHeaderSectionName,
} from '../utils/documentFrame';
import {
  buildDraftExportPayload,
  buildFormalDocumentMarkdown,
  downloadBlobFile,
  downloadJsonFile,
  downloadTextFile,
  sanitizeFilenamePart,
  triggerScopedPrint,
} from '../utils/exportFiles';
import {
  DocumentExportScopeResult,
  ExportScopeMode,
} from '../utils/exportScope';
import { findRasterFiguresInSections } from '../utils/figures';
import { extractFootnoteDefinitions } from '../utils/footnotes';
import { ExpandedA4Page } from '../utils/markdownTable';
import {
  ControlPresentation,
  resolveSingleControlMode,
} from '../utils/responsiveControl';
import { A4PageFrame } from './A4PageFrame';
import { renderFootnoteFooterNodes } from './A4MarkdownRenderer';
import { A4SheetContent } from './A4SheetContent';
import { CompactSelectMenu, CompactSelectOption } from './CompactSelectMenu';
import { CustomSelect } from './CustomSelect';
import { CheckCircleIcon, WarningIcon } from './Icons';

interface DocumentExportPanelProps {
  draft?: FormalDocumentDraft;
  sections: DocumentSection[];
  printableSections: DocumentSection[];
  expandedPrintablePages: ExpandedA4Page[];
  xrefIndex: CrossReferenceIndex;
  cover: DocumentCover;
  distributionRows: DistributionRow[];
  revisionRows: RevisionRow[];
  backpageSettings: BackpageSettings;
  /** Show the section name in body-page running headers (#186). */
  showRunningHeaderSection: boolean;
  /** Show the E02 §5.3.3 review watermark on body pages (#185). */
  showReviewWatermark: boolean;
  assets?: FigureAssetMap;
  scopeMode: ExportScopeMode;
  onChangeScopeMode: (mode: ExportScopeMode) => void;
  selectedSectionId: string;
  onChangeSelectedSectionId: (id: string) => void;
  pageRangeInput: string;
  onChangePageRangeInput: (value: string) => void;
  scopeComputation: DocumentExportScopeResult;
  onFixIssue: (sec: DocumentSection, item: PreflightIssue) => void;
  onOpenPreflight?: () => void;
}

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

const SCOPE_OPTIONS: { id: ExportScopeMode; label: string }[] = [
  { id: 'all', label: 'All sections' },
  { id: 'section', label: 'Section only' },
  { id: 'pages', label: 'Page(s) only' },
];

export function DocumentExportPanel({
  draft,
  sections,
  printableSections,
  expandedPrintablePages,
  xrefIndex,
  cover,
  distributionRows,
  revisionRows,
  backpageSettings,
  showRunningHeaderSection,
  showReviewWatermark,
  assets,
  scopeMode,
  onChangeScopeMode,
  selectedSectionId,
  onChangeSelectedSectionId,
  pageRangeInput,
  onChangePageRangeInput,
  scopeComputation,
  onFixIssue,
  onOpenPreflight,
}: DocumentExportPanelProps) {
  const effectiveAssets = assets ?? draft?.assets;
  const finishInputRef = useRef<HTMLInputElement>(null);
  const scopeCardRef = useRef<HTMLDivElement>(null);
  const scopeProbeRef = useRef<HTMLDivElement>(null);
  const pressPreviewWrapRef = useRef<HTMLDivElement>(null);

  const [scopeControlMode, setScopeControlMode] = useState<ControlPresentation>('inline');
  const [pressWrapWidth, setPressWrapWidth] = useState(300);
  const [confirmedMsg, setConfirmedMsg] = useState<string | null>(null);
  const [lastPrintVariant, setLastPrintVariant] = useState<'doc' | 'doc-press'>('doc');
  const [finishNotice, setFinishNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [isFinishing, setIsFinishing] = useState(false);
  const [pressPreviewOpen, setPressPreviewOpen] = useState(false);
  const [pressPreviewIdx, setPressPreviewIdx] = useState(0);

  useEffect(() => {
    setConfirmedMsg(null);
    setPressPreviewIdx(0);
  }, [scopeMode, selectedSectionId, pageRangeInput, scopeComputation.scopedIssues.length]);

  useLayoutEffect(() => {
    const cardEl = scopeCardRef.current;
    const probeEl = scopeProbeRef.current;
    if (!cardEl || !probeEl) return;

    const measure = () => {
      const style = getComputedStyle(cardEl);
      const innerWidth =
        cardEl.clientWidth -
        (parseFloat(style.paddingLeft) || 0) -
        (parseFloat(style.paddingRight) || 0);
      const requiredWidth = Math.ceil(probeEl.getBoundingClientRect().width);
      setScopeControlMode((prev) =>
        resolveSingleControlMode({
          availableWidth: innerWidth,
          controlWidth: requiredWidth,
          siblingWidth: 0,
          gapPx: 0,
          isCurrentlyCollapsed: prev === 'dropdown',
          hysteresisPx: 6,
        })
      );
    };

    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(cardEl);
    ro.observe(probeEl);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!pressPreviewOpen) return;
    const el = pressPreviewWrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => setPressWrapWidth(el.clientWidth || 300);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pressPreviewOpen]);

  const totalPages = expandedPrintablePages.length;

  // Page-foot footnotes (issue #184): shared by the press preview below and by
  // `DocumentPrintRoot`'s own copy of this memo, so both render the same footer text.
  const footnoteDefsById = useMemo(
    () => extractFootnoteDefinitions(printableSections),
    [printableSections]
  );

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

  const scopeDropdownOptions = useMemo<CompactSelectOption[]>(
    () =>
      SCOPE_OPTIONS.map((opt) => ({
        value: opt.id,
        label: opt.label,
      })),
    []
  );

  const { invalidRange, scopedIssues, scopeLabel, readyMsg, digitalDesc } = scopeComputation;
  const scopedTotal = scopedIssues.length;
  const digitalBlocked =
    invalidRange || scopedTotal > 0 || scopeComputation.printPages.length === 0;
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
    return findRasterFiguresInSections(uniqueSections, effectiveAssets);
  }, [scopeComputation.printPages, effectiveAssets]);
  const hasRasterFigures = rasterFigures.length > 0;
  const pressBlocked = digitalBlocked || !isApproved || hasRasterFigures;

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
      downloadBlobFile(
        new Blob([new Uint8Array(finishedBytes)], { type: 'application/pdf' }),
        outName
      );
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
      ? buildDraftExportPayload(draft, backpageSettings, effectiveAssets)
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
    setFinishNotice({ kind: 'ok', text: `Exported "${filename}".` });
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
      assets: effectiveAssets,
    });
    const filename = `${fileStem}.md`;
    downloadTextFile(md, filename, 'text/markdown;charset=utf-8');
    setFinishNotice({ kind: 'ok', text: `Exported "${filename}".` });
  };

  return (
    <div
      id="pw-doc-export-panel"
      role="tabpanel"
      aria-labelledby="btn-pages-tab-export"
      className="flex-1 min-h-0 overflow-y-auto px-space-4 pt-space-2 pb-space-4 flex flex-col gap-space-3"
    >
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

      {/* Live Preflight Status & Non-Blocking Fix List */}
      {invalidRange ? (
        <div
          id="export-checks-box"
          role="alert"
          className="p-space-3 bg-light-warning-bg dark:bg-dark-warning-bg rounded-md border border-status-warning/20 flex items-start gap-space-2"
        >
          <WarningIcon className="w-4 h-4 text-status-warning shrink-0 mt-0.5" />
          <p className="text-label-lg text-light-on-warning-bg dark:text-dark-on-warning-bg">
            Enter valid pages (1–{totalPages}) to run scoped checks.
          </p>
        </div>
      ) : confirmedMsg ? (
        <div
          id="export-checks-box"
          role="status"
          className="p-space-3 bg-light-success-bg dark:bg-dark-success-bg rounded-md border border-status-success/25 flex flex-col gap-space-2"
        >
          <div className="flex items-start gap-space-2 min-w-0">
            <CheckCircleIcon className="w-4 h-4 text-status-success shrink-0 mt-0.5" />
            <p className="text-[12px] leading-[17px] text-light-on-success-bg dark:text-dark-on-success-bg">
              {confirmedMsg}
            </p>
          </div>
          <button
            type="button"
            onClick={() => triggerScopedPrint(lastPrintVariant)}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[36px] px-space-3 rounded-sm bg-light-control dark:bg-dark-control text-label-lg text-light-on-control dark:text-dark-on-control hover:bg-light-control-hover dark:hover:bg-dark-control-hover cursor-pointer`}
          >
            Print again
          </button>
        </div>
      ) : scopedTotal === 0 ? (
        <div
          id="export-checks-box"
          role="status"
          className="p-space-3 bg-light-success-bg dark:bg-dark-success-bg rounded-md border border-status-success/25 flex items-start gap-space-2"
        >
          <CheckCircleIcon className="w-4 h-4 text-status-success shrink-0 mt-0.5" />
          <p className="text-[12px] leading-[17px] font-medium text-light-on-success-bg dark:text-dark-on-success-bg">
            {readyMsg}
          </p>
        </div>
      ) : (
        <div
          id="export-checks-box"
          role="alert"
          className="p-space-3 bg-light-warning-bg dark:bg-dark-warning-bg rounded-md border border-status-warning/20 flex flex-col gap-space-2"
        >
          <div className="flex items-center justify-between gap-space-2">
            <div className="flex items-center gap-space-2 min-w-0">
              <WarningIcon className="w-4 h-4 text-status-warning shrink-0" />
              <p className="text-label-lg text-light-on-warning-bg dark:text-dark-on-warning-bg truncate">
                {scopedTotal} check{scopedTotal === 1 ? '' : 's'} remaining
              </p>
            </div>
            {onOpenPreflight && (
              <button
                type="button"
                onClick={onOpenPreflight}
                className={`${FOCUS_RING} shrink-0 px-space-2 py-0.5 rounded-sm text-label-sm text-light-primary dark:text-dark-primary hover:bg-light-surface/70 dark:hover:bg-dark-surface/60 transition-colors duration-state-change cursor-pointer`}
              >
                Preflight
              </button>
            )}
          </div>
          <div className="flex flex-col gap-space-2 max-h-56 overflow-y-auto">
            {scopedIssues.map(({ sec, item }, idx) => (
              <div
                key={`${sec.id}-${idx}`}
                className="flex items-start justify-between gap-space-2 pt-space-2 border-t border-status-warning/15 first:border-t-0 first:pt-0"
              >
                <span className="text-[12px] leading-[17px] text-light-on-surface dark:text-dark-on-surface min-w-0 break-words">
                  <span className="font-semibold">
                    {sec.num ? `Ch. ${sec.num}` : sec.label}:
                  </span>{' '}
                  {item.msg}
                </span>
                <button
                  type="button"
                  onClick={() => onFixIssue(sec, item)}
                  className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-lg text-light-primary dark:text-dark-primary hover:bg-light-surface/70 dark:hover:bg-dark-surface/60 shrink-0`}
                >
                  Fix
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Export Scope */}
      <div
        ref={scopeCardRef}
        className="pt-space-3 border-t border-border-structural flex flex-col gap-space-3"
      >
        <div className="flex items-center justify-between gap-space-2 min-w-0">
          <span className="text-label-lg text-light-deep dark:text-dark-deep shrink-0">
            Export scope
          </span>
          <span
            id="export-scope-badge"
            className="text-[11px] leading-[16px] text-text-muted dark:text-dark-on-surface-muted tabular-nums truncate"
          >
            {scopeLabel}
          </span>
        </div>

        {scopeControlMode === 'dropdown' ? (
          <div data-responsive-mode="dropdown" className="w-full min-w-0">
            <CompactSelectMenu
              triggerId="export-scope-menu-trigger"
              ariaLabel="Export scope"
              value={scopeMode}
              onChange={(val) => onChangeScopeMode(val as ExportScopeMode)}
              options={scopeDropdownOptions}
              align="start"
              fullWidth
            />
          </div>
        ) : (
          <div
            role="radiogroup"
            aria-label="Export scope"
            data-responsive-mode="inline"
            className="grid grid-cols-3 gap-0.5 p-0.5 bg-light-surface-muted dark:bg-dark-surface-muted rounded-sm"
          >
            {SCOPE_OPTIONS.map((opt) => {
              const active = scopeMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onChangeScopeMode(opt.id)}
                  className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm whitespace-nowrap transition-colors duration-state-change ${
                    active
                      ? 'bg-light-tint-strong dark:bg-dark-tint-strong text-light-on-tint-strong dark:text-dark-on-tint-strong font-semibold'
                      : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        )}

        {/* Off-flow probe for exact 3-option scope width measurement */}
        <div
          aria-hidden="true"
          className="pointer-events-none invisible fixed -top-[9999px] left-0"
        >
          <div
            ref={scopeProbeRef}
            className="inline-grid grid-cols-3 gap-0.5 p-0.5 whitespace-nowrap"
          >
            {SCOPE_OPTIONS.map((opt) => (
              <span key={opt.id} className="px-space-2 text-label-sm">
                {opt.label}
              </span>
            ))}
          </div>
        </div>

        {scopeMode === 'section' && (
          <div id="export-scope-section-wrap" className="flex flex-col gap-space-2">
            <span
              id="export-section-label"
              className="text-[11px] leading-[16px] text-text-muted dark:text-dark-on-surface-muted"
            >
              Section to export
            </span>
            <CustomSelect
              triggerId="export-section-trigger"
              ariaLabelledBy="export-section-label"
              value={selectedSectionId}
              options={sectionOptions}
              onChange={(val) => onChangeSelectedSectionId(val)}
              triggerClassName="bg-light-surface-muted dark:bg-dark-canvas border-border-structural"
              listboxClassName="max-h-56 overflow-y-auto z-50"
            />
            <p className="text-[11px] leading-[16px] text-text-muted dark:text-dark-on-surface-muted">
              Original page numbers are preserved.
            </p>
          </div>
        )}

        {scopeMode === 'pages' && (
          <div id="export-scope-pages-wrap" className="flex flex-col gap-space-2">
            <div className="flex items-center justify-between gap-space-2">
              <label
                htmlFor="export-page-range"
                className="text-[11px] leading-[16px] text-text-muted dark:text-dark-on-surface-muted"
              >
                Pages
              </label>
              <span
                id="export-pages-hint"
                className="text-[11px] leading-[16px] text-text-muted dark:text-dark-on-surface-muted tabular-nums"
              >
                1–{totalPages}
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
              aria-describedby={
                invalidRange ? 'export-pages-hint export-pages-error' : 'export-pages-hint'
              }
              onChange={(e) => onChangePageRangeInput(e.target.value)}
              className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[36px] px-space-3 bg-light-surface-muted dark:bg-dark-canvas border rounded-sm font-code text-code-md text-light-on-surface dark:text-dark-on-surface focus:bg-light-surface dark:focus:bg-dark-canvas ${
                invalidRange
                  ? 'border-status-danger dark:border-dark-danger'
                  : 'border-border-structural focus:border-light-primary dark:focus:border-dark-primary'
              }`}
            />
            {invalidRange && (
              <p
                id="export-pages-error"
                className="text-[11px] leading-[16px] text-status-danger dark:text-dark-danger"
              >
                Enter pages between 1 and {totalPages} (e.g. 1, 2–4).
              </p>
            )}
          </div>
        )}
      </div>

      {/* Step 1: Digital PDF Print */}
      <div
        id="digital-pdf-card"
        className="pt-space-3 border-t border-border-structural flex flex-col gap-space-3"
      >
        <div className="flex flex-col gap-space-1">
          <p className="text-label-lg text-light-deep dark:text-dark-deep">
            Step 1 · Print document to digital PDF
          </p>
          <p
            id="digital-pdf-desc"
            className="text-[12px] leading-[17px] text-text-muted dark:text-dark-on-surface-muted"
          >
            {digitalDesc}
          </p>
        </div>
        <button
          id="btn-print-digital-pdf"
          type="button"
          disabled={digitalBlocked}
          onClick={() => handlePrintPdf('digital')}
          className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[36px] px-space-3 rounded-sm text-label-lg transition-colors duration-state-change ${
            digitalBlocked
              ? 'bg-light-surface-muted dark:bg-dark-surface-muted text-text-muted cursor-not-allowed'
              : 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover shadow-action'
          }`}
        >
          {invalidRange ? 'Invalid range' : digitalBlocked ? 'Blocked' : 'Print to digital PDF'}
        </button>
      </div>

      {/* Step 2: Finish Saved PDF */}
      <div className="pt-space-3 border-t border-border-structural flex flex-col gap-space-3">
        <div className="flex flex-col gap-space-1">
          <p className="text-label-lg text-light-deep dark:text-dark-deep">
            Step 2 · Finish document to digital PDF
          </p>
          <p className="text-[12px] leading-[17px] text-text-muted dark:text-dark-on-surface-muted">
            Adds ISO 32000-1 metadata, language, section bookmarks, and press TrimBox/BleedBox.
          </p>
        </div>
        <button
          id="btn-finish-pdf"
          type="button"
          disabled={isFinishing || digitalBlocked}
          onClick={() => finishInputRef.current?.click()}
          className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[36px] px-space-3 bg-light-control dark:bg-dark-control text-light-on-control dark:text-dark-on-control rounded-sm text-label-lg hover:bg-light-control-hover dark:hover:bg-dark-control-hover disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-state-change cursor-pointer`}
        >
          {isFinishing ? 'Finishing…' : 'Choose saved PDF'}
        </button>
      </div>

      {/* Commercial Press PDF */}
      <div className="pt-space-3 border-t border-border-structural flex flex-col gap-space-3">
        <div className="flex flex-col gap-space-1">
          <p className="text-label-lg text-light-deep dark:text-dark-deep">
            Print document to press PDF
          </p>
          <p className="text-[12px] leading-[17px] text-text-muted dark:text-dark-on-surface-muted">
            {!isApproved
              ? 'Available only when document status is Approved.'
              : hasRasterFigures
                ? `Blocked (E05 §5.6.2): replace PNG/JPEG image figure${rasterFigures.length === 1 ? '' : 's'} (${rasterFigures.map((r) => r.alt).slice(0, 2).join(', ')}) with SVG.`
                : '230 × 317 mm press proof (A4 trim, 3 mm bleed, offset crop marks).'}
          </p>
        </div>

        <div className="flex flex-wrap gap-space-2">
          <button
            id="btn-press-preview"
            type="button"
            disabled={scopeComputation.printPages.length === 0}
            aria-expanded={pressPreviewOpen}
            onClick={() => setPressPreviewOpen((prev) => !prev)}
            className={`${FOCUS_RING} flex-1 min-w-[108px] min-h-space-11 md:min-h-[36px] px-space-3 bg-light-control dark:bg-dark-control text-light-on-control dark:text-dark-on-control rounded-sm text-label-lg hover:bg-light-control-hover dark:hover:bg-dark-control-hover whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-state-change cursor-pointer`}
          >
            {pressPreviewOpen ? 'Hide preview' : 'Press preview'}
          </button>
          <button
            id="btn-print-press-pdf"
            type="button"
            disabled={pressBlocked}
            onClick={() => handlePrintPdf('press')}
            className={`${FOCUS_RING} flex-1 min-w-[108px] min-h-space-11 md:min-h-[36px] px-space-3 rounded-sm text-label-lg whitespace-nowrap transition-colors duration-state-change ${
              pressBlocked
                ? 'bg-light-surface-muted dark:bg-dark-surface-muted text-text-muted cursor-not-allowed'
                : 'bg-light-control dark:bg-dark-control text-light-on-control dark:text-dark-on-control hover:bg-light-control-hover dark:hover:bg-dark-control-hover cursor-pointer'
            }`}
          >
            {!isApproved ? 'Locked' : digitalBlocked || hasRasterFigures ? 'Blocked' : 'Print to press PDF'}
          </button>
        </div>

        {pressPreviewOpen && scopeComputation.printPages.length > 0 && (() => {
          const clampedIdx = Math.min(pressPreviewIdx, scopeComputation.printPages.length - 1);
          const previewPage = scopeComputation.printPages[clampedIdx];
          const rawSheetW = 230 * (96 / 25.4);
          const rawSheetH = 317 * (96 / 25.4);
          const pressScale = Math.min(0.36, Math.max(0.2, (pressWrapWidth - 24) / rawSheetW));
          const sheetW = Math.round(rawSheetW * pressScale);
          const sheetH = Math.round(rawSheetH * pressScale);
          return (
            <div
              id="press-preview-panel"
              className="pt-space-3 border-t border-border-structural flex flex-col gap-space-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-space-2">
                <span className="text-[11px] leading-[16px] text-text-muted dark:text-dark-on-surface-muted tabular-nums">
                  230 × 317 mm · 3 mm bleed
                </span>
                {scopeComputation.printPages.length > 1 && (
                  <div className="flex items-center gap-space-1">
                    <button
                      type="button"
                      disabled={clampedIdx <= 0}
                      onClick={() => setPressPreviewIdx((i) => Math.max(0, i - 1))}
                      className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-control dark:bg-dark-control text-light-on-control dark:text-dark-on-control hover:bg-light-control-hover dark:hover:bg-dark-control-hover text-[11px] disabled:opacity-40`}
                    >
                      Prev
                    </button>
                    <span className="text-[11px] text-text-muted dark:text-dark-on-surface-muted tabular-nums px-space-1">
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
                      className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-control dark:bg-dark-control text-light-on-control dark:text-dark-on-control hover:bg-light-control-hover dark:hover:bg-dark-control-hover text-[11px] disabled:opacity-40`}
                    >
                      Next
                    </button>
                  </div>
                )}
              </div>
              <div
                ref={pressPreviewWrapRef}
                className="w-full p-space-3 bg-light-surface-muted dark:bg-dark-surface-muted rounded-sm flex justify-center overflow-hidden"
              >
                <div
                  className="pw-press-preview relative shrink-0 overflow-hidden shadow-md border border-border-default bg-light-surface"
                  style={{ width: `${sheetW}px`, height: `${sheetH}px` }}
                >
                  <A4PageFrame
                    role={getPageRole(previewPage.sec)}
                    status={status}
                    version={ver}
                    title={title}
                    sectionName={getRunningHeaderSectionName(previewPage.sec, showRunningHeaderSection)}
                    watermarkText={showReviewWatermark ? getReviewWatermarkText(status) : null}
                    pageNum={previewPage.pageNum}
                    totalPages={totalPages}
                    style={{ transform: `scale(${pressScale})`, transformOrigin: 'top left' }}
                    footnoteFooter={
                      previewPage.footnoteIds?.length ? (
                        <div className="pw-doc-fnarea">
                          {renderFootnoteFooterNodes(previewPage.footnoteIds, footnoteDefsById, {
                            xrefIndex,
                            isPrintMode: false,
                          })}
                        </div>
                      ) : null
                    }
                  >
                    <A4SheetContent
                      sec={previewPage.sec}
                      sections={sections}
                      cover={cover}
                      distributionRows={distributionRows}
                      revisionRows={revisionRows}
                      backpageSettings={backpageSettings}
                      assets={effectiveAssets}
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

      {/* Save Local Copies */}
      <div className="pt-space-3 border-t border-border-structural flex flex-col gap-space-2">
        <span className="text-label-lg text-light-deep dark:text-dark-deep">
          Save local copies
        </span>
        <div className="flex flex-col gap-space-2">
          <button
            id="btn-export-doc-json"
            type="button"
            onClick={handleDownloadJson}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[36px] px-space-3 rounded-sm bg-light-control dark:bg-dark-control text-label-lg text-light-on-control dark:text-dark-on-control hover:bg-light-control-hover dark:hover:bg-dark-control-hover whitespace-nowrap transition-colors duration-state-change cursor-pointer`}
          >
            Export document as JSON
          </button>
          <button
            id="btn-export-doc-md"
            type="button"
            onClick={handleDownloadMarkdown}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[36px] px-space-3 rounded-sm bg-light-control dark:bg-dark-control text-label-lg text-light-on-control dark:text-dark-on-control hover:bg-light-control-hover dark:hover:bg-dark-control-hover whitespace-nowrap transition-colors duration-state-change cursor-pointer`}
          >
            Export document as Markdown
          </button>
        </div>

        {finishNotice && (
          <p
            role={finishNotice.kind === 'err' ? 'alert' : 'status'}
            className={`text-[12px] leading-[17px] ${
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
  );
}

interface DocumentPrintRootProps {
  printPages: ExpandedA4Page[];
  expandedPrintablePages: ExpandedA4Page[];
  sections: DocumentSection[];
  cover: DocumentCover;
  distributionRows: DistributionRow[];
  revisionRows: RevisionRow[];
  backpageSettings: BackpageSettings;
  /** Show the section name in body-page running headers (#186). */
  showRunningHeaderSection: boolean;
  /** Show the E02 §5.3.3 review watermark on body pages (#185). */
  showReviewWatermark: boolean;
  assets?: FormalDocumentDraft['assets'];
  xrefIndex: CrossReferenceIndex;
}

/**
 * Hidden-on-screen print target. Must be rendered as a direct child of `.pw-print-shell`
 * (ADR 0005 / `@media print` hides every other sibling).
 */
export function DocumentPrintRoot({
  printPages,
  expandedPrintablePages,
  sections,
  cover,
  distributionRows,
  revisionRows,
  backpageSettings,
  showRunningHeaderSection,
  showReviewWatermark,
  assets,
  xrefIndex,
}: DocumentPrintRootProps) {
  const title = coverText(cover, 'cov-title');
  const ver = coverText(cover, 'cov-version');
  const status = (cover['cov-status'] || 'Draft').trim();
  const totalPages = expandedPrintablePages.length;
  // Page-foot footnotes (issue #184): preview/print parity requires the identical ids
  // and definitions `A4PreviewPane`/the press preview above resolve from `sections`.
  const footnoteDefsById = useMemo(() => extractFootnoteDefinitions(sections), [sections]);

  return (
    <div id="print-export-root" className="hidden print:block bg-light-surface text-light-on-surface">
      {printPages.map((page) => (
        <A4PageFrame
          key={page.pageKey}
          role={getPageRole(page.sec)}
          status={status}
          version={ver}
          title={title}
          sectionName={getRunningHeaderSectionName(page.sec, showRunningHeaderSection)}
          watermarkText={showReviewWatermark ? getReviewWatermarkText(status) : null}
          pageNum={page.pageNum}
          totalPages={totalPages}
          className="pw-print-page pw-print-a4"
          footnoteFooter={
            page.footnoteIds?.length ? (
              <div className="pw-doc-fnarea">
                {renderFootnoteFooterNodes(page.footnoteIds, footnoteDefsById, {
                  xrefIndex,
                  isPrintMode: true,
                })}
              </div>
            ) : null
          }
        >
          <A4SheetContent
            sec={page.sec}
            sections={sections}
            cover={cover}
            distributionRows={distributionRows}
            revisionRows={revisionRows}
            backpageSettings={backpageSettings}
            assets={assets}
            pageSlice={page.slice}
            pageKey={page.pageKey}
            expandedPages={expandedPrintablePages}
            xrefIndex={xrefIndex}
            isPrintMode={true}
          />
        </A4PageFrame>
      ))}
    </div>
  );
}
