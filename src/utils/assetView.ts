import type { DocumentAssetEntry } from './figureAssets';
import { MAX_FIGURE_IMAGES } from './figures';
import {
  applyRowSelection,
  ExplorerSelectionState,
  SelectionModifiers,
} from './workspaceSelection';

export const ASSETS_VIEW_KEY = 'pageworks-assets-view-v1';

/** Custom DataTransfer MIME type used when dragging an asset from the Assets rail into the editor. */
export const ASSET_DRAG_MIME = 'application/x-pageworks-asset-id';

export type AssetViewMode = 'list' | 'grid';

export type AssetFilterTab = 'all' | 'unused' | 'issues';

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

/** Returns true when an asset has a normative E05 Press PDF or SVG sanitization warning. */
export function hasAssetWarning(entry: Pick<DocumentAssetEntry, 'isRaster' | 'svgNeedsSanitize' | 'format'>): boolean {
  return Boolean(
    entry.svgNeedsSanitize ||
      entry.isRaster ||
      entry.format === 'unsupported' ||
      entry.format === 'malformed'
  );
}

/** Counts uploaded assets that carry a normative Press PDF or SVG sanitization warning. */
export function countAssetIssues(
  entries: ReadonlyArray<Pick<DocumentAssetEntry, 'isRaster' | 'svgNeedsSanitize' | 'format'>>
): number {
  let count = 0;
  for (const entry of entries) {
    if (hasAssetWarning(entry)) count += 1;
  }
  return count;
}

/** Filters uploaded assets by status tab (`all` | `unused` | `issues`) and filename/usage query. */
export function filterAssetEntries<
  T extends DocumentAssetEntry & {
    totalWorkspaceUsages?: number;
    docUsages?: ReadonlyArray<{ code: string; title: string }>;
  },
>(
  entries: ReadonlyArray<T>,
  query: string,
  filter: AssetFilterTab = 'all'
): T[] {
  const q = query.trim().toLowerCase();
  return entries.filter((entry) => {
    const usageCount =
      typeof entry.totalWorkspaceUsages === 'number'
        ? entry.totalWorkspaceUsages
        : entry.totalUsages;
    if (filter === 'unused' && usageCount > 0) return false;
    if (filter === 'issues' && !hasAssetWarning(entry)) return false;
    if (!q) return true;
    if (entry.id.toLowerCase().includes(q)) return true;
    if (entry.format.toLowerCase().includes(q)) return true;
    if (entry.usages.some((u) => u.sectionLabel.toLowerCase().includes(q))) return true;
    if (
      entry.docUsages?.some(
        (d) => d.code.toLowerCase().includes(q) || d.title.toLowerCase().includes(q)
      )
    ) {
      return true;
    }
    return false;
  });
}

/** Label of a status filter, with its count where one applies. */
export function assetFilterLabel(tab: AssetFilterTab, unusedCount: number, issueCount: number): string {
  if (tab === 'unused') return `Unused (${unusedCount})`;
  if (tab === 'issues') return `Issues (${issueCount})`;
  return 'All';
}

/** Falls back to `all` when the chosen status filter no longer matches any asset. */
export function availableFilterTab(
  tab: AssetFilterTab,
  unusedCount: number,
  issueCount: number
): AssetFilterTab {
  if (tab === 'unused' && unusedCount === 0) return 'all';
  if (tab === 'issues' && issueCount === 0) return 'all';
  return tab;
}

/** Short format name shown on an asset, for example `JPG` or `SVG`. */
export function assetFormatLabel(format: DocumentAssetEntry['format']): string {
  return format === 'jpeg' ? 'JPG' : format.toUpperCase();
}

/** Counts the folios that use an asset, without the open one. */
export function countOtherFolios(
  docUsages: ReadonlyArray<{ docId: string }>,
  currentDocId?: string
): number {
  return docUsages.filter((d) => !currentDocId || d.docId !== currentDocId).length;
}

/**
 * Assets that a drag or Enter on `entry` places in the text: the whole selection when it holds
 * `entry` and fits one figure (`E05 §5.6.3`), otherwise only `entry`.
 */
export function figuresToPlace<T extends { id: string }>(entry: T, selected: T[]): T[] {
  return selected.length <= MAX_FIGURE_IMAGES && selected.some((item) => item.id === entry.id)
    ? selected
    : [entry];
}

/** Computes the next keyboard-focused asset index for Arrow/Home/End navigation. */
export function nextAssetFocusIndex(
  currentIndex: number,
  key: 'ArrowDown' | 'ArrowUp' | 'Home' | 'End',
  total: number
): number {
  if (total <= 0) return -1;
  if (key === 'Home') return 0;
  if (key === 'End') return total - 1;
  if (currentIndex < 0 || currentIndex >= total) {
    return key === 'ArrowDown' ? 0 : total - 1;
  }
  if (key === 'ArrowDown') return Math.min(total - 1, currentIndex + 1);
  return Math.max(0, currentIndex - 1);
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
