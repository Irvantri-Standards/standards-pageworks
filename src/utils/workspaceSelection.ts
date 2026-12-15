export interface ExplorerSelectionState {
  selectedIds: Set<string>;
  anchorId: string | null;
}

export interface SelectionModifiers {
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
}

export interface SelectionRect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type MarqueeMode = 'replace' | 'add' | 'toggle';

export function clearSelection(): ExplorerSelectionState {
  return {
    selectedIds: new Set<string>(),
    anchorId: null,
  };
}

export function selectAllVisible(visibleIds: string[]): ExplorerSelectionState {
  return {
    selectedIds: new Set(visibleIds),
    anchorId: visibleIds[0] ?? null,
  };
}

export function applyRowSelection(
  state: ExplorerSelectionState,
  clickedId: string,
  visibleIds: string[],
  modifiers: SelectionModifiers = {}
): ExplorerSelectionState {
  const clickedIdx = visibleIds.indexOf(clickedId);
  if (clickedIdx === -1) return state;

  const isAdditive = Boolean(modifiers.ctrlKey || modifiers.metaKey);
  const isRange = Boolean(modifiers.shiftKey);

  if (isRange) {
    const anchor =
      state.anchorId && visibleIds.includes(state.anchorId) ? state.anchorId : clickedId;
    const anchorIdx = visibleIds.indexOf(anchor);
    const start = Math.min(anchorIdx, clickedIdx);
    const end = Math.max(anchorIdx, clickedIdx);
    const slice = visibleIds.slice(start, end + 1);

    const nextIds = isAdditive ? new Set(state.selectedIds) : new Set<string>();
    for (const id of slice) {
      nextIds.add(id);
    }

    return {
      selectedIds: nextIds,
      anchorId: anchor,
    };
  }

  if (isAdditive) {
    const nextIds = new Set(state.selectedIds);
    if (nextIds.has(clickedId)) {
      nextIds.delete(clickedId);
    } else {
      nextIds.add(clickedId);
    }
    return {
      selectedIds: nextIds,
      anchorId: clickedId,
    };
  }

  return {
    selectedIds: new Set([clickedId]),
    anchorId: clickedId,
  };
}

export function normalizeRect(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): SelectionRect {
  return {
    left: Math.min(x1, x2),
    top: Math.min(y1, y2),
    right: Math.max(x1, x2),
    bottom: Math.max(y1, y2),
  };
}

export function rectsIntersect(a: SelectionRect, b: SelectionRect): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

export function getMarqueeMode(modifiers: SelectionModifiers): MarqueeMode {
  if (modifiers.ctrlKey || modifiers.metaKey) return 'toggle';
  if (modifiers.shiftKey) return 'add';
  return 'replace';
}

export function applyMarqueeSelection(
  baseIds: Set<string>,
  hitIds: string[],
  mode: MarqueeMode
): Set<string> {
  if (mode === 'replace') {
    return new Set(hitIds);
  }
  if (mode === 'add') {
    const next = new Set(baseIds);
    for (const id of hitIds) next.add(id);
    return next;
  }
  // toggle (Ctrl/Cmd + marquee drag): symmetric toggle against base selection
  const next = new Set(baseIds);
  for (const id of hitIds) {
    if (baseIds.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
  }
  return next;
}

export function areSelectionsEqual(
  a: ExplorerSelectionState,
  b: ExplorerSelectionState
): boolean {
  if (a.anchorId !== b.anchorId) return false;
  if (a.selectedIds.size !== b.selectedIds.size) return false;
  for (const id of a.selectedIds) {
    if (!b.selectedIds.has(id)) return false;
  }
  return true;
}

export function reconcileSelection(
  state: ExplorerSelectionState,
  visibleIds: string[]
): ExplorerSelectionState {
  if (state.selectedIds.size === 0 && state.anchorId === null) {
    return state;
  }
  const visibleSet = new Set(visibleIds);
  const nextIds = new Set<string>();
  for (const id of state.selectedIds) {
    if (visibleSet.has(id)) nextIds.add(id);
  }

  let nextAnchor: string | null =
    state.anchorId && visibleSet.has(state.anchorId) ? state.anchorId : null;
  if (!nextAnchor && nextIds.size > 0) {
    nextAnchor = visibleIds.find((id) => nextIds.has(id)) ?? null;
  }

  const nextState: ExplorerSelectionState = {
    selectedIds: nextIds,
    anchorId: nextAnchor,
  };
  if (areSelectionsEqual(state, nextState)) {
    return state;
  }

  return nextState;
}
