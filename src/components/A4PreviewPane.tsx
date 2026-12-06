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
import { DocumentFlow, ExpandedA4Page, expandSectionsToA4Pages } from '../utils/markdownTable';
import { computePreviewStageLayout } from '../utils/previewZoom';
import { ChevronLeftIcon, ChevronRightIcon, EyeSlashIcon } from './Icons';
import { A4PageFrame } from './A4PageFrame';
import { A4SheetContent } from './A4SheetContent';
import { PreviewZoomBar } from './PreviewZoomBar';
import { RailTabHeader, RailTabSpec } from './RailTabHeader';
import {
  A4_HEIGHT_PX,
  A4_WIDTH_PX,
  getPageRole,
  getRunningSectionName,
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
  assets?: FigureAssetMap;
  previewZoom: number;
  onChangePreviewZoom: (zoom: number) => void;
  widthPx: number;
  autoHide: boolean;
  onToggleAutoHide: () => void;
  compact?: boolean;
  overlayOpen?: boolean;
  onToggleOverlay?: () => void;
  resizer?: React.ReactNode;
  /** Measured page breaks from A4FlowMeasurer. */
  flow?: DocumentFlow;
  activeTab?: 'preview' | 'export';
  onChangeTab?: (tab: 'preview' | 'export') => void;
  exportCheckCount?: number;
  exportPanel?: React.ReactNode;
}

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
  assets,
  previewZoom,
  onChangePreviewZoom,
  widthPx,
  autoHide,
  onToggleAutoHide,
  compact = false,
  overlayOpen = false,
  onToggleOverlay,
  resizer,
  flow,
  activeTab = 'preview',
  onChangeTab,
  exportCheckCount = 0,
  exportPanel,
}: A4PreviewPaneProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = useState(320);
  const [hoverOpen, setHoverOpen] = useState(false);

  useEffect(() => {
    if (activeTab !== 'preview') return;
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => setViewportWidth(el.clientWidth || 320);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [widthPx, autoHide, compact, overlayOpen, activeTab]);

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

  const previewLayout = useMemo(
    () =>
      computePreviewStageLayout({
        viewportWidth,
        baseWidth: A4_WIDTH_PX,
        baseHeight: A4_HEIGHT_PX,
        zoom: previewZoom,
      }),
    [viewportWidth, previewZoom]
  );
  const { isSpread, scale, scaledW, scaledH } = previewLayout;

  useEffect(() => {
    if (activeTab !== 'preview') return;
    const container = viewportRef.current;
    if (!container) return;
    const stages = container.querySelectorAll<HTMLElement>('[data-preview-sec]');
    for (const el of stages) {
      if (el.dataset.previewSec === activeId) {
        el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
        break;
      }
    }
  }, [activeId, activeTab, isSpread]);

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
        <A4PageFrame
          role={getPageRole(sec)}
          status={covStatus}
          version={covVer}
          title={covTitle}
          sectionName={getRunningSectionName(sec)}
          pageNum={pageNum}
          totalPages={totalCount}
          ariaLabel={`A4 page ${pageNum} preview`}
          style={{ transform: `scale(${scale})` }}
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

  const isOverlayMode = compact || autoHide;
  const isShown = compact ? overlayOpen : !autoHide || hoverOpen;
  const handleToggleButton = () => {
    setHoverOpen(false);
    if (compact) {
      onToggleOverlay?.();
    } else {
      onToggleAutoHide();
    }
  };

  const hasRailTabs = Boolean(onChangeTab && exportPanel);
  const rightRailTabs = useMemo<[RailTabSpec, RailTabSpec]>(
    () => [
      {
        id: 'preview',
        buttonId: 'btn-pages-tab-preview',
        panelId: 'pw-pages-panel-preview',
        label: 'Preview',
        badge: pagePosLabel,
        badgeId: 'status-page-pos',
        badgeTone: 'neutral',
        title:
          activeExpandedPages.length > 0
            ? `Page ${pagePosLabel.split('/')[0]} of ${totalPrintablePages}`
            : `Excluded from PDF (${totalPrintablePages} printable pages)`,
      },
      {
        id: 'export',
        buttonId: 'btn-pages-tab-export',
        panelId: 'pw-doc-export-panel',
        label: 'Export',
        badge: exportCheckCount > 0 ? exportCheckCount : undefined,
        badgeId: 'pages-export-check-count',
        badgeTone: 'warning',
        title:
          exportCheckCount > 0
            ? `Export — ${exportCheckCount} preflight check${exportCheckCount === 1 ? '' : 's'} remaining`
            : 'Export & Preflight',
      },
    ],
    [pagePosLabel, activeExpandedPages.length, totalPrintablePages, exportCheckCount]
  );

  return (
    <aside
      id="pages-rail"
      aria-label={hasRailTabs ? 'Live A4 page preview and export' : 'Live A4 page preview'}
      onMouseLeave={() => {
        if (!compact && autoHide) setHoverOpen(false);
      }}
      style={{ width: `${widthPx}px` }}
      className={`chrome-rail shrink-0 max-w-[88vw] bg-light-surface dark:bg-dark-surface border-l border-border-subtle dark:border-dark-surface-muted flex flex-col min-h-0 transition-transform duration-surface-enter ease-surface-enter ${
        isOverlayMode
          ? `absolute inset-y-0 right-0 z-30 shadow-[-12px_0_32px_rgba(15,23,42,0.14)] ${
              isShown ? 'translate-x-0' : 'translate-x-full'
            }`
          : 'relative'
      }`}
    >
      {!compact && autoHide && (
        <div
          aria-hidden="true"
          onMouseEnter={() => setHoverOpen(true)}
          className="absolute inset-y-0 right-full w-4 z-20"
        />
      )}

      <button
        id="btn-toggle-pages"
        type="button"
        onClick={handleToggleButton}
        aria-label={
          compact
            ? overlayOpen
              ? 'Hide preview and export panel'
              : 'Show preview and export panel'
            : autoHide
              ? 'Pin preview and export panel'
              : 'Auto-hide preview and export panel'
        }
        aria-pressed={compact ? overlayOpen : autoHide}
        title={
          compact
            ? overlayOpen
              ? 'Hide preview and export panel'
              : 'Show preview and export panel'
            : autoHide
              ? 'Pin preview and export panel'
              : 'Auto-hide preview and export panel'
        }
        className={`absolute right-full top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center w-5 h-10 rounded-l-md border border-r-0 border-border-subtle dark:border-dark-surface-muted shadow-action focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change ${
          isOverlayMode && !isShown
            ? 'bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
            : 'bg-light-surface dark:bg-dark-surface text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint'
        }`}
      >
        {isShown ? (
          <ChevronRightIcon className="w-3.5 h-3.5" />
        ) : (
          <ChevronLeftIcon className="w-3.5 h-3.5" />
        )}
      </button>

      {!isOverlayMode && resizer}

      {hasRailTabs && onChangeTab ? (
        <RailTabHeader
          tabs={rightRailTabs}
          activeTab={activeTab}
          onChangeTab={(id) => onChangeTab(id as 'preview' | 'export')}
          ariaLabel="Right panel views"
          dropdownTriggerId="btn-pages-tab-menu"
          dropdownAlign="end"
          widthHint={widthPx}
          compact={compact}
        />
      ) : (
        <div className="shrink-0 min-h-[44px] px-space-3 py-1.5 bg-light-surface dark:bg-dark-surface border-b border-border-subtle dark:border-dark-surface-muted flex items-center justify-between gap-space-2">
          <span
            id="status-page-pos"
            title={
              activeExpandedPages.length > 0
                ? `Page ${pagePosLabel.split('/')[0]} of ${totalPrintablePages}`
                : `Excluded from PDF (${totalPrintablePages} printable pages)`
            }
            className="pl-space-2 text-label-sm text-text-muted dark:text-dark-on-surface-muted tabular-nums shrink-0"
          >
            {pagePosLabel}
          </span>
          <span className="pr-space-2 text-label-lg text-light-deep dark:text-dark-deep whitespace-nowrap">
            Page Preview
          </span>
        </div>
      )}

      {hasRailTabs && activeTab === 'export' ? (
        exportPanel
      ) : (
        <div
          id="pw-pages-panel-preview"
          role={hasRailTabs ? 'tabpanel' : undefined}
          aria-labelledby={hasRailTabs ? 'btn-pages-tab-preview' : undefined}
          className="flex-1 min-h-0 flex flex-col"
        >
          <PreviewZoomBar
            zoom={previewZoom}
            onChangeZoom={onChangePreviewZoom}
            idPrefix="preview"
          />

          {activeSec && !isSectionIncluded(activeSec) && (
            <div
              role="status"
              className="shrink-0 px-space-3 py-space-2 bg-light-surface dark:bg-dark-surface border-b border-border-subtle dark:border-dark-surface-muted flex items-center gap-space-2 text-[12px] leading-[17px] text-text-muted dark:text-dark-on-surface-muted"
            >
              <EyeSlashIcon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{activeSec.label} is excluded from PDF</span>
            </div>
          )}

          <div className="flex-1 min-h-0 p-space-3 bg-light-surface dark:bg-dark-surface flex flex-col">
            <div
              id="preview-viewport"
              ref={viewportRef}
              tabIndex={0}
              role="region"
              aria-label="Live A4 page preview"
              data-preview-layout={isSpread ? 'spread' : 'scroll'}
              className="flex-1 min-h-0 overflow-auto rounded-md bg-light-surface-muted dark:bg-dark-canvas border border-border-subtle dark:border-dark-surface-muted p-space-3 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[-2px]"
            >
              <div
                className={
                  isSpread
                    ? 'w-full grid grid-cols-2 items-start justify-items-center gap-space-3'
                    : 'w-fit min-w-full flex flex-col items-center gap-space-4'
                }
              >
                {expandedPages.map((page) =>
                  renderStage(page, totalPrintablePages, true)
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}

