import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { DocumentAssetEntry, getAssetStemAndExt } from '../utils/figureAssets';
import type { AssetActionResult } from './useDocumentAssets';

interface UseAssetRenameOptions {
  onRenameAsset: (
    oldId: string,
    newName: string,
    onConfirmed?: (res: AssetActionResult) => void
  ) => AssetActionResult;
  /** Runs after a successful rename, before the field closes. */
  onRenamed: (prevId: string, res: AssetActionResult) => void;
  focusActionsButton: (id: string) => void;
  recoverLostFocus: (id: string) => void;
}

export interface AssetRename {
  renamingId: string | null;
  draft: string;
  error: string | null;
  inputRef: React.RefObject<HTMLInputElement | null>;
  start: (entry: DocumentAssetEntry) => void;
  change: (draft: string) => void;
  commit: () => void;
  /** Closes the field and returns the focus to the actions button of `returnFocusId`. */
  finish: (returnFocusId: string) => void;
}

/** Inline rename field of the Figures panel: its draft, error and keyboard focus. */
export function useAssetRename({
  onRenameAsset,
  onRenamed,
  focusActionsButton,
  recoverLostFocus,
}: UseAssetRenameOptions): AssetRename {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  /** Figure whose actions button gets focus once the inline rename field is gone. */
  const returnIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (renamingId) {
      requestAnimationFrame(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      });
    }
  }, [renamingId]);

  // Runs before a confirmation dialog opens, which then returns focus to the same button.
  useLayoutEffect(() => {
    if (renamingId || !returnIdRef.current) return;
    focusActionsButton(returnIdRef.current);
    returnIdRef.current = null;
  }, [renamingId]);

  const start = (entry: DocumentAssetEntry) => {
    setError(null);
    setRenamingId(entry.id);
    setDraft(getAssetStemAndExt(entry.id, entry.dataUri).stem);
  };

  const change = (next: string) => {
    setDraft(next);
    setError(null);
  };

  const finish = (returnFocusId: string) => {
    returnIdRef.current = returnFocusId;
    setRenamingId(null);
    setError(null);
  };

  const commit = () => {
    if (!renamingId) return;
    const prevId = renamingId;
    const applyOutcome = (res: AssetActionResult, confirmed = false) => {
      if (!res.ok) {
        setError(res.error || 'Could not rename figure.');
        return;
      }
      onRenamed(prevId, res);
      const nextId = res.nextId || prevId;
      if (confirmed) recoverLostFocus(nextId);
      else finish(nextId);
    };
    const res = onRenameAsset(prevId, draft, (confirmedRes) => applyOutcome(confirmedRes, true));
    if (res.pendingConfirm) {
      finish(prevId);
      return;
    }
    applyOutcome(res);
  };

  return { renamingId, draft, error, inputRef, start, change, commit, finish };
}
