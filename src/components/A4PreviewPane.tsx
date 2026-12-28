import { coverDisplay } from '../utils/coverFields';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BackpageSettings,
  DistributionRow,
  DocumentCover,
  DocumentSection,
  FigureAssetMap,
  RevisionRow,
} from '../types/pageworks';
import { buildCrossReferenceIndex } from '../utils/crossReferences';
import { extractFootnoteDefinitions } from '../utils/footnotes';
import { DocumentFlow, ExpandedA4Page, expandSectionsToA4Pages } from '../utils/markdownTable';
import { computePreviewStageLayout, PreviewViewMode } from '../utils/previewZoom';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  EyeSlashIcon,
} from './Icons';
import { A4PageFrame } from './A4PageFrame';
import { renderFootnoteFooterNodes } from './A4MarkdownRenderer';
import { A4SheetContent } from './A4SheetContent';
import { PreviewZoomBar } from './PreviewZoomBar';
import {
  A4_HEIGHT_PX,
  A4_WIDTH_PX,
  getPageRole,
  getReviewWatermarkText,
  getRunningHeaderSectionName,
} from '../utils/documentFrame';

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
  /** Show the section name in body-page running headers (#186). */
  showRunningHeaderSection: boolean;
  /** Show the E02 §5.3.3 review watermark on body pages (#185). */
  showReviewWatermark: boolean;
  assets?: FigureAssetMap;
  previewZoom: number;
  onChangePreviewZoom: (zoom: number) => void;
  /** Measured page breaks from A4FlowMeasurer. */
  flow?: DocumentFlow;
}

const PREVIEW_MODE_OPTIONS: { id: PreviewViewMode; label: string }[] = [
  { id: 'single', label: 'Single' },
  { id: 'scroll', label: 'Scroll' },
  { id: 'grid', label: 'Grid' },
];

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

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
  showRunningHeaderSection,
  showReviewWatermark,
  assets,
  previewZoom,
  onChangePreviewZoom,
  flow,
}: A4PreviewPaneProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = useState(360);
  const [previewMode, setPreviewMode] = useState<PreviewViewMode>('single');
  const [zoomBarOpen, setZoomBarOpen] = useState(false);
  const [focusedPageKey, setFocusedPageKey] = useState<string | null>(null);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => setViewportWidth(el.clientWidth || 360);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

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
    () => expandSectionsToA4Pages(printableSections, flow),
    [printableSections, flow]
  );

  const xrefIndex = useMemo(
    () => buildCrossReferenceIndex({ sections: printableSections, expandedPages }),
    [printableSections, expandedPages]
  );

  // Page-foot footnotes (issue #184): defined once per render, every page's own
  // footer renders exactly the ids `expandSectionsToA4Pages` attached to it.
  const footnoteDefsById = useMemo(
    () => extractFootnoteDefinitions(printableSections),
    [printableSections]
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

  useEffect(() => {
    const current = expandedPages.find((p) => p.pageKey === focusedPageKey);
    if (!current || current.sec.id !== activeId) {
      setFocusedPageKey(activeExpandedPages[0]?.pageKey ?? expandedPages[0]?.pageKey ?? null);
    }
  }, [activeId, activeExpandedPages, expandedPages, focusedPageKey]);

  const currentSingleIndex = useMemo(() => {
    if (expandedPages.length === 0) return -1;
    const idx = expandedPages.findIndex((p) => p.pageKey === focusedPageKey);
    if (idx !== -1) return idx;
    if (activeExpandedPages.length > 0) {
      const firstActive = expandedPages.findIndex(
        (p) => p.pageKey === activeExpandedPages[0].pageKey
      );
      if (firstActive !== -1) return firstActive;
    }
    return 0;
  }, [expandedPages, focusedPageKey, activeExpandedPages]);

  const currentSinglePage =
    currentSingleIndex >= 0 ? expandedPages[currentSingleIndex] : undefined;

  const pagePosLabel = useMemo(() => {
    if (totalPrintablePages === 0) return '0 pages';
    if (previewMode === 'single' && currentSinglePage) {
      return `Page ${currentSinglePage.pageNum} of ${totalPrintablePages}`;
    }
    if (activeExpandedPages.length > 1) {
      return `Pages ${activeExpandedPages[0].pageNum}–${
        activeExpandedPages[activeExpandedPages.length - 1].pageNum
      } of ${totalPrintablePages}`;
    }
    if (activeExpandedPages.length === 1) {
      return `Page ${activeExpandedPages[0].pageNum} of ${totalPrintablePages}`;
    }
    return `Excluded · ${totalPrintablePages} pp`;
  }, [previewMode, currentSinglePage, activeExpandedPages, totalPrintablePages]);

  const previewLayout = useMemo(
    () =>
      computePreviewStageLayout({
        viewportWidth,
        baseWidth: A4_WIDTH_PX,
        baseHeight: A4_HEIGHT_PX,
        zoom: previewZoom,
        paddingPx: 40,
        mode: previewMode,
      }),
    [viewportWidth, previewZoom, previewMode]
  );
  const { isSpread, scale, scaledW, scaledH, scalePercent } = previewLayout;

  useEffect(() => {
    if (previewMode === 'single') return;
    const container = viewportRef.current;
    if (!container) return;
    const stages = container.querySelectorAll<HTMLElement>('[data-preview-sec]');
    for (const el of stages) {
      if (el.dataset.previewSec === activeId) {
        el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
        break;
      }
    }
  }, [activeId, isSpread, previewMode]);

  const stepSinglePage = (delta: -1 | 1) => {
    if (expandedPages.length === 0) return;
    const nextIdx = Math.max(0, Math.min(expandedPages.length - 1, currentSingleIndex + delta));
    const target = expandedPages[nextIdx];
    if (!target) return;
    setFocusedPageKey(target.pageKey);
    if (target.sec.id !== activeId) {
      onSelectSection(target.sec.id);
    }
  };

  const covVer = coverDisplay(cover, 'cov-version');
  const covStatus = (cover['cov-status'] || 'Draft').trim();
  const covTitle = coverDisplay(cover, 'cov-title');

  const renderStage = (
    page: ExpandedA4Page,
    totalCount: number,
    interactive: boolean
  ) => {
    const { sec, pageNum, pageKey, slice } = page;
    const isActive = sec.id === activeId;
    const showActiveRing = interactive && isActive && previewMode !== 'single';
    return (
      <div
        key={pageKey}
        data-preview-sec={sec.id}
        data-preview-page={pageNum}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        onClick={
          interactive
            ? () => {
                setFocusedPageKey(pageKey);
                onSelectSection(sec.id);
              }
            : undefined
        }
        onKeyDown={
          interactive
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setFocusedPageKey(pageKey);
                  onSelectSection(sec.id);
                }
              }
            : undefined
        }
        style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
        className={`a4-stage relative shrink-0 overflow-hidden bg-light-surface shadow-popover rounded-none ${
          interactive ? 'cursor-pointer' : ''
        } ${
          showActiveRing
            ? 'ring-2 ring-light-primary dark:ring-dark-primary'
            : 'ring-1 ring-black/5 dark:ring-white/10'
        }`}
      >
        <A4PageFrame
          role={getPageRole(sec)}
          status={covStatus}
          version={covVer}
          title={covTitle}
          sectionName={getRunningHeaderSectionName(sec, showRunningHeaderSection)}
          watermarkText={showReviewWatermark ? getReviewWatermarkText(covStatus) : null}
          pageNum={pageNum}
          totalPages={totalCount}
          ariaLabel={`Page ${pageNum} preview`}
          style={{ transform: `scale(${scale})` }}
          footnoteFooter={
            page.footnoteIds?.length ? (
              <div className="pw-doc-fnarea">
                {renderFootnoteFooterNodes(page.footnoteIds, footnoteDefsById, {
                  xrefIndex,
                  isPrintMode: false,
                  onSelectSection,
                })}
              </div>
            ) : null
          }
        >
          <A4SheetContent
            sec={sec}
            sections={sections}
            cover={cover}
            distributionRows={distributionRows}
            revisionRows={revisionRows}
            backpageSettings={backpageSettings}
            assets={assets}
            pageSlice={slice}
            pageKey={pageKey}
            expandedPages={expandedPages}
            xrefIndex={xrefIndex}
            isPrintMode={false}
            onSelectSection={onSelectSection}
          />
        </A4PageFrame>
      </div>
    );
  };

  const renderedPages =
    previewMode === 'single'
      ? currentSinglePage
        ? [currentSinglePage]
        : []
      : expandedPages;

  return (
    <div
      id="pw-pages-panel-preview"
      role="region"
      aria-labelledby="right-panel-title"
      className="flex-1 min-h-0 flex flex-col"
    >
      {/* Preview Stage Controls */}
      <div className="shrink-0 min-h-9 mt-space-1 px-space-4 flex flex-wrap items-center justify-between gap-space-3 md:gap-space-2">
        {/* Keep desktop row wrapping independent of whether the navigation arrows are visible. */}
        <div className="flex shrink-0 items-center gap-space-3 md:min-h-[30px] md:min-w-0 md:grow md:basis-40 md:gap-space-1">
          {previewMode === 'single' && totalPrintablePages > 1 && (
            <button
              type="button"
              disabled={currentSingleIndex <= 0}
              onClick={() => stepSinglePage(-1)}
              aria-label="Previous page"
              title="Previous page"
              className={`${FOCUS_RING} inline-flex items-center justify-center shrink-0 w-space-11 h-space-11 md:w-[30px] md:h-[30px] rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-deep dark:hover:text-dark-deep disabled:opacity-35 disabled:cursor-not-allowed transition-colors duration-state-change cursor-pointer`}
            >
              <ChevronLeftIcon className="w-3.5 h-3.5" />
            </button>
          )}
          <span
            id="status-page-pos"
            title={
              activeExpandedPages.length > 0
                ? pagePosLabel
                : `Excluded from PDF (${totalPrintablePages} printable pages)`
            }
            className="text-[11px] font-medium text-text-muted dark:text-dark-on-surface-muted tabular-nums whitespace-nowrap md:truncate"
          >
            {pagePosLabel}
          </span>
          {previewMode === 'single' && totalPrintablePages > 1 && (
            <button
              type="button"
              disabled={currentSingleIndex >= totalPrintablePages - 1}
              onClick={() => stepSinglePage(1)}
              aria-label="Next page"
              title="Next page"
              className={`${FOCUS_RING} inline-flex items-center justify-center shrink-0 w-space-11 h-space-11 md:w-[30px] md:h-[30px] rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-deep dark:hover:text-dark-deep disabled:opacity-35 disabled:cursor-not-allowed transition-colors duration-state-change cursor-pointer`}
            >
              <ChevronRightIcon className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="ml-auto flex flex-wrap items-center justify-end gap-space-3 md:flex-nowrap md:gap-space-2">
          <div
            role="group"
            aria-label="Preview view mode"
            className="inline-flex items-center p-space-1 gap-space-3 md:gap-0 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted shrink-0"
          >
            {PREVIEW_MODE_OPTIONS.map((opt) => {
              const selected = previewMode === opt.id;
              return (
                <button
                  key={opt.id}
                  id={`btn-preview-mode-${opt.id}`}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setPreviewMode(opt.id)}
                  className={`${FOCUS_RING} inline-flex items-center justify-center min-w-space-11 min-h-space-11 md:min-w-0 md:min-h-[30px] px-space-2 rounded-sm text-[11px] font-medium transition-colors duration-state-change cursor-pointer ${
                    selected
                      ? 'bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
                      : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-deep dark:hover:text-dark-deep'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            id="btn-preview-zoom-toggle"
            type="button"
            aria-expanded={zoomBarOpen}
            aria-label={`Preview zoom ${scalePercent}%. Toggle zoom controls`}
            title={zoomBarOpen ? 'Hide zoom controls' : 'Adjust preview zoom'}
            onClick={() => setZoomBarOpen((prev) => !prev)}
            className={`${FOCUS_RING} inline-flex items-center justify-center shrink-0 w-space-12 min-h-space-11 md:min-h-[30px] px-space-1 rounded-sm text-[11px] tabular-nums whitespace-nowrap transition-colors duration-state-change cursor-pointer ${
              zoomBarOpen
                ? 'bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
                : 'text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-deep dark:hover:text-dark-deep'
            }`}
          >
            {scalePercent}%
          </button>
        </div>
      </div>

      {zoomBarOpen && (
        <PreviewZoomBar
          zoom={previewZoom}
          onChangeZoom={onChangePreviewZoom}
          idPrefix="preview"
        />
      )}

      {activeSec && !isSectionIncluded(activeSec) && (
        <div
          role="status"
          className="shrink-0 mx-space-4 mt-space-2 px-space-3 py-space-2 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted flex items-center gap-space-2 text-[12px] leading-[17px] text-text-muted dark:text-dark-on-surface-muted"
        >
          <EyeSlashIcon className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{activeSec.label} is excluded from PDF</span>
        </div>
      )}

      <div
        id="preview-viewport"
        ref={viewportRef}
        tabIndex={0}
        role="region"
        aria-label="Page preview"
        data-preview-layout={previewMode === 'grid' ? 'spread' : previewMode}
        className="flex-1 min-h-0 overflow-auto px-space-4 pb-space-6 pt-space-3 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[-2px]"
      >
        <div
          className={
            isSpread
              ? 'w-full grid grid-cols-2 items-start justify-items-center gap-space-3'
              : 'w-fit min-w-full flex flex-col items-center gap-space-5'
          }
        >
          {renderedPages.map((page) =>
            renderStage(page, totalPrintablePages, true)
          )}
        </div>
      </div>
    </div>
  );
}
