export type WorkbenchRightPanel = 'preview' | 'preflight' | 'export';

export interface WorkbenchRightSidebarState {
  activePanel: WorkbenchRightPanel | null;
  isPinned: boolean;
}

export const INITIAL_RIGHT_SIDEBAR_STATE: WorkbenchRightSidebarState = {
  activePanel: 'preview',
  isPinned: true,
};

export function toggleRightSidebarPanel(
  state: WorkbenchRightSidebarState,
  panel: WorkbenchRightPanel
): WorkbenchRightSidebarState {
  if (state.activePanel === panel) {
    return { ...state, activePanel: null };
  }
  return { ...state, activePanel: panel };
}

export function toggleRightSidebarPin(
  state: WorkbenchRightSidebarState
): WorkbenchRightSidebarState {
  if (state.isPinned) {
    return { activePanel: null, isPinned: false };
  }
  return {
    activePanel: state.activePanel ?? 'preview',
    isPinned: true,
  };
}

export function openRightSidebarPanel(
  state: WorkbenchRightSidebarState,
  panel: WorkbenchRightPanel
): WorkbenchRightSidebarState {
  return { ...state, activePanel: panel };
}

export function pinRightSidebarPanel(
  _state: WorkbenchRightSidebarState,
  panel: WorkbenchRightPanel
): WorkbenchRightSidebarState {
  return { activePanel: panel, isPinned: true };
}

export function dismissFloatingRightSidebar(
  state: WorkbenchRightSidebarState
): WorkbenchRightSidebarState {
  if (!state.isPinned && state.activePanel !== null) {
    return { activePanel: null, isPinned: false };
  }
  return state;
}

export function isRightDrawerFloating(
  state: WorkbenchRightSidebarState,
  compact: boolean
): boolean {
  if (state.activePanel === null) return false;
  return compact || !state.isPinned;
}
