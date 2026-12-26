import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { getRenderableFigureSrc } from '../utils/diagramSvg';
import {
  applyAssetSelection,
  ASSET_DRAG_MIME,
  AssetFilterTab,
  AssetViewMode,
  countAssetIssues,
  filterAssetEntries,
  nextAssetFocusIndex,
} from '../utils/assetView';
import {
  AnchorRectLike,
  computeAnchoredPopoverPosition,
} from '../utils/popoverPosition';
import {
  clearSelection,
  ExplorerSelectionState,
  reconcileSelection,
  selectAllVisible,
} from '../utils/workspaceSelection';
import {
  buildInsertAssetMarkdown,
  dataUriToBlob,
  DocumentAssetEntry,
  formatAssetBytes,
  getAssetStemAndExt,
} from '../utils/figureAssets';
import { WorkspaceAssetIndex } from '../utils/workspaceAssets';
import { downloadBlobFile } from '../utils/exportFiles';
import { getLocalStorageBudget } from '../utils/storage';
import {
  DualControlModes,
  resolveDualControlModes,
} from '../utils/responsiveControl';
import { AssetInspectDialog } from './AssetInspectDialog';
import { CompactSelectMenu, CompactSelectOption } from './CompactSelectMenu';
import { FormInput } from './FormInput';
import {
  AdjustmentsHorizontalIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
  CloseIcon,
  DuplicateIcon,
  EllipsisVerticalIcon,
  EyeIcon,
  ListBulletIcon,
  PencilIcon,
  PhotoIcon,
  PlusIcon,
  SearchIcon,
  Squares2X2Icon,
  TrashIcon,
  UploadIcon,
  WarningIcon,
} from './Icons';

// Full uploaded-files manager rendered inside the Left Rail's `Assets` tab:
// upload/drag-drop, white-backed thumbnails, E05 Press/SVG badges, where-used
// jump links, single/2-up cursor insertion, drag-to-editor, inspect preview
// dialog, search & status filters, inline rename, replace in place, SVG
// sanitize & diagram preset, download, delete, unused cleanup, and storage meter.

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

interface AssetActionResultLike {
  ok: boolean;
  pendingConfirm?: boolean;
  message?: string;
  error?: string;
  nextId?: string;
}

interface DocumentAssetsPanelProps {
  assetIndex: WorkspaceAssetIndex;
  currentDocId?: string;
  isProseSection: boolean;
  viewMode: AssetViewMode;
  onChangeViewMode: (mode: AssetViewMode) => void;
  onUploadFiles: (files: FileList | File[]) => Promise<AssetActionResultLike>;
  onInsertAssets: (entries: DocumentAssetEntry[]) => void;
  onJumpToUsage: (sectionId: string, lineIdx: number) => void;
  onOpenDocument?: (docId: string) => void;
  onRenameAsset: (
    oldId: string,
    newName: string,
    onConfirmed?: (res: AssetActionResultLike) => void
  ) => AssetActionResultLike;
  onReplaceAsset: (
    assetId: string,
    file: File,
    onConfirmed?: (res: AssetActionResultLike) => void
  ) => Promise<AssetActionResultLike>;
  onSvgAction: (
    assetId: string,
    mode: 'sanitize' | 'preset',
    onConfirmed?: (res: AssetActionResultLike) => void
  ) => AssetActionResultLike;
  onRequestDeleteAsset: (entry: DocumentAssetEntry, onDone?: (message: string) => void) => void;
  onRequestDeleteAssets: (entries: DocumentAssetEntry[], onDone?: (message: string) => void) => void;
  onRequestCleanUnused: (onDone?: (message: string) => void) => void;
}

export function DocumentAssetsPanel({
  assetIndex,
  currentDocId,
  isProseSection,
  viewMode,
  onChangeViewMode,
  onUploadFiles,
  onInsertAssets,
  onJumpToUsage,
  onOpenDocument,
  onRenameAsset,
  onReplaceAsset,
  onSvgAction,
  onRequestDeleteAsset,
  onRequestDeleteAssets,
  onRequestCleanUnused,
}: DocumentAssetsPanelProps) {
  const [selection, setSelection] = useState<ExplorerSelectionState>(() => clearSelection());
  const [filterTab, setFilterTab] = useState<AssetFilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const [inspectingId, setInspectingId] = useState<string | null>(null);
  const [dialogNotice, setDialogNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [assetMenu, setAssetMenu] = useState<{
    id: string;
    anchorRect: AnchorRectLike;
    align: 'start' | 'end';
    left: number;
    top: number;
    maxHeight: number;
  } | null>(null);

  const [toolbarModes, setToolbarModes] = useState<DualControlModes>({
    primary: 'inline',
    secondary: 'inline',
  });

  const uploadInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const assetMenuRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  /** Figure whose actions button gets focus once the inline rename field is gone. */
  const renameReturnIdRef = useRef<string | null>(null);
  const utilityBarRef = useRef<HTMLDivElement>(null);
  const filterExpandedProbeRef = useRef<HTMLSpanElement>(null);
  const filterDropdownProbeRef = useRef<HTMLSpanElement>(null);
  const viewExpandedProbeRef = useRef<HTMLSpanElement>(null);

  const issueCount = useMemo(
    () => countAssetIssues(assetIndex.entries),
    [assetIndex.entries]
  );

  const hasFilterControl = assetIndex.totalCount > 0;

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
  }, [hasFilterControl, filterTab, assetIndex.totalCount, assetIndex.unusedCount, issueCount]);

  const filterDropdownOptions = useMemo<CompactSelectOption[]>(
    () => [
      {
        value: 'all',
        label: 'All figures',
        triggerLabel: 'All',
        badgeCount: assetIndex.totalCount,
      },
      {
        value: 'unused',
        label: 'Unused',
        triggerLabel: `Unused (${assetIndex.unusedCount})`,
        badgeCount: assetIndex.unusedCount,
        disabled: assetIndex.unusedCount === 0,
      },
      {
        value: 'issues',
        label: 'Issues',
        triggerLabel: `Issues (${issueCount})`,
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
    [assetIndex.totalCount, assetIndex.unusedCount, issueCount]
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

  const activeFilterTriggerText =
    filterTab === 'unused'
      ? `Unused (${assetIndex.unusedCount})`
      : filterTab === 'issues'
        ? `Issues (${issueCount})`
        : 'All';

  // Auto-reset active status filter tab if its bucket becomes empty
  useEffect(() => {
    if (filterTab === 'unused' && assetIndex.unusedCount === 0) {
      setFilterTab('all');
    } else if (filterTab === 'issues' && issueCount === 0) {
      setFilterTab('all');
    }
  }, [filterTab, assetIndex.unusedCount, issueCount]);

  // Auto-dismiss transient success notices after 6s (errors stay until dismissed)
  useEffect(() => {
    if (!notice || notice.kind !== 'ok') return;
    const timer = window.setTimeout(() => setNotice(null), 6000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // Clear inspect-dialog notice whenever the modal closes or switches asset
  useEffect(() => {
    setDialogNotice(null);
  }, [inspectingId]);

  const filteredEntries = useMemo(
    () => filterAssetEntries(assetIndex.entries, searchQuery, filterTab),
    [assetIndex.entries, searchQuery, filterTab]
  );

  const visibleIds = useMemo(
    () => filteredEntries.map((e) => e.id),
    [filteredEntries]
  );

  // Keep selection pruned when assets are filtered, renamed, or deleted
  useEffect(() => {
    setSelection((prev) => reconcileSelection(prev, visibleIds));
  }, [visibleIds]);

  const focusActionsButton = (id: string) =>
    listRef.current
      ?.querySelector<HTMLButtonElement>(
        `li[data-asset-id="${CSS.escape(id)}"] button[aria-haspopup="menu"]`
      )
      ?.focus();

  /** Closes the menu after its focus moved back to the figure, so a dialog opened next can return there. */
  const closeAssetMenu = () => {
    if (assetMenu) focusActionsButton(assetMenu.id);
    setAssetMenu(null);
  };

  /** A confirmed change can give the figure a new name, which replaces its row and drops the focus. */
  const recoverLostFocus = (id: string) =>
    requestAnimationFrame(() => {
      const active = document.activeElement;
      // A dialog that has just closed can still hold the focus for one frame.
      if (!active || active === document.body || active.closest('dialog:not([open])')) {
        focusActionsButton(id);
      }
    });

  useEffect(() => {
    if (!assetMenu) return;
    const handleClick = (e: MouseEvent) => {
      if (assetMenuRef.current && !assetMenuRef.current.contains(e.target as Node)) {
        setAssetMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAssetMenu();
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [assetMenu]);

  useLayoutEffect(() => {
    if (!assetMenu || !assetMenuRef.current) return;
    const rect = assetMenuRef.current.getBoundingClientRect();
    const pos = computeAnchoredPopoverPosition({
      anchorRect: assetMenu.anchorRect,
      popoverWidth: Math.ceil(rect.width) || 208,
      popoverHeight: Math.ceil(rect.height) || 280,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      align: assetMenu.align,
      gap: 4,
      margin: 8,
    });
    if (
      pos.left !== assetMenu.left ||
      pos.top !== assetMenu.top ||
      pos.maxHeight !== assetMenu.maxHeight
    ) {
      setAssetMenu((prev) =>
        prev && prev.id === assetMenu.id
          ? { ...prev, left: pos.left, top: pos.top, maxHeight: pos.maxHeight }
          : prev
      );
    }
  }, [assetMenu]);

  useEffect(() => {
    if (renamingId) {
      requestAnimationFrame(() => {
        renameInputRef.current?.focus();
        renameInputRef.current?.select();
      });
    }
  }, [renamingId]);

  // Runs before a confirmation dialog opens, which then returns focus to the same button.
  useLayoutEffect(() => {
    if (renamingId || !renameReturnIdRef.current) return;
    focusActionsButton(renameReturnIdRef.current);
    renameReturnIdRef.current = null;
  }, [renamingId]);

  const selectedEntries = useMemo(
    () => filteredEntries.filter((e) => selection.selectedIds.has(e.id)),
    [selection.selectedIds, filteredEntries]
  );

  const activeMenuEntry = assetMenu
    ? assetIndex.entries.find((e) => e.id === assetMenu.id) || null
    : null;

  const activeInspectEntry = inspectingId
    ? assetIndex.entries.find((e) => e.id === inspectingId) || null
    : null;

  const storageBudget = useMemo(
    () => getLocalStorageBudget(),
    [assetIndex.totalStoredChars, assetIndex.totalCount]
  );

  const handleSelectItem = (
    id: string,
    modifiers: { ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean }
  ) => {
    setSelection((prev) => applyAssetSelection(prev, id, visibleIds, modifiers));
  };

  const openMenuForAnchor = (
    id: string,
    anchorRect: AnchorRectLike,
    align: 'start' | 'end'
  ) => {
    const pos = computeAnchoredPopoverPosition({
      anchorRect,
      popoverWidth: 208,
      popoverHeight: 300,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      align,
      gap: 4,
      margin: 8,
    });
    setAssetMenu({
      id,
      anchorRect,
      align,
      left: pos.left,
      top: pos.top,
      maxHeight: pos.maxHeight,
    });
  };

  const handleUpload = async (files: FileList | File[]) => {
    setNotice(null);
    const res = await onUploadFiles(files);
    if (res.ok && res.message) {
      setNotice({ kind: 'ok', text: res.message });
    } else if (!res.ok && res.error) {
      setNotice({ kind: 'err', text: res.error });
    }
  };

  const startRename = (entry: DocumentAssetEntry) => {
    closeAssetMenu();
    setRenameError(null);
    const { stem } = getAssetStemAndExt(entry.id, entry.dataUri);
    setRenamingId(entry.id);
    setRenameDraft(stem);
  };

  const finishRename = (returnFocusId: string) => {
    renameReturnIdRef.current = returnFocusId;
    setRenamingId(null);
    setRenameError(null);
  };

  const commitRename = () => {
    if (!renamingId) return;
    const prevId = renamingId;
    const applyOutcome = (res: AssetActionResultLike, confirmed = false) => {
      if (!res.ok) {
        setRenameError(res.error || 'Could not rename figure.');
        return;
      }
      if (inspectingId === prevId && res.nextId) {
        setInspectingId(res.nextId);
      }
      const nextId = res.nextId || prevId;
      if (confirmed) recoverLostFocus(nextId);
      else finishRename(nextId);
      if (res.message) setNotice({ kind: 'ok', text: res.message });
    };
    const res = onRenameAsset(prevId, renameDraft, (r) => applyOutcome(r, true));
    if (res.pendingConfirm) {
      finishRename(prevId);
      return;
    }
    applyOutcome(res);
  };

  const reportNotice = (
    next: { kind: 'ok' | 'err'; text: string },
    fromDialog = false
  ) => {
    setNotice(next);
    if (fromDialog) setDialogNotice(next);
  };

  const handleCopyMarkdown = async (entry: DocumentAssetEntry, fromDialog = false) => {
    closeAssetMenu();
    const md = buildInsertAssetMarkdown([entry]);
    try {
      await navigator.clipboard.writeText(md);
      reportNotice({ kind: 'ok', text: `Copied Markdown snippet for "${entry.id}".` }, fromDialog);
    } catch {
      reportNotice(
        { kind: 'err', text: 'Clipboard copy is unavailable in this browser context.' },
        fromDialog
      );
    }
  };

  const handleDownloadAsset = (entry: DocumentAssetEntry, fromDialog = false) => {
    closeAssetMenu();
    const blob = dataUriToBlob(entry.dataUri);
    if (!blob) {
      reportNotice({ kind: 'err', text: `Could not decode "${entry.id}" for download.` }, fromDialog);
      return;
    }
    downloadBlobFile(blob, entry.id);
    reportNotice({ kind: 'ok', text: `Downloaded "${entry.id}".` }, fromDialog);
  };

  const handleTriggerReplace = (assetId: string) => {
    closeAssetMenu();
    setReplaceTargetId(assetId);
    replaceInputRef.current?.click();
  };

  const handleReplaceFileSelected = async (file: File) => {
    const targetId = replaceTargetId;
    setReplaceTargetId(null);
    if (!targetId) return;
    setNotice(null);
    const inDialog = inspectingId === targetId;
    const applyOutcome = (res: AssetActionResultLike) => {
      if (res.ok) {
        if (inDialog && res.nextId) {
          setInspectingId(res.nextId);
        } else if (res.nextId) {
          recoverLostFocus(res.nextId);
        }
        if (res.message) reportNotice({ kind: 'ok', text: res.message }, inDialog);
      } else if (res.error) {
        reportNotice({ kind: 'err', text: res.error }, inDialog);
      }
    };
    const res = await onReplaceAsset(targetId, file, applyOutcome);
    if (!res.pendingConfirm) {
      applyOutcome(res);
    }
  };

  const handleSvgPresetOrSanitize = (
    assetId: string,
    mode: 'sanitize' | 'preset',
    fromDialog = false
  ) => {
    closeAssetMenu();
    const applyOutcome = (res: AssetActionResultLike) => {
      if (res.ok && res.message) {
        reportNotice({ kind: 'ok', text: res.message }, fromDialog);
      } else if (!res.ok && res.error) {
        reportNotice({ kind: 'err', text: res.error }, fromDialog);
      }
    };
    const res = onSvgAction(assetId, mode, applyOutcome);
    if (!res.pendingConfirm) {
      applyOutcome(res);
    }
  };

  const handleAssetButtonKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    entry: DocumentAssetEntry,
    index: number,
    isSelected: boolean
  ) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp' || e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      const nextIdx = nextAssetFocusIndex(index, e.key, filteredEntries.length);
      if (nextIdx >= 0) {
        const buttons = listRef.current?.querySelectorAll<HTMLButtonElement>(
          'button[data-asset-focus-btn="true"]'
        );
        buttons?.[nextIdx]?.focus();
        if (e.shiftKey && filteredEntries[nextIdx]) {
          handleSelectItem(filteredEntries[nextIdx].id, { shiftKey: true });
        }
      }
      return;
    }
    if (e.key === 'Enter' && isProseSection) {
      e.preventDefault();
      if (selectedEntries.length > 0 && selectedEntries.length <= 2 && isSelected) {
        onInsertAssets(selectedEntries);
      } else {
        onInsertAssets([entry]);
      }
    } else if (e.key === ' ') {
      e.preventDefault();
      handleSelectItem(entry.id, { ctrlKey: true });
    }
  };

  const handleAssetDragStart = (
    e: React.DragEvent<HTMLLIElement>,
    entry: DocumentAssetEntry
  ) => {
    if (!e.dataTransfer) return;
    const isSelected = selection.selectedIds.has(entry.id);
    const dragIds =
      isSelected && selectedEntries.length > 1 && selectedEntries.length <= 2
        ? selectedEntries.map((item) => item.id)
        : [entry.id];
    e.dataTransfer.setData(ASSET_DRAG_MIME, JSON.stringify(dragIds));
    e.dataTransfer.setData('text/plain', buildInsertAssetMarkdown(
      dragIds
        .map((id) => assetIndex.entries.find((item) => item.id === id))
        .filter((item): item is NonNullable<typeof item> => Boolean(item))
    ));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const storageBarColor =
    storageBudget.percentUsed >= 90
      ? 'bg-status-danger dark:bg-dark-danger'
      : storageBudget.percentUsed >= 75
        ? 'bg-status-warning'
        : 'bg-light-primary dark:bg-dark-primary';

  const showSearchInput = assetIndex.totalCount > 3;
  const hasActiveFilter = filterTab !== 'all' || searchQuery.trim().length > 0;

  return (
    <div
      id="pw-assets-panel"
      onDragOver={(e) => {
        if (
          e.dataTransfer?.types?.includes('Files') &&
          !e.dataTransfer?.types?.includes(ASSET_DRAG_MIME)
        ) {
          e.preventDefault();
          e.dataTransfer.dropEffect = 'copy';
          if (!isDragging) setIsDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        setIsDragging(false);
      }}
      onDrop={(e) => {
        if (
          e.dataTransfer?.files &&
          e.dataTransfer.files.length > 0 &&
          !e.dataTransfer?.types?.includes(ASSET_DRAG_MIME)
        ) {
          e.preventDefault();
          setIsDragging(false);
          void handleUpload(e.dataTransfer.files);
        }
      }}
      className={`flex-1 min-h-0 flex flex-col transition-colors duration-state-change ${
        isDragging ? 'bg-light-surface-tint/40 dark:bg-dark-surface-tint/40' : ''
      }`}
    >
      <input
        ref={uploadInputRef}
        id="input-assets-upload"
        type="file"
        accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleUpload(e.target.files);
          }
          e.target.value = '';
        }}
      />
      <input
        ref={replaceInputRef}
        id="input-assets-replace"
        type="file"
        accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleReplaceFileSelected(file);
          e.target.value = '';
        }}
      />

      {/* Compact Utility Bar: All / Unused / Issues Filter + View Mode Toggle */}
      <div
        ref={utilityBarRef}
        className="@container relative shrink-0 px-space-4 py-space-2 flex items-center justify-between gap-1.5"
      >
        {hasFilterControl &&
          (toolbarModes.primary === 'dropdown' ? (
            <div data-responsive-mode="dropdown" className="inline-flex min-w-0">
              <CompactSelectMenu
                triggerId="btn-assets-filter-menu"
                ariaLabel="Filter figures by status"
                value={filterTab}
                onChange={(val) => setFilterTab(val as AssetFilterTab)}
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
              className="inline-flex items-center gap-0.5 p-0.5 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted min-w-0"
            >
              <button
                id="btn-assets-filter-all"
                type="button"
                aria-pressed={filterTab === 'all'}
                title={`All figures (${assetIndex.totalCount})`}
                onClick={() => setFilterTab('all')}
                className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-1.5 rounded-sm text-[11px] font-semibold tabular-nums whitespace-nowrap transition-colors duration-state-change ${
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
                disabled={assetIndex.unusedCount === 0}
                aria-pressed={filterTab === 'unused'}
                aria-label={`Unused (${assetIndex.unusedCount})`}
                title={`Unused (${assetIndex.unusedCount})`}
                onClick={() => setFilterTab('unused')}
                className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-1.5 rounded-sm text-[11px] font-semibold tabular-nums whitespace-nowrap transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed ${
                  filterTab === 'unused'
                    ? 'bg-light-tint-strong dark:bg-dark-tint-strong text-light-on-tint-strong dark:text-dark-on-tint-strong'
                    : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                Unused
                {assetIndex.unusedCount > 0 && (
                  <span className="hidden @[264px]:inline ml-1 opacity-75">
                    {assetIndex.unusedCount}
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
                onClick={() => setFilterTab('issues')}
                className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-1.5 rounded-sm text-[11px] font-semibold tabular-nums whitespace-nowrap transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed ${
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
              triggerClassName="md:min-h-[30px] px-1.5"
            />
          </div>
        ) : (
          <div
            role="group"
            aria-label="Figure view mode"
            data-responsive-mode="inline"
            className="inline-flex items-center gap-0.5 p-0.5 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted shrink-0 ml-auto"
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
              className="pointer-events-none invisible absolute left-0 top-0 -z-10 inline-flex items-center gap-0.5 p-0.5 whitespace-nowrap"
            >
              <span className="px-1.5 text-[11px] font-semibold tabular-nums">All</span>
              <span className="px-1.5 text-[11px] font-semibold tabular-nums">
                Unused
                {assetIndex.unusedCount > 0 && (
                  <span className="hidden @[264px]:inline ml-1">{assetIndex.unusedCount}</span>
                )}
              </span>
              <span className="px-1.5 text-[11px] font-semibold tabular-nums">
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
              <span>{activeFilterTriggerText}</span>
              <span className="w-3.5 inline-block" />
            </span>
          </>
        )}
        <span
          ref={viewExpandedProbeRef}
          aria-hidden="true"
          className="pointer-events-none invisible absolute left-0 top-0 -z-10 inline-flex items-center gap-0.5 p-0.5 whitespace-nowrap"
        >
          <span className="min-w-space-11 md:min-w-[30px] inline-flex" />
          <span className="min-w-space-11 md:min-w-[30px] inline-flex" />
        </span>
      </div>

      {/* Progressive Search Strip (shown when > 3 assets exist) */}
      {showSearchInput && (
        <div className="shrink-0 px-space-4 pb-space-2">
          <div className="relative flex items-center">
            <SearchIcon className="w-3.5 h-3.5 text-text-muted dark:text-dark-on-surface-muted absolute left-2.5 pointer-events-none" />
            <FormInput
              id="input-assets-search"
              type="search"
              surface="muted"
              density="none"
              aria-label="Search uploaded figures"
              placeholder="Search figures…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`min-h-space-11 md:min-h-[34px] pl-8 ${
                searchQuery ? 'pr-7' : 'pr-space-2'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear figure search"
                onClick={() => setSearchQuery('')}
                className={`${FOCUS_RING} absolute right-1 min-h-[24px] min-w-[24px] inline-flex items-center justify-center rounded-sm text-text-muted hover:text-light-on-surface dark:hover:text-dark-on-surface`}
              >
                <CloseIcon className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Scrollable Asset List / Grid Container */}
      <div
        style={{ scrollbarGutter: 'auto' }}
        onClick={(e) => {
          if (e.target === e.currentTarget && selection.selectedIds.size > 0) {
            setSelection(clearSelection());
          }
        }}
        onKeyDown={(e) => {
          const tag = (e.target as HTMLElement | null)?.tagName;
          if (tag === 'INPUT' || tag === 'TEXTAREA') return;
          if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
            e.preventDefault();
            setSelection(selectAllVisible(visibleIds));
          } else if (
            (e.key === 'Delete' || e.key === 'Backspace') &&
            selectedEntries.length > 0 &&
            !renamingId
          ) {
            e.preventDefault();
            onRequestDeleteAssets(selectedEntries, (msg) =>
              setNotice({ kind: 'ok', text: msg })
            );
          } else if (e.key === 'Escape' && !renamingId && !assetMenu && selection.selectedIds.size > 0) {
            setSelection(clearSelection());
          }
        }}
        className="@container flex-1 min-h-0 overflow-y-auto px-space-4 pt-space-1 pb-space-4 flex flex-col gap-space-2"
      >
        {notice && (
          <div
            role={notice.kind === 'err' ? 'alert' : 'status'}
            className={`px-space-3 py-space-2 rounded-sm border text-label-sm flex items-start justify-between gap-space-2 ${
              notice.kind === 'err'
                ? 'bg-light-danger-bg dark:bg-dark-danger-bg border-status-danger/25 text-light-on-danger-bg dark:text-dark-on-danger-bg'
                : 'bg-light-surface-tint dark:bg-dark-surface-tint border-light-primary/20 dark:border-dark-primary/25 text-light-on-surface dark:text-dark-on-surface'
            }`}
          >
            <span className="leading-snug break-words">{notice.text}</span>
            <button
              type="button"
              aria-label="Dismiss message"
              onClick={() => setNotice(null)}
              className={`${FOCUS_RING} inline-flex items-center justify-center min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] -mr-1 -mt-0.5 rounded-sm shrink-0 hover:bg-black/5 dark:hover:bg-white/10`}
            >
              <CloseIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {selectedEntries.length > 0 && (
          <div className="px-space-2 py-space-2 rounded-sm bg-light-tint-strong dark:bg-dark-tint-strong border border-light-primary/35 dark:border-dark-primary/35 flex flex-wrap items-center justify-between gap-1.5">
            {selectedEntries.length <= 2 ? (
              <button
                id="btn-assets-insert-selected"
                type="button"
                disabled={!isProseSection}
                title={
                  isProseSection
                    ? `Insert ${selectedEntries.length === 2 ? '2 side-by-side figures' : 'selected figure'} at cursor`
                    : 'Switch to a chapter or appendix to insert'
                }
                onClick={() => {
                  onInsertAssets(selectedEntries);
                  setSelection(clearSelection());
                }}
                className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-label-sm hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap`}
              >
                {selectedEntries.length === 2 ? 'Insert side-by-side (2)' : 'Insert figure'}
              </button>
            ) : (
              <span className="text-[11px] text-text-muted dark:text-dark-on-surface-muted px-space-1">
                Select 1–2 figures to insert
              </span>
            )}
            <div className="flex items-center gap-1 ml-auto">
              <button
                id="btn-assets-delete-selected"
                type="button"
                onClick={() =>
                  onRequestDeleteAssets(selectedEntries, (msg) =>
                    setNotice({ kind: 'ok', text: msg })
                  )
                }
                className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm text-status-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg whitespace-nowrap`}
              >
                {selectedEntries.length > 1
                  ? `Delete ${selectedEntries.length} figures`
                  : 'Delete figure'}
              </button>
              <button
                type="button"
                onClick={() => setSelection(clearSelection())}
                className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface`}
              >
                Clear
              </button>
            </div>
          </div>
        )}

        {assetIndex.entries.length === 0 ? (
          <div className="flex-1 min-h-[180px] flex flex-col items-center justify-center text-center px-space-3 py-space-6 gap-space-2 border border-dashed border-border-structural rounded-md">
            <PhotoIcon className="w-6 h-6 text-text-muted dark:text-dark-on-surface-muted" />
            <p className="text-label-lg text-light-deep dark:text-dark-deep">
              No figures yet
            </p>
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted leading-snug">
              Drop PNG, JPEG, or SVG figures here, or upload below to reuse them across folios.
            </p>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="py-space-6 px-space-3 text-center flex flex-col items-center gap-space-2 rounded-sm border border-dashed border-border-structural">
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
              No matching figures.
            </p>
            {hasActiveFilter && (
              <button
                id="btn-assets-reset-filters"
                type="button"
                onClick={() => {
                  setFilterTab('all');
                  setSearchQuery('');
                }}
                className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-3 rounded-sm text-label-sm text-light-on-tint-strong dark:text-dark-on-tint-strong bg-light-tint-strong dark:bg-dark-tint-strong hover:underline`}
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <ul
            ref={listRef}
            role="list"
            aria-label="Uploaded figures"
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 @[240px]:grid-cols-2 gap-space-2'
                : 'flex flex-col gap-1.5'
            }
          >
            {filteredEntries.map((entry, idx) => {
              const thumbSrc =
                entry.format === 'svg' ? getRenderableFigureSrc(entry.dataUri) : entry.dataUri;
              const isSelected = selection.selectedIds.has(entry.id);
              const isRenaming = renamingId === entry.id;
              const isMenuOpen = assetMenu?.id === entry.id;
              const { ext } = getAssetStemAndExt(entry.id, entry.dataUri);
              const formatLabel =
                entry.format === 'jpeg' ? 'JPG' : entry.format.toUpperCase();

              const hasSecondaryBadges =
                entry.isRaster ||
                entry.svgNeedsSanitize ||
                entry.usages.length === 0 ||
                entry.usages.length > 0;

              const renderInlineRename = () => (
                <div
                  className="flex flex-col gap-1.5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center gap-1">
                    <input
                      ref={renameInputRef}
                      type="text"
                      aria-label="New figure name"
                      value={renameDraft}
                      onChange={(e) => {
                        setRenameDraft(e.target.value);
                        setRenameError(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          commitRename();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          finishRename(entry.id);
                        }
                      }}
                      className={`${FOCUS_RING} min-w-0 flex-1 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-surface dark:bg-dark-surface border border-light-primary dark:border-dark-primary font-code text-code-md text-light-on-surface dark:text-dark-on-surface`}
                    />
                    <span className="font-code text-[11px] text-text-muted dark:text-dark-on-surface-muted shrink-0">
                      {ext}
                    </span>
                  </div>
                  {renameError && (
                    <p role="alert" className="text-[11px] text-status-danger dark:text-dark-danger leading-tight">
                      {renameError}
                    </p>
                  )}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={commitRename}
                      className={`${FOCUS_RING} inline-flex items-center px-space-2 min-h-space-11 md:min-h-[30px] rounded-sm bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-label-sm`}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => finishRename(entry.id)}
                      className={`${FOCUS_RING} px-space-2 min-h-space-11 md:min-h-[30px] rounded-sm text-label-sm text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface`}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              );

              const otherDocCount = entry.docUsages.filter(
                (d) => !currentDocId || d.docId !== currentDocId
              ).length;

              const renderStatusAndUsages = (compactGrid = false) => (
                <div className="flex flex-wrap items-center gap-1">
                  {entry.isRaster && (
                    <span
                      title="Raster PNG/JPEG blocks press PDF export (E05 §5.6.2)"
                      className="px-1.5 py-0.5 rounded-sm bg-light-warning-bg dark:bg-dark-warning-bg text-[11px] leading-tight whitespace-nowrap text-light-on-warning-bg dark:text-dark-on-warning-bg"
                    >
                      Digital only
                    </span>
                  )}
                  {entry.svgNeedsSanitize && (
                    <span
                      title={entry.svgIssueSummary || 'SVG requires sanitization (E05 §5.6.4)'}
                      className="px-1.5 py-0.5 rounded-sm bg-light-danger-bg dark:bg-dark-danger-bg text-[11px] leading-tight whitespace-nowrap text-light-on-danger-bg dark:text-dark-on-danger-bg"
                    >
                      Needs sanitize
                    </span>
                  )}
                  {entry.totalWorkspaceUsages === 0 ? (
                    <span className="px-1.5 py-0.5 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted text-[11px] leading-tight text-text-muted dark:text-dark-on-surface-muted">
                      Unused
                    </span>
                  ) : (
                    <>
                      {entry.usages.length > 0 &&
                        (compactGrid ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onJumpToUsage(entry.usages[0].sectionId, entry.usages[0].lineIdx);
                            }}
                            title={`Jump to ${entry.usages[0].sectionLabel} (line ${entry.usages[0].lineIdx + 1})`}
                            className={`${FOCUS_RING} inline-flex items-center min-h-[28px] md:min-h-[24px] px-1.5 rounded-sm bg-light-surface-tint dark:bg-dark-surface-tint text-[11px] text-light-primary dark:text-dark-primary hover:underline tabular-nums`}
                          >
                            {entry.usages[0].sectionLabel}
                            {entry.totalUsages > 1 ? ` · ${entry.totalUsages}×` : ''}
                          </button>
                        ) : (
                          entry.usages.map((u) => (
                            <button
                              key={u.sectionId}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onJumpToUsage(u.sectionId, u.lineIdx);
                              }}
                              title={`Jump to ${u.sectionLabel} (line ${u.lineIdx + 1})`}
                              className={`${FOCUS_RING} inline-flex items-center min-h-[28px] md:min-h-[24px] px-1.5 rounded-sm bg-light-surface-tint dark:bg-dark-surface-tint text-[11px] text-light-primary dark:text-dark-primary hover:underline tabular-nums`}
                            >
                              {u.sectionLabel}
                              {u.count > 1 ? ` ×${u.count}` : ''}
                            </button>
                          ))
                        ))}
                      {otherDocCount > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setInspectingId(entry.id);
                          }}
                          title={`Used in ${otherDocCount} other workspace ${otherDocCount === 1 ? 'folio' : 'folios'} — click to inspect`}
                          className={`${FOCUS_RING} inline-flex items-center min-h-[28px] md:min-h-[24px] px-1.5 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted text-[11px] leading-tight text-text-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary tabular-nums`}
                        >
                          {entry.usages.length > 0
                            ? `+${otherDocCount} ${otherDocCount === 1 ? 'folio' : 'folios'}`
                            : `In ${otherDocCount} ${otherDocCount === 1 ? 'folio' : 'folios'}`}
                        </button>
                      )}
                    </>
                  )}
                </div>
              );

              const handleCardContextMenu = (e: React.MouseEvent<HTMLLIElement>) => {
                if (isRenaming) return;
                e.preventDefault();
                e.stopPropagation();
                if (!isSelected) {
                  handleSelectItem(entry.id, {});
                }
                openMenuForAnchor(
                  entry.id,
                  {
                    left: e.clientX,
                    top: e.clientY,
                    right: e.clientX,
                    bottom: e.clientY,
                    width: 0,
                    height: 0,
                  },
                  'start'
                );
              };

              if (viewMode === 'grid') {
                return (
                  <li
                    key={entry.id}
                    data-asset-id={entry.id}
                    draggable={!isRenaming}
                    onDragStart={(e) => handleAssetDragStart(e, entry)}
                    onContextMenu={handleCardContextMenu}
                    className={`group relative p-space-2 rounded-sm border transition-colors duration-state-change flex flex-col gap-1.5 select-none ${
                      isSelected
                        ? 'bg-light-tint-strong dark:bg-dark-tint-strong border-light-primary/45 dark:border-dark-primary/45'
                        : 'bg-light-control/45 dark:bg-dark-canvas/70 border-transparent hover:bg-light-control dark:hover:bg-dark-control'
                    }`}
                  >
                    <div className="relative aspect-[16/10] @[240px]:aspect-[4/3] w-full rounded-sm bg-light-surface border border-border-structural overflow-hidden">
                      <button
                        type="button"
                        aria-label={`Select ${entry.id}`}
                        title={`Select ${entry.id} (double-click to inspect)`}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSelectItem(entry.id, {
                            ctrlKey: e.ctrlKey,
                            metaKey: e.metaKey,
                            shiftKey: e.shiftKey,
                          });
                        }}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          setInspectingId(entry.id);
                        }}
                        className={`${FOCUS_RING} w-full h-full flex items-center justify-center p-1.5 hover:bg-light-surface-tint/20 transition-colors duration-state-change`}
                      >
                        {thumbSrc ? (
                          <img
                            src={thumbSrc}
                            alt=""
                            className="max-w-full max-h-full object-contain"
                          />
                        ) : (
                          <WarningIcon className="w-5 h-5 text-status-warning" />
                        )}
                      </button>

                      {!isRenaming && (
                        <div
                          className={`absolute top-1 right-1 flex items-center gap-0.5 transition-opacity duration-state-change ${
                            isMenuOpen
                              ? 'opacity-100'
                              : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
                          }`}
                        >
                          <button
                            type="button"
                            disabled={!isProseSection}
                            aria-label={`Insert ${entry.id} at cursor`}
                            title={
                              isProseSection
                                ? `Insert ${entry.id} at cursor`
                                : 'Switch to a chapter or appendix to insert'
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              onInsertAssets([entry]);
                            }}
                            className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm bg-light-surface/95 dark:bg-dark-surface/95 text-light-primary dark:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-40 disabled:cursor-not-allowed shadow-card`}
                          >
                            <PlusIcon className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-haspopup="menu"
                            aria-expanded={isMenuOpen}
                            aria-label={`Actions for ${entry.id}`}
                            title="Figure actions"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isMenuOpen) {
                                setAssetMenu(null);
                                return;
                              }
                              const rect = e.currentTarget.getBoundingClientRect();
                              openMenuForAnchor(
                                entry.id,
                                {
                                  left: rect.left,
                                  top: rect.top,
                                  right: rect.right,
                                  bottom: rect.bottom,
                                  width: rect.width,
                                  height: rect.height,
                                },
                                'end'
                              );
                            }}
                            className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm bg-light-surface/95 dark:bg-dark-surface/95 text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface shadow-card`}
                          >
                            <EllipsisVerticalIcon className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {isRenaming ? (
                      renderInlineRename()
                    ) : (
                      <>
                        <button
                          type="button"
                          data-asset-focus-btn="true"
                          aria-pressed={isSelected}
                          onClick={(e) =>
                            handleSelectItem(entry.id, {
                              ctrlKey: e.ctrlKey,
                              metaKey: e.metaKey,
                              shiftKey: e.shiftKey,
                            })
                          }
                          onDoubleClick={() => {
                            if (isProseSection) onInsertAssets([entry]);
                          }}
                          onKeyDown={(e) => handleAssetButtonKeyDown(e, entry, idx, isSelected)}
                          className={`${FOCUS_RING} w-full text-left flex flex-col gap-0.5 rounded-sm min-w-0`}
                        >
                          <span
                            title={entry.id}
                            className={`font-code text-code-md truncate leading-tight ${
                              isSelected
                                ? 'font-semibold text-light-deep dark:text-dark-deep'
                                : 'text-light-on-surface dark:text-dark-on-surface'
                            }`}
                          >
                            {entry.id}
                          </span>
                          <span className="text-[11px] leading-tight text-text-muted dark:text-dark-on-surface-muted tabular-nums">
                            {entry.isRaster ? 'Image' : entry.format === 'svg' ? 'Vector' : formatLabel}
                            {' · '}
                            {formatLabel} · {formatAssetBytes(entry.estimatedBytes)}
                          </span>
                        </button>
                        {hasSecondaryBadges && renderStatusAndUsages(true)}
                      </>
                    )}
                  </li>
                );
              }

              // Compact, filename-first List view
              return (
                <li
                  key={entry.id}
                  data-asset-id={entry.id}
                  draggable={!isRenaming}
                  onDragStart={(e) => handleAssetDragStart(e, entry)}
                  onContextMenu={handleCardContextMenu}
                  className={`group p-space-2 rounded-sm border transition-colors duration-state-change flex flex-col gap-1.5 select-none ${
                    isSelected
                      ? 'bg-light-tint-strong dark:bg-dark-tint-strong border-light-primary/45 dark:border-dark-primary/45'
                      : 'bg-transparent border-transparent hover:bg-light-control dark:hover:bg-dark-control'
                  }`}
                >
                  {isRenaming ? (
                    renderInlineRename()
                  ) : (
                    <>
                      <div className="relative flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`Select ${entry.id}`}
                          title={`Select ${entry.id} (double-click to inspect)`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSelectItem(entry.id, {
                              ctrlKey: e.ctrlKey,
                              metaKey: e.metaKey,
                              shiftKey: e.shiftKey,
                            });
                          }}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setInspectingId(entry.id);
                          }}
                          className={`${FOCUS_RING} w-8 h-8 shrink-0 rounded-sm bg-light-surface border border-border-structural hover:border-light-primary/60 dark:hover:border-dark-primary/60 flex items-center justify-center overflow-hidden p-0.5 transition-colors duration-state-change`}
                        >
                          {thumbSrc ? (
                            <img
                              src={thumbSrc}
                              alt=""
                              className="max-w-full max-h-full object-contain"
                            />
                          ) : (
                            <WarningIcon className="w-4 h-4 text-status-warning" />
                          )}
                        </button>

                        <button
                          type="button"
                          data-asset-focus-btn="true"
                          aria-pressed={isSelected}
                          onClick={(e) =>
                            handleSelectItem(entry.id, {
                              ctrlKey: e.ctrlKey,
                              metaKey: e.metaKey,
                              shiftKey: e.shiftKey,
                            })
                          }
                          onDoubleClick={() => {
                            if (isProseSection) onInsertAssets([entry]);
                          }}
                          onKeyDown={(e) => handleAssetButtonKeyDown(e, entry, idx, isSelected)}
                          className={`${FOCUS_RING} flex-1 min-w-0 text-left flex flex-col gap-0.5 rounded-sm py-0.5`}
                        >
                          <span
                            title={entry.id}
                            className={`font-code text-code-md truncate leading-tight ${
                              isSelected
                                ? 'font-semibold text-light-deep dark:text-dark-deep'
                                : 'text-light-on-surface dark:text-dark-on-surface'
                            }`}
                          >
                            {entry.id}
                          </span>
                          <span className="text-[11px] leading-tight text-text-muted dark:text-dark-on-surface-muted tabular-nums">
                            {entry.isRaster ? 'Image' : entry.format === 'svg' ? 'Vector' : formatLabel}
                            {' · '}
                            {formatLabel} · {formatAssetBytes(entry.estimatedBytes)}
                          </span>
                        </button>

                        <div className="shrink-0 flex items-center">
                          <button
                            type="button"
                            disabled={!isProseSection}
                            aria-label={`Insert ${entry.id} at cursor`}
                            title={
                              isProseSection
                                ? `Insert ${entry.id} at cursor`
                                : 'Switch to a chapter or appendix to insert'
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              onInsertAssets([entry]);
                            }}
                            className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] hidden sm:inline-flex items-center justify-center rounded-sm text-light-on-control dark:text-dark-on-control hover:bg-light-control-hover dark:hover:bg-dark-control-hover disabled:opacity-35 disabled:cursor-not-allowed transition-opacity duration-state-change sm:opacity-0 sm:pointer-events-none sm:group-hover:opacity-100 sm:group-hover:pointer-events-auto sm:group-focus-within:opacity-100 sm:group-focus-within:pointer-events-auto ${
                              isSelected
                                ? 'bg-light-tint-strong dark:bg-dark-tint-strong text-light-on-tint-strong dark:text-dark-on-tint-strong'
                                : 'bg-light-control dark:bg-dark-control'
                            }`}
                          >
                            <PlusIcon className="w-4 h-4" />
                          </button>

                          <button
                            type="button"
                            aria-haspopup="menu"
                            aria-expanded={isMenuOpen}
                            aria-label={`Actions for ${entry.id}`}
                            title="Figure actions"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isMenuOpen) {
                                setAssetMenu(null);
                                return;
                              }
                              const rect = e.currentTarget.getBoundingClientRect();
                              openMenuForAnchor(
                                entry.id,
                                {
                                  left: rect.left,
                                  top: rect.top,
                                  right: rect.right,
                                  bottom: rect.bottom,
                                  width: rect.width,
                                  height: rect.height,
                                },
                                'end'
                              );
                            }}
                            className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-control-hover dark:hover:bg-dark-control-hover hover:text-light-on-control dark:hover:text-dark-on-control transition-colors duration-state-change`}
                          >
                            <EllipsisVerticalIcon className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {hasSecondaryBadges && renderStatusAndUsages(false)}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Sticky Footer: Upload, Clean Up Unused, Storage Budget Meter */}
      <div className="shrink-0 px-space-4 pt-space-2 pb-space-4 flex flex-col gap-space-2">
        <button
          id="btn-assets-upload"
          type="button"
          onClick={() => uploadInputRef.current?.click()}
          className={`${FOCUS_RING} w-full inline-flex items-center justify-center gap-space-2 min-h-space-11 md:min-h-[36px] px-space-3 bg-light-control dark:bg-dark-control text-light-on-control dark:text-dark-on-control rounded-sm hover:bg-light-control-hover dark:hover:bg-dark-control-hover active:scale-[0.98] transition-colors duration-state-change cursor-pointer`}
        >
          <UploadIcon className="w-4 h-4" />
          <span className="text-label-lg">Upload figures</span>
        </button>

        {assetIndex.unusedCount > 0 && (
          <button
            id="btn-assets-clean-unused"
            type="button"
            onClick={() =>
              onRequestCleanUnused((msg) => setNotice({ kind: 'ok', text: msg }))
            }
            className={`${FOCUS_RING} w-full inline-flex items-center justify-center gap-1.5 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm text-text-muted dark:text-dark-on-surface-muted hover:text-status-danger dark:hover:text-dark-danger hover:bg-light-danger-bg/60 dark:hover:bg-dark-danger-bg/50 transition-colors duration-state-change`}
          >
            <TrashIcon className="w-3.5 h-3.5" />
            <span>Clean unused ({assetIndex.unusedCount})</span>
          </button>
        )}

        <div
          id="pw-assets-storage-meter"
          title={`Workspace figures: ${formatAssetBytes(assetIndex.totalEstimatedBytes)} · Browser localStorage: ${storageBudget.percentUsed}% used`}
          className="pt-1 flex flex-col gap-1"
        >
          <div className="flex items-center justify-between gap-space-2 text-[11px] text-text-muted dark:text-dark-on-surface-muted tabular-nums">
            <span>Figures: {formatAssetBytes(assetIndex.totalEstimatedBytes)}</span>
            <span>Storage {storageBudget.percentUsed}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-light-surface-muted dark:bg-dark-surface-muted overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-state-change ${storageBarColor}`}
              style={{
                width: `${Math.min(100, Math.max(storageBudget.percentUsed, assetIndex.totalCount > 0 ? 3 : 0))}%`,
              }}
            />
          </div>
        </div>
      </div>

      {/* Floating Asset Actions Menu (single figure or multi-selection) */}
      {assetMenu && activeMenuEntry && (() => {
        const isMultiMenu =
          selectedEntries.length > 1 && selection.selectedIds.has(activeMenuEntry.id);
        return (
          <div
            ref={assetMenuRef}
            role="menu"
            aria-label={
              isMultiMenu
                ? `Actions for ${selectedEntries.length} selected figures`
                : `Actions for ${activeMenuEntry.id}`
            }
            style={{
              left: `${assetMenu.left}px`,
              top: `${assetMenu.top}px`,
              maxHeight: `${assetMenu.maxHeight}px`,
              scrollbarGutter: 'auto',
            }}
            className="fixed z-50 w-52 max-w-[calc(100vw-16px)] overflow-y-auto bg-light-surface dark:bg-dark-surface border border-border-structural rounded-md shadow-popover p-1.5 flex flex-col gap-0.5"
          >
            {isMultiMenu ? (
              <>
                <p className="px-2.5 py-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted tabular-nums">
                  {selectedEntries.length} selected
                </p>

                {selectedEntries.length === 2 && (
                  <button
                    type="button"
                    role="menuitem"
                    disabled={!isProseSection}
                    onClick={() => {
                      closeAssetMenu();
                      onInsertAssets(selectedEntries);
                      setSelection(clearSelection());
                    }}
                    className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-40 disabled:cursor-not-allowed`}
                  >
                    <PlusIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                    <span>Insert side-by-side (2)</span>
                  </button>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    closeAssetMenu();
                    onRequestDeleteAssets(selectedEntries, (msg) =>
                      setNotice({ kind: 'ok', text: msg })
                    );
                  }}
                  className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-status-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg`}
                >
                  <TrashIcon className="w-4 h-4" />
                  <span>Delete ({selectedEntries.length})</span>
                </button>

                <div className="my-0.5 border-t border-border-structural" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    closeAssetMenu();
                    setSelection(clearSelection());
                  }}
                  className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-text-muted dark:text-dark-on-surface-muted hover:bg-light-control dark:hover:bg-dark-control`}
                >
                  <CloseIcon className="w-4 h-4" />
                  <span>Clear selection</span>
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  role="menuitem"
                  disabled={!isProseSection}
                  onClick={() => {
                    closeAssetMenu();
                    onInsertAssets([activeMenuEntry]);
                  }}
                  className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-40 disabled:cursor-not-allowed`}
                >
                  <PlusIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                  <span>Insert at cursor</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    closeAssetMenu();
                    setInspectingId(activeMenuEntry.id);
                  }}
                  className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
                >
                  <EyeIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
                  <span>Inspect</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => void handleCopyMarkdown(activeMenuEntry)}
                  className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
                >
                  <DuplicateIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
                  <span>Copy Markdown</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => startRename(activeMenuEntry)}
                  className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
                >
                  <PencilIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
                  <span>Rename</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleTriggerReplace(activeMenuEntry.id)}
                  className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
                >
                  <ArrowPathIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
                  <span>Replace figure</span>
                </button>

                {activeMenuEntry.format === 'svg' && (
                  <>
                    {activeMenuEntry.svgNeedsSanitize && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => handleSvgPresetOrSanitize(activeMenuEntry.id, 'sanitize')}
                        className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-warning-bg dark:text-dark-on-warning-bg hover:bg-light-warning-bg/70 dark:hover:bg-dark-warning-bg/60`}
                      >
                        <WarningIcon className="w-4 h-4" />
                        <span>Sanitize SVG</span>
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleSvgPresetOrSanitize(activeMenuEntry.id, 'preset')}
                      className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
                    >
                      <AdjustmentsHorizontalIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                      <span>Apply normative vector preset</span>
                    </button>
                  </>
                )}

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleDownloadAsset(activeMenuEntry)}
                  className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
                >
                  <ArrowDownTrayIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
                  <span>Download figure</span>
                </button>

                <div className="my-0.5 border-t border-border-structural" />

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    closeAssetMenu();
                    onRequestDeleteAsset(activeMenuEntry, (msg) =>
                      setNotice({ kind: 'ok', text: msg })
                    );
                  }}
                  className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-status-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg`}
                >
                  <TrashIcon className="w-4 h-4" />
                  <span>Delete</span>
                </button>
              </>
            )}
          </div>
        );
      })()}

      {/* Asset Preview & Inspector Modal */}
      <AssetInspectDialog
        entry={activeInspectEntry}
        currentDocId={currentDocId}
        isProseSection={isProseSection}
        notice={dialogNotice}
        onClose={() => setInspectingId(null)}
        onInsert={(entry) => onInsertAssets([entry])}
        onCopyMarkdown={(entry) => void handleCopyMarkdown(entry, true)}
        onStartRename={startRename}
        onTriggerReplace={handleTriggerReplace}
        onSvgAction={(assetId, mode) => handleSvgPresetOrSanitize(assetId, mode, true)}
        onDownload={(entry) => handleDownloadAsset(entry, true)}
        onRequestDelete={(entry) =>
          onRequestDeleteAsset(entry, (msg) => setNotice({ kind: 'ok', text: msg }))
        }
        onJumpToUsage={onJumpToUsage}
        onOpenDocument={onOpenDocument}
      />
    </div>
  );
}
