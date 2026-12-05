import {
  applyRowSelection,
  ExplorerSelectionState,
  SelectionModifiers,
} from './workspaceSelection';

export const ASSETS_VIEW_KEY = 'pageworks-assets-view-v1';

export type AssetViewMode = 'list' | 'grid';

/** Reads the persisted file-explorer view preference (`list` or `grid`). */
export function getSavedAssetViewMode(): AssetViewMode {
  try {
    const raw = window.localStorage.getItem(ASSETS_VIEW_KEY);
    return raw === 'grid' ? 'grid' : 'list';
  } catch {
    return 'list';
  }
}

/** Persists the user's file-explorer view preference (`list` or `grid`). */
export function saveAssetViewMode(mode: AssetViewMode): void {
  try {
    window.localStorage.setItem(ASSETS_VIEW_KEY, mode);
  } catch {
    // Ignore storage unavailability in restricted browser contexts.
  }
}

/**
 * Applies file-explorer click / Ctrl+Click / Shift+Click selection rules for
 * document assets, optionally enforcing a maximum selection count (for example
 * 2 images for a side-by-side figure or 1 SVG for a diagram).
 */
export function applyAssetSelection(
  state: ExplorerSelectionState,
  clickedId: string,
  visibleIds: string[],
  modifiers: SelectionModifiers = {},
  maxCount?: number
): ExplorerSelectionState {
  const next = applyRowSelection(state, clickedId, visibleIds, modifiers);
  if (maxCount === undefined || next.selectedIds.size <= maxCount) {
    return next;
  }

  if (maxCount <= 1) {
    return {
      selectedIds: new Set([clickedId]),
      anchorId: clickedId,
    };
  }

  if (modifiers.shiftKey) {
    const anchor =
      state.anchorId && visibleIds.includes(state.anchorId) ? state.anchorId : clickedId;
    const anchorIdx = visibleIds.indexOf(anchor);
    const clickedIdx = visibleIds.indexOf(clickedId);
    const ordered = visibleIds.filter((id) => next.selectedIds.has(id));
    const sliced =
      clickedIdx >= anchorIdx ? ordered.slice(0, maxCount) : ordered.slice(-maxCount);
    return {
      selectedIds: new Set(sliced),
      anchorId: anchor,
    };
  }

  return state;
}
