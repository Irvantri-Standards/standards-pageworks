import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AuthoringMode,
  DocumentStatus,
  ThemeMode,
  WorkspaceItem,
} from '../types/pageworks';
import {
  dismissFloatingSidebar,
  filterOmnisearchEntries,
  isDrawerFloating,
  OmnisearchEntry,
  pinSidebarPanel,
  shouldAutoFocusOmnisearch,
  toggleSidebarPanel,
  toggleSidebarPin,
  WorkbenchSidebarPanel,
  WorkbenchSidebarState,
} from '../utils/workbenchSidebar';
import { FormInput } from './FormInput';
import {
  CloseIcon,
  DocumentIcon,
  EllipsisVerticalIcon,
  FolderIcon,
  IrvantriLogo,
  ListBulletIcon,
  PhotoIcon,
  PlusIcon,
  PresentationIcon,
  SearchIcon,
  ThemeIcon,
  ViewColumnsIcon,
} from './Icons';
import { handleMenuTriggerKeyDown } from '../hooks/useMenuFocus';
import { MenuInitialFocus } from '../utils/menuFocus';
import { ActionMenu } from './ActionMenu';
import { StatusBadge } from './StatusBadge';
import {
  WorkspaceContextMenu,
  WorkspaceRowContextMenu,
} from './WorkspaceContextMenu';
import { formatFolioFormatLabel, getUntitledFolioTitle, SEARCH_SHORTCUT_LABEL } from '../utils/nomenclature';
import {
  applyRowSelection,
  clearSelection,
  ExplorerSelectionState,
  reconcileSelection,
  selectAllVisible,
} from '../utils/workspaceSelection';

export interface WorkbenchMetadataSummary {
  title: string;
  code: string;
  version: string;
  status: DocumentStatus | string;
  owner: string;
  issueDate: string;
  nextReview?: string;
  classification?: string;
  editButtonLabel: string;
  onEditMetadata: () => void;
}

interface WorkbenchSidebarProps {
  kind: 'document' | 'deck';
  state: WorkbenchSidebarState;
  onChangeState: (
    next: WorkbenchSidebarState | ((prev: WorkbenchSidebarState) => WorkbenchSidebarState)
  ) => void;
  drawerWidth: number;
  onChangeDrawerWidth: (width: number) => void;
  compact: boolean;
  compactOpen: boolean;
  onCloseCompact: () => void;
  themeMode: ThemeMode;
  onCycleTheme: () => void;
  onBackHome: () => void;
  metadata: WorkbenchMetadataSummary;
  outlineTitle: string;
  outlinePositionLabel: string;
  outlinePanel: React.ReactNode;
  libraryItems: WorkspaceItem[];
  currentFolioId: string;
  onSwitchLibraryItem: (item: WorkspaceItem) => void;
  onCreateFolio: (mode: AuthoringMode) => void;
  onDuplicateFolios?: (targets: WorkspaceItem[]) => void;
  onExportFoliosJson?: (targets: WorkspaceItem[]) => void;
  onDeleteFolios?: (targets: WorkspaceItem[], onDeleted?: () => void) => void;
  figuresCount?: number;
  figuresPanel?: React.ReactNode;
  omnisearchEntries: OmnisearchEntry[];
}

/** A standard code such as `E01 §5.2`, which keeps the code font (DESIGN.md §2). */
const RULE_ID = /^[A-Z]\d{2}(\s|$)/;

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

const THEME_LABELS: Record<ThemeMode, string> = {
  light: 'Light theme',
  irvantri: 'Irvantri theme',
  dark: 'Dark theme',
  system: 'System theme',
};

const OMNI_GROUPS: { id: OmnisearchEntry['group']; label: string }[] = [
  { id: 'actions', label: 'Actions' },
  { id: 'folios', label: 'Folios' },
  { id: 'clauses', label: 'Clauses & tables' },
  { id: 'figures', label: 'Figures' },
];

interface PanelHeaderProps {
  title: string;
  count?: React.ReactNode;
  countId?: string;
  trailing?: React.ReactNode;
}

function PanelHeader({ title, count, countId, trailing }: PanelHeaderProps) {
  return (
    <div className="shrink-0 h-9 mt-space-2 px-space-4 flex items-center justify-between gap-space-2">
      <div className="flex items-center gap-space-2 min-w-0">
        <span className="font-headline text-[14px] leading-5 font-semibold text-light-deep dark:text-dark-deep truncate">
          {title}
        </span>
        {count !== undefined && (
          <span
            id={countId}
            className="text-label-sm text-text-muted dark:text-dark-on-surface-muted tabular-nums shrink-0"
          >
            {count}
          </span>
        )}
      </div>
      {trailing}
    </div>
  );
}

export function WorkbenchSidebar({
  kind,
  state,
  onChangeState,
  drawerWidth,
  onChangeDrawerWidth,
  compact,
  compactOpen,
  onCloseCompact,
  themeMode,
  onCycleTheme,
  onBackHome,
  metadata,
  outlineTitle,
  outlinePositionLabel,
  outlinePanel,
  libraryItems,
  currentFolioId,
  onSwitchLibraryItem,
  onCreateFolio,
  onDuplicateFolios,
  onExportFoliosJson,
  onDeleteFolios,
  figuresCount,
  figuresPanel,
  omnisearchEntries,
}: WorkbenchSidebarProps) {
  const sidebarRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const newFolioMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const folioContextMenuRef = useRef<HTMLDivElement>(null);
  const folioButtonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const searchFocusTimerRef = useRef<number | null>(null);
  const deferSearchFocusRef = useRef(false);
  const suppressNextSearchAutoFocusRef = useRef(false);
  const lastKeyPressRef = useRef<{ key: string; at: number } | null>(null);
  const lastNonSearchPanelRef = useRef<Exclude<WorkbenchSidebarPanel, 'search'>>('outline');
  const [searchQuery, setSearchQuery] = useState('');
  const [newFolioMenuOpen, setNewFolioMenuOpen] = useState(false);
  const [newFolioMenuInitialFocus, setNewFolioMenuInitialFocus] =
    useState<MenuInitialFocus>('first');
  const [folioSelection, setFolioSelection] = useState<ExplorerSelectionState>(() =>
    clearSelection()
  );
  const [folioContextMenu, setFolioContextMenu] = useState<WorkspaceRowContextMenu | null>(null);
  const [focusedFolioId, setFocusedFolioId] = useState<string | null>(null);

  const effectiveActivePanel: WorkbenchSidebarPanel | null = compact
    ? state.activePanel ?? 'outline'
    : state.activePanel;
  const isOpen = compact ? compactOpen : effectiveActivePanel !== null;
  const isFloating = !compact && isDrawerFloating(state, false);
  const showFigures = Boolean(figuresPanel);

  useEffect(() => {
    if (effectiveActivePanel && effectiveActivePanel !== 'search') {
      lastNonSearchPanelRef.current = effectiveActivePanel;
    }
  }, [effectiveActivePanel]);

  useEffect(() => {
    return () => {
      if (searchFocusTimerRef.current !== null) {
        window.clearTimeout(searchFocusTimerRef.current);
      }
    };
  }, []);

  // Auto-focus Omnisearch input whenever the search panel opens
  useEffect(() => {
    const openedByInputFocus = suppressNextSearchAutoFocusRef.current;
    suppressNextSearchAutoFocusRef.current = false;
    const searchInputIsActive =
      typeof document !== 'undefined' &&
      searchInputRef.current !== null &&
      document.activeElement === searchInputRef.current;

    if (
      !shouldAutoFocusOmnisearch({
        isOpen,
        activePanel: effectiveActivePanel,
        openedByInputFocus,
        searchInputIsActive,
      })
    ) {
      return;
    }

    if (deferSearchFocusRef.current) {
      deferSearchFocusRef.current = false;
      searchFocusTimerRef.current = window.setTimeout(() => {
        searchFocusTimerRef.current = null;
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      }, 320);
      return () => {
        if (searchFocusTimerRef.current !== null) {
          window.clearTimeout(searchFocusTimerRef.current);
          searchFocusTimerRef.current = null;
        }
      };
    }
    const raf = requestAnimationFrame(() => {
      searchInputRef.current?.focus();
      searchInputRef.current?.select();
    });
    return () => cancelAnimationFrame(raf);
  }, [isOpen, effectiveActivePanel]);

  // Dismiss floating unpinned drawer on outside click or Escape
  useEffect(() => {
    if (!isFloating) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (sidebarRef.current && !sidebarRef.current.contains(e.target as Node)) {
        onChangeState((prev) => dismissFloatingSidebar(prev));
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        onChangeState((prev) => dismissFloatingSidebar(prev));
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isFloating, onChangeState]);

  const folioIds = useMemo(() => libraryItems.map((it) => it.id), [libraryItems]);
  const selectedFolios = useMemo(
    () => libraryItems.filter((it) => folioSelection.selectedIds.has(it.id)),
    [libraryItems, folioSelection.selectedIds]
  );

  // Keep Folios selection reconciled when library items change
  useEffect(() => {
    setFolioSelection((prev) => reconcileSelection(prev, folioIds));
  }, [folioIds]);

  const openFolioInEditor = (item: WorkspaceItem) => {
    if (item.id !== currentFolioId) {
      onSwitchLibraryItem(item);
    }
    if (!state.isPinned && !compact) {
      onChangeState((prev) => dismissFloatingSidebar(prev));
    }
    if (compact) onCloseCompact();
  };

  const openFolioMenuAt = (
    clientX: number,
    clientY: number,
    item: WorkspaceItem,
    options?: {
      triggerRowId?: string;
      initialFocus?: MenuInitialFocus;
      returnFocusTo?: HTMLElement | null;
    }
  ) => {
    const isTargetSelected = folioSelection.selectedIds.has(item.id);
    const targetIds =
      isTargetSelected && folioSelection.selectedIds.size > 1
        ? folioIds.filter((id) => folioSelection.selectedIds.has(id))
        : [item.id];
    const left = Math.min(window.innerWidth - 220, Math.max(12, clientX));
    const openAbove = clientY + 210 > window.innerHeight;
    const top = openAbove ? Math.max(12, clientY - 210) : clientY + 4;
    setFolioContextMenu({
      left,
      top,
      targetIds,
      triggerRowId: options?.triggerRowId,
      initialFocus: options?.initialFocus ?? 'first',
      returnFocusTo: options?.returnFocusTo ?? null,
    });
  };

  const filteredOmni = useMemo(
    () => filterOmnisearchEntries(omnisearchEntries, searchQuery),
    [omnisearchEntries, searchQuery]
  );

  const groupedOmni = useMemo(() => {
    const groups = OMNI_GROUPS.map((g) => ({
      ...g,
      label: kind === 'deck' && g.id === 'clauses' ? 'Slides' : g.label,
      items: filteredOmni.filter((item) => item.group === g.id),
    }));
    return groups.filter((g) => g.items.length > 0);
  }, [filteredOmni, kind]);

  const DOUBLE_PRESS_MS = 320;

  const handleRailClick = (
    panel: WorkbenchSidebarPanel,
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
        deferSearchFocusRef.current = false;
        onChangeState((curr) => pinSidebarPanel(curr, panel));
        return;
      }
      lastKeyPressRef.current = { key: panel, at: now };
      if (panel === 'search') {
        deferSearchFocusRef.current = true;
      }
    } else {
      deferSearchFocusRef.current = false;
    }

    if (e.detail >= 2) {
      return;
    }

    if (panel !== 'search') {
      setSearchQuery('');
    }
    onChangeState((prev) => toggleSidebarPanel(prev, panel));
  };

  const handleRailDoubleClick = (
    panel: WorkbenchSidebarPanel,
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (compact) return;
    e.preventDefault();
    lastKeyPressRef.current = null;
    deferSearchFocusRef.current = false;
    if (panel !== 'search') {
      setSearchQuery('');
    }
    onChangeState((prev) => pinSidebarPanel(prev, panel));
  };

  const handleExitSearch = () => {
    setSearchQuery('');
    searchInputRef.current?.blur();
    onChangeState((prev) => ({ ...prev, activePanel: lastNonSearchPanelRef.current }));
  };

  const handlePinToggle = () => {
    onChangeState((prev) => toggleSidebarPin(prev));
  };

  const startDrawerResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = drawerWidth;
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
    const onMove = (ev: MouseEvent) => {
      onChangeDrawerWidth(Math.max(240, Math.min(380, startW + (ev.clientX - startX))));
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

  const tooltipClass =
    'pointer-events-none opacity-0 group-hover:opacity-100 group-hover:delay-200 group-focus-visible:opacity-100 transition-opacity duration-100 absolute left-full ml-2 px-2 py-1 rounded-sm bg-light-deep dark:bg-dark-surface text-light-surface dark:text-dark-on-surface border border-transparent dark:border-border-structural text-[11px] font-semibold leading-4 whitespace-nowrap shadow-popover z-50';

  const drawerExpanded = compact ? compactOpen : effectiveActivePanel !== null;
  const expandedTotalWidth = drawerWidth + 48;

  const renderPanelToggleIcons = (includeSearch: boolean) => (
    <div className="flex flex-col items-center gap-space-3 md:gap-space-2">
      {includeSearch && (
        <button
          type="button"
          data-rail-btn="search"
          aria-label={`Search workspace (${SEARCH_SHORTCUT_LABEL})`}
          aria-pressed={drawerExpanded && effectiveActivePanel === 'search'}
          onClick={(e) => handleRailClick('search', e)}
          onDoubleClick={(e) => handleRailDoubleClick('search', e)}
          className={railBtnClass(drawerExpanded && effectiveActivePanel === 'search')}
        >
          <SearchIcon className="w-5 h-5" />
          <span role="tooltip" className={tooltipClass}>
            Search · {SEARCH_SHORTCUT_LABEL}
          </span>
        </button>
      )}

      <button
        type="button"
        data-rail-btn="document"
        aria-label={kind === 'document' ? 'Document properties' : 'Deck properties'}
        aria-pressed={drawerExpanded && effectiveActivePanel === 'document'}
        onClick={(e) => handleRailClick('document', e)}
        onDoubleClick={(e) => handleRailDoubleClick('document', e)}
        className={railBtnClass(drawerExpanded && effectiveActivePanel === 'document')}
      >
        {kind === 'document' ? (
          <DocumentIcon className="w-5 h-5" />
        ) : (
          <PresentationIcon className="w-5 h-5" />
        )}
        <span role="tooltip" className={tooltipClass}>
          {kind === 'document' ? 'Document properties' : 'Deck properties'}
        </span>
      </button>

      <button
        type="button"
        data-rail-btn="outline"
        aria-label={kind === 'document' ? 'Outlines' : 'Slides'}
        aria-pressed={drawerExpanded && effectiveActivePanel === 'outline'}
        onClick={(e) => handleRailClick('outline', e)}
        onDoubleClick={(e) => handleRailDoubleClick('outline', e)}
        className={railBtnClass(drawerExpanded && effectiveActivePanel === 'outline')}
      >
        <ListBulletIcon className="w-5 h-5" />
        <span role="tooltip" className={tooltipClass}>
          {kind === 'document' ? 'Outlines' : 'Slides'}
        </span>
      </button>

      <button
        type="button"
        data-rail-btn="folios"
        aria-label="Folio manager"
        aria-pressed={drawerExpanded && effectiveActivePanel === 'folios'}
        onClick={(e) => handleRailClick('folios', e)}
        onDoubleClick={(e) => handleRailDoubleClick('folios', e)}
        className={railBtnClass(drawerExpanded && effectiveActivePanel === 'folios')}
      >
        <FolderIcon className="w-5 h-5" />
        <span role="tooltip" className={tooltipClass}>
          Folio manager
        </span>
      </button>

      {showFigures && (
        <button
          type="button"
          data-rail-btn="figures"
          aria-label="Figure manager"
          aria-pressed={drawerExpanded && effectiveActivePanel === 'figures'}
          onClick={(e) => handleRailClick('figures', e)}
          onDoubleClick={(e) => handleRailDoubleClick('figures', e)}
          className={railBtnClass(drawerExpanded && effectiveActivePanel === 'figures')}
        >
          <PhotoIcon className="w-5 h-5" />
          <span role="tooltip" className={tooltipClass}>
            Figure manager
          </span>
        </button>
      )}
    </div>
  );

  return (
    <div
      ref={sidebarRef}
      id="left-sidebar"
      data-pinned={state.isPinned ? 'true' : 'false'}
      data-active-panel={effectiveActivePanel ?? 'none'}
      className={`chrome-rail shrink-0 flex flex-row min-h-0 transition-transform duration-surface-enter ease-surface-enter ${
        compact
          ? `absolute inset-y-0 left-0 z-30 max-w-[92vw] shadow-dialog ${
              compactOpen ? 'translate-x-0' : '-translate-x-full pointer-events-none'
            }`
          : state.isPinned && effectiveActivePanel
            ? 'relative'
            : 'relative w-14'
      }`}
    >
      {/* Contracted 56px Rail (rendered only when collapsed on desktop) */}
      {!drawerExpanded && !compact && (
        <div
          id="workbench-rail"
          className="relative z-20 w-14 shrink-0 bg-light-canvas dark:bg-dark-surface border-r border-border-structural flex flex-col items-center min-h-0"
        >
          {/* Centered Brand Mark */}
          <div className="h-12 w-full flex items-center justify-center shrink-0">
            <button
              id="btn-brand-logo"
              type="button"
              onClick={(e) => handleRailClick('search', e)}
              onDoubleClick={(e) => handleRailDoubleClick('search', e)}
              aria-label="Open search (double-click to pin)"
              className={`${FOCUS_RING} group relative inline-flex items-center justify-center w-space-11 h-space-11 md:w-9 md:h-9 rounded-sm hover:bg-light-control dark:hover:bg-dark-control transition-colors duration-state-change cursor-pointer`}
            >
              <IrvantriLogo className="w-6 h-6" />
              <span role="tooltip" className={tooltipClass}>
                Search · double-click to pin
              </span>
            </button>
          </div>

          <nav
            aria-label="Workbench navigation"
            className="flex-1 w-full py-space-3 flex flex-col items-center justify-between min-h-0"
          >
            {renderPanelToggleIcons(true)}

            <div className="flex flex-col items-center gap-space-2">
              <button
                id="btn-theme-toggle"
                type="button"
                onClick={onCycleTheme}
                aria-label="Switch interface theme"
              title={`Theme: ${THEME_LABELS[themeMode]}`}
                className={railBtnClass(false)}
              >
                <ThemeIcon mode={themeMode} />
                <span role="tooltip" className={tooltipClass}>
                  Switch theme
                </span>
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* Unified Expanded Sidebar: Constant Brand Header + Constant Search Bar + Rail & Active Panel */}
      {drawerExpanded && effectiveActivePanel && (
        <aside
          id="rail-drawer"
          aria-label="Sidebar workspace"
          style={{ width: `${expandedTotalWidth}px` }}
          className={`shrink-0 max-w-[92vw] bg-light-canvas dark:bg-dark-surface border-r border-border-structural flex flex-col min-h-0 ${
            isFloating
              ? 'absolute inset-y-0 left-0 z-30 shadow-popover'
              : 'relative z-10'
          }`}
        >
          {/* Pinned resize handle */}
          {!compact && state.isPinned && (
            <div
              id={kind === 'document' ? 'outline-resizer' : 'deck-left-resizer'}
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize sidebar panel"
              aria-valuemin={240}
              aria-valuemax={380}
              aria-valuenow={drawerWidth}
              tabIndex={0}
              title="Drag to resize sidebar panel"
              onMouseDown={startDrawerResize}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  onChangeDrawerWidth(Math.max(240, drawerWidth - 16));
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  onChangeDrawerWidth(Math.min(380, drawerWidth + 16));
                }
              }}
              className="absolute inset-y-0 -right-1.5 z-10 w-1.5 cursor-col-resize bg-transparent hover:bg-light-primary/25 dark:hover:bg-dark-primary/25 active:bg-light-primary dark:active:bg-dark-primary focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary flex items-center justify-center group transition-colors duration-state-change"
            >
              <span
                className="w-0.5 h-8 rounded-sm bg-border-structural opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-state-change"
                aria-hidden="true"
              />
            </div>
          )}

          {/* Constant Top Brand Header: Unified [Logo + Pageworks] + Theme + Pin/Close */}
          <div
            id="brand-header"
            className="editor-sidebar-header min-h-12 px-space-4 flex items-center justify-between gap-space-3 md:gap-space-2 shrink-0"
          >
            <button
              id="btn-brand-home"
              type="button"
              onClick={onBackHome}
              aria-label="Pageworks — back to workspace"
              title="Back to workspace"
              className={`${FOCUS_RING} inline-flex items-center gap-space-2 min-h-space-11 md:min-h-[30px] rounded-sm pl-0 pr-space-2 hover:bg-light-control dark:hover:bg-dark-control transition-colors duration-state-change cursor-pointer min-w-0`}
            >
              <IrvantriLogo className="w-6 h-6 shrink-0" />
              <span
                id="brand-wordmark"
                className="font-headline text-[16px] leading-[22px] font-semibold text-light-deep dark:text-dark-deep whitespace-nowrap"
              >
                Pageworks
              </span>
            </button>

            <div id="brand-actions" className="flex items-center gap-space-3 md:gap-space-1 shrink-0">
              <button
                id="btn-theme-toggle"
                type="button"
                onClick={onCycleTheme}
                aria-label="Switch interface theme"
                title={`Theme: ${THEME_LABELS[themeMode]}`}
                className={`${FOCUS_RING} inline-flex items-center justify-center w-space-11 h-space-11 md:w-[30px] md:h-[30px] rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-control dark:hover:bg-dark-control hover:text-light-on-control dark:hover:text-dark-on-control transition-colors duration-state-change cursor-pointer`}
              >
                <ThemeIcon mode={themeMode} />
              </button>

              {compact ? (
                <button
                  type="button"
                  onClick={onCloseCompact}
                  aria-label="Close sidebar"
                  title="Close sidebar"
                  className={`${FOCUS_RING} inline-flex items-center justify-center w-space-11 h-space-11 md:w-[30px] md:h-[30px] rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-control dark:hover:bg-dark-control hover:text-light-on-control dark:hover:text-dark-on-control transition-colors duration-state-change cursor-pointer`}
                >
                  <CloseIcon className="w-4 h-4" />
                </button>
              ) : (
                <button
                  id="brand-pin"
                  type="button"
                  onClick={handlePinToggle}
                  aria-label={state.isPinned ? 'Unpin sidebar panel' : 'Pin sidebar panel'}
                  title={state.isPinned ? 'Unpin sidebar panel' : 'Pin sidebar panel'}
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
          </div>

          {/* Constant Full-Width Search Bar (replaces Search rail icon at exact y = 60–96px) */}
          <div className="shrink-0 mt-space-3 px-space-4">
            <div className="relative">
              <SearchIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <FormInput
                ref={searchInputRef}
                id="omnisearch-input"
                type="text"
                surface="muted"
                density="none"
                value={searchQuery}
                onFocus={() => {
                  if (effectiveActivePanel !== 'search') {
                    suppressNextSearchAutoFocusRef.current = true;
                    onChangeState((prev) => ({ ...prev, activePanel: 'search' }));
                  }
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (val.trim().length > 0 && effectiveActivePanel !== 'search') {
                    onChangeState((prev) => ({ ...prev, activePanel: 'search' }));
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    if (searchQuery.length > 0) {
                      e.preventDefault();
                      e.stopPropagation();
                      handleExitSearch();
                    } else if (state.isPinned || compact) {
                      e.preventDefault();
                      e.stopPropagation();
                      handleExitSearch();
                    }
                  }
                }}
                aria-label="Search workspace"
                placeholder="Search actions, folios…"
                className="min-h-space-11 md:h-9 pl-9 pr-14"
              />
              {searchQuery ? (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={handleExitSearch}
                  className={`${FOCUS_RING} absolute right-0 md:right-space-1 top-1/2 -translate-y-1/2 min-w-space-11 min-h-space-11 md:min-w-[30px] md:min-h-[30px] inline-flex items-center justify-center rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-control dark:hover:text-dark-on-control hover:bg-light-control dark:hover:bg-dark-control cursor-pointer`}
                >
                  <CloseIcon className="w-3.5 h-3.5" />
                </button>
              ) : (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-code text-[11px] text-text-muted dark:text-dark-on-surface-muted"
                >
                  {SEARCH_SHORTCUT_LABEL}
                </span>
              )}
            </div>
          </div>

          {/* Lower Split Area: Borderless Icon Rail + Active Panel Content */}
          <div className="flex-1 min-h-0 flex flex-row">
            <nav
              id="workbench-rail"
              aria-label="Workbench navigation"
              className="w-14 shrink-0 px-space-1 md:w-[48px] md:pl-[10px] md:pr-[2px] pt-space-2 pb-space-3 flex flex-col items-center justify-between min-h-0"
            >
              {renderPanelToggleIcons(false)}
            </nav>

            <div className="flex-1 min-w-0 flex flex-col min-h-0">
              {/* 0. Search Results Pane (no "Omnisearch" heading) */}
              {effectiveActivePanel === 'search' && (
                <div
                  data-rail-panel="search"
                  className="flex-1 min-h-0 px-space-4 pt-space-3 pb-space-4 flex flex-col gap-space-3 overflow-y-auto"
                >
                  {groupedOmni.length > 0 ? (
                    groupedOmni.map((group) => (
                      <div
                        key={group.id}
                        data-omni-group={group.id}
                        className="flex flex-col gap-space-3 md:gap-space-1"
                      >
                        <div className="px-0 pb-space-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                          {group.label}
                        </div>
                        {group.items.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              item.onSelect();
                              if (item.targetPanel) {
                                onChangeState((prev) => ({ ...prev, activePanel: item.targetPanel! }));
                              } else if (!state.isPinned && !compact) {
                                onChangeState((prev) => dismissFloatingSidebar(prev));
                              } else {
                                onChangeState((prev) => ({
                                  ...prev,
                                  activePanel: lastNonSearchPanelRef.current,
                                }));
                              }
                              if (compact && !item.targetPanel) onCloseCompact();
                            }}
                            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[36px] text-left px-space-3 py-space-2 rounded-sm hover:bg-light-control dark:hover:bg-dark-control transition-colors duration-state-change cursor-pointer ${
                              group.id === 'actions'
                                ? 'flex items-center justify-between gap-space-2'
                                : 'flex flex-col gap-space-1'
                            }`}
                          >
                            {group.id === 'actions' ? (
                              <>
                                <span className="text-[12px] font-semibold text-light-deep dark:text-dark-deep truncate">
                                  {item.title}
                                </span>
                                {item.badge && (
                                  <span
                                    className={`${RULE_ID.test(item.badge) ? 'font-code' : 'tabular-nums'} text-[11px] shrink-0 ${
                                      item.badgeTone === 'warning'
                                        ? 'text-status-warning'
                                        : 'text-text-muted dark:text-dark-on-surface-muted'
                                    }`}
                                  >
                                    {item.badge}
                                  </span>
                                )}
                              </>
                            ) : (
                              <>
                                {(item.code || item.badge) && (
                                  <div className="flex items-center justify-between gap-space-2">
                                    {item.code && (
                                      <span className={`${group.id === 'folios' || group.id === 'figures' ? 'font-code' : 'tabular-nums'} text-[12px] text-light-primary dark:text-dark-primary truncate`}>
                                        {item.code}
                                      </span>
                                    )}
                                    {item.badge && (
                                      <span className="text-[11px] text-text-muted dark:text-dark-on-surface-muted shrink-0">
                                        {item.badge}
                                      </span>
                                    )}
                                  </div>
                                )}
                                <span className="text-[12px] font-medium text-light-deep dark:text-dark-deep truncate">
                                  {item.title}
                                </span>
                                {item.subtitle && (
                                  <span className="text-[11px] text-text-muted dark:text-dark-on-surface-muted truncate">
                                    {item.subtitle}
                                  </span>
                                )}
                              </>
                            )}
                          </button>
                        ))}
                      </div>
                    ))
                  ) : (
                    <div
                      id="omnisearch-empty"
                      className="p-space-4 rounded-sm border border-dashed border-border-structural text-center text-[12px] text-text-muted dark:text-dark-on-surface-muted"
                    >
                      No matching actions, folios, clauses, or figures.
                    </div>
                  )}
                </div>
              )}

              {/* 1. Outline / Slides Panel */}
              {effectiveActivePanel === 'outline' && (
                <div
                  id={kind === 'document' ? 'outline-rail' : 'slide-outline-rail'}
                  data-rail-panel="outline"
                  className="flex-1 flex flex-col min-h-0"
                >
                  <PanelHeader
                    title={outlineTitle}
                    count={outlinePositionLabel}
                    countId={kind === 'document' ? 'status-section-pos' : 'status-outline-slide-pos'}
                  />
                  {outlinePanel}
                </div>
              )}

              {/* 2. Document / Deck Properties Panel */}
              {effectiveActivePanel === 'document' && (
                <div data-rail-panel="document" className="flex-1 flex flex-col min-h-0">
                  <PanelHeader title={kind === 'document' ? 'Document' : 'Deck'} />

                  <div className="flex-1 min-h-0 px-space-4 pt-space-2 pb-space-4 flex flex-col gap-space-3 overflow-y-auto">
                    <div className="flex flex-col gap-space-1">
                      <div className="font-headline text-[16px] leading-[22px] font-semibold text-light-deep dark:text-dark-deep">
                        {metadata.title}
                      </div>
                      <div className="flex flex-wrap items-center gap-space-2">
                        <span className="font-code text-[12px] text-light-primary dark:text-dark-primary">
                          {metadata.code}
                        </span>
                        <span className="font-code text-[12px] text-text-muted dark:text-dark-on-surface-muted">
                          {metadata.version}
                        </span>
                        <StatusBadge status={metadata.status} />
                      </div>
                    </div>

                    <dl className="pt-space-3 border-t border-border-structural flex flex-col gap-space-2 text-body-md">
                      <div className="flex justify-between gap-space-2">
                        <dt className="text-text-muted dark:text-dark-on-surface-muted">Owner</dt>
                        <dd className="text-light-on-surface dark:text-dark-on-surface font-medium text-right truncate">
                          {metadata.owner || '—'}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-space-2">
                        <dt className="text-text-muted dark:text-dark-on-surface-muted">Issue date</dt>
                        <dd className="text-[12px] text-light-on-surface dark:text-dark-on-surface tabular-nums">
                          {metadata.issueDate || '—'}
                        </dd>
                      </div>
                      {metadata.nextReview !== undefined && (
                        <div className="flex justify-between gap-space-2">
                          <dt className="text-text-muted dark:text-dark-on-surface-muted">
                            Next review
                          </dt>
                          <dd className="text-[12px] text-light-on-surface dark:text-dark-on-surface tabular-nums">
                            {metadata.nextReview || '—'}
                          </dd>
                        </div>
                      )}
                      {metadata.classification !== undefined && (
                        <div className="flex justify-between gap-space-2">
                          <dt className="text-text-muted dark:text-dark-on-surface-muted">
                            Classification
                          </dt>
                          <dd className="text-light-on-surface dark:text-dark-on-surface text-right">
                            {metadata.classification || '—'}
                          </dd>
                        </div>
                      )}
                    </dl>

                    <button
                      type="button"
                      onClick={() => {
                        metadata.onEditMetadata();
                        if (!state.isPinned && !compact) {
                          onChangeState((prev) => dismissFloatingSidebar(prev));
                        }
                        if (compact) onCloseCompact();
                      }}
                      className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[36px] px-space-3 rounded-sm bg-light-control dark:bg-dark-control text-light-on-control dark:text-dark-on-control hover:bg-light-control-hover dark:hover:bg-dark-control-hover text-label-lg transition-colors duration-state-change cursor-pointer`}
                    >
                      {metadata.editButtonLabel}
                    </button>
                  </div>
                </div>
              )}

              {/* 3. Folio Manager Panel (Workspace selection & file-management parity) */}
              {effectiveActivePanel === 'folios' && (
                <div
                  data-rail-panel="folios"
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
                      e.preventDefault();
                      setFolioSelection(selectAllVisible(folioIds));
                    } else if (e.key === 'Escape' && !folioContextMenu && !newFolioMenuOpen) {
                      if (folioSelection.selectedIds.size > 0) {
                        e.stopPropagation();
                        setFolioSelection(clearSelection());
                      }
                    } else if (
                      (e.key === 'Delete' || e.key === 'Backspace') &&
                      selectedFolios.length > 0 &&
                      onDeleteFolios
                    ) {
                      const tag = (e.target as HTMLElement | null)?.tagName;
                      if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
                        e.preventDefault();
                        onDeleteFolios(selectedFolios, () => setFolioSelection(clearSelection()));
                      }
                    }
                  }}
                  className="flex-1 flex flex-col min-h-0"
                >
                  <PanelHeader title="Folios" count={libraryItems.length} />

                  <div
                    onClick={(e) => {
                      if (e.target === e.currentTarget && folioSelection.selectedIds.size > 0) {
                        setFolioSelection(clearSelection());
                      }
                    }}
                    className="flex-1 min-h-0 px-space-4 pt-space-2 pb-space-4 flex flex-col gap-space-2 overflow-y-auto"
                  >
                    {selectedFolios.length > 0 && (
                      <div className="px-space-2 py-space-2 rounded-sm bg-light-tint-strong dark:bg-dark-tint-strong border border-light-primary/35 dark:border-dark-primary/35 flex flex-wrap items-center justify-between gap-space-3 md:gap-space-2 shrink-0">
                        <span className="text-label-sm text-light-on-tint-strong dark:text-dark-on-tint-strong tabular-nums px-space-1">
                          {selectedFolios.length} selected
                        </span>
                        <div className="flex items-center gap-space-3 md:gap-space-1 ml-auto flex-wrap">
                          {selectedFolios.length === 1 &&
                            selectedFolios[0].id !== currentFolioId && (
                              <button
                                id="btn-folios-open-selected"
                                type="button"
                                onClick={() => openFolioInEditor(selectedFolios[0])}
                                className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-label-sm hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover whitespace-nowrap cursor-pointer`}
                              >
                                Open
                              </button>
                            )}
                          {onDuplicateFolios && (
                            <button
                              id="btn-folios-duplicate-selected"
                              type="button"
                              onClick={() => onDuplicateFolios(selectedFolios)}
                              className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface dark:hover:bg-dark-surface whitespace-nowrap cursor-pointer`}
                            >
                              Duplicate
                            </button>
                          )}
                          {onDeleteFolios && (
                            <button
                              id="btn-folios-delete-selected"
                              type="button"
                              onClick={() =>
                                onDeleteFolios(selectedFolios, () =>
                                  setFolioSelection(clearSelection())
                                )
                              }
                              className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm text-status-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg whitespace-nowrap cursor-pointer`}
                            >
                              Delete
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setFolioSelection(clearSelection())}
                            className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface cursor-pointer`}
                          >
                            Clear
                          </button>
                        </div>
                      </div>
                    )}

                    <ul
                      role="list"
                      aria-label="Workspace folios"
                      className="flex flex-col gap-space-3 md:gap-space-2 select-none"
                    >
                      {libraryItems.map((item, idx) => {
                        const isCurrent = item.id === currentFolioId;
                        const isSelected = folioSelection.selectedIds.has(item.id);
                        const isMenuOpen =
                          folioContextMenu?.targetIds.includes(item.id) ?? false;
                        const kindLabel =
                          formatFolioFormatLabel(item.mode);
                        const version =
                          item.draft?.cover?.['cov-version'] ||
                          item.presentation?.version ||
                          'v0.1.0';
                        const activeStopId =
                          (focusedFolioId && folioIds.includes(focusedFolioId) && focusedFolioId) ||
                          folioIds.find((id) => folioSelection.selectedIds.has(id)) ||
                          folioIds[0];

                        return (
                          <li
                            key={item.id}
                            onContextMenu={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              if (!isSelected) {
                                setFolioSelection(
                                  applyRowSelection(clearSelection(), item.id, folioIds, {})
                                );
                              }
                              const activeEl = document.activeElement;
                              const returnFocusTo =
                                activeEl instanceof HTMLElement && activeEl !== document.body
                                  ? activeEl
                                  : folioButtonRefs.current.get(item.id) ?? null;
                              openFolioMenuAt(e.clientX, e.clientY, item, {
                                initialFocus: 'first',
                                returnFocusTo,
                              });
                            }}
                            className={`group relative rounded-sm border transition-colors duration-state-change ${
                              isSelected
                                ? 'bg-light-tint-strong dark:bg-dark-tint-strong border-light-primary/45 dark:border-dark-primary/45'
                                : isCurrent
                                  ? 'bg-light-control/70 dark:bg-dark-control/70 border-transparent hover:bg-light-control dark:hover:bg-dark-control'
                                  : 'bg-transparent border-transparent hover:bg-light-control dark:hover:bg-dark-control'
                            }`}
                          >
                            <button
                              ref={(el) => {
                                if (el) folioButtonRefs.current.set(item.id, el);
                                else folioButtonRefs.current.delete(item.id);
                              }}
                              type="button"
                              tabIndex={item.id === activeStopId ? 0 : -1}
                              aria-pressed={isSelected}
                              aria-current={isCurrent ? 'true' : undefined}
                              onFocus={() => setFocusedFolioId(item.id)}
                              onClick={(e) => {
                                setFocusedFolioId(item.id);
                                setFolioSelection((prev) =>
                                  applyRowSelection(prev, item.id, folioIds, {
                                    ctrlKey: e.ctrlKey,
                                    metaKey: e.metaKey,
                                    shiftKey: e.shiftKey,
                                  })
                                );
                              }}
                              onDoubleClick={() => openFolioInEditor(item)}
                              onKeyDown={(e) => {
                                if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
                                  e.preventDefault();
                                  const nextIdx =
                                    e.key === 'Home'
                                      ? 0
                                      : e.key === 'End'
                                        ? libraryItems.length - 1
                                        : Math.max(
                                            0,
                                            Math.min(
                                              libraryItems.length - 1,
                                              idx + (e.key === 'ArrowDown' ? 1 : -1)
                                            )
                                          );
                                  const nextItem = libraryItems[nextIdx];
                                  if (!nextItem) return;
                                  setFocusedFolioId(nextItem.id);
                                  folioButtonRefs.current.get(nextItem.id)?.focus();
                                  if (e.shiftKey) {
                                    setFolioSelection((prev) =>
                                      applyRowSelection(prev, nextItem.id, folioIds, {
                                        shiftKey: true,
                                      })
                                    );
                                  }
                                } else if (e.key === 'Enter') {
                                  e.preventDefault();
                                  openFolioInEditor(item);
                                } else if (e.key === ' ') {
                                  e.preventDefault();
                                  setFolioSelection((prev) =>
                                    applyRowSelection(prev, item.id, folioIds, { ctrlKey: true })
                                  );
                                }
                              }}
                              className={`${FOCUS_RING} w-full text-left p-space-3 pr-14 md:pr-10 rounded-md flex flex-col gap-1 cursor-pointer min-w-0`}
                            >
                              <div className="flex items-center justify-between gap-space-2 min-w-0">
                                <span className="font-code text-[12px] text-light-primary dark:text-dark-primary truncate">
                                  {item.code}
                                </span>
                                <StatusBadge status={item.status} />
                              </div>
                              <span className="text-[12px] font-medium text-light-deep dark:text-dark-deep truncate">
                                {item.title || getUntitledFolioTitle(item.mode)}
                              </span>
                              <span
                                className={`text-[11px] flex items-center gap-space-2 ${
                                  isSelected || isCurrent
                                    ? 'text-status-neutral dark:text-dark-on-surface-muted'
                                    : 'text-text-muted dark:text-dark-on-surface-muted'
                                }`}
                              >
                                <span className="truncate">
                                  {kindLabel} · {version}
                                </span>
                                {isCurrent && (
                                  <span className="px-1 py-space-1 rounded-sm bg-light-control dark:bg-dark-control text-light-on-control dark:text-dark-on-control font-semibold text-[10px] leading-tight shrink-0">
                                    Open
                                  </span>
                                )}
                              </span>
                            </button>

                            <button
                              type="button"
                              aria-haspopup="menu"
                              aria-expanded={folioContextMenu?.triggerRowId === item.id}
                              aria-controls={
                                folioContextMenu?.triggerRowId === item.id
                                  ? 'workspace-row-context-menu'
                                  : undefined
                              }
                              aria-label={`Actions for ${item.title || getUntitledFolioTitle(item.mode)}`}
                              title="Folio actions"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (folioContextMenu?.triggerRowId === item.id) {
                                  setFolioContextMenu(null);
                                  return;
                                }
                                const rect = e.currentTarget.getBoundingClientRect();
                                openFolioMenuAt(rect.left, rect.bottom, item, {
                                  triggerRowId: item.id,
                                  initialFocus: 'first',
                                  returnFocusTo: e.currentTarget,
                                });
                              }}
                              onKeyDown={(e) => {
                                handleMenuTriggerKeyDown(
                                  e,
                                  folioContextMenu?.triggerRowId === item.id,
                                  (initialFocus) => {
                                    const rect = e.currentTarget.getBoundingClientRect();
                                    openFolioMenuAt(rect.left, rect.bottom, item, {
                                      triggerRowId: item.id,
                                      initialFocus,
                                      returnFocusTo: e.currentTarget,
                                    });
                                  }
                                );
                              }}
                              className={`${FOCUS_RING} absolute top-2 right-space-1 min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-control-hover dark:hover:bg-dark-control-hover hover:text-light-on-control dark:hover:text-dark-on-control transition-opacity duration-state-change cursor-pointer ${
                                isMenuOpen
                                  ? 'opacity-100'
                                  : 'opacity-100 md:opacity-0 md:group-hover:opacity-100 md:group-focus-within:opacity-100'
                              }`}
                            >
                              <EllipsisVerticalIcon className="w-4 h-4" />
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>

                  {/* Sticky Bottom Action: Create folio (matches Add section & Upload figures) */}
                  <div className="relative shrink-0 px-space-4 pt-space-2 pb-space-4">
                    <button
                      ref={newFolioMenuTriggerRef}
                      id="btn-create-folio-sidebar"
                      type="button"
                      aria-expanded={newFolioMenuOpen}
                      aria-haspopup="menu"
                      aria-controls={newFolioMenuOpen ? 'sidebar-create-folio-menu' : undefined}
                      onClick={() => {
                        setNewFolioMenuInitialFocus('first');
                        setNewFolioMenuOpen((prev) => !prev);
                      }}
                      onKeyDown={(e) => {
                        handleMenuTriggerKeyDown(e, newFolioMenuOpen, (initialFocus) => {
                          setNewFolioMenuInitialFocus(initialFocus);
                          setNewFolioMenuOpen(true);
                        });
                      }}
                      className={`${FOCUS_RING} w-full inline-flex items-center justify-center gap-space-2 min-h-space-11 md:min-h-[36px] px-space-3 bg-light-control dark:bg-dark-control text-light-on-control dark:text-dark-on-control rounded-sm hover:bg-light-control-hover dark:hover:bg-dark-control-hover active:scale-[0.98] transition-colors duration-state-change cursor-pointer`}
                    >
                      <PlusIcon className="w-4 h-4" />
                      <span className="text-label-lg">Create folio</span>
                    </button>

                    <ActionMenu
                      id="sidebar-create-folio-menu"
                      open={newFolioMenuOpen}
                      onClose={() => setNewFolioMenuOpen(false)}
                      ariaLabel="Create folio"
                      initialFocus={newFolioMenuInitialFocus}
                      returnFocusTo={newFolioMenuTriggerRef}
                      ignoreOutsideRefs={[newFolioMenuTriggerRef]}
                      className="absolute inset-x-space-4 bottom-full mb-1 z-30 border-border-structural"
                    >
                      <ActionMenu.Item
                        onClick={() => {
                          setNewFolioMenuOpen(false);
                          onCreateFolio('Formal Document');
                          if (compact) onCloseCompact();
                        }}
                        className="md:min-h-[36px] hover:bg-light-control dark:hover:bg-dark-control"
                      >
                        <DocumentIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                        <span>Document</span>
                      </ActionMenu.Item>
                      <ActionMenu.Item
                        onClick={() => {
                          setNewFolioMenuOpen(false);
                          onCreateFolio('16:9 Presentation');
                          if (compact) onCloseCompact();
                        }}
                        className="md:min-h-[36px] hover:bg-light-control dark:hover:bg-dark-control"
                      >
                        <PresentationIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                        <span>Deck</span>
                      </ActionMenu.Item>
                    </ActionMenu>
                  </div>

                  <WorkspaceContextMenu
                    contextMenu={folioContextMenu}
                    contextMenuRef={folioContextMenuRef}
                    items={libraryItems}
                    onClose={() => setFolioContextMenu(null)}
                    onOpenItem={openFolioInEditor}
                    onDuplicateItems={(targets) => onDuplicateFolios?.(targets)}
                    onExportItemsJson={(targets) => onExportFoliosJson?.(targets)}
                    onDeleteItems={(targets) =>
                      onDeleteFolios?.(targets, () => setFolioSelection(clearSelection()))
                    }
                  />
                </div>
              )}

              {/* 4. Figures Panel */}
              {effectiveActivePanel === 'figures' && showFigures && (
                <div
                  id="pw-rail-panel-assets"
                  data-rail-panel="figures"
                  className="flex-1 flex flex-col min-h-0"
                >
                  <PanelHeader title="Figures" count={figuresCount ?? 0} />
                  <div className="flex-1 min-h-0 flex flex-col">{figuresPanel}</div>
                </div>
              )}
            </div>
          </div>
        </aside>
      )}
    </div>
  );
}
