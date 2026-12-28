import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useAssetMenu } from '../hooks/useAssetMenu';
import { useAssetRename } from '../hooks/useAssetRename';
import type { AssetActionResult } from '../hooks/useDocumentAssets';
import {
  applyAssetSelection,
  ASSET_DRAG_MIME,
  AssetFilterTab,
  AssetViewMode,
  availableFilterTab,
  countAssetIssues,
  figuresToPlace,
  filterAssetEntries,
  nextAssetFocusIndex,
} from '../utils/assetView';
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
} from '../utils/figureAssets';
import { WorkspaceAssetIndex } from '../utils/workspaceAssets';
import { downloadBlobFile } from '../utils/exportFiles';
import { getLocalStorageBudget } from '../utils/storage';
import { AssetInspectDialog } from './AssetInspectDialog';
import { DocumentAssetCard } from './DocumentAssetCard';
import { DocumentAssetMenu } from './DocumentAssetMenu';
import { DocumentAssetsToolbar } from './DocumentAssetsToolbar';
import { FormInput } from './FormInput';
import { CloseIcon, PhotoIcon, SearchIcon, TrashIcon, UploadIcon } from './Icons';

// Full uploaded-files manager rendered inside the Left Rail's `Assets` tab:
// upload/drag-drop, white-backed thumbnails, E05 Press/SVG badges, where-used
// jump links, single/2-up cursor insertion, drag-to-editor, inspect preview
// dialog, search & status filters, inline rename, replace in place, SVG
// sanitize & diagram preset, download, delete, unused cleanup, and storage meter.
// The toolbar, the figure cards and the actions menu are in their own components.

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

interface DocumentAssetsPanelProps {
  assetIndex: WorkspaceAssetIndex;
  currentDocId?: string;
  isProseSection: boolean;
  viewMode: AssetViewMode;
  onChangeViewMode: (mode: AssetViewMode) => void;
  onUploadFiles: (files: FileList | File[]) => Promise<AssetActionResult>;
  onInsertAssets: (entries: DocumentAssetEntry[]) => void;
  onJumpToUsage: (sectionId: string, lineIdx: number) => void;
  onOpenDocument?: (docId: string) => void;
  onRenameAsset: (
    oldId: string,
    newName: string,
    onConfirmed?: (res: AssetActionResult) => void
  ) => AssetActionResult;
  onReplaceAsset: (
    assetId: string,
    file: File,
    onConfirmed?: (res: AssetActionResult) => void
  ) => Promise<AssetActionResult>;
  onSvgAction: (
    assetId: string,
    mode: 'sanitize' | 'preset',
    onConfirmed?: (res: AssetActionResult) => void
  ) => AssetActionResult;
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
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const [inspectingId, setInspectingId] = useState<string | null>(null);
  const [dialogNotice, setDialogNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const uploadInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const showDone = (text: string) => setNotice({ kind: 'ok', text });

  const issueCount = useMemo(
    () => countAssetIssues(assetIndex.entries),
    [assetIndex.entries]
  );

  // Auto-reset active status filter tab if its bucket becomes empty
  useEffect(() => {
    setFilterTab(availableFilterTab(filterTab, assetIndex.unusedCount, issueCount));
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

  const {
    assetMenu,
    assetMenuRef,
    openAssetMenu,
    dismissAssetMenu,
    closeAssetMenu,
    focusActionsButton,
    recoverLostFocus,
  } = useAssetMenu(listRef);

  const rename = useAssetRename({
    onRenameAsset,
    onRenamed: (prevId, res) => {
      if (inspectingId === prevId && res.nextId) setInspectingId(res.nextId);
      if (res.message) showDone(res.message);
    },
    focusActionsButton,
    recoverLostFocus,
  });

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
    rename.start(entry);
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
    const applyOutcome = (res: AssetActionResult) => {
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
    const applyOutcome = (res: AssetActionResult) => {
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
    index: number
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
      onInsertAssets(figuresToPlace(entry, selectedEntries));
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
    const figures = figuresToPlace(entry, selectedEntries);
    e.dataTransfer.setData(ASSET_DRAG_MIME, JSON.stringify(figures.map((item) => item.id)));
    e.dataTransfer.setData('text/plain', buildInsertAssetMarkdown(figures));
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

      <DocumentAssetsToolbar
        filterTab={filterTab}
        onChangeFilterTab={setFilterTab}
        viewMode={viewMode}
        onChangeViewMode={onChangeViewMode}
        totalCount={assetIndex.totalCount}
        unusedCount={assetIndex.unusedCount}
        issueCount={issueCount}
      />

      {/* Progressive Search Strip (shown when > 3 assets exist) */}
      {showSearchInput && (
        <div className="shrink-0 px-space-4 pb-space-2">
          <div className="relative flex items-center">
            <SearchIcon className="w-3.5 h-3.5 text-text-muted dark:text-dark-on-surface-muted absolute left-space-2 pointer-events-none" />
            <FormInput
              id="input-assets-search"
              type="search"
              surface="muted"
              density="none"
              aria-label="Search uploaded figures"
              placeholder="Search figures…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={`min-h-space-11 pl-8 ${
                searchQuery ? 'pr-12 md:pr-9' : 'pr-space-2'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                aria-label="Clear figure search"
                onClick={() => setSearchQuery('')}
                className={`${FOCUS_RING} absolute right-0 md:right-space-1 min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted hover:text-light-on-surface dark:hover:text-dark-on-surface`}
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
            !rename.renamingId
          ) {
            e.preventDefault();
            onRequestDeleteAssets(selectedEntries, showDone);
          } else if (e.key === 'Escape' && !rename.renamingId && !assetMenu && selection.selectedIds.size > 0) {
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
              className={`${FOCUS_RING} inline-flex items-center justify-center min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] -mr-1 mt-0 rounded-sm shrink-0 hover:bg-black/5 dark:hover:bg-white/10`}
            >
              <CloseIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {selectedEntries.length > 0 && (
          <div className="px-space-2 py-space-2 rounded-sm bg-light-tint-strong dark:bg-dark-tint-strong border border-light-primary/35 dark:border-dark-primary/35 flex flex-wrap items-center justify-between gap-space-3 md:gap-space-2">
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
            <div className="flex items-center gap-space-3 md:gap-space-1 ml-auto">
              <button
                id="btn-assets-delete-selected"
                type="button"
                onClick={() => onRequestDeleteAssets(selectedEntries, showDone)}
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
                ? 'grid grid-cols-1 @[240px]:grid-cols-2 gap-space-3 md:gap-space-2'
                : 'flex flex-col gap-space-3 md:gap-space-2'
            }
          >
            {filteredEntries.map((entry, idx) => (
              <DocumentAssetCard
                key={entry.id}
                entry={entry}
                viewMode={viewMode}
                currentDocId={currentDocId}
                isProseSection={isProseSection}
                isSelected={selection.selectedIds.has(entry.id)}
                isMenuOpen={assetMenu?.id === entry.id}
                isRenaming={rename.renamingId === entry.id}
                rename={rename}
                onSelect={handleSelectItem}
                onInspect={setInspectingId}
                onInsert={(item) => onInsertAssets([item])}
                onOpenMenu={openAssetMenu}
                onCloseMenu={dismissAssetMenu}
                onCardKeyDown={(e, item) => handleAssetButtonKeyDown(e, item, idx)}
                onCardDragStart={handleAssetDragStart}
                onJumpToUsage={onJumpToUsage}
              />
            ))}
          </ul>
        )}
      </div>

      {/* Sticky Footer: Upload, Clean Up Unused, Storage Budget Meter */}
      <div className="shrink-0 px-space-4 pt-space-2 pb-space-4 flex flex-col gap-space-3 md:gap-space-2">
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
            onClick={() => onRequestCleanUnused(showDone)}
            className={`${FOCUS_RING} w-full inline-flex items-center justify-center gap-space-2 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm text-text-muted dark:text-dark-on-surface-muted hover:text-status-danger dark:hover:text-dark-danger hover:bg-light-danger-bg/60 dark:hover:bg-dark-danger-bg/50 transition-colors duration-state-change`}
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
          <div className="w-full h-space-1 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted overflow-hidden">
            <div
              className={`h-full rounded-sm transition-all duration-state-change ${storageBarColor}`}
              style={{
                width: `${Math.min(100, Math.max(storageBudget.percentUsed, assetIndex.totalCount > 0 ? 3 : 0))}%`,
              }}
            />
          </div>
        </div>
      </div>

      {assetMenu && activeMenuEntry && (
        <DocumentAssetMenu
          menuRef={assetMenuRef}
          position={assetMenu}
          entry={activeMenuEntry}
          isMultiMenu={selectedEntries.length > 1 && selection.selectedIds.has(activeMenuEntry.id)}
          selectedCount={selectedEntries.length}
          isProseSection={isProseSection}
          onInsertSelected={() => {
            closeAssetMenu();
            onInsertAssets(selectedEntries);
            setSelection(clearSelection());
          }}
          onDeleteSelected={() => {
            closeAssetMenu();
            onRequestDeleteAssets(selectedEntries, showDone);
          }}
          onClearSelection={() => {
            closeAssetMenu();
            setSelection(clearSelection());
          }}
          onInsert={(entry) => {
            closeAssetMenu();
            onInsertAssets([entry]);
          }}
          onInspect={(entry) => {
            closeAssetMenu();
            setInspectingId(entry.id);
          }}
          onCopyMarkdown={(entry) => void handleCopyMarkdown(entry)}
          onRename={startRename}
          onReplace={(entry) => handleTriggerReplace(entry.id)}
          onSvgAction={(entry, mode) => handleSvgPresetOrSanitize(entry.id, mode)}
          onDownload={(entry) => handleDownloadAsset(entry)}
          onDelete={(entry) => {
            closeAssetMenu();
            onRequestDeleteAsset(entry, showDone);
          }}
        />
      )}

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
        onRequestDelete={(entry) => onRequestDeleteAsset(entry, showDone)}
        onJumpToUsage={onJumpToUsage}
        onOpenDocument={onOpenDocument}
      />
    </div>
  );
}
