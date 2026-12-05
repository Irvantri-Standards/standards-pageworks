import { useMemo, type MutableRefObject } from 'react';
import { ConfirmDialogConfig, DocumentSection, FormalDocumentDraft } from '../types/pageworks';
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
  deleteDocumentAsset,
  DocumentAssetEntry,
  indexDocumentAssets,
  insertMarkdownBlockAtPosition,
  removeUnusedDocumentAssets,
  renameDocumentAsset,
  replaceDocumentAsset,
} from '../utils/figureAssets';
import { checkLocalStorageBudgetForChars } from '../utils/storage';

/** Outcome reported back to the Assets Manager for inline status/error notices. */
export interface AssetActionResult {
  ok: boolean;
  message?: string;
  error?: string;
}

export interface UseDocumentAssetsParams {
  draft: FormalDocumentDraft;
  activeSec: DocumentSection;
  isCompact: boolean;
  textareaRef: MutableRefObject<HTMLTextAreaElement | null>;
  updateDraft: (updater: (prev: FormalDocumentDraft) => FormalDocumentDraft) => void;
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

/**
 * Document Assets Manager state and handlers (upload, insert at cursor, rename,
 * replace, SVG sanitize/preset, delete, clean unused) for `DocumentEditor.tsx`.
 */
export function useDocumentAssets({
  draft,
  activeSec,
  isCompact,
  textareaRef,
  updateDraft,
  onRequestConfirm,
  onCloseCompactDrawer,
}: UseDocumentAssetsParams) {
  const assetIndex = useMemo(
    () => indexDocumentAssets(draft.sections, draft.assets),
    [draft.sections, draft.assets]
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
    const budgetCheck = checkLocalStorageBudgetForChars(totalEstimatedChars * 2);
    if (!budgetCheck.ok) {
      return {
        ok: false,
        error: budgetCheck.error || 'Not enough offline browser storage to upload file.',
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
      let previewAssets = draft.assets;
      for (const item of encoded) {
        const reg = registerFigureAsset({
          name: item.name,
          alt: item.alt,
          dataUri: item.dataUri,
          assets: previewAssets,
        });
        previewAssets = reg.assets;
        if (reg.reused) reusedCount += 1;
        else addedCount += 1;
      }
      updateDraft((prev) => {
        let nextAssets = prev.assets;
        for (const item of encoded) {
          const reg = registerFigureAsset({
            name: item.name,
            alt: item.alt,
            dataUri: item.dataUri,
            assets: nextAssets,
          });
          nextAssets = reg.assets;
        }
        return { ...prev, ...(nextAssets ? { assets: nextAssets } : {}) };
      });
      const message =
        addedCount > 0 && reusedCount > 0
          ? `Uploaded ${addedCount} file${addedCount === 1 ? '' : 's'} (${reusedCount} already existed).`
          : addedCount > 0
            ? `Uploaded ${addedCount} file${addedCount === 1 ? '' : 's'}.`
            : `${reusedCount === 1 ? 'File is' : 'Files are'} already uploaded in this document.`;
      return { ok: true, message };
    } catch {
      return { ok: false, error: 'Could not read the selected file. Please try again.' };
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
    newName: string
  ): AssetActionResult => {
    const res = renameDocumentAsset(draft.sections, draft.assets, oldId, newName);
    if (!res.ok) return { ok: false, error: res.error };
    if (res.newId === oldId) return { ok: true };
    updateDraft((prev) => {
      const applied = renameDocumentAsset(prev.sections, prev.assets, oldId, newName);
      if (!applied.ok) return prev;
      return { ...prev, sections: applied.sections, assets: applied.assets };
    });
    const refNote =
      res.updatedRefs > 0
        ? ` and updated ${res.updatedRefs} reference${res.updatedRefs === 1 ? '' : 's'}`
        : '';
    return { ok: true, message: `Renamed to "${res.newId}"${refNote}.` };
  };

  const handleReplaceAsset = async (
    assetId: string,
    file: File
  ): Promise<AssetActionResult> => {
    const check = validateFigureFile(file);
    if (!check.ok) return { ok: false, error: check.error || 'Unsupported figure file.' };

    const oldChars = draft.assets?.[assetId]?.length || 0;
    const estimatedNextChars = estimateBase64DataUriChars(file.size);
    const netDeltaChars = Math.max(0, estimatedNextChars - oldChars);
    if (netDeltaChars > 0) {
      const budgetCheck = checkLocalStorageBudgetForChars(netDeltaChars * 2);
      if (!budgetCheck.ok) {
        return {
          ok: false,
          error: budgetCheck.error || 'Not enough offline browser storage to replace file.',
        };
      }
    }

    try {
      const dataUri = await readFileAsDataUri(file);
      const preview = replaceDocumentAsset(draft.sections, draft.assets, assetId, dataUri);
      if (!preview) return { ok: false, error: `Asset "${assetId}" was not found.` };

      updateDraft((prev) => {
        const applied = replaceDocumentAsset(prev.sections, prev.assets, assetId, dataUri);
        if (!applied) return prev;
        return { ...prev, sections: applied.sections, assets: applied.assets };
      });

      if (preview.extensionChanged) {
        const refNote =
          preview.updatedRefs > 0
            ? ` and updated ${preview.updatedRefs} reference${preview.updatedRefs === 1 ? '' : 's'}`
            : '';
        return {
          ok: true,
          message: `Replaced "${assetId}" with "${preview.nextId}"${refNote}.`,
        };
      }
      return { ok: true, message: `Replaced "${assetId}" in place.` };
    } catch {
      return { ok: false, error: `Could not read "${file.name}". Please try again.` };
    }
  };

  const handleSvgAssetAction = (
    assetId: string,
    mode: 'sanitize' | 'preset'
  ): AssetActionResult => {
    const currentUri = draft.assets?.[assetId];
    if (!currentUri) return { ok: false, error: `Asset "${assetId}" was not found.` };
    const decoded = decodeSvgDataUri(currentUri);
    if (!decoded) return { ok: false, error: `"${assetId}" is not a readable SVG file.` };

    const result = mode === 'preset' ? applyDiagramPreset(decoded) : sanitizeDiagramSvg(decoded);
    if (!result.svg) {
      return {
        ok: false,
        error: `"${assetId}" has no usable SVG root (${summarizeDiagramSvgIssues(result.issues) || 'invalid SVG'}).`,
      };
    }

    const nextUri = encodeSvgDataUri(result.svg);
    updateDraft((prev) => {
      if (!prev.assets || !Object.prototype.hasOwnProperty.call(prev.assets, assetId)) return prev;
      return { ...prev, assets: { ...prev.assets, [assetId]: nextUri } };
    });

    const summary = summarizeDiagramSvgIssues(result.issues);
    if (mode === 'preset') {
      return {
        ok: true,
        message: summary
          ? `Diagram preset applied to "${assetId}" (removed ${summary}).`
          : `Diagram preset applied to "${assetId}".`,
      };
    }
    return {
      ok: true,
      message: summary
        ? `Sanitized "${assetId}" (removed ${summary}).`
        : `"${assetId}" is already compliant with E05 §5.6.4.`,
    };
  };

  const handleRequestDeleteAsset = (entry: DocumentAssetEntry) => {
    const usageNote =
      entry.totalUsages > 0
        ? ` It is referenced ${entry.totalUsages} time${entry.totalUsages === 1 ? '' : 's'} (${entry.usages.map((u) => u.sectionLabel).join(', ')}). Deleting it will flag those links until updated or removed.`
        : ' It is not referenced in any section.';
    onRequestConfirm({
      title: 'Delete uploaded file',
      message: `Delete "${entry.id}" from this document?${usageNote}`,
      confirmLabel: 'Delete file',
      onConfirm: () => {
        updateDraft((prev) => {
          const nextAssets = deleteDocumentAsset(prev.assets, entry.id);
          const { assets: _ignored, ...rest } = prev;
          return nextAssets ? { ...rest, assets: nextAssets } : rest;
        });
      },
    });
  };

  const handleRequestDeleteAssets = (entries: DocumentAssetEntry[]) => {
    if (entries.length === 0) return;
    if (entries.length === 1) {
      handleRequestDeleteAsset(entries[0]);
      return;
    }
    const referencedCount = entries.filter((e) => e.totalUsages > 0).length;
    const usageNote =
      referencedCount > 0
        ? ` ${referencedCount} of them ${referencedCount === 1 ? 'is' : 'are'} currently referenced in sections; deleting will flag those links until updated or removed.`
        : ' None of them are referenced in any section.';
    onRequestConfirm({
      title: `Delete ${entries.length} uploaded files`,
      message: `Delete ${entries.length} selected files from this document?${usageNote}`,
      confirmLabel: `Delete ${entries.length} files`,
      onConfirm: () => {
        updateDraft((prev) => {
          let nextAssets = prev.assets;
          for (const entry of entries) {
            nextAssets = deleteDocumentAsset(nextAssets, entry.id);
          }
          const { assets: _ignored, ...rest } = prev;
          return nextAssets ? { ...rest, assets: nextAssets } : rest;
        });
      },
    });
  };

  const handleRequestCleanUnused = () => {
    const count = assetIndex.unusedCount;
    if (count === 0) return;
    onRequestConfirm({
      title: 'Clean up unused files',
      message: `Remove ${count} unused uploaded file${count === 1 ? '' : 's'} from this document? Referenced figures will not be affected.`,
      confirmLabel: `Remove ${count} unused`,
      onConfirm: () => {
        updateDraft((prev) => {
          const { assets: nextAssets } = removeUnusedDocumentAssets(prev.sections, prev.assets);
          const { assets: _ignored, ...rest } = prev;
          return nextAssets ? { ...rest, assets: nextAssets } : rest;
        });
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
