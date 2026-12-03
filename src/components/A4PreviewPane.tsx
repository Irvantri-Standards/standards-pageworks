import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BackpageSettings,
  DistributionRow,
  DocumentCover,
  DocumentSection,
  RevisionRow,
} from '../types/pageworks';
import { buildCrossReferenceIndex } from '../utils/crossReferences';
import { ExpandedA4Page, expandSectionsToA4Pages } from '../utils/markdownTable';
import { CustomSelect } from './CustomSelect';
import { ChevronLeftIcon, ChevronRightIcon, EyeSlashIcon } from './Icons';import { A4SheetContent } from './A4SheetContent';

export type PreviewMode = 'single' | 'scroll' | 'spread';

interface A4PreviewPaneProps {
  sections: DocumentSection[];
  activeId: string;
  onSelectSection: (id: string) => void;
  cover: DocumentCover;
  distributionRows: DistributionRow[];
  revisionRows: RevisionRow[];
  distIncludePdf: boolean;
  revIncludePdf: boolean;
  backpageSettings: BackpageSettings;
  previewMode: PreviewMode;
  onChangePreviewMode: (mode: PreviewMode) => void;
  previewZoom: number;
  onChangePreviewZoom: (zoom: number) => void;
  widthPx: number;
  autoHide: boolean;
  onToggleAutoHide: () => void;
}

const PREVIEW_MODE_OPTIONS = [
  { value: 'single', label: 'Single page', sublabel: 'Active section only' },
  { value: 'scroll', label: 'Scroll all', sublabel: 'Continuous document' },
  { value: 'spread', label: '2-up Spread', sublabel: 'Facing A4 pages' },
];

const ZOOM_OPTIONS = [
  { value: '0.5', label: '50%' },
  { value: '0.75', label: '75%' },
  { value: '1', label: 'Fit' },
  { value: '1.25', label: '125%' },
  { value: '1.5', label: '150%' },
];

export function A4PreviewPane({
  sections,
  activeId,
  onSelectSection,
  cover,
  distributionRows,
  revisionRows,
  distIncludePdf,
  revIncludePdf,
  backpageSettings,
  previewMode,
  onChangePreviewMode,
  previewZoom,
  onChangePreviewZoom,
  widthPx,
  autoHide,
  onToggleAutoHide,
}: A4PreviewPaneProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = useState(320);
  const [hoverOpen, setHoverOpen] = useState(false);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => setViewportWidth(el.clientWidth || 320);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [widthPx, autoHide]);

  const isSectionIncluded = (sec: DocumentSection) => {
    if (sec.type === 'distribution') return distIncludePdf;
    if (sec.type === 'revisions') return revIncludePdf;
    if (sec.type === 'backpage') return backpageSettings.includeInPdf;
    return true;
  };

  const printableSections = useMemo(
    () => sections.filter(isSectionIncluded),
    [sections, distIncludePdf, revIncludePdf, backpageSettings.includeInPdf]
  );

  const expandedPages = useMemo(
    () => expandSectionsToA4Pages(printableSections),
    [printableSections]
  );

  const xrefIndex = useMemo(
    () => buildCrossReferenceIndex({ sections: printableSections, expandedPages }),
    [printableSections, expandedPages]
  );

  const activeSecIndex = Math.max(
    0,
    sections.findIndex((s) => s.id === activeId)
  );
  const activeSec = sections[activeSecIndex];
  const activeExpandedPages = useMemo(
    () => expandedPages.filter((p) => p.sec.id === activeId),
    [expandedPages, activeId]
  );
  const totalPrintablePages = expandedPages.length;
  const pagePosLabel =
    activeExpandedPages.length > 1
      ? `${activeExpandedPages[0].pageNum}–${activeExpandedPages[activeExpandedPages.length - 1].pageNum}/${totalPrintablePages}`
      : activeExpandedPages.length === 1
        ? `${activeExpandedPages[0].pageNum}/${totalPrintablePages}`
        : `—/${totalPrintablePages}`;

  const availableW = Math.max(180, viewportWidth - 32);
  const cols = previewMode === 'spread' ? 2 : 1;
  const gap = previewMode === 'spread' ? 12 : 0;
  const targetPageW = (availableW - gap) / cols;
  const effectiveZoom = previewMode === 'spread' ? 1 : previewZoom;
  const scale = (targetPageW / 595) * effectiveZoom;
  const scaledW = Math.round(595 * scale);
  const scaledH = Math.round(842 * scale);

  const covId = (cover['cov-id'] || 'PRC-014').trim();
  const covVer = (cover['cov-version'] || 'v0.3.0').trim();
  const covStatus = (cover['cov-status'] || 'Draft').trim();
  const metaText = `${covId} · ${covVer}`;
  const footerStatusText =
    covStatus === 'Draft' ? 'Draft — Not for distribution' : `${covStatus} — Controlled Document`;

  const renderStage = (
    page: ExpandedA4Page,
    totalCount: number,
    interactive: boolean
  ) => {
    const { sec, pageNum, pageKey, slice } = page;
    const isActive = sec.id === activeId;
    return (
      <div
        key={pageKey}
        data-preview-sec={sec.id}
        data-preview-page={pageNum}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        onClick={interactive ? () => onSelectSection(sec.id) : undefined}
        onKeyDown={
          interactive
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectSection(sec.id);
                }
              }
            : undefined
        }
        style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
        className={`a4-stage relative shrink-0 overflow-hidden shadow-[0_8px_24px_rgba(15,23,42,0.10)] rounded-sm ${
          interactive ? 'cursor-pointer' : ''
        } ${interactive && isActive ? 'ring-2 ring-light-primary dark:ring-dark-primary' : ''}`}
      >
        <article
          aria-label={`A4 page ${pageNum} preview`}
          style={{ transform: `scale(${scale})` }}
          className="a4-sheet bg-light-surface text-light-on-surface border border-border-default p-space-12 flex flex-col gap-space-6"
        >
          <div className="flex items-center justify-between gap-space-4 pb-space-3 border-b border-border-subtle">
            <div className="flex items-center gap-space-2 shrink-0">
              <span className="w-2.5 h-2.5 rounded-none bg-brand-accent shrink-0" aria-hidden="true" />
              <span className="text-label-lg text-light-deep whitespace-nowrap">Irvantri Standards</span>
            </div>
            <span
              title={metaText}
              className="font-code text-code-md text-text-muted tabular-nums min-w-0 truncate text-right"
            >
              {metaText}
            </span>
          </div>
          <div className="flex-1 flex flex-col gap-space-4 overflow-hidden min-h-0">
            <A4SheetContent
              sec={sec}
              sections={sections}
              cover={cover}
              distributionRows={distributionRows}
              revisionRows={revisionRows}
              backpageSettings={backpageSettings}
              pageSlice={slice}
              pageKey={pageKey}
              expandedPages={expandedPages}
              xrefIndex={xrefIndex}
              isPrintMode={false}
              onSelectSection={onSelectSection}
            />
          </div>
          <div className="pt-space-3 border-t border-border-subtle flex items-center justify-between text-text-muted">
            <span className="text-label-sm">{footerStatusText}</span>
            <span className="font-code text-code-md tabular-nums">
              Page {pageNum} of {totalCount}
            </span>
          </div>
        </article>
      </div>
    );
  };

  return (
    <>
      {autoHide && (
        <>
          <div
            aria-hidden="true"
            onMouseEnter={() => setHoverOpen(true)}
            className="absolute inset-y-0 right-0 w-4 z-20"
          />
          {!hoverOpen && (
            <button
              type="button"
              onClick={() => {
                setHoverOpen(false);
                onToggleAutoHide();
              }}
              aria-label="Show page preview panel"
              title="Pin page preview panel"
              className="absolute right-0 top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center w-5 h-10 rounded-l-md bg-light-surface dark:bg-dark-surface border border-r-0 border-border-subtle dark:border-dark-surface-muted text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint shadow-[0_2px_6px_rgba(15,23,42,0.08)] transition-colors duration-state-change focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]"
            >
              <ChevronLeftIcon className="w-3.5 h-3.5" />
            </button>
          )}
        </>
      )}

      <aside
        id="pages-rail"
        aria-label="Live A4 page preview"
        onMouseLeave={() => {
          if (autoHide) setHoverOpen(false);
        }}
        style={{ width: `${widthPx}px` }}
        className={`chrome-rail shrink-0 bg-light-surface-muted dark:bg-dark-surface border-l border-border-subtle dark:border-dark-surface-muted flex flex-col min-h-0 transition-transform duration-surface-enter ease-surface-enter ${
          autoHide
            ? `absolute inset-y-0 right-0 z-30 shadow-[-12px_0_32px_rgba(15,23,42,0.14)] ${
                hoverOpen ? 'translate-x-0' : 'translate-x-full'
              }`
            : 'relative'
        }`}
      >
        <button
          id="btn-toggle-pages"
          type="button"
          onClick={() => {
            setHoverOpen(false);
            onToggleAutoHide();
          }}
          aria-label="Auto-hide page preview panel"
          aria-pressed={autoHide}
          title={autoHide ? 'Pin page preview panel' : 'Auto-hide page preview panel'}
          className={`absolute right-full top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center w-5 h-10 rounded-l-md border border-r-0 border-border-subtle dark:border-dark-surface-muted shadow-[0_2px_6px_rgba(15,23,42,0.08)] focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px] transition-colors duration-state-change ${
            autoHide
              ? 'bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
              : 'bg-light-surface dark:bg-dark-surface text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint'
          }`}
        >
          {autoHide ? (
            <ChevronLeftIcon className="w-3.5 h-3.5" />
          ) : (
            <ChevronRightIcon className="w-3.5 h-3.5" />
          )}
        </button>

        <div className="shrink-0 min-h-[44px] px-space-3 py-1.5 bg-light-surface dark:bg-dark-surface border-b border-border-subtle dark:border-dark-surface-muted flex items-center justify-between gap-space-2">
          <span
            id="status-page-pos"
            title={
              activeExpandedPages.length > 0
                ? `Page ${pagePosLabel.split('/')[0]} of ${totalPrintablePages}`
                : `Excluded from PDF (${totalPrintablePages} printable pages)`
            }
            className="pl-space-2 font-code text-code-md text-text-muted dark:text-dark-on-surface-muted tabular-nums shrink-0"
          >
            {pagePosLabel}
          </span>
          <span className="pr-space-2 text-label-lg text-light-deep dark:text-dark-deep whitespace-nowrap">
            Page Preview
          </span>
        </div>

        <div className="shrink-0 chrome-subbar px-space-3 py-space-2 bg-light-surface dark:bg-dark-surface border-b border-border-subtle dark:border-dark-surface-muted flex items-center gap-space-2">
          <div className="flex-1 min-w-0">
            <CustomSelect
              triggerId="preview-mode-trigger"
              ariaLabel="Preview view mode"
              value={previewMode}
              options={PREVIEW_MODE_OPTIONS}
              onChange={(v) => onChangePreviewMode(v as PreviewMode)}
              triggerClassName="bg-light-canvas dark:bg-dark-canvas"
            />
          </div>

          <div className="flex-1 min-w-0">
            <CustomSelect
              triggerId="preview-zoom-trigger"
              ariaLabel="Preview zoom"
              value={String(effectiveZoom)}
              options={ZOOM_OPTIONS}
              disabled={previewMode === 'spread'}
              disabledTitle="Zoom is locked to Fit in 2-up Spread"
              onChange={(v) => onChangePreviewZoom(Number(v) || 1)}
              isValueHighlighted={effectiveZoom !== 1}
              triggerClassName="bg-light-canvas dark:bg-dark-canvas font-code tabular-nums"
              listboxClassName="font-code tabular-nums"
            />
          </div>
        </div>

        <div
          id="preview-viewport"
          ref={viewportRef}
          className="flex-1 min-h-0 overflow-auto p-space-4 flex flex-col items-center gap-space-4"
        >
          <div
            className={
              previewMode === 'spread'
                ? 'grid grid-cols-2 items-start gap-space-3'
                : 'flex flex-col items-center gap-space-4'
            }
          >
            {previewMode === 'scroll' || previewMode === 'spread' ? (
              expandedPages.map((page) =>
                renderStage(page, totalPrintablePages, true)
              )
            ) : activeSec && !isSectionIncluded(activeSec) ? (
              <div className="w-full max-w-[320px] p-space-6 bg-light-surface border border-border-subtle rounded-md text-center flex flex-col items-center gap-space-2 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                <EyeSlashIcon className="w-6 h-6 text-text-muted" />
                <p className="text-label-lg text-light-deep">
                  {activeSec.label} excluded from PDF
                </p>
                <p className="text-body-md text-text-muted">
                  Enable “Include in PDF” in the editor panel to print this section.
                </p>
              </div>
            ) : activeExpandedPages.length > 0 ? (
              activeExpandedPages.map((page) =>
                renderStage(page, totalPrintablePages, false)
              )
            ) : null}
          </div>
        </div>
      </aside>
    </>
  );
}

