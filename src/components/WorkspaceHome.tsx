import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AuthoringMode,
  ConfirmDialogConfig,
  FigureAssetMap,
  ThemeMode,
  WorkspaceItem,
} from '../types/pageworks';
import {
  buildNewWorkspaceItem,
  checkLocalStorageBudgetForChars,
  cloneWorkspaceItem,
  createSampleFormalDocument,
  createSamplePresentation,
  hasUnsavedWork,
} from '../utils/storage';
import { loadOrRecover } from '../utils/releaseRecovery';
import {
  buildDraftExportPayload,
  downloadJsonFile,
  sanitizeFilenamePart,
} from '../utils/exportFiles';
import {
  deriveAltFromFilename,
  estimateBase64DataUriChars,
  registerFigureAsset,
  validateFigureFile,
} from '../utils/figures';
import {
  bundleReferencedAssetsForDraft,
  mergeAssetsIntoWorkspace,
  migrateLegacyLibraryAssets,
} from '../utils/workspaceAssets';
import {
  buildWorkspaceSummaryMap,
  computeLibraryStatsFromSummaries,
  filterAndSortWorkspaceItems,
  WorkspaceSortKey,
  WorkspaceSummaryCache,
} from '../utils/workspace';
import {
  formatDeleteFolioConfirm,
  formatFolioFormatLabel,
  getUntitledFolioTitle,
} from '../utils/nomenclature';
import {
  applyRowSelection,
  clearSelection,
  ExplorerSelectionState,
  reconcileSelection,
  selectAllVisible,
  SelectionModifiers,
} from '../utils/workspaceSelection';
import { useWorkspaceMarquee } from '../hooks/useWorkspaceMarquee';
import { MenuInitialFocus } from '../utils/menuFocus';
import { SelectOption } from './CustomSelect';
import { ChevronLeftIcon, PhotoIcon, UploadIcon } from './Icons';
import { getStatusToneClasses } from './StatusBadge';
import { Tab, TabList, TabPanel, Tabs } from './Tabs';
import { WorkspaceContextMenu, WorkspaceRowContextMenu } from './WorkspaceContextMenu';

const WorkspaceAssetsView = React.lazy(() =>
  loadOrRecover(() => import('./WorkspaceAssetsView')).then((m) => ({ default: m.WorkspaceAssetsView }))
);
import { WorkspaceLaunchpadHeader } from './WorkspaceLaunchpadHeader';
import { WorkspaceLibraryTable } from './WorkspaceLibraryTable';
import { WorkspaceLibraryToolbar } from './WorkspaceLibraryToolbar';
import { WorkspaceNewMenu } from './WorkspaceNewMenu';
import { WorkspacePreviewRail } from './WorkspacePreviewRail';

const NOT_SAVED_NOTICE =
  'Some of it could not be saved in this browser. Keep the file you imported.';

interface WorkspaceHomeProps {
  items: WorkspaceItem[];
  workspaceAssets: FigureAssetMap;
  onUpdateWorkspaceAssets: (next: FigureAssetMap) => void;
  onUpdateItems: (nextItems: WorkspaceItem[]) => void;
  onOpenItem: (item: WorkspaceItem) => void;
  themeMode: ThemeMode;
  onCycleTheme: () => void;
  onRequestConfirm: (config: ConfirmDialogConfig) => void;
}

const STATUS_OPTIONS = [
  { value: 'all', label: 'All statuses' },
  { value: 'Planned', label: 'Planned' },
  { value: 'Draft', label: 'Draft' },
  { value: 'In Review', label: 'In Review' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Sync Required', label: 'Sync Required' },
  { value: 'Deprecated', label: 'Deprecated' },
];

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

function isImageAssetFile(file: File): boolean {
  const name = (file.name || '').toLowerCase();
  if (/\.(png|jpe?g|svg)$/i.test(name)) return true;
  return (
    file.type === 'image/png' ||
    file.type === 'image/jpeg' ||
    file.type === 'image/svg+xml'
  );
}

const readFileAsDataUri = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.readAsDataURL(file);
  });

export function WorkspaceHome({
  items,
  workspaceAssets,
  onUpdateWorkspaceAssets,
  onUpdateItems,
  onOpenItem,
  themeMode,
  onCycleTheme,
  onRequestConfirm,
}: WorkspaceHomeProps) {
  const latestWorkspace = useRef({ items, workspaceAssets });
  latestWorkspace.current = { items, workspaceAssets };
  const [homeTab, setHomeTab] = useState<'documents' | 'assets'>('documents');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | AuthoringMode>('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [sortBy, setSortBy] = useState<WorkspaceSortKey>('updated-desc');

  // File-explorer selection & preview rail visibility (decoupled from row three-dot actions)
  const [selection, setSelection] = useState<ExplorerSelectionState>(() => clearSelection());
  const [previewOpen, setPreviewOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<WorkspaceRowContextMenu | null>(null);

  const [newMenuOpen, setNewMenuOpen] = useState(false);
  const [newMenuInitialFocus, setNewMenuInitialFocus] = useState<MenuInitialFocus>('first');
  const [notice, setNotice] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const newMenuRef = useRef<HTMLDivElement>(null);
  const newMenuTriggerRef = useRef<HTMLButtonElement>(null);
  const contextMenuRef = useRef<HTMLDivElement>(null);
  const mainScrollRef = useRef<HTMLElement>(null);
  const noticeTimerRef = useRef<number | null>(null);
  const dragDepthRef = useRef(0);
  const summaryCacheRef = useRef<WorkspaceSummaryCache | null>(null);

  const showNotice = useCallback((msg: string) => {
    setNotice(msg);
    if (noticeTimerRef.current) window.clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = window.setTimeout(() => {
      setNotice(null);
    }, 5000);
  }, []);

  const { summaryById, stats } = useMemo(() => {
    const { summaryById: nextSummaryById, cache } = buildWorkspaceSummaryMap(
      items,
      workspaceAssets,
      summaryCacheRef.current
    );
    summaryCacheRef.current = cache;
    return {
      summaryById: nextSummaryById,
      stats: computeLibraryStatsFromSummaries(items, nextSummaryById, workspaceAssets),
    };
  }, [items, workspaceAssets]);
  const workspaceAssetCount = useMemo(
    () => Object.keys(workspaceAssets).length,
    [workspaceAssets]
  );

  const formatOptions = useMemo<SelectOption[]>(
    () => [
      { value: 'all', label: 'All formats', badgeCount: stats.total },
      {
        value: 'Formal Document',
        label: formatFolioFormatLabel('Formal Document'),
        badgeCount: stats.formalCount,
      },
      {
        value: '16:9 Presentation',
        label: formatFolioFormatLabel('16:9 Presentation'),
        badgeCount: stats.deckCount,
      },
    ],
    [stats.total, stats.formalCount, stats.deckCount]
  );

  const statusOptionsWithCounts = useMemo<SelectOption[]>(
    () =>
      STATUS_OPTIONS.map((opt) => {
        if (opt.value === 'all') {
          return { ...opt, badgeCount: stats.total };
        }
        return {
          ...opt,
          badgeCount: stats.statusCounts[opt.value] || 0,
          badgeClassName: getStatusToneClasses(opt.value).cls,
        };
      }),
    [stats.total, stats.statusCounts]
  );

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
        if (e.defaultPrevented) return;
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
          setPreviewOpen(false);
        } else if (previewOpen) {
          e.preventDefault();
          setPreviewOpen(false);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visibleIds, effectiveSelection.selectedIds.size, newMenuOpen, contextMenu, previewOpen]);

  // Close row context menu on resize or window blur (outside-click & Escape handled by ActionMenu)
  useEffect(() => {
    if (!contextMenu) return;
    const closeMenu = () => setContextMenu(null);
    window.addEventListener('resize', closeMenu);
    window.addEventListener('blur', closeMenu);
    return () => {
      window.removeEventListener('resize', closeMenu);
      window.removeEventListener('blur', closeMenu);
    };
  }, [contextMenu]);

  // File-explorer marquee drag selection + empty-space click clear
  const {
    marqueeBox,
    librarySurfaceRef,
    rowElementsRef,
    marqueeJustFinishedRef,
    handleLibraryMouseDown,
  } = useWorkspaceMarquee({
    visibleIds,
    effectiveSelection,
    onSelectionChange: setSelection,
    onPreviewOpenChange: setPreviewOpen,
  });

  const handleRowKeySelect = useCallback(
    (id: string, mods: SelectionModifiers) => {
      setContextMenu(null);
      const nextSel = applyRowSelection(effectiveSelection, id, visibleIds, mods);
      setSelection(nextSel);
      setPreviewOpen(nextSel.selectedIds.size > 0);
    },
    [effectiveSelection, visibleIds]
  );

  const handleRowClick = useCallback(
    (e: React.MouseEvent<HTMLTableRowElement>, id: string) => {
      if (marqueeJustFinishedRef.current) return;
      e.stopPropagation();
      handleRowKeySelect(id, {
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        shiftKey: e.shiftKey,
      });
    },
    [marqueeJustFinishedRef, handleRowKeySelect]
  );

  const handleRowDoubleClick = useCallback(
    (e: React.MouseEvent<HTMLTableRowElement>, item: WorkspaceItem) => {
      e.stopPropagation();
      setContextMenu(null);
      window.getSelection()?.removeAllRanges();
      onOpenItem(item);
    },
    [onOpenItem]
  );

  const openRowContextMenuAt = useCallback(
    (
      clientX: number,
      clientY: number,
      rowItem: WorkspaceItem,
      options?: {
        triggerRowId?: string;
        initialFocus?: MenuInitialFocus;
        returnFocusTo?: HTMLElement | null;
        toggle?: boolean;
      }
    ) => {
      // Preserve multi-selection if the row is already selected; otherwise target only this row
      // WITHOUT opening the preview panel so the table does not shift away from the popover anchor.
      const targetIds = effectiveSelection.selectedIds.has(rowItem.id)
        ? visibleIds.filter((id) => effectiveSelection.selectedIds.has(id))
        : [rowItem.id];

      const menuW = 220;
      const menuH = targetIds.length > 1 ? 210 : 225;
      const left = Math.max(8, Math.min(clientX, window.innerWidth - menuW - 8));
      const top = Math.max(8, Math.min(clientY, window.innerHeight - menuH - 8));
      setContextMenu((prev) => {
        if (options?.toggle && options.triggerRowId && prev?.triggerRowId === options.triggerRowId) {
          return null;
        }
        return {
          left,
          top,
          targetIds,
          triggerRowId: options?.triggerRowId,
          initialFocus: options?.initialFocus ?? 'first',
          returnFocusTo: options?.returnFocusTo ?? null,
        };
      });
    },
    [effectiveSelection.selectedIds, visibleIds]
  );

  const handleRowContextMenu = useCallback(
    (e: React.MouseEvent<HTMLTableRowElement>, item: WorkspaceItem) => {
      e.preventDefault();
      e.stopPropagation();
      const activeEl = document.activeElement;
      const returnFocusTo =
        activeEl instanceof HTMLElement && activeEl !== document.body
          ? activeEl
          : e.currentTarget;
      openRowContextMenuAt(e.clientX, e.clientY, item, {
        initialFocus: 'first',
        returnFocusTo,
      });
    },
    [openRowContextMenuAt]
  );

  const handleCreateNew = (mode: AuthoringMode) => {
    const newItem = buildNewWorkspaceItem(
      mode,
      items.length,
      `doc-${Date.now()}`,
      new Date().toISOString()
    );
    onUpdateItems([newItem, ...items]);
    onOpenItem(newItem);
  };

  const handleLoadSample = useCallback(
    (mode: AuthoringMode) => {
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
      showNotice(`Loaded sample "${sample.code} · ${sample.title}" into workspace.`);
    },
    [items, onUpdateItems, showNotice]
  );

  const handleUploadImageFiles = async (imageFiles: File[]) => {
    if (imageFiles.length === 0) return;
    let totalChars = 0;
    for (const file of imageFiles) {
      const check = validateFigureFile(file);
      if (!check.ok) {
        showNotice(check.error || 'Unsupported figure file.');
        return;
      }
      totalChars += estimateBase64DataUriChars(file.size);
    }
    const budget = checkLocalStorageBudgetForChars(totalChars);
    if (!budget.ok) {
      showNotice(budget.error || 'Not enough offline browser storage to upload figure.');
      return;
    }

    try {
      const encoded = await Promise.all(
        imageFiles.map(async (f) => ({
          name: f.name,
          alt: deriveAltFromFilename(f.name),
          dataUri: await readFileAsDataUri(f),
        }))
      );
      let nextAssets: FigureAssetMap = workspaceAssets;
      let added = 0;
      let reused = 0;
      for (const item of encoded) {
        const reg = registerFigureAsset({
          name: item.name,
          alt: item.alt,
          dataUri: item.dataUri,
          assets: nextAssets,
        });
        nextAssets = reg.assets;
        if (reg.reused) reused += 1;
        else added += 1;
      }
      onUpdateWorkspaceAssets(nextAssets);
      setHomeTab('assets');
      setPreviewOpen(false);
      if (added > 0 && reused > 0) {
        showNotice(`Uploaded ${added} figure${added === 1 ? '' : 's'} (${reused} already existed).`);
      } else if (added > 0) {
        showNotice(`Uploaded ${added} figure${added === 1 ? '' : 's'} to workspace.`);
      } else {
        showNotice(`${reused === 1 ? 'Figure is' : 'Figures are'} already in workspace.`);
      }
    } catch {
      showNotice('Could not read the dropped figure. Please try again.');
    }
  };

  const handleImportFiles = async (files: FileList | File[]) => {
    // Snapshot live FileList synchronously before awaiting dynamic import, because
    // clearing `input.value = ''` (or finishing a `drop` event) empties the live list.
    const fileSnapshot = Array.from(files);
    if (fileSnapshot.length === 0) return;

    const imageFiles = fileSnapshot.filter(isImageAssetFile);
    const docFiles = fileSnapshot.filter((f) => !isImageAssetFile(f));

    if (imageFiles.length > 0 && docFiles.length === 0) {
      await handleUploadImageFiles(imageFiles);
      return;
    }
    if (imageFiles.length > 0) {
      await handleUploadImageFiles(imageFiles);
    }

    try {
      const { parseImportedFilesDetailed, prepareRestoredFolios } = await import('../utils/workspaceImport');
      const {
        items: imported,
        errors,
        workspaceAssets: importedWorkspaceAssets,
      } = await parseImportedFilesDetailed(docFiles, latestWorkspace.current.items.length);

      // Parsing can overlap another import or workspace change.
      const current = latestWorkspace.current;
      let nextWorkspaceAssets = current.workspaceAssets;
      let assetsChanged = false;

      if (importedWorkspaceAssets && Object.keys(importedWorkspaceAssets).length > 0) {
        const mergedTop = mergeAssetsIntoWorkspace(
          nextWorkspaceAssets,
          importedWorkspaceAssets
        );
        nextWorkspaceAssets = mergedTop.workspaceAssets;
        if (mergedTop.addedCount > 0) assetsChanged = true;
      }

      if (imported.length > 0) {
        const restored = prepareRestoredFolios(imported, current.items);
        const migrated = migrateLegacyLibraryAssets(restored, nextWorkspaceAssets);
        nextWorkspaceAssets = migrated.workspaceAssets;
        if (migrated.addedAssets > 0) assetsChanged = true;
        const nextItems = [...migrated.items, ...current.items];
        latestWorkspace.current = { items: nextItems, workspaceAssets: nextWorkspaceAssets };
        if (assetsChanged) {
          onUpdateWorkspaceAssets(nextWorkspaceAssets);
        }
        onUpdateItems(nextItems);
        setSelection({
          selectedIds: new Set(migrated.items.map((d) => d.id)),
          anchorId: migrated.items[0].id,
        });
        const baseMsg =
          migrated.items.length === 1
            ? `Imported "${migrated.items[0].title || getUntitledFolioTitle(migrated.items[0].mode)}" into workspace.`
            : `Imported ${migrated.items.length} folios into workspace.`;
        const notices = [baseMsg, ...errors.slice(0, 1)];
        if (hasUnsavedWork()) notices.push(NOT_SAVED_NOTICE);
        showNotice(notices.join(' '));
      } else if (assetsChanged) {
        latestWorkspace.current = { ...current, workspaceAssets: nextWorkspaceAssets };
        onUpdateWorkspaceAssets(nextWorkspaceAssets);
        showNotice(`Imported figures into workspace.${hasUnsavedWork() ? ` ${NOT_SAVED_NOTICE}` : ''}`);
      } else if (errors.length > 0) {
        showNotice(`Import failed: ${errors.join(' ')}`);
      }
    } catch (err) {
      const detail = err instanceof Error ? err.message : 'Unable to load folio importer.';
      showNotice(`Import failed: ${detail}`);
    }
  };

  const handleBackupJson = () => {
    const payload =
      Object.keys(workspaceAssets).length > 0
        ? { exportedAt: new Date().toISOString(), items, workspaceAssets }
        : { exportedAt: new Date().toISOString(), items };
    downloadJsonFile(
      payload,
      `pageworks-workspace-${new Date().toISOString().slice(0, 10)}.json`
    );
    showNotice('Exported workspace as JSON.');
  };

  const handleExportItemJson = (item: WorkspaceItem) => {
    const payload = item.draft
      ? buildDraftExportPayload(item.draft, item.draft.backpageSettings, workspaceAssets)
      : item.presentation || item;
    const stem = sanitizeFilenamePart(
      item.code || item.title,
      item.mode === '16:9 Presentation' ? 'deck' : 'document'
    );
    downloadJsonFile(payload, `${stem}.pageworks.json`);
    showNotice(`Exported "${stem}.pageworks.json".`);
  };

  const handleExportSelectedJson = () => handleExportItemsJson(selectedItems);

  const handleDuplicate = useCallback(
    (idx: number) => {
      const item = items[idx];
      if (!item) return;
      const nowIso = new Date().toISOString();
      const usedCodes = new Set(items.map((it) => it.code));
      const cloned = cloneWorkspaceItem(item, `doc-${Date.now()}-1`, nowIso, usedCodes);
      const next = [...items];
      next.splice(idx + 1, 0, cloned);
      setSelection({ selectedIds: new Set([cloned.id]), anchorId: cloned.id });
      onUpdateItems(next);
      showNotice(`Duplicated "${item.title || getUntitledFolioTitle(item.mode)}".`);
    },
    [items, onUpdateItems, showNotice]
  );

  const handleDuplicateItems = useCallback(
    (targets: WorkspaceItem[]) => {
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
      const clones = targets.map((doc, i) =>
        cloneWorkspaceItem(doc, `doc-${Date.now()}-${i + 1}`, nowIso, usedCodes)
      );
      const next = [...clones, ...items];
      setSelection({
        selectedIds: new Set(clones.map((c) => c.id)),
        anchorId: clones[0].id,
      });
      onUpdateItems(next);
      showNotice(`Duplicated ${clones.length} selected folios.`);
    },
    [items, handleDuplicate, onUpdateItems, showNotice]
  );

  const handleDuplicateSelected = useCallback(
    () => handleDuplicateItems(selectedItems),
    [handleDuplicateItems, selectedItems]
  );

  const handleExportItemsJson = (targets: WorkspaceItem[]) => {
    if (targets.length === 0) return;
    if (targets.length === 1) {
      handleExportItemJson(targets[0]);
      return;
    }
    const bundledAssets: FigureAssetMap = {};
    for (const target of targets) {
      if (target.draft) {
        const refMap = bundleReferencedAssetsForDraft(target.draft, workspaceAssets);
        if (refMap) Object.assign(bundledAssets, refMap);
      }
    }
    const payload =
      Object.keys(bundledAssets).length > 0
        ? { exportedAt: new Date().toISOString(), items: targets, workspaceAssets: bundledAssets }
        : { exportedAt: new Date().toISOString(), items: targets };
    downloadJsonFile(
      payload,
      `pageworks-selected-${targets.length}-${new Date().toISOString().slice(0, 10)}.json`
    );
    showNotice(`Exported ${targets.length} selected folios as JSON.`);
  };

  const handleDeleteItems = useCallback(
    (targets: WorkspaceItem[]) => {
      const count = targets.length;
      if (count === 0) return;
      const deleteIds = new Set(targets.map((d) => d.id));
      const { title, confirmLabel } = formatDeleteFolioConfirm(targets);
      const singleTitle = count === 1 ? targets[0].title || getUntitledFolioTitle(targets[0].mode) : '';
      onRequestConfirm({
        title,
        message:
          count === 1
            ? `Delete "${singleTitle}" from your workspace? This cannot be undone.`
            : `Delete ${count} selected folios from your workspace? This cannot be undone.`,
        confirmLabel,
        onConfirm: () => {
          const next = items.filter((it) => !deleteIds.has(it.id));
          setSelection(clearSelection());
          setContextMenu(null);
          onUpdateItems(next);
          showNotice(
            count === 1
              ? `Deleted "${singleTitle}" from workspace.`
              : `Deleted ${count} folios from workspace.`
          );
        },
      });
    },
    [items, onRequestConfirm, onUpdateItems, showNotice]
  );

  const handleDeleteSelected = useCallback(
    () => handleDeleteItems(selectedItems),
    [handleDeleteItems, selectedItems]
  );

  const handleClearSelection = useCallback(() => {
    setSelection(clearSelection());
    setPreviewOpen(false);
  }, []);

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setFilterMode('all');
    setFilterStatus('all');
  }, []);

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
      className="flex-1 min-h-0 overflow-hidden flex flex-col bg-light-canvas text-light-on-canvas dark:bg-dark-canvas dark:text-dark-on-canvas font-body transition-colors duration-state-change ease-state-change relative"
    >
      <a
        href="#main-workspace"
        className="sr-only focus:not-sr-only focus:fixed focus:top-space-2 focus:left-space-2 focus:z-50 focus:px-space-4 focus:py-space-2 focus:bg-light-primary focus:text-light-on-primary focus:rounded-sm"
      >
        Skip to workspace
      </a>

      <div
        className="irvantri-accent-bar h-0.5 w-full bg-brand-accent shrink-0"
        aria-hidden="true"
      />


      <input
        ref={fileInputRef}
        id="workspace-file-input"
        type="file"
        accept=".json,.md,.html,.htm,.txt"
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
        {/* Center Main Library Surface */}
        <main
          ref={mainScrollRef}
          id="main-workspace"
          className="flex-1 min-w-0 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain bg-light-canvas dark:bg-dark-canvas"
        >
          <WorkspaceLaunchpadHeader
            scrollRootRef={mainScrollRef}
            hasItems={items.length > 0}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            searchInputRef={searchInputRef}
            newMenuOpen={newMenuOpen}
            onToggleNewMenu={() => {
              setNewMenuInitialFocus('first');
              setNewMenuOpen((prev) => !prev);
            }}
            onOpenNewMenu={(initialFocus) => {
              setNewMenuInitialFocus(initialFocus);
              setNewMenuOpen(true);
            }}
            newMenuRef={newMenuRef}
            newMenuTriggerRef={newMenuTriggerRef}
            onImport={() => fileInputRef.current?.click()}
            onBackup={handleBackupJson}
            onCycleTheme={onCycleTheme}
            themeMode={themeMode}
            renderNewMenu={(align) => (
              <WorkspaceNewMenu
                align={align}
                initialFocus={newMenuInitialFocus}
                returnFocusTo={newMenuTriggerRef}
                ignoreOutsideRefs={[newMenuTriggerRef]}
                onClose={() => setNewMenuOpen(false)}
                onCreateNew={handleCreateNew}
                onLoadSample={handleLoadSample}
              />
            )}
          />

          <div className="flex flex-col" style={{ minHeight: 'calc(100% - 56px)' }}>
          {notice && (
            <div className="px-space-4 sm:px-space-5 pt-space-3">
              <p
                role="status"
                aria-live="polite"
                className="text-label-sm text-light-primary dark:text-dark-primary truncate"
                title={notice}
              >
                {notice}
              </p>
            </div>
          )}
          {/* Primary File-Explorer Library Surface (Option A: Card-Integrated Header) */}
          <div id="workspace-library" tabIndex={-1} className="flex-1 flex flex-col px-space-4 sm:px-space-5 pt-space-4 pb-space-6 scroll-mt-16 focus:outline-none">
            <section
              aria-label={homeTab === 'documents' ? 'Workspace folios' : 'Workspace figures'}
              className={`${homeTab === 'documents' && filtered.length > 0 ? 'flex-1 ' : ''}min-h-[320px] irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md overflow-x-clip flex flex-col`}
            >
              <Tabs
                value={homeTab}
                onValueChange={(nextTab) => {
                  const next = nextTab === 'assets' ? 'assets' : 'documents';
                  setHomeTab(next);
                  if (next === 'assets') {
                    setPreviewOpen(false);
                    setContextMenu(null);
                  }
                }}
              >
                {/* Workspace Section Tabs: Documents | Assets */}
                <div className="rounded-t-md px-space-4 py-space-2 bg-light-canvas/60 dark:bg-dark-canvas/60 border-b border-border-subtle dark:border-dark-surface-muted flex flex-wrap items-center justify-between gap-space-2">
                  <TabList
                    aria-label="Workspace views"
                    className="inline-flex items-center gap-space-3 md:gap-space-1 p-space-1 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted"
                  >
                    <Tab
                      id="btn-home-tab-documents"
                      value="documents"
                      className={`focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 md:min-h-[30px] px-space-3 rounded-sm text-label-lg inline-flex items-center gap-space-2 transition-colors duration-state-change whitespace-nowrap ${
                        homeTab === 'documents'
                          ? 'bg-light-surface dark:bg-dark-surface text-light-deep dark:text-dark-deep shadow-card'
                          : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                      }`}
                    >
                      <span>Folios</span>
                      <span className="text-[11px] opacity-75 tabular-nums">{items.length}</span>
                    </Tab>
                    <Tab
                      id="btn-home-tab-assets"
                      value="assets"
                      className={`focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 md:min-h-[30px] px-space-3 rounded-sm text-label-lg inline-flex items-center gap-space-2 transition-colors duration-state-change whitespace-nowrap ${
                        homeTab === 'assets'
                          ? 'bg-light-surface dark:bg-dark-surface text-light-deep dark:text-dark-deep shadow-card'
                          : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                      }`}
                    >
                      <PhotoIcon className="w-3.5 h-3.5" />
                      <span>Figures</span>
                      <span className="text-[11px] opacity-75 tabular-nums">{workspaceAssetCount}</span>
                    </Tab>
                  </TabList>

                  {homeTab === 'assets' && (
                    <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                      Shared across all folios
                    </span>
                  )}
                </div>

                <TabPanel
                  value="documents"
                  id="workspace-folios-panel"
                  className="flex-1 flex flex-col min-h-0"
                >
                  <WorkspaceLibraryToolbar
                    itemCount={items.length}
                    stats={stats}
                    selectedCount={selectedItems.length}
                    filterMode={filterMode}
                    onChangeFilterMode={setFilterMode}
                    formatOptions={formatOptions}
                    filterStatus={filterStatus}
                    onChangeFilterStatus={setFilterStatus}
                    statusOptions={statusOptionsWithCounts}
                    sortBy={sortBy}
                    onChangeSortBy={setSortBy}
                  />

                  <WorkspaceLibraryTable
                    totalItemsCount={items.length}
                    filtered={filtered}
                    summaryById={summaryById}
                    workspaceAssets={workspaceAssets}
                    selectedIds={effectiveSelection.selectedIds}
                    selectedItems={selectedItems}
                    marqueeBox={marqueeBox}
                    librarySurfaceRef={librarySurfaceRef}
                    rowElementsRef={rowElementsRef}
                    onLibraryMouseDown={handleLibraryMouseDown}
                    onRowClick={handleRowClick}
                    onRowKeySelect={handleRowKeySelect}
                    onRowDoubleClick={handleRowDoubleClick}
                    onRowContextMenu={handleRowContextMenu}
                    activeMenuRowId={contextMenu?.triggerRowId ?? null}
                    onOpenRowMenuAt={openRowContextMenuAt}
                    onOpenItem={onOpenItem}
                    onDuplicateSelected={handleDuplicateSelected}
                    onDeleteSelected={handleDeleteSelected}
                    onClearSelection={handleClearSelection}
                    onLoadSample={handleLoadSample}
                    onResetFilters={handleResetFilters}
                  />
                </TabPanel>

                <TabPanel
                  value="assets"
                  id="workspace-assets-manager"
                  className="flex-1 flex flex-col min-h-[320px]"
                >
                  <React.Suspense fallback={null}>
                    <WorkspaceAssetsView
                      items={items}
                      workspaceAssets={workspaceAssets}
                      searchQuery={searchQuery}
                      onUpdateWorkspaceAssets={onUpdateWorkspaceAssets}
                      onUpdateItems={onUpdateItems}
                      onOpenItem={onOpenItem}
                      onRequestConfirm={onRequestConfirm}
                      onNotice={showNotice}
                      onResetSearch={() => setSearchQuery('')}
                    />
                  </React.Suspense>
                </TabPanel>
              </Tabs>
            </section>
          </div>
          </div>

          {/* Dedicated Symbol-Only Edge Button to Open Preview Panel */}
          {homeTab === 'documents' && !previewOpen && (
            <button
              id="btn-toggle-workspace-preview"
              type="button"
              onClick={() => setPreviewOpen(true)}
              aria-label="Open preview panel"
              title="Open preview panel"
              className="hidden lg:inline-flex items-center justify-center absolute right-0 top-1/2 -translate-y-1/2 z-20 w-[30px] h-[36px] rounded-l-md bg-light-surface dark:bg-dark-surface border border-r-0 border-border-subtle dark:border-dark-surface-muted text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint shadow-action transition-colors duration-state-change focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]"
            >
              <ChevronLeftIcon className="w-3.5 h-3.5" />
            </button>
          )}
        </main>

        {/* Right Live Preview & Multi-Selection Inspector */}
        <WorkspacePreviewRail
          isOpen={homeTab === 'documents' && previewOpen}
          onClosePanel={() => setPreviewOpen(false)}
          selectedItems={selectedItems}
          summaryById={summaryById}
          workspaceAssets={workspaceAssets}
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


      <WorkspaceContextMenu
        contextMenu={contextMenu}
        contextMenuRef={contextMenuRef}
        items={items}
        onClose={() => setContextMenu(null)}
        onOpenItem={onOpenItem}
        onDuplicateItems={handleDuplicateItems}
        onExportItemsJson={handleExportItemsJson}
        onDeleteItems={handleDeleteItems}
      />
      {/* Window-wide Drag & Drop Import Overlay */}
      {isDragOver && (
        <div
          aria-live="polite"
          className="fixed inset-0 z-50 bg-light-primary/15 dark:bg-dark-primary/15 backdrop-blur-[2px] flex items-center justify-center p-space-6 pointer-events-none"
        >
          <div className="bg-light-surface dark:bg-dark-surface border-2 border-dashed border-light-primary dark:border-dark-primary rounded-lg px-space-8 py-space-8 shadow-dialog text-center flex flex-col items-center gap-space-2 max-w-md">
            <UploadIcon className="w-8 h-8 text-light-primary dark:text-dark-primary" />
            <p className="font-headline text-headline-md text-light-deep dark:text-dark-deep">
              Drop folios or figures to import
            </p>
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
              Supports .pageworks.json, .md, .html, .htm, and .txt folios and .png, .jpg, and .svg figures — processed locally in your browser.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
