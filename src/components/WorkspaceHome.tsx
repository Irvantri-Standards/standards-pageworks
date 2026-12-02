import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AuthoringMode,
  ConfirmDialogConfig,
  ThemeMode,
  WorkspaceItem,
} from '../types/pageworks';
import {
  buildFormalDraftForItem,
  buildNewPresentationDraft,
  createDefaultCover,
  createDefaultDistributionRows,
  createDefaultFormalSections,
  createDefaultRevisionRows,
  createSampleFormalDocument,
  createSamplePresentation,
  formatTimestamp,
  generateUniqueCopyCode,
  parseImportedFilesDetailed,
} from '../utils/storage';
import { downloadJsonFile, sanitizeFilenamePart } from '../utils/exportFiles';
import { getThemeTooltip } from '../utils/theme';
import {
  clampLeftRailWidth,
  computeLibraryStats,
  filterAndSortWorkspaceItems,
  getWorkspaceItemSummary,
  loadWorkspacePanelPrefs,
  saveWorkspacePanelPrefs,
  WorkspaceSortKey,
} from '../utils/workspace';
import {
  applyMarqueeSelection,
  applyRowSelection,
  clearSelection,
  ExplorerSelectionState,
  getMarqueeMode,
  normalizeRect,
  reconcileSelection,
  rectsIntersect,
  selectAllVisible,
} from '../utils/workspaceSelection';
import { CustomSelect } from './CustomSelect';
import {
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DocumentIcon,
  DuplicateIcon,
  EllipsisVerticalIcon,
  IrvantriLogo,
  PlusIcon,
  PresentationIcon,
  SearchIcon,
  ThemeIcon,
  TrashIcon,
  UploadIcon,
} from './Icons';
import { StatusBadge } from './StatusBadge';
import { WorkspacePreviewRail } from './WorkspacePreviewRail';

interface WorkspaceHomeProps {
  items: WorkspaceItem[];
  onUpdateItems: (nextItems: WorkspaceItem[]) => void;
  onOpenItem: (item: WorkspaceItem) => void;
  themeMode: ThemeMode;
  onCycleTheme: () => void;
  onRequestConfirm: (config: ConfirmDialogConfig) => void;
}

interface MarqueeBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface RowContextMenu {
  left: number;
  top: number;
  targetIds: string[];
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'All Statuses' },
  { value: 'Planned', label: 'Planned' },
  { value: 'Draft', label: 'Draft' },
  { value: 'In Review', label: 'In Review' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Sync Required', label: 'Sync Required' },
  { value: 'Deprecated', label: 'Deprecated' },
];

const SORT_OPTIONS: { value: WorkspaceSortKey; label: string }[] = [
  { value: 'updated-desc', label: 'Recently updated' },
  { value: 'title-asc', label: 'Title A–Z' },
  { value: 'code-asc', label: 'Code A–Z' },
];

const MARQUEE_THRESHOLD_PX = 4;

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

export function WorkspaceHome({
  items,
  onUpdateItems,
  onOpenItem,
  themeMode,
  onCycleTheme,
  onRequestConfirm,
}: WorkspaceHomeProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | AuthoringMode>('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState<WorkspaceSortKey>('updated-desc');

  // Left panel layout state (persisted across sessions; mirrors DocumentOutlineRail)
  const [leftWidth, setLeftWidth] = useState<number>(() => loadWorkspacePanelPrefs().leftWidth);
  const [leftAutoHide, setLeftAutoHide] = useState<boolean>(
    () => loadWorkspacePanelPrefs().leftAutoHide
  );
  const [leftHoverOpen, setLeftHoverOpen] = useState(false);

  // File-explorer selection state (empty on load -> right panel hidden until selected)
  const [selection, setSelection] = useState<ExplorerSelectionState>(() => clearSelection());
  const [marqueeBox, setMarqueeBox] = useState<MarqueeBox | null>(null);
  const [contextMenu, setContextMenu] = useState<RowContextMenu | null>(null);

  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const newMenuRef = useRef<HTMLDivElement>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);
  const librarySurfaceRef = useRef<HTMLDivElement>(null);
  const rowElementsRef = useRef<Map<string, HTMLTableRowElement>>(new Map());
  const marqueeJustFinishedRef = useRef(false);
  const noticeTimerRef = useRef<number | null>(null);
  const dragDepthRef = useRef(0);

  useEffect(() => {
    saveWorkspacePanelPrefs({ leftAutoHide, leftWidth });
  }, [leftAutoHide, leftWidth]);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, 5000);
  }, []);

  const stats = useMemo(() => computeLibraryStats(items), [items]);

  const filtered = useMemo(
    () =>
      filterAndSortWorkspaceItems(items, {
        query: searchQuery,
        mode: filterMode,
        status: filterStatus,
        sort: sortBy,
      }),
    [items, searchQuery, filterMode, filterStatus, sortBy]
  );

  const visibleIds = useMemo(() => filtered.map(({ item }) => item.id), [filtered]);

  // Always reconcile selection against currently visible rows so filters never hide selected items
  const effectiveSelection = useMemo(
    () => reconcileSelection(selection, visibleIds),
    [selection, visibleIds]
  );

  const selectedItems = useMemo(
    () =>
      filtered
        .filter(({ item }) => effectiveSelection.selectedIds.has(item.id))
        .map(({ item }) => item),
    [filtered, effectiveSelection.selectedIds]
  );

  const hasSelection = selectedItems.length > 0;

  // Global keyboard shortcuts: Ctrl/Cmd+K (search), Ctrl/Cmd+A (select all), Escape (clear)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();

      if ((e.metaKey || e.ctrlKey) && key === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && key === 'a') {
        if (isEditableElement(e.target) || visibleIds.length === 0) return;
        e.preventDefault();
        setSelection(selectAllVisible(visibleIds));
        return;
      }

      if (e.key === 'Escape') {
        if (contextMenu) {
          e.preventDefault();
          setContextMenu(null);
          return;
        }
        if (newMenuOpen) {
          e.preventDefault();
          setNewMenuOpen(false);
          return;
        }
        if (isEditableElement(e.target)) return;
        if (effectiveSelection.selectedIds.size > 0) {
          e.preventDefault();
          setSelection(clearSelection());
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visibleIds, effectiveSelection.selectedIds.size, newMenuOpen, contextMenu]);

  // Close top-bar New Document popover on outside pointer down
  useEffect(() => {
    if (!newMenuOpen) return;
    const handleOutsideMouseDown = (e: MouseEvent) => {
      if (newMenuRef.current && !newMenuRef.current.contains(e.target as Node)) {
        setNewMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideMouseDown);
    return () => document.removeEventListener('mousedown', handleOutsideMouseDown);
  }, [newMenuOpen]);

  // Close row context menu on outside click, resize, or blur
  useEffect(() => {
    if (!contextMenu) return;
    const handleOutside = (e: MouseEvent) => {
      if (contextMenuRef.current && !contextMenuRef.current.contains(e.target as Node)) {
        setContextMenu(null);
      }
    };
    const closeMenu = () => setContextMenu(null);
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('resize', closeMenu);
    window.addEventListener('blur', closeMenu);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('resize', closeMenu);
      window.removeEventListener('blur', closeMenu);
    };
  }, [contextMenu]);

  // Drag-to-resize left workspace panel (mirrors DocumentEditor's outline resizer)
  const startLeftResizerDrag = (e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startWidth = leftWidth;
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';

    const onMove = (ev: MouseEvent) => {
      setLeftWidth(clampLeftRailWidth(startWidth + (ev.clientX - startX)));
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

  // File-explorer marquee drag selection + empty-space click clear
  const handleLibraryMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    // Ignore interactions with buttons, links, inputs, or column headers
    if (target.closest('button, a, input, select, textarea, thead')) return;

    const surfaceEl = librarySurfaceRef.current;
    if (!surfaceEl) return;

    const originX = e.clientX;
    const originY = e.clientY;
    const startedOnRow = Boolean(target.closest('tbody tr'));
    const baseIds = new Set(effectiveSelection.selectedIds);
    const mode = getMarqueeMode({
      ctrlKey: e.ctrlKey,
      metaKey: e.metaKey,
      shiftKey: e.shiftKey,
    });

    let isDraggingMarquee = false;

    const updateMarquee = (clientX: number, clientY: number) => {
      const surfaceRect = surfaceEl.getBoundingClientRect();
      const dragRect = normalizeRect(originX, originY, clientX, clientY);

      // Clamp visual box to the visible scroll container viewport
      const clampedLeft = Math.max(dragRect.left, surfaceRect.left);
      const clampedTop = Math.max(dragRect.top, surfaceRect.top);
      const clampedRight = Math.min(dragRect.right, surfaceRect.right);
      const clampedBottom = Math.min(dragRect.bottom, surfaceRect.bottom);

      setMarqueeBox({
        left: clampedLeft - surfaceRect.left + surfaceEl.scrollLeft,
        top: clampedTop - surfaceRect.top + surfaceEl.scrollTop,
        width: Math.max(0, clampedRight - clampedLeft),
        height: Math.max(0, clampedBottom - clampedTop),
      });

      const hitIds: string[] = [];
      for (const id of visibleIds) {
        const rowEl = rowElementsRef.current.get(id);
        if (!rowEl) continue;
        const rowRect = rowEl.getBoundingClientRect();
        if (
          rectsIntersect(dragRect, {
            left: rowRect.left,
            top: rowRect.top,
            right: rowRect.right,
            bottom: rowRect.bottom,
          })
        ) {
          hitIds.push(id);
        }
      }

      const nextIds = applyMarqueeSelection(baseIds, hitIds, mode);
      setSelection({
        selectedIds: nextIds,
        anchorId: hitIds[0] ?? effectiveSelection.anchorId,
      });
    };

    const onMove = (ev: MouseEvent) => {
      const dist = Math.hypot(ev.clientX - originX, ev.clientY - originY);
      if (!isDraggingMarquee && dist >= MARQUEE_THRESHOLD_PX) {
        isDraggingMarquee = true;
        document.body.style.userSelect = 'none';
        window.getSelection()?.removeAllRanges();
      }
      if (isDraggingMarquee) {
        ev.preventDefault();
        updateMarquee(ev.clientX, ev.clientY);
      }
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      document.body.style.userSelect = '';

      if (isDraggingMarquee) {
        setMarqueeBox(null);
        marqueeJustFinishedRef.current = true;
        window.setTimeout(() => {
          marqueeJustFinishedRef.current = false;
        }, 0);
      } else if (!startedOnRow) {
        // Plain click on empty library space clears selection and hides right panel
        setSelection(clearSelection());
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const handleRowClick = (e: React.MouseEvent<HTMLTableRowElement>, id: string) => {
    if (marqueeJustFinishedRef.current) return;
    e.stopPropagation();
    setContextMenu(null);
    setSelection(
      applyRowSelection(effectiveSelection, id, visibleIds, {
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        shiftKey: e.shiftKey,
      })
    );
  };

  const handleRowDoubleClick = (
    e: React.MouseEvent<HTMLTableRowElement>,
    item: WorkspaceItem
  ) => {
    e.stopPropagation();
    setContextMenu(null);
    window.getSelection()?.removeAllRanges();
    onOpenItem(item);
  };

  const openRowContextMenuAt = (clientX: number, clientY: number, rowItem: WorkspaceItem) => {
    // Explorer rule: preserve multi-selection if right-clicking an already selected row; otherwise select exclusively
    let targetIds: string[];
    if (effectiveSelection.selectedIds.has(rowItem.id)) {
      targetIds = visibleIds.filter((id) => effectiveSelection.selectedIds.has(id));
    } else {
      setSelection({ selectedIds: new Set([rowItem.id]), anchorId: rowItem.id });
      targetIds = [rowItem.id];
    }

    const menuW = 220;
    const menuH = targetIds.length > 1 ? 210 : 225;
    const left = Math.max(8, Math.min(clientX, window.innerWidth - menuW - 8));
    const top = Math.max(8, Math.min(clientY, window.innerHeight - menuH - 8));
    setContextMenu({ left, top, targetIds });
  };

  const handleRowContextMenu = (
    e: React.MouseEvent<HTMLTableRowElement>,
    item: WorkspaceItem
  ) => {
    e.preventDefault();
    e.stopPropagation();
    openRowContextMenuAt(e.clientX, e.clientY, item);
  };

  const handleCreateNew = (mode: AuthoringMode) => {
    const nowIso = new Date().toISOString();
    const newId = `doc-${Date.now()}`;
    const code = `${mode === '16:9 Presentation' ? 'DCK' : 'DOC'}-${String(
      items.length + 1
    ).padStart(3, '0')}`;
    const title = `Untitled ${mode}`;

    let newItem: WorkspaceItem;
    if (mode === 'Formal Document') {
      const draft = buildFormalDraftForItem({
        id: newId,
        code,
        title,
        mode,
        status: 'Draft',
        createdAt: nowIso,
        updatedAt: nowIso,
        draft: {
          docId: newId,
          createdAt: nowIso,
          updatedAt: nowIso,
          activeId: 'cover',
          cover: createDefaultCover({
            'cov-title': title,
            'cov-subtitle': '',
            'cov-id': code,
            'cov-version': 'v0.1.0',
            'cov-status': 'Draft',
            'cov-owner': 'Document Owner',
            'cov-approver': '',
          }),
          sections: createDefaultFormalSections(),
          distributionRows: createDefaultDistributionRows(),
          revisionRows: createDefaultRevisionRows(),
        },
      });
      newItem = {
        id: newId,
        code,
        title,
        mode,
        status: 'Draft',
        createdAt: nowIso,
        updatedAt: nowIso,
        draft,
      };
    } else {
      const presentation = buildNewPresentationDraft(newId, code, title, nowIso);
      newItem = {
        id: newId,
        code,
        title,
        mode,
        status: 'Draft',
        createdAt: nowIso,
        updatedAt: nowIso,
        presentation,
      };
    }

    const next = [newItem, ...items];
    onUpdateItems(next);
    onOpenItem(newItem);
  };

  const handleLoadSample = (mode: AuthoringMode) => {
    const nowIso = new Date().toISOString();
    const sample =
      mode === 'Formal Document'
        ? createSampleFormalDocument(nowIso)
        : createSamplePresentation(nowIso);
    onUpdateItems([sample, ...items]);
    setFilterMode('all');
    setFilterStatus('all');
    setSearchQuery('');
    setSelection({ selectedIds: new Set([sample.id]), anchorId: sample.id });
    showNotice(`Loaded sample "${sample.code} · ${sample.title}" into library.`);
  };

  const handleImportFiles = async (files: FileList | File[]) => {
    const { items: imported, errors } = await parseImportedFilesDetailed(files, items.length);
    if (imported.length > 0) {
      onUpdateItems([...imported, ...items]);
      setSelection({
        selectedIds: new Set(imported.map((d) => d.id)),
        anchorId: imported[0].id,
      });
      const baseMsg =
        imported.length === 1
          ? `Imported "${imported[0].title}" into local browser library.`
          : `Imported ${imported.length} items into local browser library.`;
      showNotice(errors.length > 0 ? `${baseMsg} ${errors[0]}` : baseMsg);
    } else if (errors.length > 0) {
      showNotice(`Import failed: ${errors.join(' ')}`);
    }
  };

  const handleBackupJson = () => {
    downloadJsonFile(
      { exportedAt: new Date().toISOString(), items },
      `pageworks-workspace-${new Date().toISOString().slice(0, 10)}.json`
    );
    showNotice('Workspace JSON backup downloaded.');
  };

  const handleExportItemJson = (item: WorkspaceItem) => {
    const payload = item.draft || item.presentation || item;
    const stem = sanitizeFilenamePart(item.code || item.title, 'document');
    downloadJsonFile(payload, `${stem}.pageworks.json`);
    showNotice(`Saved "${stem}.pageworks.json".`);
  };

  const handleExportSelectedJson = () => handleExportItemsJson(selectedItems);

  const cloneWorkspaceItem = (
    item: WorkspaceItem,
    nowIso: string,
    uniqueSuffix: number,
    usedCodes: Set<string>
  ): WorkspaceItem => {
    const newId = `doc-${Date.now()}-${uniqueSuffix}`;
    const cloned: WorkspaceItem = JSON.parse(JSON.stringify(item));
    const baseTitle = String(item.title || 'Untitled').trim();
    const copyTitle = `${baseTitle} (Copy)`;
    const copyCode = generateUniqueCopyCode(item.code || 'DOC', usedCodes);
    usedCodes.add(copyCode);
    cloned.id = newId;
    cloned.code = copyCode;
    cloned.title = copyTitle;
    cloned.status = 'Draft';
    cloned.createdAt = nowIso;
    cloned.updatedAt = nowIso;
    if (cloned.draft) {
      cloned.draft.docId = newId;
      cloned.draft.createdAt = nowIso;
      cloned.draft.updatedAt = nowIso;
      if (cloned.draft.cover) {
        cloned.draft.cover['cov-id'] = copyCode;
        cloned.draft.cover['cov-title'] = copyTitle;
        cloned.draft.cover['cov-status'] = 'Draft';
      }
    }
    if (cloned.presentation) {
      cloned.presentation.docId = newId;
      cloned.presentation.code = copyCode;
      cloned.presentation.title = copyTitle;
      cloned.presentation.status = 'Draft';
      cloned.presentation.createdAt = nowIso;
      cloned.presentation.updatedAt = nowIso;
    }
    return cloned;
  };

  const handleDuplicate = (idx: number) => {
    const item = items[idx];
    if (!item) return;
    const nowIso = new Date().toISOString();
    const usedCodes = new Set(items.map((it) => it.code));
    const cloned = cloneWorkspaceItem(item, nowIso, 1, usedCodes);
    const next = [...items];
    next.splice(idx + 1, 0, cloned);
    setSelection({ selectedIds: new Set([cloned.id]), anchorId: cloned.id });
    onUpdateItems(next);
    showNotice(`Duplicated "${item.title || 'Untitled'}".`);
  };

  const handleDuplicateItems = (targets: WorkspaceItem[]) => {
    if (targets.length === 0) return;
    if (targets.length === 1) {
      const idx = items.findIndex((it) => it.id === targets[0].id);
      if (idx >= 0) {
        handleDuplicate(idx);
        return;
      }
    }
    const nowIso = new Date().toISOString();
    const usedCodes = new Set(items.map((it) => it.code));
    const clones = targets.map((doc, i) => cloneWorkspaceItem(doc, nowIso, i + 1, usedCodes));
    const next = [...clones, ...items];
    setSelection({
      selectedIds: new Set(clones.map((c) => c.id)),
      anchorId: clones[0].id,
    });
    onUpdateItems(next);
    showNotice(`Duplicated ${clones.length} selected documents.`);
  };

  const handleDuplicateSelected = () => handleDuplicateItems(selectedItems);

  const handleExportItemsJson = (targets: WorkspaceItem[]) => {
    if (targets.length === 0) return;
    if (targets.length === 1) {
      handleExportItemJson(targets[0]);
      return;
    }
    downloadJsonFile(
      { exportedAt: new Date().toISOString(), items: targets },
      `pageworks-selected-${targets.length}-${new Date().toISOString().slice(0, 10)}.json`
    );
    showNotice(`Exported ${targets.length} selected items as JSON.`);
  };

  const handleDeleteItems = (targets: WorkspaceItem[]) => {
    const count = targets.length;
    if (count === 0) return;
    const deleteIds = new Set(targets.map((d) => d.id));
    const noun = count === 1 ? 'document' : 'documents';
    onRequestConfirm({
      title: count === 1 ? `Delete "${targets[0].title || 'Untitled'}"` : `Delete selected ${noun}`,
      message:
        count === 1
          ? `Delete "${targets[0].title || 'Untitled'}" from your browser library? This cannot be undone.`
          : `Delete ${count} selected ${noun} from your browser library? This cannot be undone.`,
      confirmLabel: count === 1 ? 'Delete document' : `Delete ${count} ${noun}`,
      onConfirm: () => {
        const next = items.filter((it) => !deleteIds.has(it.id));
        setSelection(clearSelection());
        setContextMenu(null);
        onUpdateItems(next);
        showNotice(
          count === 1
            ? `Deleted "${targets[0].title || 'Untitled'}" from browser library.`
            : `Deleted ${count} ${noun} from browser library.`
        );
      },
    });
  };

  const handleDeleteSelected = () => handleDeleteItems(selectedItems);

  const viewHeading =
    filterMode === 'Formal Document'
      ? 'Formal Documents'
      : filterMode === '16:9 Presentation'
        ? '16:9 Presentations'
        : 'Workspace Library';

  return (
    <div
      onDragEnter={(e) => {
        e.preventDefault();
        dragDepthRef.current += 1;
        setIsDragOver(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
      }}
      onDragLeave={(e) => {
        e.preventDefault();
        dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
        if (dragDepthRef.current === 0) setIsDragOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        dragDepthRef.current = 0;
        setIsDragOver(false);
        if (e.dataTransfer?.files?.length) {
          handleImportFiles(e.dataTransfer.files);
        }
      }}
      className="h-screen overflow-hidden flex flex-col bg-light-canvas text-light-on-canvas dark:bg-dark-canvas dark:text-dark-on-canvas font-body transition-colors duration-state-change ease-state-change relative"
    >
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:top-space-2 focus:left-space-2 focus:z-50 focus:px-space-4 focus:py-space-2 focus:bg-light-primary focus:text-light-on-primary focus:rounded-sm"
      >
        Skip to workspace library
      </a>

      <div
        className="irvantri-accent-bar h-0.5 w-full bg-brand-accent shrink-0"
        aria-hidden="true"
      />


      <input
        ref={fileInputRef}
        id="workspace-file-input"
        type="file"
        accept=".json,.md,.html,.txt"
        multiple
        onChange={(e) => {
          if (e.target.files?.length) {
            handleImportFiles(e.target.files);
          }
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Main Workspace with Auto-Hide Left Rail & Auto-Shown Right Inspector */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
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
                setLeftAutoHide((prev) => !prev);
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
                        onClick={() => setFilterMode(tab.value)}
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
                    onClick={() => setFilterStatus('all')}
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
                          setFilterStatus((prev) => (prev === statusName ? 'all' : statusName))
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
                  onClick={() => handleLoadSample('Formal Document')}
                  className="w-full min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm flex items-center justify-between gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change"
                >
                  <span className="truncate">Governance Guide</span>
                  <span className="font-code text-code-md text-text-muted shrink-0">
                    A4
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => handleLoadSample('16:9 Presentation')}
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

        {/* Vertical Resizer when Left Panel is Docked */}
        {!leftAutoHide && (
          <div
            id="workspace-left-resizer"
            role="separator"
            aria-orientation="vertical"
            aria-label="Resize workspace panel"
            aria-valuemin={200}
            aria-valuemax={360}
            aria-valuenow={leftWidth}
            tabIndex={0}
            title="Drag to resize workspace panel"
            onMouseDown={startLeftResizerDrag}
            onKeyDown={(e) => {
              if (e.key === 'ArrowLeft') {
                e.preventDefault();
                setLeftWidth((w) => Math.max(200, w - 16));
              } else if (e.key === 'ArrowRight') {
                e.preventDefault();
                setLeftWidth((w) => Math.min(360, w + 16));
              }
            }}
            className="hidden lg:flex w-1.5 shrink-0 cursor-col-resize bg-transparent hover:bg-light-primary/25 dark:hover:bg-dark-primary/25 active:bg-light-primary dark:active:bg-dark-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary items-center justify-center group transition-colors duration-state-change"
          >
            <span
              className="w-0.5 h-8 rounded-full bg-border-default dark:bg-dark-surface-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-state-change"
              aria-hidden="true"
            />
          </div>
        )}

        {/* Center Main Library Surface */}
        <main
          id="main-workspace"
          className="flex-1 min-w-0 min-h-0 flex flex-col bg-light-canvas dark:bg-dark-canvas overflow-hidden"
        >
          {/* Quiet Top-Right Utility Controls (with non-shifting transient status notice on the left) */}
          <div className="shrink-0 px-space-4 sm:px-space-5 pt-2.5 pb-1 flex items-center justify-between gap-space-3">
            <div className="min-w-0 flex-1">
              {notice && (
                <p
                  role="status"
                  aria-live="polite"
                  className="text-label-sm text-light-primary dark:text-dark-primary truncate"
                  title={notice}
                >
                  {notice}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-space-1 shrink-0">
              <button
                id="btn-backup-json"
                type="button"
                onClick={handleBackupJson}
                aria-label="Backup workspace JSON"
                title="Download full workspace backup (.json)"
                className="inline-flex items-center justify-center gap-1.5 min-h-space-11 md:min-h-[30px] min-w-space-11 md:min-w-0 md:px-2.5 rounded-sm text-label-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change whitespace-nowrap shrink-0"
              >
                <DuplicateIcon className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Backup JSON</span>
              </button>

              <button
                id="btn-theme-toggle"
                type="button"
                onClick={onCycleTheme}
                aria-label="Switch interface theme"
                title={getThemeTooltip(themeMode)}
                className="inline-flex items-center justify-center min-h-space-11 md:min-h-[30px] min-w-space-11 md:min-w-[30px] rounded-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change shrink-0"
              >
                <ThemeIcon mode={themeMode} />
              </button>
            </div>
          </div>

          {/* Centered Studio Launchpad: Brand Lockup, Tagline, and Unified Command Bar */}
          <section
            aria-label="Standards Pageworks Studio Launchpad"
            className="shrink-0 px-space-4 sm:px-space-6 pt-1 pb-space-4 border-b border-border-subtle dark:border-dark-surface-muted flex flex-col items-center text-center"
          >
            <div className="flex items-center justify-center gap-2.5">
              <IrvantriLogo className="w-7 h-7 shrink-0" />
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-light-deep dark:text-dark-deep text-balance">
                Standards Pageworks
              </h1>
            </div>

            <p className="mt-1 text-body-md text-text-muted dark:text-dark-on-surface-muted max-w-[68ch] text-balance">
              Controlled A4 standards documents and 16:9 executive decks, authored offline in your browser.
            </p>

            {/* Unified Studio Command Bar: Search (when populated) + New Document + Import */}
            <div
              className={`mt-space-4 w-full ${
                items.length > 0 ? 'max-w-2xl' : 'max-w-md'
              } flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-space-2`}
            >
              {items.length > 0 && (
                <div className="flex-1 min-w-0 relative flex items-center">
                  <SearchIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted absolute left-2.5 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    id="library-search"
                    type="search"
                    aria-label="Search documents"
                    placeholder="Search by code, title, or section content…"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full min-h-space-11 pl-8 pr-space-3 bg-light-surface dark:bg-dark-surface border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-text-muted focus:border-light-primary dark:focus:border-dark-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px]"
                  />
                </div>
              )}

              <div className="flex items-center justify-center gap-space-2 shrink-0">
                {/* Single Primary CTA on Screen (Creation Popover Trigger) */}
                <div ref={newMenuRef} className="relative flex-1 sm:flex-initial shrink-0">
                  <button
                    id="btn-new-document-top"
                    type="button"
                    data-primary-action="true"
                    aria-haspopup="menu"
                    aria-expanded={newMenuOpen}
                    aria-controls="new-document-popover"
                    onClick={() => setNewMenuOpen((prev) => !prev)}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-space-2 min-h-space-11 px-3.5 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary rounded-sm shadow-[0_1px_2px_rgba(15,23,42,0.08)] hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover active:scale-[0.98] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change ease-state-change whitespace-nowrap shrink-0"
                  >
                    <PlusIcon className="w-4 h-4" />
                    <span className="text-label-lg">New Document</span>
                    <ChevronDownIcon
                      className={`w-4 h-4 transition-transform duration-state-change ${
                        newMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {newMenuOpen && (
                    <div
                      id="new-document-popover"
                      role="menu"
                      aria-label="Create new"
                      className="absolute left-0 sm:left-1/2 sm:-translate-x-1/2 top-full mt-space-2 w-64 bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-[0_12px_32px_rgba(15,23,42,0.14)] p-space-2 z-40 flex flex-col gap-space-1 text-left"
                    >
                      <p className="px-space-2 pt-space-1 pb-space-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                        Create new
                      </p>
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setNewMenuOpen(false);
                          handleCreateNew('Formal Document');
                        }}
                        className="w-full min-h-space-11 px-space-2 py-space-2 rounded-sm flex items-center gap-space-3 text-left text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[2px] transition-colors duration-state-change"
                      >
                        <DocumentIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                        <span className="flex flex-col min-w-0">
                          <span className="text-label-lg leading-tight truncate">
                            Formal Document
                          </span>
                          <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted truncate">
                            A4 · E01 / E05
                          </span>
                        </span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setNewMenuOpen(false);
                          handleCreateNew('16:9 Presentation');
                        }}
                        className="w-full min-h-space-11 px-space-2 py-space-2 rounded-sm flex items-center gap-space-3 text-left text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[2px] transition-colors duration-state-change"
                      >
                        <PresentationIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
                        <span className="flex flex-col min-w-0">
                          <span className="text-label-lg leading-tight truncate">
                            16:9 Presentation
                          </span>
                          <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted truncate">
                            Widescreen · E04 §5.2
                          </span>
                        </span>
                      </button>
                    </div>
                  )}
                </div>

                <button
                  id="btn-import-file"
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-space-2 min-h-space-11 px-3.5 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted rounded-sm hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint hover:border-light-primary/40 dark:hover:border-dark-primary/40 active:scale-[0.98] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change whitespace-nowrap shrink-0"
                >
                  <UploadIcon className="w-4 h-4" />
                  <span className="text-label-lg">Import file…</span>
                </button>
              </div>
            </div>
          </section>

          {/* Streamlined Single-Row Workspace Library Header */}
          <div className="shrink-0 px-space-4 sm:px-space-5 pt-space-3 pb-space-2 flex flex-col sm:flex-row sm:items-center justify-between gap-space-2">
            <div className="flex flex-wrap items-baseline gap-x-space-3 gap-y-0.5 min-w-0">
              <h2 className="font-headline text-headline-md text-light-deep dark:text-dark-deep shrink-0">
                {viewHeading}
              </h2>
              <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted flex flex-wrap items-center gap-x-space-2 gap-y-0.5 tabular-nums">
                <span>
                  {stats.total} {stats.total === 1 ? 'item' : 'items'} stored locally
                </span>
                {items.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{stats.approvedCount} approved</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {stats.openCheckCount === 0
                        ? 'All checks pass'
                        : `${stats.openCheckCount} open ${
                            stats.openCheckCount === 1 ? 'check' : 'checks'
                          }`}
                    </span>
                  </>
                )}
                {hasSelection && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-light-primary dark:text-dark-primary font-medium">
                      {selectedItems.length} selected
                    </span>
                  </>
                )}
              </p>
            </div>

            {items.length > 0 && (
              <div className="flex items-center gap-space-2 shrink-0">
                <div className="flex-1 sm:w-36">
                  <CustomSelect
                    triggerId="filter-status-trigger"
                    ariaLabel="Filter by lifecycle status"
                    value={filterStatus}
                    options={STATUS_OPTIONS}
                    onChange={setFilterStatus}
                  />
                </div>

                <div className="flex-1 sm:w-40">
                  <CustomSelect
                    triggerId="sort-library-trigger"
                    ariaLabel="Sort library"
                    value={sortBy}
                    options={SORT_OPTIONS}
                    onChange={(v) => setSortBy(v as WorkspaceSortKey)}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Primary File-Explorer Library Surface */}
          <div className="flex-1 min-h-0 px-space-4 sm:px-space-5 pb-space-4 flex flex-col">
            <section
              aria-label="Local Workspace Library"
              className="flex-1 min-h-0 irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md overflow-hidden flex flex-col"
            >
              {/* Compact Selection Action Strip on Mobile/Tablet (< lg where desktop right rail is hidden) */}
              {hasSelection && (
                <div className="flex lg:hidden shrink-0 px-space-4 py-space-2 bg-light-surface-tint dark:bg-dark-surface-tint border-b border-border-subtle dark:border-dark-surface-muted items-center justify-between gap-space-2 flex-wrap">
                  <span className="text-label-lg text-light-deep dark:text-dark-deep tabular-nums">
                    {selectedItems.length} selected
                  </span>
                  <div className="flex items-center gap-space-2">
                    {selectedItems.length === 1 && (
                      <button
                        type="button"
                        onClick={() => onOpenItem(selectedItems[0])}
                        className="min-h-space-11 px-space-3 rounded-sm bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-label-lg whitespace-nowrap"
                      >
                        Open
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleDuplicateSelected}
                      className="min-h-space-11 px-space-3 rounded-sm bg-light-surface dark:bg-dark-surface border border-border-default dark:border-dark-surface-muted text-label-lg whitespace-nowrap"
                    >
                      Duplicate
                    </button>
                    <button
                      type="button"
                      onClick={handleDeleteSelected}
                      className="min-h-space-11 px-space-3 rounded-sm bg-light-danger text-light-on-danger dark:bg-dark-danger dark:text-dark-on-danger text-label-lg whitespace-nowrap"
                    >
                      Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelection(clearSelection())}
                      className="min-h-space-11 px-space-2 rounded-sm text-label-sm text-light-primary dark:text-dark-primary whitespace-nowrap"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

              {filtered.length === 0 ? (
                <div className="flex-1 min-h-0 overflow-y-auto px-space-6 py-space-10 flex flex-col items-center justify-center text-center gap-space-3">
                  <div className="flex flex-col items-center gap-space-2 max-w-[48ch]">
                    <h3 className="font-headline text-headline-md text-light-deep dark:text-dark-deep text-balance">
                      {items.length === 0
                        ? 'Your local library is empty'
                        : 'No workspace items match your filters'}
                    </h3>
                    <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                      {items.length === 0
                        ? 'Use New Document or Import file above, drop .pageworks.json, .md, .html, or .txt files anywhere in this window, or explore a starter sample.'
                        : 'Clear your search query or reset the mode and status filters to view all saved items.'}
                    </p>
                  </div>

                  {items.length === 0 ? (
                    <div className="flex flex-wrap items-center justify-center gap-x-space-4 gap-y-space-1 pt-space-1">
                      <button
                        type="button"
                        onClick={() => handleLoadSample('Formal Document')}
                        className="min-h-space-11 px-space-2 text-label-lg text-light-primary dark:text-dark-primary hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] rounded-sm whitespace-nowrap"
                      >
                        Load Governance Guide (A4)
                      </button>
                      <span className="text-border-default dark:text-dark-surface-muted" aria-hidden="true">
                        ·
                      </span>
                      <button
                        type="button"
                        onClick={() => handleLoadSample('16:9 Presentation')}
                        className="min-h-space-11 px-space-2 text-label-lg text-light-primary dark:text-dark-primary hover:underline focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] rounded-sm whitespace-nowrap"
                      >
                        Load Governance Briefing (16:9)
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        setFilterMode('all');
                        setFilterStatus('all');
                      }}
                      className="min-h-space-11 px-space-4 bg-light-surface dark:bg-dark-surface border border-border-default dark:border-dark-surface-muted rounded-sm text-label-lg hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint whitespace-nowrap"
                    >
                      Reset filters
                    </button>
                  )}
                </div>
              ) : (
                <div
                  ref={librarySurfaceRef}
                  id="workspace-library-surface"
                  onMouseDown={handleLibraryMouseDown}
                  className="flex-1 min-h-0 overflow-auto relative select-none"
                >
                  <table className="w-full table-fixed text-left border-collapse">
                    <thead className="sticky top-0 z-10 bg-light-canvas dark:bg-dark-canvas">
                      <tr className="border-b border-border-subtle dark:border-dark-surface-muted text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                        <th scope="col" className="hidden sm:table-cell w-24 pl-space-4 pr-space-3 py-2">
                          Code
                        </th>
                        <th scope="col" className="pl-space-4 sm:pl-space-3 pr-space-3 py-2">
                          Document
                        </th>
                        <th scope="col" className="hidden sm:table-cell w-28 px-space-3 py-2">
                          Status
                        </th>
                        <th scope="col" className="hidden md:table-cell w-20 px-space-3 py-2">
                          Checks
                        </th>
                        <th
                          scope="col"
                          className={`${
                            hasSelection ? 'hidden 2xl:table-cell' : 'hidden lg:table-cell'
                          } w-32 px-space-3 py-2`}
                        >
                          Updated
                        </th>
                        <th scope="col" className="w-11 pr-space-2 py-2 text-right">
                          <span className="sr-only">Actions</span>
                        </th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-border-subtle dark:divide-dark-surface-muted text-body-md">
                      {filtered.map(({ item }) => {
                        const isSelected = effectiveSelection.selectedIds.has(item.id);
                        const itemSummary = getWorkspaceItemSummary(item);

                        return (
                          <tr
                            key={item.id}
                            ref={(el) => {
                              if (el) rowElementsRef.current.set(item.id, el);
                              else rowElementsRef.current.delete(item.id);
                            }}
                            data-row-id={item.id}
                            aria-selected={isSelected}
                            onClick={(e) => handleRowClick(e, item.id)}
                            onDoubleClick={(e) => handleRowDoubleClick(e, item)}
                            onContextMenu={(e) => handleRowContextMenu(e, item)}
                            className={`group cursor-default transition-colors duration-state-change ${
                              isSelected
                                ? 'bg-light-surface-tint dark:bg-dark-surface-tint/80'
                                : 'hover:bg-light-surface-tint/40 dark:hover:bg-dark-surface-tint/30'
                            }`}
                          >
                            <td className="hidden sm:table-cell pl-space-4 pr-space-3 py-2 font-code text-code-md text-light-deep dark:text-dark-deep tabular-nums whitespace-nowrap">
                              {item.code || '—'}
                            </td>

                            <td className="pl-space-4 sm:pl-space-3 pr-space-3 py-2 min-w-0">
                              <div className="flex flex-col min-w-0">
                                <div className="flex items-center gap-space-2 sm:hidden mb-0.5">
                                  <span className="font-code text-code-md text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                                    {item.code || '—'}
                                  </span>
                                  <StatusBadge status={item.status} />
                                </div>
                                <span
                                  title={item.title || 'Untitled'}
                                  className={`text-label-lg truncate ${
                                    isSelected
                                      ? 'text-light-primary dark:text-dark-primary'
                                      : 'text-light-on-surface dark:text-dark-on-surface'
                                  }`}
                                >
                                  {item.title || 'Untitled'}
                                </span>
                                <span className="text-[12px] leading-[17px] text-text-muted dark:text-dark-on-surface-muted truncate">
                                  {item.mode} · {itemSummary.unitCountLabel}
                                </span>
                              </div>
                            </td>

                            <td className="hidden sm:table-cell px-space-3 py-2 whitespace-nowrap">
                              <StatusBadge status={item.status} />
                            </td>

                            <td className="hidden md:table-cell px-space-3 py-2 whitespace-nowrap tabular-nums">
                              {itemSummary.issueCount === 0 ? (
                                <span className="inline-flex items-center gap-1 text-body-md text-status-success dark:text-dark-on-success-bg">
                                  <CheckIcon className="w-3.5 h-3.5" />
                                  <span>Pass</span>
                                </span>
                              ) : (
                                <span className="text-label-lg text-light-on-warning-bg dark:text-dark-on-warning-bg">
                                  {itemSummary.issueCount}{' '}
                                  {itemSummary.issueCount === 1 ? 'check' : 'checks'}
                                </span>
                              )}
                            </td>

                            <td
                              className={`${
                                hasSelection ? 'hidden 2xl:table-cell' : 'hidden lg:table-cell'
                              } px-space-3 py-2 font-code text-code-md text-text-muted dark:text-dark-on-surface-muted tabular-nums whitespace-nowrap`}
                              title={item.createdAt ? `Created: ${item.createdAt}` : undefined}
                            >
                              {formatTimestamp(item.updatedAt || item.createdAt)}
                            </td>

                            <td
                              className="pr-space-2 py-2 text-right whitespace-nowrap"
                              onClick={(e) => e.stopPropagation()}
                              onMouseDown={(e) => e.stopPropagation()}
                              onDoubleClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                aria-label={`Actions for ${item.title || 'document'}`}
                                aria-haspopup="menu"
                                title="More actions (or right-click row)"
                                onClick={(e) => {
                                  const rect = e.currentTarget.getBoundingClientRect();
                                  openRowContextMenuAt(rect.right - 208, rect.bottom + 4, item);
                                }}
                                className={`min-h-space-11 min-w-space-11 md:min-h-[28px] md:min-w-[28px] inline-flex items-center justify-center rounded-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[2px] transition-opacity duration-state-change ${
                                  isSelected
                                    ? 'opacity-100'
                                    : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100'
                                }`}
                              >
                                <EllipsisVerticalIcon className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {/* Translucent File-Explorer Marquee Selection Box */}
                  {marqueeBox && (
                    <div
                      id="workspace-marquee-box"
                      aria-hidden="true"
                      style={{
                        left: `${marqueeBox.left}px`,
                        top: `${marqueeBox.top}px`,
                        width: `${marqueeBox.width}px`,
                        height: `${marqueeBox.height}px`,
                      }}
                      className="pointer-events-none absolute z-20 border border-light-primary dark:border-dark-primary bg-light-primary/12 dark:bg-dark-primary/18 rounded-[2px]"
                    />
                  )}
                </div>
              )}
            </section>
          </div>
        </main>

        {/* Right Live Preview & Multi-Selection Inspector (Auto-shown ONLY when 1+ items selected) */}
        <WorkspacePreviewRail
          selectedItems={selectedItems}
          onOpenItem={onOpenItem}
          onDuplicateItem={(target) => {
            const idx = items.findIndex((x) => x.id === target.id);
            if (idx >= 0) handleDuplicate(idx);
          }}
          onExportItemJson={handleExportItemJson}
          onDuplicateSelected={handleDuplicateSelected}
          onExportSelectedJson={handleExportSelectedJson}
          onDeleteSelected={handleDeleteSelected}
          onSelectOnly={(id) =>
            setSelection({ selectedIds: new Set([id]), anchorId: id })
          }
          onDeselectItem={(id) => {
            const nextIds = new Set(effectiveSelection.selectedIds);
            nextIds.delete(id);
            setSelection({
              selectedIds: nextIds,
              anchorId:
                effectiveSelection.anchorId === id
                  ? Array.from(nextIds)[0] ?? null
                  : effectiveSelection.anchorId,
            });
          }}
          onClearSelection={() => setSelection(clearSelection())}
        />
      </div>


      {/* File-Explorer Row Context Menu */}
      {contextMenu && (() => {
        const targetItems = contextMenu.targetIds
          .map((id) => items.find((it) => it.id === id))
          .filter((it): it is WorkspaceItem => Boolean(it));
        if (targetItems.length === 0) return null;
        const isMulti = targetItems.length > 1;

        return (
          <div
            ref={contextMenuRef}
            id="workspace-row-context-menu"
            role="menu"
            aria-label={
              isMulti
                ? `Actions for ${targetItems.length} selected documents`
                : `Actions for ${targetItems[0].title || 'document'}`
            }
            style={{ left: `${contextMenu.left}px`, top: `${contextMenu.top}px` }}
            className="fixed z-50 w-52 bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-[0_12px_32px_rgba(15,23,42,0.16)] p-space-1 flex flex-col"
          >
            {isMulti && (
              <p className="px-2.5 py-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted tabular-nums">
                {targetItems.length} selected
              </p>
            )}

            {!isMulti && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setContextMenu(null);
                  onOpenItem(targetItems[0]);
                }}
                className="w-full min-h-space-11 md:min-h-[30px] px-2.5 rounded-sm flex items-center gap-space-2 text-left text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary whitespace-nowrap"
              >
                <ArrowRightIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                <span>Open in Editor</span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setContextMenu(null);
                handleDuplicateItems(targetItems);
              }}
              className="w-full min-h-space-11 md:min-h-[30px] px-2.5 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary whitespace-nowrap"
            >
              <DuplicateIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
              <span>{isMulti ? `Duplicate (${targetItems.length})` : 'Duplicate'}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setContextMenu(null);
                handleExportItemsJson(targetItems);
              }}
              className="w-full min-h-space-11 md:min-h-[30px] px-2.5 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary whitespace-nowrap"
            >
              <DocumentIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
              <span>{isMulti ? `Export JSON (${targetItems.length})` : 'Export JSON'}</span>
            </button>

            <div className="my-1 border-t border-border-subtle dark:border-dark-surface-muted" />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setContextMenu(null);
                handleDeleteItems(targetItems);
              }}
              className="w-full min-h-space-11 md:min-h-[30px] px-2.5 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-danger dark:focus-visible:outline-dark-danger whitespace-nowrap"
            >
              <TrashIcon className="w-4 h-4" />
              <span>{isMulti ? `Delete (${targetItems.length})` : 'Delete'}</span>
            </button>
          </div>
        );
      })()}

      {/* Window-wide Drag & Drop Import Overlay */}
      {isDragOver && (
        <div
          aria-live="polite"
          className="fixed inset-0 z-50 bg-light-primary/15 dark:bg-dark-primary/15 backdrop-blur-[2px] flex items-center justify-center p-space-6 pointer-events-none"
        >
          <div className="bg-light-surface dark:bg-dark-surface border-2 border-dashed border-light-primary dark:border-dark-primary rounded-lg px-space-8 py-space-8 shadow-[0_16px_40px_rgba(15,23,42,0.18)] text-center flex flex-col items-center gap-space-2 max-w-md">
            <UploadIcon className="w-8 h-8 text-light-primary dark:text-dark-primary" />
            <p className="font-headline text-headline-md text-light-deep dark:text-dark-deep">
              Drop files to import
            </p>
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
              Supports .pageworks.json, .md, .html, and .txt files — parsed locally in your browser.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
