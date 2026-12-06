import React, { useEffect, useRef } from 'react';
import { DocumentStatus } from '../types/pageworks';
import {
  dismissFloatingRightSidebar,
  isRightDrawerFloating,
  pinRightSidebarPanel,
  toggleRightSidebarPanel,
  toggleRightSidebarPin,
  WorkbenchRightPanel,
  WorkbenchRightSidebarState,
} from '../utils/workbenchRightSidebar';
import {
  ArrowDownTrayIcon,
  CloseIcon,
  EyeIcon,
  ShieldCheckIcon,
  ViewColumnsIcon,
  WarningIcon,
} from './Icons';
import { StatusBadge } from './StatusBadge';

interface WorkbenchRightSidebarProps {
  kind: 'document' | 'deck';
  state: WorkbenchRightSidebarState;
  onChangeState: (
    next:
      | WorkbenchRightSidebarState
      | ((prev: WorkbenchRightSidebarState) => WorkbenchRightSidebarState)
  ) => void;
  drawerWidth: number;
  onChangeDrawerWidth: (width: number) => void;
  minWidth?: number;
  maxWidth?: number;
  compact: boolean;
  compactOpen: boolean;
  onCloseCompact: () => void;
  folioCode: string;
  folioStatus: DocumentStatus | string;
  onEditMetadata: () => void;
  previewPanel: React.ReactNode;
  preflightCheckCount: number;
  preflightPanel: React.ReactNode;
  exportPanel: React.ReactNode;
}

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

interface RightPanelHeaderProps {
  title: string;
  trailing?: React.ReactNode;
}

function RightPanelHeader({ title, trailing }: RightPanelHeaderProps) {
  return (
    <div className="shrink-0 h-9 mt-space-2 px-space-4 flex items-center justify-between gap-space-2">
      <span
        id="right-panel-title"
        className="font-headline text-[14px] leading-5 font-semibold text-light-deep dark:text-dark-deep truncate"
      >
        {title}
      </span>
      {trailing}
    </div>
  );
}

export function WorkbenchRightSidebar({
  kind,
  state,
  onChangeState,
  drawerWidth,
  onChangeDrawerWidth,
  minWidth = 300,
  maxWidth = 620,
  compact,
  compactOpen,
  onCloseCompact,
  folioCode,
  folioStatus,
  onEditMetadata,
  previewPanel,
  preflightCheckCount,
  preflightPanel,
  exportPanel,
}: WorkbenchRightSidebarProps) {
  const sidebarRef = useRef<HTMLDivElement>(null);
  const lastKeyPressRef = useRef<{ key: string; at: number } | null>(null);
  const lastNonPreflightPanelRef = useRef<Exclude<WorkbenchRightPanel, 'preflight'>>('preview');

  const effectiveActivePanel: WorkbenchRightPanel | null = compact
    ? state.activePanel ?? 'preview'
    : state.activePanel;
  const isFloating = !compact && isRightDrawerFloating(state, false);
  const drawerExpanded = compact ? compactOpen : effectiveActivePanel !== null;
  const expandedTotalWidth = drawerWidth + 48;

  useEffect(() => {
    if (effectiveActivePanel && effectiveActivePanel !== 'preflight') {
      lastNonPreflightPanelRef.current = effectiveActivePanel;
    }
  }, [effectiveActivePanel]);

  // Dismiss floating unpinned right drawer on outside click or Escape
  useEffect(() => {
    if (!isFloating) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (sidebarRef.current && !sidebarRef.current.contains(e.target as Node)) {
        onChangeState((prev) => dismissFloatingRightSidebar(prev));
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onChangeState((prev) => dismissFloatingRightSidebar(prev));
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFloating, onChangeState]);

  const DOUBLE_PRESS_MS = 320;

  const handleRailClick = (
    panel: WorkbenchRightPanel,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (compact) {
      onChangeState((prev) => ({ ...prev, activePanel: panel }));
      return;
    }

    const now = Date.now();
    const isKeyboard = e.detail === 0;

    if (isKeyboard) {
      const prev = lastKeyPressRef.current;
      if (prev && prev.key === panel && now - prev.at <= DOUBLE_PRESS_MS) {
        lastKeyPressRef.current = null;
        onChangeState((curr) => pinRightSidebarPanel(curr, panel));
        return;
      }
      lastKeyPressRef.current = { key: panel, at: now };
    }

    if (e.detail >= 2) {
      return;
    }

    onChangeState((prev) => toggleRightSidebarPanel(prev, panel));
  };

  const handleRailDoubleClick = (
    panel: WorkbenchRightPanel,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (compact) return;
    e.preventDefault();
    lastKeyPressRef.current = null;
    onChangeState((prev) => pinRightSidebarPanel(prev, panel));
  };

  const handlePreflightBarClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (e.detail >= 2) return;
    onChangeState((prev) => ({
      ...prev,
      activePanel:
        effectiveActivePanel === 'preflight'
          ? lastNonPreflightPanelRef.current
          : 'preflight',
    }));
  };

  const handlePinToggle = () => {
    onChangeState((prev) => toggleRightSidebarPin(prev));
  };

  const startDrawerResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = drawerWidth;
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      onChangeDrawerWidth(Math.max(minWidth, Math.min(maxWidth, startW - dx)));
    };
    const onUp = () => {
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const railBtnClass = (active: boolean) =>
    `${FOCUS_RING} group relative inline-flex items-center justify-center w-9 h-9 rounded-sm transition-colors duration-state-change cursor-pointer ${
      active
        ? 'bg-light-surface dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary border border-border-subtle dark:border-dark-surface-muted shadow-card'
        : 'text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
    }`;

  // Tooltips open to the LEFT of the right rail so they never clip off the viewport edge
  const tooltipClass =
    'pointer-events-none opacity-0 group-hover:opacity-100 group-hover:delay-200 group-focus-visible:opacity-100 transition-opacity duration-100 absolute right-full mr-2 px-2 py-1 rounded-sm bg-light-deep dark:bg-dark-surface text-light-surface dark:text-dark-on-surface border border-transparent dark:border-dark-surface-muted text-[11px] font-semibold leading-4 whitespace-nowrap shadow-popover z-50';

  const preflightTooltip =
    preflightCheckCount > 0
      ? `Preflight · ${preflightCheckCount} check${preflightCheckCount === 1 ? '' : 's'}`
      : 'Preflight · all checks pass';

  const preflightAriaLabel =
    preflightCheckCount > 0
      ? `Preflight: ${preflightCheckCount} check${preflightCheckCount === 1 ? '' : 's'} remaining`
      : 'Preflight: all checks pass';

  const exportTooltip =
    preflightCheckCount > 0
      ? `Export · ${preflightCheckCount} check${preflightCheckCount === 1 ? '' : 's'}`
      : 'Export';

  const exportAriaLabel =
    preflightCheckCount > 0
      ? `Export panel (${preflightCheckCount} check${preflightCheckCount === 1 ? '' : 's'} remaining)`
      : 'Export panel';

  const renderPanelToggleIcons = (includePreflight: boolean) => (
    <div className="flex flex-col items-center gap-space-2">
      {includePreflight && (
        <button
          id={kind === 'document' ? 'btn-pages-tab-preflight' : 'btn-deck-tab-preflight'}
          type="button"
          data-right-rail-btn="preflight"
          aria-label={preflightAriaLabel}
          aria-pressed={drawerExpanded && effectiveActivePanel === 'preflight'}
          onClick={(e) => handleRailClick('preflight', e)}
          onDoubleClick={(e) => handleRailDoubleClick('preflight', e)}
          className={railBtnClass(drawerExpanded && effectiveActivePanel === 'preflight')}
        >
          <ShieldCheckIcon className="w-5 h-5" />
          {preflightCheckCount > 0 && (
            <span
              className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-status-warning"
              aria-hidden="true"
            />
          )}
          <span role="tooltip" className={tooltipClass}>
            {preflightTooltip}
          </span>
        </button>
      )}

      <button
        id={kind === 'document' ? 'btn-pages-tab-preview' : 'btn-deck-tab-preview'}
        type="button"
        data-right-rail-btn="preview"
        aria-label={kind === 'document' ? 'Preview panel' : 'Slide preview panel'}
        aria-pressed={drawerExpanded && effectiveActivePanel === 'preview'}
        onClick={(e) => handleRailClick('preview', e)}
        onDoubleClick={(e) => handleRailDoubleClick('preview', e)}
        className={railBtnClass(drawerExpanded && effectiveActivePanel === 'preview')}
      >
        <EyeIcon className="w-5 h-5" />
        <span role="tooltip" className={tooltipClass}>
          Preview
        </span>
      </button>

      <button
        id={kind === 'document' ? 'btn-pages-tab-export' : 'btn-deck-tab-export'}
        type="button"
        data-right-rail-btn="export"
        aria-label={exportAriaLabel}
        aria-pressed={drawerExpanded && effectiveActivePanel === 'export'}
        onClick={(e) => handleRailClick('export', e)}
        onDoubleClick={(e) => handleRailDoubleClick('export', e)}
        className={railBtnClass(drawerExpanded && effectiveActivePanel === 'export')}
      >
        <ArrowDownTrayIcon className="w-5 h-5" />
        {preflightCheckCount > 0 && (
          <span
            className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-status-warning"
            aria-hidden="true"
          />
        )}
        <span role="tooltip" className={tooltipClass}>
          {exportTooltip}
        </span>
      </button>
    </div>
  );

  return (
    <div
      ref={sidebarRef}
      id="right-sidebar"
      data-pinned={state.isPinned ? 'true' : 'false'}
      data-active-panel={effectiveActivePanel ?? 'none'}
      className={`chrome-rail shrink-0 flex flex-row min-h-0 transition-transform duration-surface-enter ease-surface-enter ${
        compact
          ? `absolute inset-y-0 right-0 z-30 max-w-[92vw] shadow-[-12px_0_32px_rgba(15,23,42,0.18)] ${
              compactOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
            }`
          : state.isPinned && effectiveActivePanel
            ? 'relative'
            : 'relative w-14'
      }`}
    >
      {/* Contracted 56px Right Rail (exact mirror of contracted left #workbench-rail) */}
      {!drawerExpanded && !compact && (
        <div
          id="right-workbench-rail"
          className="relative z-20 w-14 shrink-0 bg-light-canvas dark:bg-dark-surface border-l border-border-subtle dark:border-dark-surface-muted flex flex-col items-center min-h-0"
        >
          {/* Centered Pin/Expand Control (mirrors left h-12 brand mark slot) */}
          <div className="h-12 w-full flex items-center justify-center shrink-0">
            <button
              id={kind === 'document' ? 'btn-toggle-pages' : 'btn-toggle-slide-preview'}
              type="button"
              onClick={handlePinToggle}
              aria-label="Pin right sidebar"
              aria-pressed={false}
              className={`${FOCUS_RING} group relative inline-flex items-center justify-center w-9 h-9 rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change cursor-pointer`}
            >
              <ViewColumnsIcon className="w-4 h-4" />
              <span role="tooltip" className={tooltipClass}>
                Pin right sidebar
              </span>
            </button>
          </div>

          <nav
            aria-label="Preview, preflight, and export navigation"
            className="flex-1 w-full py-space-3 flex flex-col items-center justify-between min-h-0"
          >
            {renderPanelToggleIcons(true)}
          </nav>
        </div>
      )}

      {/* Unified Expanded Right Sidebar: Mirror of Left #rail-drawer
          Row 1: Constant Top Header ([Pin] on inner-left + [Identifier · Status] on outer-right)
          Row 2: Constant Full-Width Preflight Status Bar (replaces Preflight rail icon at y = 60–96px)
          Row 3: Lower Split Area (Inner Active Panel with PanelHeader + Borderless Outer-Right Rail) */}
      {drawerExpanded && effectiveActivePanel && (
        <aside
          id={kind === 'document' ? 'pages-rail' : 'slide-preview-rail'}
          aria-label="Preview, preflight, and export sidebar"
          style={{ width: `${expandedTotalWidth}px` }}
          className={`shrink-0 max-w-[92vw] bg-light-canvas dark:bg-dark-surface border-l border-border-subtle dark:border-dark-surface-muted flex flex-col min-h-0 ${
            isFloating
              ? 'absolute inset-y-0 right-0 z-30 shadow-popover'
              : 'relative z-10'
          }`}
        >
          {/* Pinned inner-left resize handle */}
          {!compact && state.isPinned && (
            <div
              id={kind === 'document' ? 'pages-resizer' : 'deck-right-resizer'}
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize right sidebar"
              aria-valuemin={minWidth}
              aria-valuemax={maxWidth}
              aria-valuenow={drawerWidth}
              tabIndex={0}
              title="Drag to resize right sidebar"
              onMouseDown={startDrawerResize}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  onChangeDrawerWidth(Math.min(maxWidth, drawerWidth + 16));
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  onChangeDrawerWidth(Math.max(minWidth, drawerWidth - 16));
                }
              }}
              className="absolute inset-y-0 -left-1.5 z-10 w-1.5 cursor-col-resize bg-transparent hover:bg-light-primary/25 dark:hover:bg-dark-primary/25 active:bg-light-primary dark:active:bg-dark-primary focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary flex items-center justify-center group transition-colors duration-state-change"
            >
              <span
                className="w-0.5 h-8 rounded-full bg-border-default dark:bg-dark-surface-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-state-change"
                aria-hidden="true"
              />
            </div>
          )}

          {/* Row 1: Constant Top Header (exact horizontal mirror of left #brand-header) */}
          <div
            id="right-panel-header"
            className="editor-sidebar-header h-12 px-space-4 flex items-center justify-between gap-space-2 shrink-0"
          >
            {/* Inner-left Pin/Close (mirrors left inner-right #brand-actions) */}
            <div id="right-panel-actions" className="-ml-space-1 flex items-center gap-space-1 shrink-0">
              {compact ? (
                <button
                  type="button"
                  onClick={onCloseCompact}
                  aria-label="Close right sidebar"
                  title="Close right sidebar"
                  className={`${FOCUS_RING} inline-flex items-center justify-center w-8 h-8 rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change cursor-pointer`}
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              ) : (
                <button
                  id={kind === 'document' ? 'btn-toggle-pages' : 'btn-toggle-slide-preview'}
                  data-right-panel-pin="true"
                  type="button"
                  onClick={handlePinToggle}
                  aria-label={state.isPinned ? 'Unpin right sidebar' : 'Pin right sidebar'}
                  title={state.isPinned ? 'Unpin right sidebar' : 'Pin right sidebar'}
                  aria-pressed={state.isPinned}
                  className={`${FOCUS_RING} inline-flex items-center justify-center w-8 h-8 rounded-sm transition-colors duration-state-change cursor-pointer ${
                    state.isPinned
                      ? 'bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                      : 'text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <ViewColumnsIcon className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Outer-right Folio Identity + Controlled Status (mirrors left outer-left #btn-brand-home) */}
            <button
              id="btn-right-folio-status"
              type="button"
              onClick={() => {
                onEditMetadata();
                if (!state.isPinned && !compact) {
                  onChangeState((prev) => dismissFloatingRightSidebar(prev));
                }
                if (compact) onCloseCompact();
              }}
              title={kind === 'document' ? 'Edit Cover metadata' : 'Edit deck metadata'}
              className={`${FOCUS_RING} -mr-space-1 inline-flex items-center gap-space-2 rounded-sm pl-space-2 pr-space-1 py-0.5 hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted transition-colors duration-state-change cursor-pointer min-w-0`}
            >
              <span className="font-code text-[12px] leading-4 font-semibold text-light-primary dark:text-dark-primary truncate">
                {folioCode}
              </span>
              {' '}
              <StatusBadge status={folioStatus} />
              <span className="sr-only">
                {kind === 'document' ? ' — edit Cover metadata' : ' — edit deck metadata'}
              </span>
            </button>
          </div>

          {/* Row 2: Constant Full-Width Preflight Status Bar (exact mirror of left Search bar at y = 60–96px) */}
          <div className="shrink-0 mt-space-3 px-space-4">
            <button
              id={kind === 'document' ? 'btn-pages-tab-preflight' : 'btn-deck-tab-preflight'}
              type="button"
              data-right-rail-btn="preflight"
              aria-pressed={effectiveActivePanel === 'preflight'}
              onClick={handlePreflightBarClick}
              onDoubleClick={(e) => handleRailDoubleClick('preflight', e)}
              className={`${FOCUS_RING} w-full h-9 px-3 rounded-sm border flex items-center justify-between gap-space-2 transition-colors duration-state-change cursor-pointer ${
                preflightCheckCount > 0
                  ? effectiveActivePanel === 'preflight'
                    ? 'bg-light-warning-bg dark:bg-dark-warning-bg border-status-warning shadow-card'
                    : 'bg-light-warning-bg/75 dark:bg-dark-warning-bg/75 border-status-warning/40 hover:border-status-warning'
                  : effectiveActivePanel === 'preflight'
                    ? 'bg-light-surface dark:bg-dark-canvas border-light-primary dark:border-dark-primary shadow-card'
                    : 'bg-light-surface dark:bg-dark-canvas border-border-default dark:border-dark-surface-muted hover:border-light-primary/60 dark:hover:border-dark-primary/60'
              }`}
            >
              <span className="flex items-center gap-space-2 min-w-0">
                {preflightCheckCount > 0 ? (
                  <WarningIcon className="w-4 h-4 text-status-warning shrink-0" />
                ) : (
                  <ShieldCheckIcon className="w-4 h-4 text-status-success shrink-0" />
                )}
                <span
                  className={`text-body-md truncate ${
                    preflightCheckCount > 0
                      ? 'font-semibold text-light-on-warning-bg dark:text-dark-on-warning-bg'
                      : 'font-medium text-light-on-surface dark:text-dark-on-surface'
                  }`}
                >
                  {preflightCheckCount > 0
                    ? `${preflightCheckCount} check${preflightCheckCount === 1 ? '' : 's'} remaining`
                    : 'All checks pass'}
                </span>
              </span>

              {preflightCheckCount > 0 ? (
                <span className="text-[11px] font-semibold text-light-on-warning-bg dark:text-dark-on-warning-bg shrink-0">
                  {effectiveActivePanel === 'preflight' ? 'Open' : 'Review'}
                </span>
              ) : (
                <span className="px-1.5 py-0.5 rounded-sm bg-light-success-bg dark:bg-dark-success-bg text-light-on-success-bg dark:text-dark-on-success-bg text-[11px] font-semibold shrink-0">
                  Pass
                </span>
              )}
            </button>
          </div>

          {/* Row 3: Lower Split Area (Inner Active Panel + Borderless Outer-Right Icon Rail at y = 104px+) */}
          <div className="flex-1 min-h-0 flex flex-row">
            <div className="flex-1 min-w-0 flex flex-col min-h-0">
              {/* 0. Preflight Results Pane (no redundant heading, mirrors left Search pane) */}
              {effectiveActivePanel === 'preflight' && (
                <div
                  data-right-panel="preflight"
                  className="flex-1 flex flex-col min-h-0"
                >
                  {preflightPanel}
                </div>
              )}

              {/* 1. Preview Panel */}
              {effectiveActivePanel === 'preview' && (
                <div
                  data-right-panel="preview"
                  className="flex-1 flex flex-col min-h-0"
                >
                  <RightPanelHeader title="Preview" />
                  {previewPanel}
                </div>
              )}

              {/* 2. Export Panel */}
              {effectiveActivePanel === 'export' && (
                <div
                  data-right-panel="export"
                  className="flex-1 flex flex-col min-h-0"
                >
                  <RightPanelHeader
                    title="Export"
                    trailing={
                      preflightCheckCount > 0 ? (
                        <span className="px-1.5 py-0.5 rounded-sm bg-light-warning-bg dark:bg-dark-warning-bg text-light-on-warning-bg dark:text-dark-on-warning-bg text-[11px] font-semibold tabular-nums shrink-0">
                          {preflightCheckCount} check{preflightCheckCount === 1 ? '' : 's'}
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded-sm bg-light-success-bg dark:bg-dark-success-bg text-light-on-success-bg dark:text-dark-on-success-bg text-[11px] font-semibold shrink-0">
                          Ready
                        </span>
                      )
                    }
                  />
                  {exportPanel}
                </div>
              )}
            </div>

            <nav
              id="right-workbench-rail"
              aria-label="Preview and export navigation"
              className="w-[48px] shrink-0 pl-[2px] pr-[10px] pt-space-2 pb-space-3 flex flex-col items-center justify-between min-h-0"
            >
              {renderPanelToggleIcons(false)}
            </nav>
          </div>
        </aside>
      )}
    </div>
  );
}
