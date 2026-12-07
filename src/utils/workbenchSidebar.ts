export type WorkbenchSidebarPanel =
  | 'search'
  | 'document'
  | 'outline'
  | 'folios'
  | 'figures';

export interface WorkbenchSidebarState {
  activePanel: WorkbenchSidebarPanel | null;
  isPinned: boolean;
}

export interface OmnisearchEntry {
  id: string;
  group: 'actions' | 'folios' | 'clauses' | 'figures';
  code?: string;
  title: string;
  subtitle?: string;
  badge?: string;
  badgeTone?: 'warning' | 'muted';
  searchText: string;
  targetPanel?: WorkbenchSidebarPanel;
  onSelect: () => void;
}

export const INITIAL_WORKBENCH_SIDEBAR_STATE: WorkbenchSidebarState = {
  activePanel: 'outline',
  isPinned: true,
};

export function toggleSidebarPanel(
  state: WorkbenchSidebarState,
  panel: WorkbenchSidebarPanel
): WorkbenchSidebarState {
  if (state.activePanel === panel) {
    return { ...state, activePanel: null };
  }
  return { ...state, activePanel: panel };
}

export function toggleSidebarPin(state: WorkbenchSidebarState): WorkbenchSidebarState {
  if (state.isPinned) {
    return { activePanel: null, isPinned: false };
  }
  return {
    activePanel: state.activePanel ?? 'outline',
    isPinned: true,
  };
}

export function openOmnisearchPanel(
  state: WorkbenchSidebarState
): WorkbenchSidebarState {
  return { ...state, activePanel: 'search' };
}

export function shouldAutoFocusOmnisearch(params: {
  isOpen: boolean;
  activePanel: WorkbenchSidebarPanel | null;
  openedByInputFocus: boolean;
  searchInputIsActive: boolean;
}): boolean {
  if (!params.isOpen || params.activePanel !== 'search') return false;
  if (params.openedByInputFocus || params.searchInputIsActive) return false;
  return true;
}

export function pinSidebarPanel(
  _state: WorkbenchSidebarState,
  panel: WorkbenchSidebarPanel
): WorkbenchSidebarState {
  return { activePanel: panel, isPinned: true };
}

export function dismissFloatingSidebar(
  state: WorkbenchSidebarState
): WorkbenchSidebarState {
  if (!state.isPinned && state.activePanel !== null) {
    return { ...state, activePanel: null };
  }
  return state;
}

export function isDrawerFloating(
  state: WorkbenchSidebarState,
  compact: boolean
): boolean {
  if (state.activePanel === null) return false;
  return compact || !state.isPinned;
}

export function filterOmnisearchEntries<T extends Pick<OmnisearchEntry, 'title' | 'code' | 'subtitle' | 'searchText'>>(
  entries: T[],
  rawQuery: string
): T[] {
  const tokens = rawQuery
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean);
  if (tokens.length === 0) return entries;
  return entries.filter((entry) => {
    const haystack = `${entry.code || ''} ${entry.title} ${entry.subtitle || ''} ${entry.searchText}`.toLowerCase();
    return tokens.every((tok) => haystack.includes(tok));
  });
}
