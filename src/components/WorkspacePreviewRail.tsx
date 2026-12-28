import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FigureAssetMap, WorkspaceItem } from '../types/pageworks';
import {
  formatFolioFormatLabel,
  formatSlideLayoutLabel,
  getUntitledFolioTitle,
} from '../utils/nomenclature';
import { formatTimestamp } from '../utils/storage';
import {
  computeLibraryStats,
  computeLibraryStatsFromSummaries,
  getWorkspaceItemSummary,
  WorkspaceItemSummary,
} from '../utils/workspace';
import { resolveEffectiveAssets } from '../utils/workspaceAssets';
import { A4SheetContent } from './A4SheetContent';
import { A4PageFrame } from './A4PageFrame';
import { A4_HEIGHT_PX, A4_WIDTH_PX } from '../utils/documentFrame';
import {
  ArrowRightIcon,
  CheckCircleIcon,
  CloseIcon,
  DuplicateIcon,
  TrashIcon,
  WarningIcon,
} from './Icons';
import { StatusBadge } from './StatusBadge';

interface WorkspacePreviewRailProps {
  isOpen: boolean;
  onClosePanel: () => void;
  selectedItems: WorkspaceItem[];
  summaryById?: Map<string, WorkspaceItemSummary>;
  workspaceAssets?: FigureAssetMap;
  onOpenItem: (item: WorkspaceItem) => void;
  onDuplicateItem: (item: WorkspaceItem) => void;
  onExportItemJson: (item: WorkspaceItem) => void;
  onDuplicateSelected: () => void;
  onExportSelectedJson: () => void;
  onDeleteSelected: () => void;
  onSelectOnly: (id: string) => void;
  onDeselectItem: (id: string) => void;
  onClearSelection: () => void;
}

const DEFAULT_BACKPAGE = {
  includeInPdf: true,
  notice: 'Controlled document — Irvantri Standards. Verify latest revision before print.',
  includeColophon: true,
};

export function WorkspacePreviewRail({
  isOpen,
  onClosePanel,
  selectedItems,
  summaryById,
  workspaceAssets,
  onOpenItem,
  onDuplicateItem,
  onExportItemJson,
  onDuplicateSelected,
  onExportSelectedJson,
  onDeleteSelected,
  onSelectOnly,
  onDeselectItem,
  onClearSelection,
}: WorkspacePreviewRailProps) {
  const stageWrapRef = useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = useState(296);

  const singleItem = selectedItems.length === 1 ? selectedItems[0] : null;

  useEffect(() => {
    const el = stageWrapRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => setContainerWidth(el.clientWidth || 296);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [singleItem?.id]);

  const singleSummary = useMemo(
    () =>
      singleItem
        ? (summaryById?.get(singleItem.id) ?? getWorkspaceItemSummary(singleItem, workspaceAssets))
        : null,
    [singleItem, summaryById, workspaceAssets]
  );

  const multiStats = useMemo(
    () =>
      selectedItems.length > 1
        ? summaryById
          ? computeLibraryStatsFromSummaries(selectedItems, summaryById, workspaceAssets)
          : computeLibraryStats(selectedItems, workspaceAssets)
        : null,
    [selectedItems, summaryById, workspaceAssets]
  );

  if (!isOpen) {
    return null;
  }

  // Open via edge toggle before any row is selected
  if (selectedItems.length === 0) {
    return (
      <aside
        id="workspace-inspector-rail"
        aria-label="Preview panel"
        className="chrome-rail hidden lg:flex w-72 xl:w-[336px] shrink-0 bg-light-surface-muted dark:bg-dark-surface border-l border-border-subtle dark:border-dark-surface-muted flex-col min-h-0"
      >
        <div className="shrink-0 min-h-[44px] px-space-3 py-space-2 bg-light-surface dark:bg-dark-surface border-b border-border-subtle dark:border-dark-surface-muted flex items-center justify-between gap-space-2">
          <span className="text-label-lg text-light-deep dark:text-dark-deep whitespace-nowrap">
            Preview
          </span>
          <button
            id="btn-close-inspector"
            type="button"
            onClick={onClosePanel}
            aria-label="Close preview panel"
            title="Close preview panel"
            className="inline-flex items-center justify-center min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] -mr-1 rounded-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change shrink-0"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>
        <div className="flex-1 min-h-0 flex flex-col items-center justify-center text-center px-space-6 py-space-8 gap-space-2">
          <p className="text-label-lg text-light-deep dark:text-dark-deep">
            No folio selected
          </p>
          <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted max-w-[26ch]">
            Select a folio in your workspace to inspect its live cover or slide preview and normative checks.
          </p>
        </div>
      </aside>
    );
  }

  // Multi-selection summary inspector (2+ documents selected)
  if (selectedItems.length > 1 && multiStats) {
    return (
      <aside
        id="workspace-inspector-rail"
        aria-label="Preview panel"
        className="chrome-rail hidden lg:flex w-72 xl:w-[336px] shrink-0 bg-light-surface-muted dark:bg-dark-surface border-l border-border-subtle dark:border-dark-surface-muted flex-col min-h-0"
      >
        <div className="shrink-0 min-h-[44px] px-space-3 py-space-2 bg-light-surface dark:bg-dark-surface border-b border-border-subtle dark:border-dark-surface-muted flex items-center justify-between gap-space-2">
          <div className="flex items-center gap-space-2 min-w-0">
            <span className="text-label-lg text-light-deep dark:text-dark-deep whitespace-nowrap tabular-nums">
              {selectedItems.length} folios selected
            </span>
          </div>
          <button
            id="btn-close-inspector"
            type="button"
            onClick={onClosePanel}
            aria-label="Close preview panel"
            title="Close preview panel"
            className="inline-flex items-center justify-center min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] -mr-1 rounded-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change shrink-0"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-space-3 flex flex-col gap-space-3">
          <dl className="divide-y divide-border-subtle dark:divide-dark-surface-muted border-y border-border-subtle dark:border-dark-surface-muted text-body-md">
            <div className="py-space-2 flex items-center justify-between gap-space-3">
              <dt className="text-text-muted dark:text-dark-on-surface-muted">Documents</dt>
              <dd className="text-body-md font-medium text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {multiStats.formalCount}
              </dd>
            </div>
            <div className="py-space-2 flex items-center justify-between gap-space-3">
              <dt className="text-text-muted dark:text-dark-on-surface-muted">Decks</dt>
              <dd className="text-body-md font-medium text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {multiStats.deckCount}
              </dd>
            </div>
            <div className="py-space-2 flex items-center justify-between gap-space-3">
              <dt className="text-text-muted dark:text-dark-on-surface-muted">Approved</dt>
              <dd className="text-body-md font-medium text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {multiStats.approvedCount} of {multiStats.total}
              </dd>
            </div>
          </dl>

          {multiStats.openCheckCount === 0 ? (
            <div className="p-space-3 rounded-sm bg-light-success-bg dark:bg-dark-success-bg border border-status-success/20 flex items-center gap-space-2">
              <CheckCircleIcon className="w-4 h-4 shrink-0 text-status-success dark:text-dark-on-success-bg" />
              <span className="text-label-lg text-light-on-success-bg dark:text-dark-on-success-bg">
                All selected folios pass checks
              </span>
            </div>
          ) : (
            <div className="p-space-3 rounded-sm bg-light-warning-bg dark:bg-dark-warning-bg border border-status-warning/20 flex items-center gap-space-2">
              <WarningIcon className="w-4 h-4 shrink-0 text-status-warning dark:text-dark-on-warning-bg" />
              <span className="text-label-lg text-light-on-warning-bg dark:text-dark-on-warning-bg tabular-nums">
                {multiStats.openCheckCount}{' '}
                {multiStats.openCheckCount === 1 ? 'check' : 'checks'} remaining across selection
              </span>
            </div>
          )}

          <div className="flex flex-col gap-space-2 min-h-0">
            <div className="flex items-center justify-between">
              <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                Selected folios
              </span>
              <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                Click to inspect
              </span>
            </div>
            <ul
              className="divide-y divide-border-subtle dark:divide-dark-surface-muted border border-border-subtle dark:border-dark-surface-muted rounded-sm bg-light-surface dark:bg-dark-surface overflow-hidden"
              role="list"
            >
              {selectedItems.map((doc) => (
                <li
                  key={doc.id}
                  className="flex items-center justify-between gap-space-2 px-space-3 py-space-2 hover:bg-light-surface-tint/50 dark:hover:bg-dark-surface-tint/40 transition-colors duration-state-change"
                >
                  <button
                    type="button"
                    onClick={() => onSelectOnly(doc.id)}
                    className="flex-1 min-w-0 text-left flex flex-col focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] rounded-sm"
                  >
                    <span className="font-code text-code-md text-light-primary dark:text-dark-primary tabular-nums truncate">
                      {doc.code || '—'}
                    </span>
                    <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface truncate">
                      {doc.title || getUntitledFolioTitle(doc.mode)}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeselectItem(doc.id)}
                    aria-label={`Remove ${doc.title || getUntitledFolioTitle(doc.mode)} from selection`}
                    title="Remove from selection"
                    className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 min-w-space-11 -my-space-2 -mr-space-2 inline-flex items-center justify-center rounded-sm text-text-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted transition-colors duration-state-change shrink-0"
                  >
                    <CloseIcon className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Pinned Multi-Selection Bulk Actions */}
        <div className="shrink-0 p-space-4 bg-light-surface dark:bg-dark-surface border-t border-border-subtle dark:border-dark-surface-muted flex flex-col gap-space-2">
          <div className="grid grid-cols-2 gap-space-2">
            <button
              type="button"
              onClick={onExportSelectedJson}
              className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 px-space-3 bg-light-surface dark:bg-dark-surface-muted text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted rounded-sm text-label-lg hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint inline-flex items-center justify-center gap-space-2 transition-colors duration-state-change whitespace-nowrap"
            >
              <span>Export as JSON</span>
            </button>
            <button
              type="button"
              onClick={onDuplicateSelected}
              className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 px-space-3 bg-light-surface dark:bg-dark-surface-muted text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted rounded-sm text-label-lg hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint inline-flex items-center justify-center gap-space-2 transition-colors duration-state-change whitespace-nowrap"
            >
              <DuplicateIcon className="w-4 h-4" />
              <span>Duplicate</span>
            </button>
          </div>

          <button
            id="btn-bulk-delete-selected"
            type="button"
            onClick={onDeleteSelected}
            className="w-full min-h-space-11 px-space-4 bg-light-danger text-light-on-danger dark:bg-dark-danger dark:text-dark-on-danger rounded-sm text-label-lg inline-flex items-center justify-center gap-space-2 hover:opacity-90 active:scale-[0.98] focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-danger dark:focus-visible:outline-dark-danger focus-visible:outline-offset-[1px] transition-opacity duration-state-change whitespace-nowrap"
          >
            <TrashIcon className="w-4 h-4" />
            <span>Delete selected ({selectedItems.length})</span>
          </button>

          <button
            type="button"
            onClick={onClearSelection}
            className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-9 px-space-2 rounded-sm text-label-sm text-text-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary transition-colors duration-state-change whitespace-nowrap"
          >
            Clear selection (Esc)
          </button>
        </div>
      </aside>
    );
  }

  if (!singleItem || !singleSummary) return null;

  const isDeck = singleItem.mode === '16:9 Presentation';
  const availW = Math.max(200, containerWidth);

  // Proportionally scale preview sheet so metadata + preflight fit cleanly above the fold
  const a4TargetW = Math.min(availW, 172);
  const a4Scale = a4TargetW / A4_WIDTH_PX;
  const a4H = Math.round(A4_HEIGHT_PX * a4Scale);

  const slideScale = availW / 960;
  const slideH = Math.round(540 * slideScale);

  const firstSlide = singleItem.presentation?.slides?.[0];
  const coverSec =
    singleItem.draft?.sections.find((s) => s.type === 'form') ||
    singleItem.draft?.sections?.[0];

  return (
    <aside
      id="workspace-inspector-rail"
      aria-label="Preview panel"
      className="chrome-rail hidden lg:flex w-72 xl:w-[336px] shrink-0 bg-light-surface-muted dark:bg-dark-surface border-l border-border-subtle dark:border-dark-surface-muted flex-col min-h-0"
    >
      <div className="shrink-0 min-h-[44px] px-space-3 py-space-2 bg-light-surface dark:bg-dark-surface border-b border-border-subtle dark:border-dark-surface-muted flex items-center justify-between gap-space-2">
        <div className="flex items-center gap-space-2 min-w-0">
          <span className="text-label-lg text-light-deep dark:text-dark-deep whitespace-nowrap">
            {isDeck ? 'Slide preview' : 'Cover preview'}
          </span>
          <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted whitespace-nowrap">
            · {isDeck ? '16:9' : 'A4'}
          </span>
        </div>
        <button
          id="btn-close-inspector"
          type="button"
          onClick={onClosePanel}
          aria-label="Close preview panel"
          title="Close preview panel"
          className="inline-flex items-center justify-center min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] -mr-1 rounded-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change shrink-0"
        >
          <CloseIcon className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-space-3 flex flex-col gap-space-3">
        {/* Live Miniature Sheet (Always Light) */}
        <div ref={stageWrapRef} className="w-full flex justify-center">
          {isDeck && singleItem.presentation && firstSlide ? (
            <div
              style={{ width: `${Math.round(availW)}px`, height: `${slideH}px` }}
              className="relative shrink-0 overflow-hidden shadow-popover rounded-none"
            >
              <article
                aria-label="Deck opening slide preview"
                style={{ transform: `scale(${slideScale})` }}
                className="slide-sheet bg-light-surface text-light-on-surface border border-border-default p-space-12 flex flex-col gap-space-6"
              >
                <div className="flex items-center justify-between pb-space-3 border-b border-border-subtle">
                  <div className="flex items-center gap-space-2">
                    <span className="w-2.5 h-2.5 rounded-none bg-brand-accent" />
                    <span className="text-label-lg text-light-deep">Irvantri Standards</span>
                  </div>
                  <span className="font-code text-code-md text-text-muted tabular-nums">
                    {singleItem.presentation.code} · {formatSlideLayoutLabel(firstSlide.layout)}
                  </span>
                </div>
                <div className="flex-1 flex flex-col justify-center gap-space-4">
                  <span className="font-code text-code-md text-light-primary uppercase tracking-wider">
                    {singleItem.presentation.code} · {singleItem.presentation.version}
                  </span>
                  <h3 className="font-headline text-[40px] leading-[46px] font-extrabold text-light-deep text-balance">
                    {firstSlide.title || singleItem.title || getUntitledFolioTitle('16:9 Presentation')}
                  </h3>
                  {firstSlide.body && (
                    <p className="text-[20px] leading-[30px] text-text-muted line-clamp-3">
                      {firstSlide.body}
                    </p>
                  )}
                </div>
                <div className="pt-space-3 border-t border-border-subtle flex items-center justify-between text-text-muted">
                  <span className="text-label-sm">
                    {firstSlide.footerNote || singleItem.presentation.owner}
                  </span>
                  <span className="font-code text-code-md tabular-nums">
                    Slide 1 of {singleItem.presentation.slides.length}
                  </span>
                </div>
              </article>
            </div>
          ) : singleItem.draft && coverSec ? (
            <div
              style={{ width: `${a4TargetW}px`, height: `${a4H}px` }}
              className="relative shrink-0 overflow-hidden shadow-popover rounded-none"
            >
              <A4PageFrame
                role="cover"
                status={singleItem.draft.cover['cov-status'] || 'Draft'}
                version={singleItem.draft.cover['cov-version'] || ''}
                title={singleItem.draft.cover['cov-title'] || singleItem.title}
                pageNum={1}
                totalPages={singleItem.draft.sections.length}
                ariaLabel="Document cover page preview"
                style={{ transform: `scale(${a4Scale})` }}
              >
                <A4SheetContent
                  sec={coverSec}
                  sections={singleItem.draft.sections}
                  cover={singleItem.draft.cover}
                  distributionRows={singleItem.draft.distributionRows}
                  revisionRows={singleItem.draft.revisionRows}
                  backpageSettings={singleItem.draft.backpageSettings || DEFAULT_BACKPAGE}
                  assets={resolveEffectiveAssets(workspaceAssets, singleItem.draft.assets)}
                />
              </A4PageFrame>
            </div>
          ) : null}
        </div>

        {/* Selected Item Details */}
        <div className="flex flex-col gap-space-3">
          <div className="flex items-start justify-between gap-space-2">
            <div className="min-w-0">
              <p className="font-code text-code-md text-light-primary dark:text-dark-primary tabular-nums">
                {singleItem.code} · {singleSummary.version}
              </p>
              <h3 className="font-headline text-headline-sm text-light-deep dark:text-dark-deep text-balance mt-space-1">
                {singleItem.title || getUntitledFolioTitle(singleItem.mode)}
              </h3>
            </div>
            <StatusBadge status={singleItem.status} />
          </div>

          <dl className="divide-y divide-border-subtle dark:divide-dark-surface-muted border-y border-border-subtle dark:border-dark-surface-muted text-body-md">
            <div className="py-space-2 flex items-center justify-between gap-space-3">
              <dt className="text-text-muted dark:text-dark-on-surface-muted">Format</dt>
              <dd className="text-light-on-surface dark:text-dark-on-surface font-medium">
                {formatFolioFormatLabel(singleItem.mode)}
              </dd>
            </div>
            <div className="py-space-2 flex items-center justify-between gap-space-3">
              <dt className="text-text-muted dark:text-dark-on-surface-muted">Owner</dt>
              <dd className="text-light-on-surface dark:text-dark-on-surface truncate">
                {singleSummary.owner}
              </dd>
            </div>
            <div className="py-space-2 flex items-center justify-between gap-space-3">
              <dt className="text-text-muted dark:text-dark-on-surface-muted">Structure</dt>
              <dd className="text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {singleSummary.unitCountLabel}
              </dd>
            </div>
            <div className="py-space-2 flex items-center justify-between gap-space-3">
              <dt className="text-text-muted dark:text-dark-on-surface-muted">Updated</dt>
              <dd className="text-body-md text-light-on-surface dark:text-dark-on-surface tabular-nums">
                {formatTimestamp(singleItem.updatedAt || singleItem.createdAt)}
              </dd>
            </div>
          </dl>

          {/* Live Preflight Readout */}
          {singleSummary.issueCount === 0 ? (
            <div className="p-space-3 rounded-sm bg-light-success-bg dark:bg-dark-success-bg border border-status-success/20 flex items-center gap-space-2">
              <CheckCircleIcon className="w-4 h-4 shrink-0 text-status-success dark:text-dark-on-success-bg" />
              <span className="text-label-lg text-light-on-success-bg dark:text-dark-on-success-bg">
                All normative checks pass
              </span>
            </div>
          ) : (
            <div className="p-space-3 rounded-sm bg-light-warning-bg dark:bg-dark-warning-bg border border-status-warning/20 flex flex-col gap-space-1">
              <div className="flex items-center gap-space-2">
                <WarningIcon className="w-4 h-4 shrink-0 text-status-warning dark:text-dark-on-warning-bg" />
                <span className="text-label-lg text-light-on-warning-bg dark:text-dark-on-warning-bg tabular-nums">
                  {singleSummary.issueCount} {singleSummary.issueCount === 1 ? 'check' : 'checks'} remaining
                </span>
              </div>
              <ul className="pl-space-5 list-disc text-body-md text-light-on-surface dark:text-dark-on-surface flex flex-col gap-space-1">
                {singleSummary.topIssues.map((msg, i) => (
                  <li key={i} className="leading-snug break-words">
                    {msg}
                  </li>
                ))}
              </ul>
              {singleSummary.issueCount > singleSummary.topIssues.length && (
                <p className="pl-space-5 text-label-sm text-text-muted dark:text-dark-on-surface-muted tabular-nums">
                  +{singleSummary.issueCount - singleSummary.topIssues.length} more in editor
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Pinned Single-Item Actions */}
      <div className="shrink-0 p-space-4 bg-light-surface dark:bg-dark-surface border-t border-border-subtle dark:border-dark-surface-muted flex flex-col gap-space-2">
        <button
          type="button"
          data-primary-action="true"
          onClick={() => onOpenItem(singleItem)}
          className="w-full min-h-space-11 px-space-4 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary rounded-sm shadow-action hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover active:scale-[0.98] focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change inline-flex items-center justify-center gap-space-2 text-label-lg whitespace-nowrap"
        >
          <span>Open in editor</span>
          <ArrowRightIcon className="w-4 h-4" />
        </button>

        <div className="grid grid-cols-2 gap-space-2">
          <button
            type="button"
            onClick={() => onDuplicateItem(singleItem)}
            className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 px-space-3 bg-light-surface dark:bg-dark-surface-muted text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted rounded-sm text-label-lg hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint inline-flex items-center justify-center gap-space-2 transition-colors duration-state-change whitespace-nowrap"
          >
            <DuplicateIcon className="w-4 h-4" />
            <span>Duplicate</span>
          </button>
          <button
            type="button"
            onClick={() => onExportItemJson(singleItem)}
            className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 px-space-3 bg-light-surface dark:bg-dark-surface-muted text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted rounded-sm text-label-lg hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint inline-flex items-center justify-center gap-space-2 transition-colors duration-state-change whitespace-nowrap"
          >
            <span>Export as JSON</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
