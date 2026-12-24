import { useMemo, type MutableRefObject } from 'react';
import {
  ConfirmDialogConfig,
  DocumentSection,
  FigureAssetMap,
  FormalDocumentDraft,
  WorkspaceItem,
} from '../types/pageworks';
import {
  applyDiagramPreset,
  decodeSvgDataUri,
  encodeSvgDataUri,
  sanitizeDiagramSvg,
  summarizeDiagramSvgIssues,
} from '../utils/diagramSvg';
import {
  deriveAltFromFilename,
  estimateBase64DataUriChars,
  registerFigureAsset,
  validateFigureFile,
} from '../utils/figures';
import {
  buildInsertAssetMarkdown,
  DocumentAssetEntry,
  insertMarkdownBlockAtPosition,
} from '../utils/figureAssets';
import {
  deleteWorkspaceAssets,
  indexWorkspaceAssets,
  removeUnusedWorkspaceAssets,
  renameWorkspaceAsset,
  replaceWorkspaceAsset,
  WorkspaceAssetEntry,
} from '../utils/workspaceAssets';
import { checkLocalStorageBudgetForChars } from '../utils/storage';

/** Outcome reported back to the Assets Manager for inline status/error notices. */
export interface AssetActionResult {
  ok: boolean;
  pendingConfirm?: boolean;
  message?: string;
  error?: string;
  nextId?: string;
}

export interface UseDocumentAssetsParams {
  draft: FormalDocumentDraft;
  libraryItems: WorkspaceItem[];
  workspaceAssets: FigureAssetMap;
  activeSec: DocumentSection;
  isCompact: boolean;
  textareaRef: MutableRefObject<HTMLTextAreaElement | null>;
  updateDraft: (updater: (prev: FormalDocumentDraft) => FormalDocumentDraft) => void;
  onUpdateWorkspaceAssets: (next: FigureAssetMap) => void;
  onCommitFigureChange: (items: WorkspaceItem[], assets: FigureAssetMap) => boolean;
  onRequestConfirm: (config: ConfirmDialogConfig) => void;
  onCloseCompactDrawer: () => void;
}

const readFileAsDataUri = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
    reader.readAsDataURL(file);
  });

function formatDocUsageSummary(entry: WorkspaceAssetEntry): string {
  if (entry.docUsages.length === 0) return '';
  const labels = entry.docUsages
    .slice(0, 3)
    .map((d) => `${d.code}${d.isApproved ? ' (Approved)' : ''}`);
  const extra =
    entry.docUsages.length > 3 ? ` +${entry.docUsages.length - 3} more` : '';
  return `${labels.join(', ')}${extra}`;
}

/**
 * Workspace-backed Assets Manager state and handlers for `DocumentEditor.tsx`
 * (upload, insert at cursor, cross-document rename/replace, SVG sanitize/preset,
 * Approved-document guards, delete, and workspace-wide clean unused).
 */
export function useDocumentAssets({
  draft,
  libraryItems,
  workspaceAssets,
  activeSec,
  isCompact,
  textareaRef,
  updateDraft,
  onUpdateWorkspaceAssets,
  onCommitFigureChange,
  onRequestConfirm,
  onCloseCompactDrawer,
}: UseDocumentAssetsParams) {
  const assetIndex = useMemo(
    () => indexWorkspaceAssets(libraryItems, workspaceAssets, draft),
    [libraryItems, workspaceAssets, draft]
  );

  const handleUploadAssets = async (
    fileList: FileList | File[]
  ): Promise<AssetActionResult> => {
    const files = Array.from(fileList);
    if (files.length === 0) return { ok: false };

    let totalEstimatedChars = 0;
    for (const file of files) {
      const check = validateFigureFile(file);
      if (!check.ok) {
        return { ok: false, error: check.error || 'Unsupported figure file.' };
      }
      totalEstimatedChars += estimateBase64DataUriChars(file.size);
    }
    const budgetCheck = checkLocalStorageBudgetForChars(totalEstimatedChars);
    if (!budgetCheck.ok) {
      return {
        ok: false,
        error: budgetCheck.error || 'Not enough offline browser storage to upload figure.',
      };
    }

    try {
      const encoded = await Promise.all(
        files.map(async (f) => ({
          name: f.name,
          alt: deriveAltFromFilename(f.name),
          dataUri: await readFileAsDataUri(f),
        }))
      );
      let addedCount = 0;
      let reusedCount = 0;
      let nextAssets: FigureAssetMap = workspaceAssets;
      for (const item of encoded) {
        const reg = registerFigureAsset({
          name: item.name,
          alt: item.alt,
          dataUri: item.dataUri,
          assets: nextAssets,
        });
        nextAssets = reg.assets;
        if (reg.reused) reusedCount += 1;
        else addedCount += 1;
      }
      onUpdateWorkspaceAssets(nextAssets);
      const message =
        addedCount > 0 && reusedCount > 0
          ? `Uploaded ${addedCount} figure${addedCount === 1 ? '' : 's'} to workspace (${reusedCount} already existed).`
          : addedCount > 0
            ? `Uploaded ${addedCount} figure${addedCount === 1 ? '' : 's'} to workspace.`
            : `${reusedCount === 1 ? 'Figure is' : 'Figures are'} already in workspace.`;
      return { ok: true, message };
    } catch {
      return { ok: false, error: 'Could not read the selected figure. Please try again.' };
    }
  };

  const handleInsertAssetsAtCursor = (entries: DocumentAssetEntry[]) => {
    if (activeSec.type !== 'prose' || entries.length === 0) return;
    const snippet = buildInsertAssetMarkdown(entries);
    if (!snippet) return;
    const ta = textareaRef.current;
    const currentBody = activeSec.body || '';
    const selStart = ta ? ta.selectionStart : currentBody.length;
    const selEnd = ta ? ta.selectionEnd : currentBody.length;
    const { nextBody, nextCursorPos } = insertMarkdownBlockAtPosition(
      currentBody,
      selStart,
      selEnd,
      snippet
    );
    updateDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === activeSec.id ? { ...s, body: nextBody } : s
      ),
    }));
    if (isCompact) onCloseCompactDrawer();
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(nextCursorPos, nextCursorPos);
    });
  };

  const handleRenameAsset = (
    oldId: string,
    newName: string,
    onConfirmed?: (result: AssetActionResult) => void
  ): AssetActionResult => {
    const res = renameWorkspaceAsset(libraryItems, workspaceAssets, oldId, newName, draft);
    if (!res.ok) return { ok: false, error: res.error };
    if (res.newId === oldId) return { ok: true, nextId: oldId };

    const entry = assetIndex.entries.find((e) => e.id === oldId);
    const applyRename = (): AssetActionResult => {
      const applied = renameWorkspaceAsset(libraryItems, workspaceAssets, oldId, newName, draft);
      if (!applied.ok) return { ok: false, error: applied.error };
      if (!onCommitFigureChange(applied.items, applied.workspaceAssets)) {
        return { ok: false, error: 'The workspace changed. Reopen the folio before changing figures.' };
      }
      if (applied.activeDraft && applied.activeDraft !== draft) {
        updateDraft((prev) => ({ ...prev, sections: applied.activeDraft!.sections }));
      }
      const refNote =
        applied.updatedRefs > 0
          ? ` and updated ${applied.updatedRefs} reference${applied.updatedRefs === 1 ? '' : 's'} across ${applied.updatedDocs} folio${applied.updatedDocs === 1 ? '' : 's'}`
          : '';
      return {
        ok: true,
        nextId: applied.newId,
        message: `Renamed to "${applied.newId}"${refNote}.`,
      };
    };

    if (entry && entry.approvedDocCount > 0) {
      onRequestConfirm({
        title: 'Rename figure in Approved folio',
        message: `"${oldId}" is referenced in ${entry.approvedDocCount} Approved ${entry.approvedDocCount === 1 ? 'folio' : 'folios'} (${formatDocUsageSummary(entry)}). Renaming it to "${res.newId}" will update references across all referencing folios.`,
        confirmLabel: 'Rename everywhere',
        onConfirm: () => {
          onConfirmed?.(applyRename());
        },
      });
      return { ok: true, pendingConfirm: true };
    }

    return applyRename();
  };

  const handleReplaceAsset = async (
    assetId: string,
    file: File,
    onConfirmed?: (result: AssetActionResult) => void
  ): Promise<AssetActionResult> => {
    const check = validateFigureFile(file);
    if (!check.ok) return { ok: false, error: check.error || 'Unsupported figure file.' };

    const oldChars = workspaceAssets[assetId]?.length || 0;
    const estimatedNextChars = estimateBase64DataUriChars(file.size);
    const netDeltaChars = Math.max(0, estimatedNextChars - oldChars);
    if (netDeltaChars > 0) {
      const budgetCheck = checkLocalStorageBudgetForChars(netDeltaChars);
      if (!budgetCheck.ok) {
        return {
          ok: false,
          error: budgetCheck.error || 'Not enough offline browser storage to replace figure.',
        };
      }
    }

    try {
      const dataUri = await readFileAsDataUri(file);
      const preview = replaceWorkspaceAsset(libraryItems, workspaceAssets, assetId, dataUri, draft);
      if (!preview) return { ok: false, error: `Figure "${assetId}" was not found.` };

      const entry = assetIndex.entries.find((e) => e.id === assetId);
      const applyReplace = (): AssetActionResult => {
        const applied = replaceWorkspaceAsset(
          libraryItems,
          workspaceAssets,
          assetId,
          dataUri,
          draft
        );
        if (!applied) return { ok: false, error: `Figure "${assetId}" was not found.` };
        if (!onCommitFigureChange(applied.items, applied.workspaceAssets)) {
          return { ok: false, error: 'The workspace changed. Reopen the folio before changing figures.' };
        }
        if (applied.activeDraft && applied.activeDraft !== draft) {
          updateDraft((prev) => ({ ...prev, sections: applied.activeDraft!.sections }));
        }
        if (applied.extensionChanged) {
          const refNote =
            applied.updatedRefs > 0
              ? ` and updated ${applied.updatedRefs} reference${applied.updatedRefs === 1 ? '' : 's'} across ${applied.updatedDocs} folio${applied.updatedDocs === 1 ? '' : 's'}`
              : '';
          return {
            ok: true,
            nextId: applied.nextId,
            message: `Replaced "${assetId}" with "${applied.nextId}"${refNote}.`,
          };
        }
        const docNote =
          entry && entry.usedInDocCount > 1
            ? ` across ${entry.usedInDocCount} folios`
            : '';
        return { ok: true, nextId: assetId, message: `Replaced "${assetId}" in place${docNote}.` };
      };

      if (entry && entry.approvedDocCount > 0) {
        onRequestConfirm({
          title: 'Replace figure in Approved folio',
          message: `"${assetId}" is referenced in ${entry.approvedDocCount} Approved ${entry.approvedDocCount === 1 ? 'folio' : 'folios'} (${formatDocUsageSummary(entry)}). Replacing this figure updates it in every folio that uses it.`,
          confirmLabel: 'Replace everywhere',
          onConfirm: () => {
            onConfirmed?.(applyReplace());
          },
        });
        return { ok: true, pendingConfirm: true };
      }

      return applyReplace();
    } catch {
      return { ok: false, error: `Could not read "${file.name}". Please try again.` };
    }
  };

  const handleSvgAssetAction = (
    assetId: string,
    mode: 'sanitize' | 'preset',
    onConfirmed?: (result: AssetActionResult) => void
  ): AssetActionResult => {
    const currentUri = workspaceAssets[assetId];
    if (!currentUri) return { ok: false, error: `Figure "${assetId}" was not found.` };
    const decoded = decodeSvgDataUri(currentUri);
    if (!decoded) return { ok: false, error: `"${assetId}" is not a readable SVG figure.` };

    const result = mode === 'preset' ? applyDiagramPreset(decoded) : sanitizeDiagramSvg(decoded);
    if (!result.svg) {
      return {
        ok: false,
        error: `"${assetId}" has no usable SVG root (${summarizeDiagramSvgIssues(result.issues) || 'invalid SVG'}).`,
      };
    }

    const nextUri = encodeSvgDataUri(result.svg);
    const summary = summarizeDiagramSvgIssues(result.issues);
    const buildOkResult = (): AssetActionResult => {
      if (mode === 'preset') {
        return {
          ok: true,
          message: summary
            ? `Normative vector preset applied to "${assetId}" (removed ${summary}).`
            : `Normative vector preset applied to "${assetId}".`,
        };
      }
      return {
        ok: true,
        message: summary
          ? `Sanitized "${assetId}" (removed ${summary}).`
          : `"${assetId}" is already compliant with E05 §5.6.4.`,
      };
    };

    const applySvgUpdate = (): AssetActionResult => {
      onUpdateWorkspaceAssets({ ...workspaceAssets, [assetId]: nextUri });
      return buildOkResult();
    };

    const entry = assetIndex.entries.find((e) => e.id === assetId);
    if (entry && entry.approvedDocCount > 0 && nextUri !== currentUri) {
      const actionLabel = mode === 'preset' ? 'Apply normative vector preset' : 'Sanitize SVG';
      onRequestConfirm({
        title: `${actionLabel} in Approved folio`,
        message: `"${assetId}" is referenced in ${entry.approvedDocCount} Approved ${entry.approvedDocCount === 1 ? 'folio' : 'folios'} (${formatDocUsageSummary(entry)}). Updating this SVG modifies it everywhere it is referenced.`,
        confirmLabel: actionLabel,
        onConfirm: () => {
          onConfirmed?.(applySvgUpdate());
        },
      });
      return { ok: true, pendingConfirm: true };
    }

    return applySvgUpdate();
  };

  const handleRequestDeleteAsset = (
    entry: DocumentAssetEntry,
    onDone?: (message: string) => void
  ) => {
    const wsEntry = assetIndex.entries.find((e) => e.id === entry.id);
    const usedInDocs = wsEntry?.usedInDocCount ?? (entry.totalUsages > 0 ? 1 : 0);
    const approvedCount = wsEntry?.approvedDocCount ?? 0;
    const usageNote =
      usedInDocs > 0 && wsEntry
        ? ` It is referenced in ${usedInDocs} ${usedInDocs === 1 ? 'folio' : 'folios'} (${formatDocUsageSummary(wsEntry)})${
            approvedCount > 0
              ? ` — including ${approvedCount} Approved baseline${approvedCount === 1 ? '' : 's'}`
              : ''
          }. Deleting it from the workspace will break those links until updated or removed.`
        : ' It is not referenced in any folio.';
    onRequestConfirm({
      title: 'Delete figure',
      message: `Delete "${entry.id}" from the workspace?${usageNote}`,
      confirmLabel: 'Delete figure',
      onConfirm: () => {
        onUpdateWorkspaceAssets(deleteWorkspaceAssets(workspaceAssets, [entry.id]));
        onDone?.(`Deleted "${entry.id}" from workspace.`);
      },
    });
  };

  const handleRequestDeleteAssets = (
    entries: DocumentAssetEntry[],
    onDone?: (message: string) => void
  ) => {
    if (entries.length === 0) return;
    if (entries.length === 1) {
      handleRequestDeleteAsset(entries[0], onDone);
      return;
    }
    const wsEntries = entries.map(
      (e) => assetIndex.entries.find((w) => w.id === e.id) || null
    );
    const referencedCount = wsEntries.filter((e) => (e?.totalWorkspaceUsages ?? 0) > 0).length;
    const approvedAssetCount = wsEntries.filter((e) => (e?.approvedDocCount ?? 0) > 0).length;
    const usageNote =
      referencedCount > 0
        ? ` ${referencedCount} of them ${referencedCount === 1 ? 'is' : 'are'} currently referenced across workspace folios${
            approvedAssetCount > 0 ? ` (${approvedAssetCount} in Approved baselines)` : ''
          }; deleting will flag those links until updated or removed.`
        : ' None of them are referenced in any folio.';
    onRequestConfirm({
      title: `Delete ${entries.length} figures`,
      message: `Delete ${entries.length} selected figures from the workspace?${usageNote}`,
      confirmLabel: `Delete ${entries.length} figures`,
      onConfirm: () => {
        onUpdateWorkspaceAssets(
          deleteWorkspaceAssets(
            workspaceAssets,
            entries.map((e) => e.id)
          )
        );
        onDone?.(`Deleted ${entries.length} figures.`);
      },
    });
  };

  const handleRequestCleanUnused = (onDone?: (message: string) => void) => {
    const count = assetIndex.unusedAcrossWorkspaceCount;
    if (count === 0) return;
    onRequestConfirm({
      title: 'Clean unused figures',
      message: `Remove ${count} unused figure${count === 1 ? '' : 's'} not referenced by any folio in the workspace? Referenced figures will not be affected.`,
      confirmLabel: `Clean unused (${count})`,
      onConfirm: () => {
        const { workspaceAssets: nextAssets, removedIds } = removeUnusedWorkspaceAssets(
          libraryItems,
          workspaceAssets,
          draft
        );
        onUpdateWorkspaceAssets(nextAssets);
        onDone?.(
          `Removed ${removedIds.length} unused figure${removedIds.length === 1 ? '' : 's'} from workspace.`
        );
      },
    });
  };

  return {
    assetIndex,
    handleUploadAssets,
    handleInsertAssetsAtCursor,
    handleRenameAsset,
    handleReplaceAsset,
    handleSvgAssetAction,
    handleRequestDeleteAsset,
    handleRequestDeleteAssets,
    handleRequestCleanUnused,
  };
}
