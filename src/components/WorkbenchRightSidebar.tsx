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

  const effectiveActivePanel: WorkbenchRightPanel | null = compact
    ? state.activePanel ?? 'preview'
    : state.activePanel;
  const isFloating = !compact && isRightDrawerFloating(state, false);
  const drawerExpanded = compact ? compactOpen : effectiveActivePanel !== null;
  const expandedTotalWidth = drawerWidth + 56;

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
    `${FOCUS_RING} group relative inline-flex items-center justify-center w-space-11 h-space-11 md:w-9 md:h-9 rounded-sm transition-colors duration-state-change cursor-pointer ${
      active
        ? 'bg-light-tint-strong dark:bg-dark-tint-strong text-light-on-tint-strong dark:text-dark-on-tint-strong'
        : 'text-text-muted dark:text-dark-on-surface-muted hover:bg-light-control dark:hover:bg-dark-control hover:text-light-on-control dark:hover:text-dark-on-control'
    }`;

  // Tooltips open to the LEFT of the right rail so they never clip off the viewport edge
  const tooltipClass =
    'pointer-events-none opacity-0 group-hover:opacity-100 group-hover:delay-200 group-focus-visible:opacity-100 transition-opacity duration-100 absolute right-full mr-2 px-2 py-1 rounded-sm bg-light-deep dark:bg-dark-surface text-light-surface dark:text-dark-on-surface border border-transparent dark:border-border-structural text-[11px] font-semibold leading-4 whitespace-nowrap shadow-popover z-50';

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

  const previewOpen = drawerExpanded && effectiveActivePanel === 'preview';
  const preflightOpen = drawerExpanded && effectiveActivePanel === 'preflight';
  const exportOpen = drawerExpanded && effectiveActivePanel === 'export';

  const previewPanelId = kind === 'document' ? 'pw-pages-panel-preview' : 'pw-deck-panel-preview';
  const preflightPanelId =
    kind === 'document' ? 'pw-doc-preflight-panel' : 'pw-deck-preflight-panel';
  const exportPanelId = kind === 'document' ? 'pw-doc-export-panel' : 'pw-deck-export-panel';

  const renderPreviewButton = (collapsed: boolean) => (
    <button
      id={kind === 'document' ? 'btn-pages-tab-preview' : 'btn-deck-tab-preview'}
      type="button"
      data-right-rail-btn="preview"
      aria-label={
        collapsed
          ? `${kind === 'document' ? 'Preview panel' : 'Slide preview panel'} (double-click to pin)`
          : kind === 'document'
            ? 'Preview panel'
            : 'Slide preview panel'
      }
      aria-expanded={previewOpen}
      aria-controls={previewOpen ? previewPanelId : undefined}
      onClick={(e) => handleRailClick('preview', e)}
      onDoubleClick={(e) => handleRailDoubleClick('preview', e)}
      className={railBtnClass(previewOpen)}
    >
      <EyeIcon className="w-5 h-5" />
      <span role="tooltip" className={tooltipClass}>
        {collapsed ? 'Preview · double-click to pin' : 'Preview'}
      </span>
    </button>
  );

  const renderSecondaryPanelIcons = () => (
    <div className="flex flex-col items-center gap-space-3 md:gap-space-2">
      <button
        id={kind === 'document' ? 'btn-pages-tab-preflight' : 'btn-deck-tab-preflight'}
        type="button"
        data-right-rail-btn="preflight"
        aria-label={preflightAriaLabel}
        aria-expanded={preflightOpen}
        aria-controls={preflightOpen ? preflightPanelId : undefined}
        onClick={(e) => handleRailClick('preflight', e)}
        onDoubleClick={(e) => handleRailDoubleClick('preflight', e)}
        className={railBtnClass(preflightOpen)}
      >
        <ShieldCheckIcon className="w-5 h-5" />
        {preflightCheckCount > 0 && (
          <span
            className="absolute top-space-1 right-space-1 w-2 h-2 rounded-none bg-status-warning"
            aria-hidden="true"
          />
        )}
        <span role="tooltip" className={tooltipClass}>
          {preflightTooltip}
        </span>
      </button>

      <button
        id={kind === 'document' ? 'btn-pages-tab-export' : 'btn-deck-tab-export'}
        type="button"
        data-right-rail-btn="export"
        aria-label={exportAriaLabel}
        aria-expanded={exportOpen}
        aria-controls={exportOpen ? exportPanelId : undefined}
        onClick={(e) => handleRailClick('export', e)}
        onDoubleClick={(e) => handleRailDoubleClick('export', e)}
        className={railBtnClass(exportOpen)}
      >
        <ArrowDownTrayIcon className="w-5 h-5" />
        {preflightCheckCount > 0 && (
          <span
            className="absolute top-space-1 right-space-1 w-2 h-2 rounded-none bg-status-warning"
            aria-hidden="true"
          />
        )}
        <span role="tooltip" className={tooltipClass}>
          {exportTooltip}
        </span>
      </button>
    </div>
  );

  const renderRailColumn = (collapsed: boolean) => (
    <div
      id="right-workbench-rail"
      className="relative z-20 w-14 shrink-0 bg-light-canvas dark:bg-dark-surface border-l border-border-structural flex flex-col items-center min-h-0"
    >
      <div className="h-12 w-full flex items-center justify-center shrink-0">
        {renderPreviewButton(collapsed)}
      </div>

      <nav
        aria-label="Preflight and export navigation"
        className="flex-1 w-full py-space-3 flex flex-col items-center justify-between min-h-0"
      >
        {renderSecondaryPanelIcons()}
      </nav>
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
          ? `absolute inset-y-0 right-0 z-30 max-w-[92vw] shadow-dialog ${
              compactOpen ? 'translate-x-0' : 'translate-x-full pointer-events-none'
            }`
          : state.isPinned && effectiveActivePanel
            ? 'relative'
            : 'relative w-14'
      }`}
    >
      {/* Contracted 56px Right Rail */}
      {!drawerExpanded && !compact && renderRailColumn(true)}

      {/* Expanded Right Sidebar: Strict 2-column split (Drawer left | full-height Rail right) */}
      {drawerExpanded && effectiveActivePanel && (
        <aside
          id={kind === 'document' ? 'pages-rail' : 'slide-preview-rail'}
          aria-label="Preview, preflight, and export sidebar"
          style={{ width: `${expandedTotalWidth}px` }}
          className={`shrink-0 max-w-[92vw] bg-light-canvas dark:bg-dark-surface border-l border-border-structural flex flex-row min-h-0 ${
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
                className="w-0.5 h-8 rounded-sm bg-border-structural opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-state-change"
                aria-hidden="true"
              />
            </div>
          )}

          {/* Column 1: Bounded Drawer (Single Header + Active Panel + Folio Footer) */}
          <div className="flex-1 min-w-0 flex flex-col min-h-0 overflow-hidden">
            {/* Single Top Row: Pin/Close on left, Panel Title (+ badge) on right */}
            <div
              id="right-panel-header"
              className="editor-sidebar-header min-h-12 px-space-4 flex items-center justify-between gap-space-2 shrink-0"
            >
              <div id="right-panel-actions" className="flex items-center gap-space-3 md:gap-space-1 shrink-0">
                {compact ? (
                  <button
                    type="button"
                    onClick={onCloseCompact}
                    aria-label="Close right sidebar"
                    title="Close right sidebar"
                    className={`${FOCUS_RING} inline-flex items-center justify-center w-space-11 h-space-11 md:w-[30px] md:h-[30px] rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-control dark:hover:bg-dark-control hover:text-light-on-control dark:hover:text-dark-on-control transition-colors duration-state-change cursor-pointer`}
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
                    className={`${FOCUS_RING} inline-flex items-center justify-center w-space-11 h-space-11 md:w-[30px] md:h-[30px] rounded-sm transition-colors duration-state-change cursor-pointer ${
                      state.isPinned
                        ? 'bg-light-tint-strong dark:bg-dark-tint-strong text-light-on-tint-strong dark:text-dark-on-tint-strong hover:bg-light-control-hover dark:hover:bg-dark-control-hover'
                        : 'text-text-muted dark:text-dark-on-surface-muted hover:bg-light-control dark:hover:bg-dark-control hover:text-light-on-control dark:hover:text-dark-on-control'
                    }`}
                  >
                    <ViewColumnsIcon className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-space-2 min-w-0">
                {effectiveActivePanel !== 'preview' &&
                  (preflightCheckCount > 0 ? (
                    <span className="px-space-2 py-space-1 rounded-sm bg-light-warning-bg dark:bg-dark-warning-bg text-light-on-warning-bg dark:text-dark-on-warning-bg text-[11px] font-semibold tabular-nums shrink-0">
                      {preflightCheckCount} check{preflightCheckCount === 1 ? '' : 's'}
                    </span>
                  ) : (
                    <span className="px-space-2 py-space-1 rounded-sm bg-light-success-bg dark:bg-dark-success-bg text-light-on-success-bg dark:text-dark-on-success-bg text-[11px] font-semibold shrink-0">
                      {effectiveActivePanel === 'preflight' ? 'Pass' : 'Ready'}
                    </span>
                  ))}
                <span
                  id="right-panel-title"
                  className="font-headline text-[14px] leading-5 font-semibold text-light-deep dark:text-dark-deep truncate"
                >
                  {effectiveActivePanel === 'preview'
                    ? 'Preview'
                    : effectiveActivePanel === 'preflight'
                      ? 'Preflight'
                      : 'Export'}
                </span>
              </div>
            </div>

            {/* Active Panel Body */}
            <div className="flex-1 min-h-0 flex flex-col">
              {effectiveActivePanel === 'preview' && (
                <div
                  data-right-panel="preview"
                  className="flex-1 flex flex-col min-h-0"
                >
                  {previewPanel}
                </div>
              )}

              {effectiveActivePanel === 'preflight' && (
                <div
                  data-right-panel="preflight"
                  className="flex-1 flex flex-col min-h-0"
                >
                  {preflightPanel}
                </div>
              )}

              {effectiveActivePanel === 'export' && (
                <div
                  data-right-panel="export"
                  className="flex-1 flex flex-col min-h-0"
                >
                  {exportPanel}
                </div>
              )}
            </div>

            {/* Bottom Folio Identity + Status Footer (mirrors left sidebar Updated footer) */}
            <div
              id="right-panel-footer"
              className="shrink-0 px-space-4 py-space-2 flex items-center"
            >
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
                className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] inline-flex items-center justify-between gap-space-2 rounded-sm px-space-1 py-space-1 hover:bg-light-control dark:hover:bg-dark-control transition-colors duration-state-change cursor-pointer min-w-0`}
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
          </div>

          {/* Column 2: Outer-Right Rail (strict full-height boundary via border-l) */}
          {renderRailColumn(false)}
        </aside>
      )}
    </div>
  );
}
