import React, { useState } from 'react';
import { AuthoringMode } from '../types/pageworks';
import { computeLibraryStats } from '../utils/workspace';
import { ChevronLeftIcon, ChevronRightIcon } from './Icons';

export type WorkspaceLibraryStats = ReturnType<typeof computeLibraryStats>;

interface WorkspaceSidebarRailProps {
  leftWidth: number;
  leftAutoHide: boolean;
  onToggleAutoHide: () => void;
  stats: WorkspaceLibraryStats;
  filterMode: 'all' | AuthoringMode;
  onChangeFilterMode: (mode: 'all' | AuthoringMode) => void;
  filterStatus: string;
  onChangeFilterStatus: (status: string) => void;
  onLoadSample: (mode: AuthoringMode) => void;
}

export function WorkspaceSidebarRail({
  leftWidth,
  leftAutoHide,
  onToggleAutoHide,
  stats,
  filterMode,
  onChangeFilterMode,
  filterStatus,
  onChangeFilterStatus,
  onLoadSample,
}: WorkspaceSidebarRailProps) {
  const [leftHoverOpen, setLeftHoverOpen] = useState(false);

  return (
    <>
        {/* Edge hover hotzone when left panel is auto-hidden */}
        {leftAutoHide && (
          <div
            id="workspace-left-edge-trigger"
            aria-hidden="true"
            onMouseEnter={() => setLeftHoverOpen(true)}
            className="hidden lg:block absolute inset-y-0 left-0 w-4 z-20"
          />
        )}

        {/* Left Navigation & Filter Rail (Auto-hideable + Resizable + Persisted) */}
        <aside
          id="workspace-left-rail"
          aria-label="Workspace navigation and filters"
          onMouseLeave={() => {
            if (leftAutoHide) setLeftHoverOpen(false);
          }}
          onFocus={() => {
            if (leftAutoHide) setLeftHoverOpen(true);
          }}
          style={{ width: `${leftWidth}px` }}
          className={`chrome-rail hidden lg:flex shrink-0 bg-light-surface dark:bg-dark-surface border-r border-border-subtle dark:border-dark-surface-muted flex-col min-h-0 transition-transform duration-surface-enter ease-surface-enter ${
            leftAutoHide
              ? `absolute inset-y-0 left-0 z-30 shadow-[0_12px_32px_rgba(15,23,42,0.14)] ${
                  leftHoverOpen ? 'translate-x-0' : '-translate-x-full'
                }`
              : ''
          }`}
        >
          <div className="shrink-0 px-space-3 py-1.5 border-b border-border-subtle dark:border-dark-surface-muted flex items-center justify-between gap-space-2">
            <div className="flex items-center gap-space-2 px-space-2 min-w-0">
              <span className="text-label-lg text-light-deep dark:text-dark-deep truncate">
                Workspace
              </span>
              <span className="font-code text-code-md text-text-muted dark:text-dark-on-surface-muted tabular-nums shrink-0">
                {stats.total}
              </span>
            </div>
            <button
              id="btn-toggle-workspace-rail"
              type="button"
              onClick={() => {
                setLeftHoverOpen(false);
                onToggleAutoHide();
              }}
              aria-label="Auto-hide workspace panel"
              aria-pressed={leftAutoHide}
              title={leftAutoHide ? 'Pin workspace panel' : 'Auto-hide workspace panel'}
              className={`inline-flex items-center justify-center min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] rounded-sm focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change shrink-0 ${
                leftAutoHide
                  ? 'bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
                  : 'text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
              }`}
            >
              {leftAutoHide ? (
                <ChevronRightIcon className="w-4 h-4" />
              ) : (
                <ChevronLeftIcon className="w-4 h-4" />
              )}
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-space-3 flex flex-col gap-space-4">
            {/* Library Views */}
            <nav aria-label="Library format views">
              <p className="px-space-2 pb-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                Library
              </p>
              <ul className="flex flex-col gap-0.5" role="list">
                {(
                  [
                    { value: 'all', label: 'All items', count: stats.total },
                    {
                      value: 'Formal Document',
                      label: 'Formal Documents',
                      count: stats.formalCount,
                    },
                    {
                      value: '16:9 Presentation',
                      label: '16:9 Presentations',
                      count: stats.deckCount,
                    },
                  ] as const
                ).map((tab) => {
                  const active = filterMode === tab.value;
                  return (
                    <li key={tab.value}>
                      <button
                        type="button"
                        aria-current={active ? 'page' : undefined}
                        onClick={() => onChangeFilterMode(tab.value)}
                        className={`w-full min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm flex items-center justify-between gap-space-2 text-left transition-colors duration-state-change focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] ${
                          active
                            ? 'bg-light-surface-tint/70 dark:bg-dark-surface-tint/70 text-light-primary dark:text-dark-primary font-semibold'
                            : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                        }`}
                      >
                        <span className="text-body-md truncate">{tab.label}</span>
                        <span className="font-code text-code-md text-text-muted dark:text-dark-on-surface-muted tabular-nums shrink-0">
                          {tab.count}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Lifecycle Status Filters */}
            <nav aria-label="Filter by lifecycle status">
              <div className="px-space-2 pb-1 flex items-center justify-between gap-space-2">
                <p className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                  Status
                </p>
                {filterStatus !== 'all' && (
                  <button
                    type="button"
                    onClick={() => onChangeFilterStatus('all')}
                    className="text-label-sm text-light-primary dark:text-dark-primary hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>
              <ul className="flex flex-col gap-0.5" role="list">
                {(
                  [
                    'Approved',
                    'In Review',
                    'Draft',
                    ...(stats.statusCounts.Planned > 0 ? ['Planned'] : []),
                    ...(stats.statusCounts['Sync Required'] > 0 ? ['Sync Required'] : []),
                    ...(stats.statusCounts.Deprecated > 0 ? ['Deprecated'] : []),
                  ] as string[]
                ).map((statusName) => {
                  const active = filterStatus === statusName;
                  const count = stats.statusCounts[statusName] || 0;
                  return (
                    <li key={statusName}>
                      <button
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          onChangeFilterStatus(filterStatus === statusName ? 'all' : statusName)
                        }
                        className={`w-full min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm flex items-center justify-between gap-space-2 text-left transition-colors duration-state-change focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] ${
                          active
                            ? 'bg-light-surface-tint/70 dark:bg-dark-surface-tint/70 text-light-primary dark:text-dark-primary font-semibold'
                            : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                        }`}
                      >
                        <span className="text-body-md truncate">{statusName}</span>
                        <span className="font-code text-code-md text-text-muted dark:text-dark-on-surface-muted tabular-nums shrink-0">
                          {count}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Starter Samples */}
            <section aria-label="Starter samples">
              <p className="px-space-2 pb-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                Starter samples
              </p>
              <div className="flex flex-col gap-0.5">
                <button
                  type="button"
                  onClick={() => onLoadSample('Formal Document')}
                  className="w-full min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm flex items-center justify-between gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change"
                >
                  <span className="truncate">Governance Guide</span>
                  <span className="font-code text-code-md text-text-muted shrink-0">
                    A4
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onLoadSample('16:9 Presentation')}
                  className="w-full min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm flex items-center justify-between gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change"
                >
                  <span className="truncate">Governance Briefing</span>
                  <span className="font-code text-code-md text-text-muted shrink-0">
                    16:9
                  </span>
                </button>
              </div>
            </section>
          </div>

        </aside>

    </>
  );
}
