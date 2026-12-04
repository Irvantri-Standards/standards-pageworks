import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { getRenderableFigureSrc } from '../utils/diagramSvg';
import {
  applyAssetSelection,
  AssetViewMode,
} from '../utils/assetView';
import {
  AnchorRectLike,
  computeAnchoredPopoverPosition,
} from '../utils/popoverPosition';
import {
  clearSelection,
  ExplorerSelectionState,
  reconcileSelection,
} from '../utils/workspaceSelection';
import {
  buildInsertAssetMarkdown,
  dataUriToBlob,
  DocumentAssetEntry,
  DocumentAssetIndex,
  formatAssetBytes,
  getAssetStemAndExt,
} from '../utils/figureAssets';
import { downloadBlobFile } from '../utils/exportFiles';
import { getLocalStorageBudget } from '../utils/storage';
import {
  AdjustmentsHorizontalIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
  CheckIcon,
  CloseIcon,
  DuplicateIcon,
  EllipsisVerticalIcon,
  ListBulletIcon,
  PencilIcon,
  PhotoIcon,
  PlusIcon,
  Squares2X2Icon,
  TrashIcon,
  UploadIcon,
  WarningIcon,
} from './Icons';

// Full uploaded-files manager rendered inside the Left Rail's `Assets` tab:
// upload/drag-drop, white-backed thumbnails, E05 Press/SVG badges, where-used
// jump links, single/2-up cursor insertion, inline rename, replace in place,
// SVG sanitize & diagram preset, download, delete, unused cleanup, and storage meter.

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

interface DocumentAssetsPanelProps {
  assetIndex: DocumentAssetIndex;
  isProseSection: boolean;
  viewMode: AssetViewMode;
  onChangeViewMode: (mode: AssetViewMode) => void;
  onUploadFiles: (files: FileList | File[]) => Promise<{ ok: boolean; message?: string; error?: string }>;
  onInsertAssets: (entries: DocumentAssetEntry[]) => void;
  onJumpToUsage: (sectionId: string, lineIdx: number) => void;
  onRenameAsset: (oldId: string, newName: string) => { ok: boolean; message?: string; error?: string };
  onReplaceAsset: (assetId: string, file: File) => Promise<{ ok: boolean; message?: string; error?: string }>;
  onSvgAction: (assetId: string, mode: 'sanitize' | 'preset') => { ok: boolean; message?: string; error?: string };
  onRequestDeleteAsset: (entry: DocumentAssetEntry) => void;
  onRequestDeleteAssets: (entries: DocumentAssetEntry[]) => void;
  onRequestCleanUnused: () => void;
}

export function DocumentAssetsPanel({
  assetIndex,
  isProseSection,
  viewMode,
  onChangeViewMode,
  onUploadFiles,
  onInsertAssets,
  onJumpToUsage,
  onRenameAsset,
  onReplaceAsset,
  onSvgAction,
  onRequestDeleteAsset,
  onRequestDeleteAssets,
  onRequestCleanUnused,
}: DocumentAssetsPanelProps) {
  const [selection, setSelection] = useState<ExplorerSelectionState>(() => clearSelection());
  const [isDragging, setIsDragging] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);
  const [assetMenu, setAssetMenu] = useState<{
    id: string;
    anchorRect: AnchorRectLike;
    align: 'start' | 'end';
    left: number;
    top: number;
    maxHeight: number;
  } | null>(null);

  const uploadInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const assetMenuRef = useRef<HTMLDivElement>(null);

  const visibleIds = useMemo(
    () => assetIndex.entries.map((e) => e.id),
    [assetIndex.entries]
  );

  // Keep selection pruned when assets are renamed or deleted
  useEffect(() => {
    setSelection((prev) => reconcileSelection(prev, visibleIds));
  }, [visibleIds]);

  useEffect(() => {
    if (!assetMenu) return;
    const handleClick = (e: MouseEvent) => {
      if (assetMenuRef.current && !assetMenuRef.current.contains(e.target as Node)) {
        setAssetMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setAssetMenu(null);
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
      popoverHeight: Math.ceil(rect.height) || 260,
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

  const selectedEntries = useMemo(
    () => assetIndex.entries.filter((e) => selection.selectedIds.has(e.id)),
    [selection.selectedIds, assetIndex.entries]
  );

  const activeMenuEntry = assetMenu
    ? assetIndex.entries.find((e) => e.id === assetMenu.id) || null
    : null;

  const storageBudget = useMemo(
    () => getLocalStorageBudget(),
    // Re-compute whenever stored asset chars change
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
      popoverHeight: 280,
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
    setAssetMenu(null);
    setRenameError(null);
    const { stem } = getAssetStemAndExt(entry.id, entry.dataUri);
    setRenamingId(entry.id);
    setRenameDraft(stem);
  };

  const commitRename = () => {
    if (!renamingId) return;
    const res = onRenameAsset(renamingId, renameDraft);
    if (!res.ok) {
      setRenameError(res.error || 'Could not rename file.');
      return;
    }
    setRenamingId(null);
    setRenameError(null);
    if (res.message) setNotice({ kind: 'ok', text: res.message });
  };

  const handleCopyMarkdown = async (entry: DocumentAssetEntry) => {
    setAssetMenu(null);
    const md = buildInsertAssetMarkdown([entry]);
    try {
      await navigator.clipboard.writeText(md);
      setNotice({ kind: 'ok', text: `Copied Markdown snippet for "${entry.id}".` });
    } catch {
      setNotice({ kind: 'err', text: 'Clipboard copy is unavailable in this browser context.' });
    }
  };

  const handleDownloadAsset = (entry: DocumentAssetEntry) => {
    setAssetMenu(null);
    const blob = dataUriToBlob(entry.dataUri);
    if (!blob) {
      setNotice({ kind: 'err', text: `Could not decode "${entry.id}" for download.` });
      return;
    }
    downloadBlobFile(blob, entry.id);
    setNotice({ kind: 'ok', text: `Downloaded "${entry.id}".` });
  };

  const handleTriggerReplace = (assetId: string) => {
    setAssetMenu(null);
    setReplaceTargetId(assetId);
    replaceInputRef.current?.click();
  };

  const handleReplaceFileSelected = async (file: File) => {
    const targetId = replaceTargetId;
    setReplaceTargetId(null);
    if (!targetId) return;
    setNotice(null);
    const res = await onReplaceAsset(targetId, file);
    if (res.ok && res.message) {
      setNotice({ kind: 'ok', text: res.message });
    } else if (!res.ok && res.error) {
      setNotice({ kind: 'err', text: res.error });
    }
  };

  const handleSvgPresetOrSanitize = (assetId: string, mode: 'sanitize' | 'preset') => {
    setAssetMenu(null);
    const res = onSvgAction(assetId, mode);
    if (res.ok && res.message) {
      setNotice({ kind: 'ok', text: res.message });
    } else if (!res.ok && res.error) {
      setNotice({ kind: 'err', text: res.error });
    }
  };

  const storageBarColor =
    storageBudget.percentUsed >= 90
      ? 'bg-status-danger dark:bg-dark-danger'
      : storageBudget.percentUsed >= 75
        ? 'bg-status-warning'
        : 'bg-light-primary dark:bg-dark-primary';

  return (
    <div
      id="pw-assets-panel"
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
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
        if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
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

      <div className="shrink-0 px-space-3 py-1.5 border-b border-border-subtle dark:border-dark-surface-muted flex items-center justify-between gap-space-2">
        <span className="text-[11px] text-text-muted dark:text-dark-on-surface-muted truncate">
          {selectedEntries.length > 0
            ? `${selectedEntries.length} selected`
            : 'Click · 2× insert'}
        </span>
        <div
          role="group"
          aria-label="Asset view mode"
          className="inline-flex items-center gap-0.5 p-0.5 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted shrink-0"
        >
          <button
            id="btn-assets-view-list"
            type="button"
            aria-label="List view"
            aria-pressed={viewMode === 'list'}
            title="List view"
            onClick={() => onChangeViewMode('list')}
            className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[26px] md:min-w-[26px] inline-flex items-center justify-center rounded-sm transition-colors duration-state-change ${
              viewMode === 'list'
                ? 'bg-light-surface dark:bg-dark-surface text-light-deep dark:text-dark-deep shadow-card'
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
            className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[26px] md:min-w-[26px] inline-flex items-center justify-center rounded-sm transition-colors duration-state-change ${
              viewMode === 'grid'
                ? 'bg-light-surface dark:bg-dark-surface text-light-deep dark:text-dark-deep shadow-card'
                : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <Squares2X2Icon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div
        style={{ scrollbarGutter: 'auto' }}
        onClick={(e) => {
          if (e.target === e.currentTarget && selection.selectedIds.size > 0) {
            setSelection(clearSelection());
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && !renamingId && !assetMenu && selection.selectedIds.size > 0) {
            setSelection(clearSelection());
          }
        }}
        className="flex-1 min-h-0 overflow-y-auto p-space-3 flex flex-col gap-space-2"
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
          <div className="px-space-2 py-space-2 rounded-sm bg-light-surface-tint dark:bg-dark-surface-tint border border-light-primary/25 dark:border-dark-primary/30 flex flex-wrap items-center justify-between gap-1.5">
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
                Select 1–2 files to insert
              </span>
            )}
            <div className="flex items-center gap-1 ml-auto">
              <button
                id="btn-assets-delete-selected"
                type="button"
                onClick={() => onRequestDeleteAssets(selectedEntries)}
                className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm text-status-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg whitespace-nowrap`}
              >
                {selectedEntries.length > 1 ? `Delete (${selectedEntries.length})` : 'Delete'}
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
          <div className="flex-1 min-h-[180px] flex flex-col items-center justify-center text-center px-space-3 py-space-6 gap-space-2 border border-dashed border-border-default dark:border-dark-surface-muted rounded-md">
            <PhotoIcon className="w-6 h-6 text-text-muted dark:text-dark-on-surface-muted" />
            <p className="text-label-lg text-light-deep dark:text-dark-deep">
              No uploaded files yet
            </p>
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted leading-snug">
              Drop PNG, JPEG, or SVG files here, or upload below to reuse them across chapters.
            </p>
          </div>
        ) : (
          <ul
            role="list"
            aria-label="Uploaded document assets"
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-2 gap-space-2'
                : 'flex flex-col gap-space-2'
            }
          >
            {assetIndex.entries.map((entry) => {
              const thumbSrc =
                entry.format === 'svg' ? getRenderableFigureSrc(entry.dataUri) : entry.dataUri;
              const isSelected = selection.selectedIds.has(entry.id);
              const isRenaming = renamingId === entry.id;
              const { ext } = getAssetStemAndExt(entry.id, entry.dataUri);
              const formatLabel =
                entry.format === 'jpeg' ? 'JPG' : entry.format.toUpperCase();

              const cardInteractionProps = {
                tabIndex: isRenaming ? -1 : 0,
                'aria-selected': isSelected,
                onClick: (e: React.MouseEvent<HTMLLIElement>) => {
                  if (isRenaming) return;
                  handleSelectItem(entry.id, {
                    ctrlKey: e.ctrlKey,
                    metaKey: e.metaKey,
                    shiftKey: e.shiftKey,
                  });
                },
                onDoubleClick: () => {
                  if (isRenaming || !isProseSection) return;
                  onInsertAssets([entry]);
                },
                onContextMenu: (e: React.MouseEvent<HTMLLIElement>) => {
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
                },
                onKeyDown: (e: React.KeyboardEvent<HTMLLIElement>) => {
                  if (isRenaming) return;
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
                },
              };

              if (viewMode === 'grid') {
                return (
                  <li
                    key={entry.id}
                    data-asset-id={entry.id}
                    {...cardInteractionProps}
                    className={`${FOCUS_RING} group relative p-space-2 rounded-md border transition-colors duration-state-change flex flex-col gap-1.5 cursor-pointer select-none ${
                      isSelected
                        ? 'bg-light-surface-tint/75 dark:bg-dark-surface-tint/55 border-light-primary/50 dark:border-dark-primary/50'
                        : 'bg-light-canvas dark:bg-dark-canvas border-border-subtle dark:border-dark-surface-muted hover:border-border-default'
                    }`}
                  >
                    <div className="relative aspect-[4/3] w-full rounded-sm bg-light-surface border border-border-subtle flex items-center justify-center overflow-hidden p-1">
                      {thumbSrc ? (
                        <img
                          src={thumbSrc}
                          alt=""
                          className="max-w-full max-h-full object-contain"
                        />
                      ) : (
                        <WarningIcon className="w-5 h-5 text-status-warning" />
                      )}
                      {!isRenaming && (
                        <button
                          type="button"
                          aria-haspopup="menu"
                          aria-expanded={assetMenu?.id === entry.id}
                          aria-label={`Actions for ${entry.id}`}
                          title="Asset actions"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (assetMenu?.id === entry.id) {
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
                          className={`${FOCUS_RING} absolute top-1 right-1 min-h-space-11 min-w-space-11 md:min-h-[26px] md:min-w-[26px] inline-flex items-center justify-center rounded-sm bg-light-surface/90 dark:bg-dark-surface/90 text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface shadow-card transition-colors duration-state-change`}
                        >
                          <EllipsisVerticalIcon className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {isRenaming ? (
                      <div
                        className="flex flex-col gap-1"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center gap-1">
                          <input
                            ref={renameInputRef}
                            type="text"
                            aria-label="New asset file name"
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
                                setRenamingId(null);
                                setRenameError(null);
                              }
                            }}
                            className="min-w-0 flex-1 min-h-space-11 md:min-h-[28px] px-1.5 rounded-sm bg-light-surface dark:bg-dark-surface border border-light-primary dark:border-dark-primary font-code text-[11px] text-light-on-surface dark:text-dark-on-surface focus:outline-none"
                          />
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
                            className={`${FOCUS_RING} px-1.5 min-h-space-11 md:min-h-[26px] rounded-sm bg-light-primary text-light-on-primary text-[11px]`}
                          >
                            Save
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingId(null);
                              setRenameError(null);
                            }}
                            className={`${FOCUS_RING} px-1.5 min-h-space-11 md:min-h-[26px] rounded-sm text-[11px] text-text-muted`}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p
                          title={entry.id}
                          className="font-code text-code-md text-light-on-surface dark:text-dark-on-surface truncate leading-tight"
                        >
                          {entry.id}
                        </p>
                        <div className="flex items-center justify-between gap-1 text-[11px] leading-tight text-text-muted dark:text-dark-on-surface-muted tabular-nums">
                          <span>{formatLabel} · {formatAssetBytes(entry.estimatedBytes)}</span>
                          {(entry.svgNeedsSanitize || entry.isRaster) && (
                            <span
                              title={
                                entry.svgNeedsSanitize
                                  ? entry.svgIssueSummary || 'SVG requires sanitization (E05 §5.6.4)'
                                  : 'Raster PNG/JPEG blocks Press PDF export (E05 §5.6.2)'
                              }
                              className={`w-2 h-2 rounded-full shrink-0 ${
                                entry.svgNeedsSanitize ? 'bg-status-danger' : 'bg-status-warning'
                              }`}
                            />
                          )}
                        </div>
                      </>
                    )}
                  </li>
                );
              }

              return (
                <li
                  key={entry.id}
                  data-asset-id={entry.id}
                  {...cardInteractionProps}
                  className={`${FOCUS_RING} p-space-2 rounded-md border transition-colors duration-state-change flex flex-col gap-1.5 cursor-pointer select-none ${
                    isSelected
                      ? 'bg-light-surface-tint/75 dark:bg-dark-surface-tint/55 border-light-primary/50 dark:border-dark-primary/50'
                      : 'bg-light-canvas dark:bg-dark-canvas border-border-subtle dark:border-dark-surface-muted hover:border-border-default'
                  }`}
                >
                  <div className="flex items-center gap-space-2">
                    <div className="w-9 h-9 shrink-0 rounded-sm bg-light-surface border border-border-subtle flex items-center justify-center overflow-hidden p-0.5">
                      {thumbSrc ? (
                        <img
                          src={thumbSrc}
                          alt=""
                          className="max-w-full max-h-full object-contain"
                        />
                      ) : (
                        <WarningIcon className="w-4 h-4 text-status-warning" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <span className="inline-flex self-start px-1.5 py-0.5 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted text-[11px] font-semibold leading-none text-light-on-surface dark:text-dark-on-surface">
                        {formatLabel}
                      </span>
                      <span className="text-[11px] leading-none text-text-muted dark:text-dark-on-surface-muted tabular-nums">
                        {formatAssetBytes(entry.estimatedBytes)}
                      </span>
                    </div>

                    {!isRenaming && (
                      <div className="flex items-center shrink-0 -mr-1">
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
                          className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-light-primary dark:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-35 disabled:cursor-not-allowed transition-colors duration-state-change`}
                        >
                          <PlusIcon className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          aria-haspopup="menu"
                          aria-expanded={assetMenu?.id === entry.id}
                          aria-label={`Actions for ${entry.id}`}
                          title="Asset actions"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (assetMenu?.id === entry.id) {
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
                          className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change`}
                        >
                          <EllipsisVerticalIcon className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Full-width filename or inline rename */}
                  <div className="min-w-0" onClick={(e) => isRenaming && e.stopPropagation()}>
                    {isRenaming ? (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center gap-1">
                          <input
                            ref={renameInputRef}
                            type="text"
                            aria-label="New asset file name"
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
                                setRenamingId(null);
                                setRenameError(null);
                              }
                            }}
                            className="min-w-0 flex-1 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-surface dark:bg-dark-surface border border-light-primary dark:border-dark-primary font-code text-code-md text-light-on-surface dark:text-dark-on-surface focus:outline-none"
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
                            className={`${FOCUS_RING} inline-flex items-center gap-1 px-space-2 min-h-space-11 md:min-h-[30px] rounded-sm bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-label-sm`}
                          >
                            <CheckIcon className="w-3 h-3" />
                            <span>Save</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setRenamingId(null);
                              setRenameError(null);
                            }}
                            className={`${FOCUS_RING} px-space-2 min-h-space-11 md:min-h-[30px] rounded-sm text-label-sm text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface`}
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p
                        title={entry.id}
                        className="font-code text-code-md text-light-on-surface dark:text-dark-on-surface truncate leading-tight"
                      >
                        {entry.id}
                      </p>
                    )}
                  </div>

                  {/* Status pills and where-used chips */}
                  <div className="flex flex-wrap items-center gap-1">
                    {entry.isRaster && (
                      <span
                        title="Raster PNG/JPEG blocks Press PDF export (E05 §5.6.2)"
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
                    {entry.usages.length === 0 ? (
                      <span className="px-1.5 py-0.5 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted text-[11px] leading-tight text-text-muted dark:text-dark-on-surface-muted">
                        Unused
                      </span>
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
                          className={`${FOCUS_RING} inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 py-0.5 rounded-sm bg-light-surface-tint dark:bg-dark-surface-tint text-[11px] text-light-primary dark:text-dark-primary hover:underline tabular-nums`}
                        >
                          {u.sectionLabel}
                          {u.count > 1 ? ` ×${u.count}` : ''}
                        </button>
                      ))
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Sticky Footer: Upload, Clean Up Unused, Storage Budget Meter */}
      <div className="shrink-0 p-space-3 border-t border-border-subtle dark:border-dark-surface-muted flex flex-col gap-space-2">
        <button
          id="btn-assets-upload"
          type="button"
          onClick={() => uploadInputRef.current?.click()}
          className={`${FOCUS_RING} w-full inline-flex items-center justify-center gap-space-2 min-h-space-11 px-space-3 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted rounded-sm hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint hover:border-light-primary/40 dark:hover:border-dark-primary/40 active:scale-[0.98] transition-colors duration-state-change`}
        >
          <UploadIcon className="w-4 h-4" />
          <span className="text-label-lg">Upload files</span>
        </button>

        {assetIndex.unusedCount > 0 && (
          <button
            id="btn-assets-clean-unused"
            type="button"
            onClick={onRequestCleanUnused}
            className={`${FOCUS_RING} w-full inline-flex items-center justify-center gap-1.5 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm text-text-muted dark:text-dark-on-surface-muted hover:text-status-danger dark:hover:text-dark-danger hover:bg-light-danger-bg/60 dark:hover:bg-dark-danger-bg/50 transition-colors duration-state-change`}
          >
            <TrashIcon className="w-3.5 h-3.5" />
            <span>Clean up unused ({assetIndex.unusedCount})</span>
          </button>
        )}

        <div
          id="pw-assets-storage-meter"
          title={`This document's assets: ${formatAssetBytes(assetIndex.totalEstimatedBytes)} · Browser localStorage: ${storageBudget.percentUsed}% used`}
          className="pt-1 flex flex-col gap-1"
        >
          <div className="flex items-center justify-between gap-space-2 text-[11px] text-text-muted dark:text-dark-on-surface-muted tabular-nums">
            <span>Files: {formatAssetBytes(assetIndex.totalEstimatedBytes)}</span>
            <span>Storage {storageBudget.percentUsed}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-light-surface-muted dark:bg-dark-surface-muted overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-state-change ${storageBarColor}`}
              style={{ width: `${Math.min(100, Math.max(storageBudget.percentUsed, assetIndex.totalCount > 0 ? 3 : 0))}%` }}
            />
          </div>
        </div>
      </div>

      {assetMenu && activeMenuEntry && (
        <div
          ref={assetMenuRef}
          role="menu"
          aria-label={`Actions for ${activeMenuEntry.id}`}
          style={{
            left: `${assetMenu.left}px`,
            top: `${assetMenu.top}px`,
            maxHeight: `${assetMenu.maxHeight}px`,
            scrollbarGutter: 'auto',
          }}
          className="fixed z-50 w-52 overflow-y-auto bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-popover p-1.5 flex flex-col gap-0.5"
        >
          <button
            type="button"
            role="menuitem"
            disabled={!isProseSection}
            onClick={() => {
              setAssetMenu(null);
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
            <span>Rename…</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => handleTriggerReplace(activeMenuEntry.id)}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
          >
            <ArrowPathIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
            <span>Replace file…</span>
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
                <span>Apply diagram preset</span>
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
            <span>Download file</span>
          </button>

          <div className="my-0.5 border-t border-border-subtle dark:border-dark-surface-muted" />

          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setAssetMenu(null);
              onRequestDeleteAsset(activeMenuEntry);
            }}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-status-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg`}
          >
            <TrashIcon className="w-4 h-4" />
            <span>Delete</span>
          </button>
        </div>
      )}
    </div>
  );
}
