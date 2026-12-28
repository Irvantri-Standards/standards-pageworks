import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ConfirmDialogConfig,
  FigureAssetMap,
  WorkspaceItem,
} from '../types/pageworks';
import {
  AssetViewMode,
  countAssetIssues,
  getSavedAssetViewMode,
  saveAssetViewMode,
} from '../utils/assetView';
import {
  applyDiagramPreset,
  decodeSvgDataUri,
  encodeSvgDataUri,
  getRenderableFigureSrc,
  sanitizeDiagramSvg,
  summarizeDiagramSvgIssues,
} from '../utils/diagramSvg';
import { downloadBlobFile } from '../utils/exportFiles';
import {
  buildInsertAssetMarkdown,
  dataUriToBlob,
  DocumentAssetEntry,
  formatAssetBytes,
  getAssetStemAndExt,
} from '../utils/figureAssets';
import {
  deriveAltFromFilename,
  estimateBase64DataUriChars,
  registerFigureAsset,
  validateFigureFile,
} from '../utils/figures';
import {
  checkLocalStorageBudgetForChars,
  getLocalStorageBudget,
} from '../utils/storage';
import {
  deleteWorkspaceAssets,
  filterWorkspaceAssets,
  indexWorkspaceAssets,
  removeUnusedWorkspaceAssets,
  renameWorkspaceAsset,
  replaceWorkspaceAsset,
  WorkspaceAssetEntry,
  WorkspaceAssetFilter,
} from '../utils/workspaceAssets';
import { AssetInspectDialog } from './AssetInspectDialog';
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  DuplicateIcon,
  EyeIcon,
  ListBulletIcon,
  PencilIcon,
  PhotoIcon,
  Squares2X2Icon,
  TrashIcon,
  UploadIcon,
  WarningIcon,
} from './Icons';

interface WorkspaceAssetsViewProps {
  items: WorkspaceItem[];
  workspaceAssets: FigureAssetMap;
  searchQuery: string;
  onUpdateWorkspaceAssets: (next: FigureAssetMap) => void;
  onUpdateItems: (nextItems: WorkspaceItem[]) => void;
  onOpenItem: (item: WorkspaceItem) => void;
  onRequestConfirm: (config: ConfirmDialogConfig) => void;
  onNotice: (msg: string) => void;
  onResetSearch?: () => void;
}

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

const readFileAsDataUri = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.readAsDataURL(file);
  });

function formatDocUsageList(entry: WorkspaceAssetEntry): string {
  const labels = entry.docUsages
    .slice(0, 3)
    .map((d) => `${d.code}${d.isApproved ? ' (Approved)' : ''}`);
  const extra =
    entry.docUsages.length > 3 ? ` +${entry.docUsages.length - 3} more` : '';
  return `${labels.join(', ')}${extra}`;
}

export function WorkspaceAssetsView({
  items,
  workspaceAssets,
  searchQuery,
  onUpdateWorkspaceAssets,
  onUpdateItems,
  onOpenItem,
  onRequestConfirm,
  onNotice,
  onResetSearch,
}: WorkspaceAssetsViewProps) {
  const [filter, setFilter] = useState<WorkspaceAssetFilter>('all');
  const [viewMode, setViewMode] = useState<AssetViewMode>(() => getSavedAssetViewMode());
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [inspectingId, setInspectingId] = useState<string | null>(null);
  const [dialogNotice, setDialogNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [renameError, setRenameError] = useState<string | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  const uploadInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);

  const assetIndex = useMemo(
    () => indexWorkspaceAssets(items, workspaceAssets),
    [items, workspaceAssets]
  );

  const issueCount = useMemo(
    () => countAssetIssues(assetIndex.entries),
    [assetIndex.entries]
  );

  const filteredEntries = useMemo(
    () => filterWorkspaceAssets(assetIndex.entries, { query: searchQuery, filter }),
    [assetIndex.entries, searchQuery, filter]
  );

  const storageBudget = useMemo(
    () => getLocalStorageBudget(),
    [assetIndex.totalStoredChars, assetIndex.totalCount]
  );

  useEffect(() => {
    setDialogNotice(null);
  }, [inspectingId]);

  useEffect(() => {
    if (renamingId) {
      requestAnimationFrame(() => {
        renameInputRef.current?.focus();
        renameInputRef.current?.select();
      });
    }
  }, [renamingId]);

  useEffect(() => {
    const visibleSet = new Set(filteredEntries.map((e) => e.id));
    setSelectedIds((prev) => {
      if (prev.size === 0) return prev;
      const next = new Set<string>();
      prev.forEach((id) => {
        if (visibleSet.has(id)) next.add(id);
      });
      return next.size === prev.size ? prev : next;
    });
  }, [filteredEntries]);

  useEffect(() => {
    if (filter === 'unused' && assetIndex.unusedAcrossWorkspaceCount === 0) setFilter('all');
    else if (filter === 'used' && assetIndex.usedAcrossWorkspaceCount === 0) setFilter('all');
    else if (filter === 'issues' && issueCount === 0) setFilter('all');
  }, [filter, assetIndex.unusedAcrossWorkspaceCount, assetIndex.usedAcrossWorkspaceCount, issueCount]);

  const activeInspectEntry = inspectingId
    ? assetIndex.entries.find((e) => e.id === inspectingId) || null
    : null;

  const selectedEntries = useMemo(
    () => filteredEntries.filter((e) => selectedIds.has(e.id)),
    [filteredEntries, selectedIds]
  );

  const handleChangeViewMode = (next: AssetViewMode) => {
    setViewMode(next);
    saveAssetViewMode(next);
  };

  const handleOpenDocById = (docId: string) => {
    const target = items.find((it) => it.id === docId);
    if (target) onOpenItem(target);
  };

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;
    let totalChars = 0;
    for (const file of files) {
      const check = validateFigureFile(file);
      if (!check.ok) {
        onNotice(check.error || 'Unsupported figure file.');
        return;
      }
      totalChars += estimateBase64DataUriChars(file.size);
    }
    const budget = checkLocalStorageBudgetForChars(totalChars);
    if (!budget.ok) {
      onNotice(budget.error || 'Not enough offline browser storage to upload figure.');
      return;
    }

    try {
      const encoded = await Promise.all(
        files.map(async (f) => ({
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
      if (added > 0 && reused > 0) {
        onNotice(`Uploaded ${added} figure${added === 1 ? '' : 's'} (${reused} already existed).`);
      } else if (added > 0) {
        onNotice(`Uploaded ${added} figure${added === 1 ? '' : 's'} to workspace.`);
      } else {
        onNotice(`${reused === 1 ? 'Figure is' : 'Figures are'} already in workspace.`);
      }
    } catch {
      onNotice('Could not read the selected figure. Please try again.');
    }
  };

  const startRename = (entry: DocumentAssetEntry) => {
    setRenameError(null);
    const { stem } = getAssetStemAndExt(entry.id, entry.dataUri);
    setRenamingId(entry.id);
    setRenameDraft(stem);
  };

  const commitRename = () => {
    if (!renamingId) return;
    const oldId = renamingId;
    const preview = renameWorkspaceAsset(items, workspaceAssets, oldId, renameDraft);
    if (!preview.ok) {
      setRenameError(preview.error);
      return;
    }
    if (preview.newId === oldId) {
      setRenamingId(null);
      setRenameError(null);
      return;
    }

    const entry = assetIndex.entries.find((e) => e.id === oldId);
    const applyRename = () => {
      const applied = renameWorkspaceAsset(items, workspaceAssets, oldId, renameDraft);
      if (!applied.ok) {
        onNotice(applied.error);
        return;
      }
      onUpdateWorkspaceAssets(applied.workspaceAssets);
      if (applied.items !== items) onUpdateItems(applied.items);
      if (inspectingId === oldId) setInspectingId(applied.newId);
      const refNote =
        applied.updatedRefs > 0
          ? ` and updated ${applied.updatedRefs} reference${applied.updatedRefs === 1 ? '' : 's'} across ${applied.updatedDocs} folio${applied.updatedDocs === 1 ? '' : 's'}`
          : '';
      onNotice(`Renamed to "${applied.newId}"${refNote}.`);
    };

    setRenamingId(null);
    setRenameError(null);

    if (entry && entry.approvedDocCount > 0) {
      onRequestConfirm({
        title: 'Rename figure in Approved folio',
        message: `"${oldId}" is referenced in ${entry.approvedDocCount} Approved ${entry.approvedDocCount === 1 ? 'folio' : 'folios'} (${formatDocUsageList(entry)}). Renaming it to "${preview.newId}" will update references across all referencing folios.`,
        confirmLabel: 'Rename everywhere',
        onConfirm: applyRename,
      });
      return;
    }
    applyRename();
  };

  const handleReplaceFileSelected = async (file: File) => {
    const targetId = replaceTargetId;
    setReplaceTargetId(null);
    if (!targetId) return;

    const check = validateFigureFile(file);
    if (!check.ok) {
      const err = check.error || 'Unsupported figure file.';
      onNotice(err);
      if (inspectingId === targetId) setDialogNotice({ kind: 'err', text: err });
      return;
    }

    const oldChars = workspaceAssets[targetId]?.length || 0;
    const nextChars = estimateBase64DataUriChars(file.size);
    const delta = Math.max(0, nextChars - oldChars);
    if (delta > 0) {
      const budget = checkLocalStorageBudgetForChars(delta);
      if (!budget.ok) {
        const err = budget.error || 'Not enough offline browser storage to replace figure.';
        onNotice(err);
        if (inspectingId === targetId) setDialogNotice({ kind: 'err', text: err });
        return;
      }
    }

    try {
      const dataUri = await readFileAsDataUri(file);
      const preview = replaceWorkspaceAsset(items, workspaceAssets, targetId, dataUri);
      if (!preview) return;
      const entry = assetIndex.entries.find((e) => e.id === targetId);
      const inDialog = inspectingId === targetId;

      const applyReplace = () => {
        const applied = replaceWorkspaceAsset(items, workspaceAssets, targetId, dataUri);
        if (!applied) return;
        onUpdateWorkspaceAssets(applied.workspaceAssets);
        if (applied.items !== items) onUpdateItems(applied.items);
        if (inDialog) setInspectingId(applied.nextId);
        const msg = applied.extensionChanged
          ? `Replaced "${targetId}" with "${applied.nextId}"${
              applied.updatedRefs > 0
                ? ` and updated ${applied.updatedRefs} reference${applied.updatedRefs === 1 ? '' : 's'}`
                : ''
            }.`
          : `Replaced "${targetId}" in place.`;
        onNotice(msg);
        if (inDialog) setDialogNotice({ kind: 'ok', text: msg });
      };

      if (entry && entry.approvedDocCount > 0) {
        onRequestConfirm({
          title: 'Replace figure in Approved folio',
          message: `"${targetId}" is referenced in ${entry.approvedDocCount} Approved ${entry.approvedDocCount === 1 ? 'folio' : 'folios'} (${formatDocUsageList(entry)}). Replacing this figure updates it in every folio that uses it.`,
          confirmLabel: 'Replace everywhere',
          onConfirm: applyReplace,
        });
        return;
      }
      applyReplace();
    } catch {
      onNotice(`Could not read "${file.name}". Please try again.`);
    }
  };

  const handleSvgAction = (assetId: string, mode: 'sanitize' | 'preset') => {
    const currentUri = workspaceAssets[assetId];
    if (!currentUri) return;
    const decoded = decodeSvgDataUri(currentUri);
    if (!decoded) {
      setDialogNotice({ kind: 'err', text: `"${assetId}" is not a readable SVG figure.` });
      return;
    }
    const result = mode === 'preset' ? applyDiagramPreset(decoded) : sanitizeDiagramSvg(decoded);
    if (!result.svg) {
      setDialogNotice({
        kind: 'err',
        text: `"${assetId}" has no usable SVG root (${summarizeDiagramSvgIssues(result.issues) || 'invalid SVG'}).`,
      });
      return;
    }
    const nextUri = encodeSvgDataUri(result.svg);
    const summary = summarizeDiagramSvgIssues(result.issues);
    const msg =
      mode === 'preset'
        ? summary
          ? `Normative vector preset applied to "${assetId}" (removed ${summary}).`
          : `Normative vector preset applied to "${assetId}".`
        : summary
          ? `Sanitized "${assetId}" (removed ${summary}).`
          : `"${assetId}" is already compliant with E05 §5.6.4.`;

    const applyUpdate = () => {
      onUpdateWorkspaceAssets({ ...workspaceAssets, [assetId]: nextUri });
      onNotice(msg);
      if (inspectingId === assetId) setDialogNotice({ kind: 'ok', text: msg });
    };

    const entry = assetIndex.entries.find((e) => e.id === assetId);
    if (entry && entry.approvedDocCount > 0 && nextUri !== currentUri) {
      const actionLabel = mode === 'preset' ? 'Apply normative vector preset' : 'Sanitize SVG';
      onRequestConfirm({
        title: `${actionLabel} in Approved folio`,
        message: `"${assetId}" is referenced in ${entry.approvedDocCount} Approved ${entry.approvedDocCount === 1 ? 'folio' : 'folios'} (${formatDocUsageList(entry)}). Updating this SVG modifies it everywhere it is referenced.`,
        confirmLabel: actionLabel,
        onConfirm: applyUpdate,
      });
      return;
    }
    applyUpdate();
  };

  const handleCopyMarkdown = async (entry: DocumentAssetEntry) => {
    const md = buildInsertAssetMarkdown([entry]);
    try {
      await navigator.clipboard.writeText(md);
      const msg = `Copied Markdown snippet for "${entry.id}".`;
      onNotice(msg);
      if (inspectingId === entry.id) setDialogNotice({ kind: 'ok', text: msg });
    } catch {
      const err = 'Clipboard copy is unavailable in this browser context.';
      onNotice(err);
      if (inspectingId === entry.id) setDialogNotice({ kind: 'err', text: err });
    }
  };

  const handleDownloadAsset = (entry: DocumentAssetEntry) => {
    const blob = dataUriToBlob(entry.dataUri);
    if (!blob) {
      onNotice(`Could not decode "${entry.id}" for download.`);
      return;
    }
    downloadBlobFile(blob, entry.id);
    onNotice(`Downloaded "${entry.id}".`);
  };

  const handleRequestDeleteEntries = (targets: WorkspaceAssetEntry[]) => {
    if (targets.length === 0) return;
    if (targets.length === 1) {
      const entry = targets[0];
      const usageNote =
        entry.usedInDocCount > 0
          ? ` It is referenced in ${entry.usedInDocCount} folio${entry.usedInDocCount === 1 ? '' : 's'} (${formatDocUsageList(entry)})${
              entry.approvedDocCount > 0
                ? ` — including ${entry.approvedDocCount} Approved baseline${entry.approvedDocCount === 1 ? '' : 's'}`
                : ''
            }. Deleting it will break those links until updated or removed.`
          : ' It is not referenced in any folio.';
      onRequestConfirm({
        title: 'Delete figure',
        message: `Delete "${entry.id}" from your workspace?${usageNote}`,
        confirmLabel: 'Delete figure',
        onConfirm: () => {
          onUpdateWorkspaceAssets(deleteWorkspaceAssets(workspaceAssets, [entry.id]));
          if (inspectingId === entry.id) setInspectingId(null);
          onNotice(`Deleted "${entry.id}" from workspace.`);
        },
      });
      return;
    }

    const referencedCount = targets.filter((e) => e.totalWorkspaceUsages > 0).length;
    const approvedCount = targets.filter((e) => e.approvedDocCount > 0).length;
    const usageNote =
      referencedCount > 0
        ? ` ${referencedCount} of them ${referencedCount === 1 ? 'is' : 'are'} currently referenced across folios${
            approvedCount > 0 ? ` (${approvedCount} in Approved baselines)` : ''
          }; deleting will flag those links until updated or removed.`
        : ' None of them are referenced in any folio.';
    onRequestConfirm({
      title: `Delete ${targets.length} figures`,
      message: `Delete ${targets.length} selected figures from your workspace?${usageNote}`,
      confirmLabel: `Delete ${targets.length} figures`,
      onConfirm: () => {
        onUpdateWorkspaceAssets(
          deleteWorkspaceAssets(
            workspaceAssets,
            targets.map((e) => e.id)
          )
        );
        setSelectedIds(new Set());
        onNotice(`Deleted ${targets.length} figures from workspace.`);
      },
    });
  };

  const handleRequestCleanUnused = () => {
    const count = assetIndex.unusedAcrossWorkspaceCount;
    if (count === 0) return;
    onRequestConfirm({
      title: 'Clean unused figures',
      message: `Remove ${count} unused figure${count === 1 ? '' : 's'} not referenced by any folio in your workspace? Referenced figures will not be affected.`,
      confirmLabel: `Clean unused (${count})`,
      onConfirm: () => {
        const { workspaceAssets: nextAssets, removedIds } = removeUnusedWorkspaceAssets(
          items,
          workspaceAssets
        );
        onUpdateWorkspaceAssets(nextAssets);
        onNotice(
          `Removed ${removedIds.length} unused figure${removedIds.length === 1 ? '' : 's'} from workspace.`
        );
      },
    });
  };

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderInlineRename = (entry: WorkspaceAssetEntry) => {
    const { ext } = getAssetStemAndExt(entry.id, entry.dataUri);
    return (
      <div className="flex flex-col gap-space-3 md:gap-space-2" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-space-1">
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
                setRenamingId(null);
                setRenameError(null);
              }
            }}
            className={`${FOCUS_RING} min-w-0 flex-1 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-surface dark:bg-dark-surface border border-light-primary dark:border-dark-primary font-code text-code-md text-light-on-surface dark:text-dark-on-surface`}
          />
          <span className="font-code text-label-sm text-text-muted dark:text-dark-on-surface-muted shrink-0">
            {ext}
          </span>
        </div>
        {renameError && (
          <p role="alert" className="text-[11px] text-status-danger dark:text-dark-danger">
            {renameError}
          </p>
        )}
        <div className="flex items-center gap-space-3 md:gap-space-1">
          <button
            type="button"
            onClick={commitRename}
            className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-label-sm`}
          >
            Save
          </button>
          <button
            type="button"
            onClick={() => {
              setRenamingId(null);
              setRenameError(null);
            }}
            className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface`}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col min-h-[320px]">
      <input
        ref={uploadInputRef}
        id="workspace-assets-upload-input"
        type="file"
        accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            void handleUploadFiles(e.target.files);
          }
          e.target.value = '';
        }}
      />
      <input
        ref={replaceInputRef}
        id="workspace-assets-replace-input"
        type="file"
        accept=".png,.jpg,.jpeg,.svg,image/png,image/jpeg,image/svg+xml"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleReplaceFileSelected(file);
          e.target.value = '';
        }}
      />

      {/* Toolbar */}
      <div className="px-space-4 py-space-3 bg-light-surface dark:bg-dark-surface border-b border-border-subtle dark:border-dark-surface-muted flex flex-wrap items-center justify-between gap-space-3">
        <div className="flex flex-wrap items-center gap-x-space-3 gap-y-1 text-body-md text-text-muted dark:text-dark-on-surface-muted tabular-nums">
          <span className="text-label-lg text-light-deep dark:text-dark-deep">
            {assetIndex.totalCount} {assetIndex.totalCount === 1 ? 'figure' : 'figures'}
          </span>
          {assetIndex.totalCount > 0 && (
            <>
              <span>{assetIndex.usedAcrossWorkspaceCount} used</span>
              <span>{assetIndex.unusedAcrossWorkspaceCount} unused</span>
              <span>{formatAssetBytes(assetIndex.totalEstimatedBytes)}</span>
              <span title={`Browser localStorage: ${storageBudget.percentUsed}% used`}>
                Storage {storageBudget.percentUsed}%
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-space-3 md:gap-space-2">
          {assetIndex.totalCount > 0 && (
            <div
              role="group"
              aria-label="Filter workspace figures"
              className="inline-flex flex-wrap items-center gap-space-3 md:gap-space-1 p-space-1 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted"
            >
              {(
                [
                  { id: 'all', label: 'All', count: assetIndex.totalCount },
                  { id: 'used', label: 'Used', count: assetIndex.usedAcrossWorkspaceCount },
                  { id: 'unused', label: 'Unused', count: assetIndex.unusedAcrossWorkspaceCount },
                  { id: 'issues', label: 'Issues', count: issueCount },
                ] as const
              ).map((tab) => {
                const active = filter === tab.id;
                const disabled = tab.id !== 'all' && tab.count === 0;
                return (
                  <button
                    key={tab.id}
                    id={`btn-home-assets-filter-${tab.id}`}
                    type="button"
                    disabled={disabled}
                    aria-pressed={active}
                    onClick={() => setFilter(tab.id)}
                    className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm tabular-nums whitespace-nowrap transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed ${
                      active
                        ? 'bg-light-surface dark:bg-dark-surface text-light-deep dark:text-dark-deep shadow-card'
                        : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    {tab.label}
                    {tab.id !== 'all' && tab.count > 0 ? ` (${tab.count})` : ''}
                  </button>
                );
              })}
            </div>
          )}

          {assetIndex.totalCount > 0 && (
            <div
              role="group"
              aria-label="Figure view mode"
              className="inline-flex items-center gap-space-3 md:gap-space-1 p-space-1 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted"
            >
              <button
                id="btn-home-assets-view-list"
                type="button"
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
                title="List view"
                onClick={() => handleChangeViewMode('list')}
                className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm transition-colors duration-state-change ${
                  viewMode === 'list'
                    ? 'bg-light-surface dark:bg-dark-surface text-light-deep dark:text-dark-deep shadow-card'
                    : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <ListBulletIcon className="w-4 h-4" />
              </button>
              <button
                id="btn-home-assets-view-grid"
                type="button"
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                title="Grid view"
                onClick={() => handleChangeViewMode('grid')}
                className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm transition-colors duration-state-change ${
                  viewMode === 'grid'
                    ? 'bg-light-surface dark:bg-dark-surface text-light-deep dark:text-dark-deep shadow-card'
                    : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <Squares2X2Icon className="w-4 h-4" />
              </button>
            </div>
          )}

          {assetIndex.unusedAcrossWorkspaceCount > 0 && (
            <button
              id="btn-home-assets-clean-unused"
              type="button"
              onClick={handleRequestCleanUnused}
              className={`${FOCUS_RING} min-h-space-11 md:min-h-[36px] px-space-3 rounded-sm border border-border-default dark:border-dark-surface-muted bg-light-surface dark:bg-dark-surface text-label-lg text-text-muted dark:text-dark-on-surface-muted hover:text-status-danger dark:hover:text-dark-danger hover:bg-light-danger-bg/60 dark:hover:bg-dark-danger-bg/50 inline-flex items-center gap-space-2 whitespace-nowrap`}
            >
              <TrashIcon className="w-4 h-4" />
              <span>Clean unused ({assetIndex.unusedAcrossWorkspaceCount})</span>
            </button>
          )}

          <button
            id="btn-workspace-assets-upload"
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            className={`${FOCUS_RING} min-h-space-11 md:min-h-[36px] px-space-3 rounded-sm bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover shadow-action text-label-lg inline-flex items-center gap-space-2 whitespace-nowrap transition-colors duration-state-change`}
          >
            <UploadIcon className="w-4 h-4" />
            <span>Upload figures</span>
          </button>
        </div>
      </div>

      {/* Bulk Selection Strip */}
      {selectedEntries.length > 0 && (
        <div className="px-space-4 py-space-2 bg-light-surface-tint dark:bg-dark-surface-tint border-b border-border-subtle dark:border-dark-surface-muted flex flex-wrap items-center justify-between gap-space-2">
          <span className="text-label-lg text-light-deep dark:text-dark-deep tabular-nums">
            {selectedEntries.length} selected
          </span>
          <div className="flex items-center gap-space-3 md:gap-space-2">
            <button
              id="btn-home-assets-delete-selected"
              type="button"
              onClick={() => handleRequestDeleteEntries(selectedEntries)}
              className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-3 rounded-sm bg-light-danger text-light-on-danger dark:bg-dark-danger dark:text-dark-on-danger text-label-sm inline-flex items-center gap-space-2`}
            >
              <TrashIcon className="w-3.5 h-3.5" />
              <span>
                Delete {selectedEntries.length}{' '}
                {selectedEntries.length === 1 ? 'figure' : 'figures'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedIds(new Set())}
              className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm text-light-primary dark:text-dark-primary hover:underline`}
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Body */}
      {assetIndex.totalCount === 0 ? (
        <div className="flex-1 min-h-[280px] px-space-6 py-space-12 flex flex-col items-center justify-center text-center gap-space-3">
          <div className="w-12 h-12 rounded-md bg-light-surface-muted dark:bg-dark-surface-muted flex items-center justify-center text-text-muted dark:text-dark-on-surface-muted">
            <PhotoIcon className="w-6 h-6" />
          </div>
          <div className="flex flex-col items-center gap-space-1 max-w-[46ch]">
            <h3 className="font-headline text-headline-md text-light-deep dark:text-dark-deep text-balance">
              No figures in your workspace yet
            </h3>
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
              Upload PNG, JPEG, or SVG figures once and reuse them across every folio in your workspace. You can also drop image or vector files anywhere in this window.
            </p>
          </div>
          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            className={`${FOCUS_RING} min-h-space-11 px-space-4 rounded-sm bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover shadow-action text-label-lg inline-flex items-center gap-space-2`}
          >
            <UploadIcon className="w-4 h-4" />
            <span>Upload figures</span>
          </button>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="flex-1 min-h-[240px] px-space-6 py-space-8 flex flex-col items-center justify-center text-center gap-space-3">
          <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
            No figures match your search or filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              onResetSearch?.();
            }}
            className={`${FOCUS_RING} min-h-space-11 px-space-4 bg-light-surface dark:bg-dark-surface border border-border-default dark:border-dark-surface-muted rounded-sm text-label-lg hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
          >
            Reset filters
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <ul
          role="list"
          aria-label="Workspace figures grid"
          className="p-space-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-space-3"
        >
          {filteredEntries.map((entry) => {
            const thumbSrc =
              entry.format === 'svg' ? getRenderableFigureSrc(entry.dataUri) : entry.dataUri;
            const formatLabel = entry.format === 'jpeg' ? 'JPG' : entry.format.toUpperCase();
            const isSelected = selectedIds.has(entry.id);
            const isRenaming = renamingId === entry.id;

            return (
              <li
                key={entry.id}
                data-workspace-asset-id={entry.id}
                className={`rounded-md border p-space-3 flex flex-col gap-space-2 transition-colors duration-state-change ${
                  isSelected
                    ? 'bg-light-surface-tint dark:bg-dark-surface-tint border-light-primary dark:border-dark-primary'
                    : 'bg-light-canvas dark:bg-dark-canvas border-border-subtle dark:border-dark-surface-muted hover:border-border-default'
                }`}
              >
                {/* White-backed Thumbnail Stage */}
                <div className="relative aspect-[16/10] w-full rounded-sm bg-light-surface border border-border-subtle overflow-hidden">
                  <button
                    type="button"
                    aria-label={`Inspect ${entry.id}`}
                    onClick={() => setInspectingId(entry.id)}
                    className={`${FOCUS_RING} w-full h-full p-space-2 flex items-center justify-center hover:bg-light-surface-tint/20 transition-colors duration-state-change`}
                  >
                    {thumbSrc ? (
                      <img
                        src={thumbSrc}
                        alt=""
                        className="max-w-full max-h-full object-contain"
                      />
                    ) : (
                      <WarningIcon className="w-6 h-6 text-status-warning" />
                    )}
                  </button>
                  <label className="absolute top-space-1 left-space-1 inline-flex items-center justify-center min-w-space-11 min-h-space-11 md:min-w-[30px] md:min-h-[30px] rounded-sm bg-light-surface/90 border border-border-subtle cursor-pointer">
                    <input
                      type="checkbox"
                      aria-label={`Select ${entry.id}`}
                      checked={isSelected}
                      onChange={() => toggleSelectId(entry.id)}
                      className="w-3.5 h-3.5 accent-light-primary"
                    />
                  </label>
                </div>

                {isRenaming ? (
                  renderInlineRename(entry)
                ) : (
                  <>
                    <div className="min-w-0 flex flex-col gap-space-1">
                      <span
                        title={entry.id}
                        className="font-code text-code-md text-light-deep dark:text-dark-deep truncate"
                      >
                        {entry.id}
                      </span>
                      <div className="flex flex-wrap items-center gap-space-2 text-[11px] text-text-muted dark:text-dark-on-surface-muted tabular-nums">
                        <span className="px-space-2 py-space-1 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted text-text-muted dark:text-dark-on-surface-muted">
                          {entry.isRaster ? 'Image' : 'Vector'}
                        </span>
                        <span>
                          {formatLabel} · {formatAssetBytes(entry.estimatedBytes)}
                        </span>
                        {entry.svgNeedsSanitize ? (
                          <span className="px-space-2 py-space-1 rounded-sm bg-light-danger-bg dark:bg-dark-danger-bg text-light-on-danger-bg dark:text-dark-on-danger-bg">
                            Needs sanitize
                          </span>
                        ) : entry.isRaster ? (
                          <span className="px-space-2 py-space-1 rounded-sm bg-light-warning-bg dark:bg-dark-warning-bg text-light-on-warning-bg dark:text-dark-on-warning-bg">
                            Digital only
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* Where-used Document Chips */}
                    <div className="flex flex-wrap items-center gap-space-3 md:gap-space-1 min-h-[24px]">
                      {entry.docUsages.length === 0 ? (
                        <span className="px-space-2 py-space-1 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted text-[11px] text-text-muted dark:text-dark-on-surface-muted">
                          Unused
                        </span>
                      ) : (
                        <>
                          {entry.docUsages.slice(0, 3).map((doc) => (
                            <button
                              key={doc.docId}
                              type="button"
                              onClick={() => handleOpenDocById(doc.docId)}
                              title={`Open ${doc.code} · ${doc.title} (${doc.status})`}
                              className={`${FOCUS_RING} inline-flex items-center gap-1 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-surface-tint dark:bg-dark-surface-tint text-[11px] text-light-primary dark:text-dark-primary hover:underline font-code tabular-nums`}
                            >
                              <span>{doc.code}</span>
                              {doc.count > 1 && <span className="opacity-75">×{doc.count}</span>}
                            </button>
                          ))}
                          {entry.docUsages.length > 3 && (
                            <button
                              type="button"
                              onClick={() => setInspectingId(entry.id)}
                              className={`${FOCUS_RING} inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted text-[11px] text-text-muted dark:text-dark-on-surface-muted`}
                            >
                              +{entry.docUsages.length - 3} more
                            </button>
                          )}
                        </>
                      )}
                    </div>

                    {/* Card Action Row */}
                    <div className="mt-auto pt-space-2 border-t border-border-subtle dark:border-dark-surface-muted flex flex-wrap items-center justify-between gap-space-3 md:gap-space-1">
                      <div className="flex flex-wrap items-center gap-space-3 md:gap-space-1">
                        <button
                          type="button"
                          aria-label={`Inspect ${entry.id}`}
                          title="Inspect"
                          onClick={() => setInspectingId(entry.id)}
                          className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted hover:text-light-primary dark:text-dark-on-surface-muted dark:hover:text-dark-primary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted`}
                        >
                          <EyeIcon className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Rename ${entry.id}`}
                          title="Rename"
                          onClick={() => startRename(entry)}
                          className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted hover:text-light-primary dark:text-dark-on-surface-muted dark:hover:text-dark-primary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted`}
                        >
                          <PencilIcon className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Replace ${entry.id}`}
                          title="Replace figure"
                          onClick={() => {
                            setReplaceTargetId(entry.id);
                            replaceInputRef.current?.click();
                          }}
                          className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted hover:text-light-primary dark:text-dark-on-surface-muted dark:hover:text-dark-primary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted`}
                        >
                          <ArrowPathIcon className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Download ${entry.id}`}
                          title="Download figure"
                          onClick={() => handleDownloadAsset(entry)}
                          className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted hover:text-light-primary dark:text-dark-on-surface-muted dark:hover:text-dark-primary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted`}
                        >
                          <ArrowDownTrayIcon className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Copy Markdown for ${entry.id}`}
                          title="Copy Markdown"
                          onClick={() => void handleCopyMarkdown(entry)}
                          className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted hover:text-light-primary dark:text-dark-on-surface-muted dark:hover:text-dark-primary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted`}
                        >
                          <DuplicateIcon className="w-4 h-4" />
                        </button>
                      </div>
                      <button
                        type="button"
                        aria-label={`Delete ${entry.id}`}
                        title="Delete"
                        onClick={() => handleRequestDeleteEntries([entry])}
                        className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted hover:text-status-danger dark:text-dark-on-surface-muted dark:hover:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg`}
                      >
                        <TrashIcon className="w-4 h-4" />
                      </button>
                    </div>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex-1 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead className="bg-light-canvas dark:bg-dark-canvas border-b border-border-subtle dark:border-dark-surface-muted text-label-sm text-text-muted dark:text-dark-on-surface-muted">
              <tr>
                <th scope="col" className="w-16 md:w-14 pl-space-4 pr-space-2 py-2">
                  <span className="sr-only">Select</span>
                </th>
                <th scope="col" className="px-space-3 py-2">
                  Figure
                </th>
                <th scope="col" className="hidden sm:table-cell w-44 px-space-3 py-2">
                  Format &amp; size
                </th>
                <th scope="col" className="hidden md:table-cell w-36 px-space-3 py-2">
                  E05 status
                </th>
                <th scope="col" className="px-space-3 py-2">
                  Used in folios
                </th>
                <th scope="col" className="w-48 pr-space-4 py-2 text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle dark:divide-dark-surface-muted text-body-md">
              {filteredEntries.map((entry) => {
                const thumbSrc =
                  entry.format === 'svg' ? getRenderableFigureSrc(entry.dataUri) : entry.dataUri;
                const formatLabel = entry.format === 'jpeg' ? 'JPG' : entry.format.toUpperCase();
                const isSelected = selectedIds.has(entry.id);
                const isRenaming = renamingId === entry.id;

                return (
                  <tr
                    key={entry.id}
                    data-workspace-asset-id={entry.id}
                    className={`transition-colors duration-state-change ${
                      isSelected
                        ? 'bg-light-surface-tint dark:bg-dark-surface-tint/80'
                        : 'hover:bg-light-surface-tint/40 dark:hover:bg-dark-surface-tint/30'
                    }`}
                  >
                    <td className="pl-space-4 pr-space-2 py-2">
                      <label className="inline-flex items-center justify-center min-w-space-11 min-h-space-11 md:min-w-[30px] md:min-h-[30px] cursor-pointer">
                        <input
                          type="checkbox"
                          aria-label={`Select ${entry.id}`}
                          checked={isSelected}
                          onChange={() => toggleSelectId(entry.id)}
                          className="w-4 h-4 accent-light-primary"
                        />
                      </label>
                    </td>
                    <td className="px-space-3 py-2 min-w-[200px]">
                      {isRenaming ? (
                        renderInlineRename(entry)
                      ) : (
                        <div className="flex items-center gap-space-3 min-w-0">
                          <button
                            type="button"
                            aria-label={`Inspect ${entry.id}`}
                            onClick={() => setInspectingId(entry.id)}
                            className={`${FOCUS_RING} w-space-11 h-space-11 md:w-9 md:h-9 shrink-0 rounded-sm bg-light-surface border border-border-subtle p-1 flex items-center justify-center overflow-hidden`}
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
                            onClick={() => setInspectingId(entry.id)}
                            title={entry.id}
                            className={`${FOCUS_RING} inline-flex items-center min-h-space-11 md:min-h-[30px] font-code text-code-md text-light-deep dark:text-dark-deep hover:text-light-primary dark:hover:text-dark-primary truncate text-left rounded-sm`}
                          >
                            {entry.id}
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="hidden sm:table-cell px-space-3 py-2 text-body-md text-text-muted dark:text-dark-on-surface-muted tabular-nums whitespace-nowrap">
                      <span className="inline-flex items-center gap-space-2">
                        <span className="px-space-2 py-space-1 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted text-[11px] text-text-muted dark:text-dark-on-surface-muted">
                          {entry.isRaster ? 'Image' : 'Vector'}
                        </span>
                        <span>
                          {formatLabel} · {formatAssetBytes(entry.estimatedBytes)}
                        </span>
                      </span>
                    </td>
                    <td className="hidden md:table-cell px-space-3 py-2 whitespace-nowrap">
                      {entry.svgNeedsSanitize ? (
                        <span className="px-space-2 py-space-1 rounded-sm bg-light-danger-bg dark:bg-dark-danger-bg text-[11px] text-light-on-danger-bg dark:text-dark-on-danger-bg">
                          Needs sanitize
                        </span>
                      ) : entry.isRaster ? (
                        <span className="px-space-2 py-space-1 rounded-sm bg-light-warning-bg dark:bg-dark-warning-bg text-[11px] text-light-on-warning-bg dark:text-dark-on-warning-bg">
                          Digital only
                        </span>
                      ) : (
                        <span className="text-body-md text-status-success dark:text-dark-on-success-bg">
                          Press ready
                        </span>
                      )}
                    </td>
                    <td className="px-space-3 py-2">
                      <div className="flex flex-wrap items-center gap-space-3 md:gap-space-1">
                        {entry.docUsages.length === 0 ? (
                          <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                            Unused
                          </span>
                        ) : (
                          entry.docUsages.map((doc) => (
                            <button
                              key={doc.docId}
                              type="button"
                              onClick={() => handleOpenDocById(doc.docId)}
                              title={`Open ${doc.code} · ${doc.title} (${doc.status})`}
                              className={`${FOCUS_RING} inline-flex items-center gap-1 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-surface-tint dark:bg-dark-surface-tint text-[11px] text-light-primary dark:text-dark-primary hover:underline font-code tabular-nums`}
                            >
                              <span>{doc.code}</span>
                              {doc.count > 1 && <span className="opacity-75">×{doc.count}</span>}
                            </button>
                          ))
                        )}
                      </div>
                    </td>
                    <td className="pr-space-4 py-2 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-space-3 md:gap-space-1">
                        <button
                          type="button"
                          aria-label={`Inspect ${entry.id}`}
                          title="Inspect"
                          onClick={() => setInspectingId(entry.id)}
                          className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted hover:text-light-primary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted`}
                        >
                          <EyeIcon className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Rename ${entry.id}`}
                          title="Rename"
                          onClick={() => startRename(entry)}
                          className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted hover:text-light-primary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted`}
                        >
                          <PencilIcon className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Replace ${entry.id}`}
                          title="Replace figure"
                          onClick={() => {
                            setReplaceTargetId(entry.id);
                            replaceInputRef.current?.click();
                          }}
                          className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted hover:text-light-primary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted`}
                        >
                          <ArrowPathIcon className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Download ${entry.id}`}
                          title="Download figure"
                          onClick={() => handleDownloadAsset(entry)}
                          className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted hover:text-light-primary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted`}
                        >
                          <ArrowDownTrayIcon className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Copy Markdown for ${entry.id}`}
                          title="Copy Markdown"
                          onClick={() => void handleCopyMarkdown(entry)}
                          className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted hover:text-light-primary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted`}
                        >
                          <DuplicateIcon className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${entry.id}`}
                          title="Delete"
                          onClick={() => handleRequestDeleteEntries([entry])}
                          className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted hover:text-status-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg`}
                        >
                          <TrashIcon className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Shared Asset Preview & Inspector Modal */}
      <AssetInspectDialog
        entry={activeInspectEntry}
        notice={dialogNotice}
        onClose={() => setInspectingId(null)}
        onCopyMarkdown={(entry) => void handleCopyMarkdown(entry)}
        onStartRename={startRename}
        onTriggerReplace={(assetId) => {
          setReplaceTargetId(assetId);
          replaceInputRef.current?.click();
        }}
        onSvgAction={handleSvgAction}
        onDownload={handleDownloadAsset}
        onRequestDelete={(entry) => {
          const found = assetIndex.entries.find((e) => e.id === entry.id);
          if (found) handleRequestDeleteEntries([found]);
        }}
        onOpenDocument={handleOpenDocById}
      />
    </div>
  );
}
