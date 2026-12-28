import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { assetFilterLabel, AssetFilterTab, AssetViewMode } from '../utils/assetView';
import { DualControlModes, resolveDualControlModes } from '../utils/responsiveControl';
import { CompactSelectMenu, CompactSelectOption } from './CompactSelectMenu';
import { ListBulletIcon, Squares2X2Icon } from './Icons';

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

interface DocumentAssetsToolbarProps {
  filterTab: AssetFilterTab;
  onChangeFilterTab: (tab: AssetFilterTab) => void;
  viewMode: AssetViewMode;
  onChangeViewMode: (mode: AssetViewMode) => void;
  totalCount: number;
  unusedCount: number;
  issueCount: number;
}

/** Status filter and view mode of the Figures panel; each collapses to a dropdown when space runs out. */
export function DocumentAssetsToolbar({
  filterTab,
  onChangeFilterTab,
  viewMode,
  onChangeViewMode,
  totalCount,
  unusedCount,
  issueCount,
}: DocumentAssetsToolbarProps) {
  const [toolbarModes, setToolbarModes] = useState<DualControlModes>({
    primary: 'inline',
    secondary: 'inline',
  });

  const utilityBarRef = useRef<HTMLDivElement>(null);
  const filterExpandedProbeRef = useRef<HTMLSpanElement>(null);
  const filterDropdownProbeRef = useRef<HTMLSpanElement>(null);
  const viewExpandedProbeRef = useRef<HTMLSpanElement>(null);

  const hasFilterControl = totalCount > 0;

  useLayoutEffect(() => {
    const barEl = utilityBarRef.current;
    const viewProbeEl = viewExpandedProbeRef.current;
    if (!barEl || !viewProbeEl) return;

    const measure = () => {
      const style = getComputedStyle(barEl);
      const innerWidth =
        barEl.clientWidth -
        (parseFloat(style.paddingLeft) || 0) -
        (parseFloat(style.paddingRight) || 0);
      const primaryExpandedWidth = filterExpandedProbeRef.current
        ? Math.ceil(filterExpandedProbeRef.current.getBoundingClientRect().width)
        : 0;
      const primaryCollapsedWidth = filterDropdownProbeRef.current
        ? Math.ceil(filterDropdownProbeRef.current.getBoundingClientRect().width)
        : 0;
      const secondaryExpandedWidth = Math.ceil(
        viewProbeEl.getBoundingClientRect().width
      );

      setToolbarModes((prev) => {
        const next = resolveDualControlModes({
          availableWidth: innerWidth,
          hasPrimary: hasFilterControl,
          primaryExpandedWidth,
          primaryCollapsedWidth,
          secondaryExpandedWidth,
          gapPx: 12,
          current: prev,
          hysteresisPx: 6,
        });
        if (next.primary === prev.primary && next.secondary === prev.secondary) {
          return prev;
        }
        return next;
      });
    };

    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(barEl);
    ro.observe(viewProbeEl);
    if (filterExpandedProbeRef.current) ro.observe(filterExpandedProbeRef.current);
    if (filterDropdownProbeRef.current) ro.observe(filterDropdownProbeRef.current);
    return () => ro.disconnect();
  }, [hasFilterControl, filterTab, totalCount, unusedCount, issueCount]);

  const filterDropdownOptions = useMemo<CompactSelectOption[]>(
    () => [
      {
        value: 'all',
        label: 'All figures',
        triggerLabel: assetFilterLabel('all', unusedCount, issueCount),
        badgeCount: totalCount,
      },
      {
        value: 'unused',
        label: 'Unused',
        triggerLabel: assetFilterLabel('unused', unusedCount, issueCount),
        badgeCount: unusedCount,
        disabled: unusedCount === 0,
      },
      {
        value: 'issues',
        label: 'Issues',
        triggerLabel: assetFilterLabel('issues', unusedCount, issueCount),
        badgeCount: issueCount,
        badgeClassName:
          issueCount > 0
            ? 'bg-light-warning-bg dark:bg-dark-warning-bg text-light-on-warning-bg dark:text-dark-on-warning-bg'
            : undefined,
        toneClassName:
          issueCount > 0
            ? 'text-light-on-warning-bg dark:text-dark-on-warning-bg'
            : undefined,
        disabled: issueCount === 0,
      },
    ],
    [totalCount, unusedCount, issueCount]
  );

  const viewModeDropdownOptions = useMemo<CompactSelectOption[]>(
    () => [
      {
        value: 'list',
        label: 'List view',
        icon: <ListBulletIcon className="w-3.5 h-3.5" />,
      },
      {
        value: 'grid',
        label: 'Grid view',
        icon: <Squares2X2Icon className="w-3.5 h-3.5" />,
      },
    ],
    []
  );

  return (
    <div
      ref={utilityBarRef}
      className="@container relative shrink-0 px-space-4 py-space-2 flex items-center justify-between gap-space-3 md:gap-space-2"
    >
      {hasFilterControl &&
        (toolbarModes.primary === 'dropdown' ? (
          <div data-responsive-mode="dropdown" className="inline-flex min-w-0">
            <CompactSelectMenu
              triggerId="btn-assets-filter-menu"
              ariaLabel="Filter figures by status"
              value={filterTab}
              onChange={(val) => onChangeFilterTab(val as AssetFilterTab)}
              options={filterDropdownOptions}
              align="start"
              triggerClassName="md:min-h-[30px] text-[11px] font-semibold tabular-nums"
            />
          </div>
        ) : (
          <div
            role="group"
            aria-label="Filter figures by status"
            data-responsive-mode="inline"
            className="inline-flex items-center gap-space-3 md:gap-space-1 p-space-1 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted min-w-0"
          >
            <button
              id="btn-assets-filter-all"
              type="button"
              aria-pressed={filterTab === 'all'}
              title={`All figures (${totalCount})`}
              onClick={() => onChangeFilterTab('all')}
              className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-[11px] font-semibold tabular-nums whitespace-nowrap transition-colors duration-state-change ${
                filterTab === 'all'
                  ? 'bg-light-tint-strong dark:bg-dark-tint-strong text-light-on-tint-strong dark:text-dark-on-tint-strong'
                  : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              All
            </button>
            <button
              id="btn-assets-filter-unused"
              type="button"
              disabled={unusedCount === 0}
              aria-pressed={filterTab === 'unused'}
              aria-label={`Unused (${unusedCount})`}
              title={`Unused (${unusedCount})`}
              onClick={() => onChangeFilterTab('unused')}
              className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-[11px] font-semibold tabular-nums whitespace-nowrap transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed ${
                filterTab === 'unused'
                  ? 'bg-light-tint-strong dark:bg-dark-tint-strong text-light-on-tint-strong dark:text-dark-on-tint-strong'
                  : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              Unused
              {unusedCount > 0 && (
                <span className="hidden @[264px]:inline ml-1 opacity-75">
                  {unusedCount}
                </span>
              )}
            </button>
            <button
              id="btn-assets-filter-issues"
              type="button"
              disabled={issueCount === 0}
              aria-pressed={filterTab === 'issues'}
              aria-label={`Issues (${issueCount})`}
              title={`Issues (${issueCount})`}
              onClick={() => onChangeFilterTab('issues')}
              className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-[11px] font-semibold tabular-nums whitespace-nowrap transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed ${
                filterTab === 'issues'
                  ? 'bg-light-warning-bg dark:bg-dark-warning-bg text-light-on-warning-bg dark:text-dark-on-warning-bg'
                  : issueCount > 0
                    ? 'text-light-on-warning-bg dark:text-dark-on-warning-bg hover:text-light-deep dark:hover:text-dark-deep'
                    : 'text-text-muted dark:text-dark-on-surface-muted'
              }`}
            >
              Issues
              {issueCount > 0 && (
                <span className="hidden @[264px]:inline ml-1 opacity-80">{issueCount}</span>
              )}
            </button>
          </div>
        ))}
      {toolbarModes.secondary === 'dropdown' ? (
        <div data-responsive-mode="dropdown" className="inline-flex shrink-0 ml-auto">
          <CompactSelectMenu
            triggerId="btn-assets-view-menu"
            ariaLabel="Figure view mode"
            value={viewMode}
            onChange={(val) => onChangeViewMode(val as AssetViewMode)}
            options={viewModeDropdownOptions}
            align="end"
            hideTriggerLabel
            triggerTitle={viewMode === 'list' ? 'List view' : 'Grid view'}
            triggerClassName="md:min-h-[30px] px-space-2"
          />
        </div>
      ) : (
        <div
          role="group"
          aria-label="Figure view mode"
          data-responsive-mode="inline"
          className="inline-flex items-center gap-space-3 md:gap-space-1 p-space-1 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted shrink-0 ml-auto"
        >
          <button
            id="btn-assets-view-list"
            type="button"
            aria-label="List view"
            aria-pressed={viewMode === 'list'}
            title="List view"
            onClick={() => onChangeViewMode('list')}
            className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm transition-colors duration-state-change ${
              viewMode === 'list'
                ? 'bg-light-tint-strong dark:bg-dark-tint-strong text-light-on-tint-strong dark:text-dark-on-tint-strong'
                : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <ListBulletIcon className="w-3.5 h-3.5" />
          </button>
          <button
            id="btn-assets-view-grid"
            type="button"
            aria-label="Grid view"
            aria-pressed={viewMode === 'grid'}
            title="Grid view"
            onClick={() => onChangeViewMode('grid')}
            className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm transition-colors duration-state-change ${
              viewMode === 'grid'
                ? 'bg-light-tint-strong dark:bg-dark-tint-strong text-light-on-tint-strong dark:text-dark-on-tint-strong'
                : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <Squares2X2Icon className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Hidden non-interactive width probes for jitter-free responsive collapse */}
      {hasFilterControl && (
        <>
          <span
            ref={filterExpandedProbeRef}
            aria-hidden="true"
            className="pointer-events-none invisible absolute left-0 top-0 -z-10 inline-flex items-center gap-space-3 md:gap-space-1 p-space-1 whitespace-nowrap"
          >
            <span className="px-space-2 text-[11px] font-semibold tabular-nums">All</span>
            <span className="px-space-2 text-[11px] font-semibold tabular-nums">
              Unused
              {unusedCount > 0 && (
                <span className="hidden @[264px]:inline ml-1">{unusedCount}</span>
              )}
            </span>
            <span className="px-space-2 text-[11px] font-semibold tabular-nums">
              Issues
              {issueCount > 0 && (
                <span className="hidden @[264px]:inline ml-1">{issueCount}</span>
              )}
            </span>
          </span>
          <span
            ref={filterDropdownProbeRef}
            aria-hidden="true"
            className="pointer-events-none invisible absolute left-0 top-0 -z-10 inline-flex items-center gap-1 px-space-2 border text-[11px] font-semibold tabular-nums whitespace-nowrap"
          >
            <span>{assetFilterLabel(filterTab, unusedCount, issueCount)}</span>
            <span className="w-3.5 inline-block" />
          </span>
        </>
      )}
      <span
        ref={viewExpandedProbeRef}
        aria-hidden="true"
        className="pointer-events-none invisible absolute left-0 top-0 -z-10 inline-flex items-center gap-space-3 md:gap-space-1 p-space-1 whitespace-nowrap"
      >
        <span className="min-w-space-11 md:min-w-[30px] inline-flex" />
        <span className="min-w-space-11 md:min-w-[30px] inline-flex" />
      </span>
    </div>
  );
}
