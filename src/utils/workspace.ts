import { WorkspaceItem } from '../types/pageworks';
import { runDocumentPreflight, runPresentationPreflight } from './preflight';

export type WorkspaceSortKey = 'updated-desc' | 'title-asc' | 'code-asc';

export interface WorkspaceItemSummary {
  issueCount: number;
  topIssues: string[];
  unitCountLabel: string;
  version: string;
  owner: string;
}

export function getWorkspaceItemSummary(item: WorkspaceItem): WorkspaceItemSummary {
  if (item.mode === '16:9 Presentation' && item.presentation) {
    const map = runPresentationPreflight(item.presentation);
    const issues: string[] = [];
    map.forEach((arr) => arr.forEach((it) => issues.push(it.msg)));
    const slideCount = item.presentation.slides.length;
    return {
      issueCount: issues.length,
      topIssues: issues.slice(0, 3),
      unitCountLabel: `${slideCount} slide${slideCount === 1 ? '' : 's'}`,
      version: item.presentation.version || 'v0.1.0',
      owner: item.presentation.owner || 'Unassigned',
    };
  }

  if (item.draft) {
    const result = runDocumentPreflight({
      cover: item.draft.cover,
      sections: item.draft.sections,
      distributionRows: item.draft.distributionRows,
      revisionRows: item.draft.revisionRows,
      distIncludePdf: item.draft.distIncludePdf ?? true,
      revIncludePdf: item.draft.revIncludePdf ?? true,
    });
    const secCount = item.draft.sections.length;
    return {
      issueCount: result.allIssues.length,
      topIssues: result.allIssues.slice(0, 3).map((e) => e.item.msg),
      unitCountLabel: `${secCount} section${secCount === 1 ? '' : 's'}`,
      version: item.draft.cover['cov-version'] || 'v0.1.0',
      owner: item.draft.cover['cov-owner'] || 'Unassigned',
    };
  }

  return {
    issueCount: 0,
    topIssues: [],
    unitCountLabel: item.mode === '16:9 Presentation' ? '1 slide' : '10 sections',
    version: 'v0.1.0',
    owner: 'Unassigned',
  };
}

export function filterAndSortWorkspaceItems(
  items: WorkspaceItem[],
  opts: {
    query: string;
    mode: string;
    status: string;
    sort: WorkspaceSortKey;
  }
): { item: WorkspaceItem; idx: number }[] {
  const q = opts.query.trim().toLowerCase();

  const matched = items
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => {
      const sectionText = Array.isArray(item.draft?.sections)
        ? item.draft.sections
            .map((s) => `${s.label || ''} ${s.body || ''}`)
            .join(' ')
            .toLowerCase()
        : Array.isArray(item.presentation?.slides)
          ? item.presentation.slides
              .map((s) => `${s.title || ''} ${s.body || ''}`)
              .join(' ')
              .toLowerCase()
          : '';

      const matchQ =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        sectionText.includes(q);
      const matchM = opts.mode === 'all' || item.mode === opts.mode;
      const matchS = opts.status === 'all' || item.status === opts.status;
      return matchQ && matchM && matchS;
    });

  return matched.sort((a, b) => {
    if (opts.sort === 'title-asc') {
      return a.item.title.localeCompare(b.item.title);
    }
    if (opts.sort === 'code-asc') {
      return a.item.code.localeCompare(b.item.code);
    }
    const ta = new Date(a.item.updatedAt || a.item.createdAt || 0).getTime();
    const tb = new Date(b.item.updatedAt || b.item.createdAt || 0).getTime();
    return tb - ta;
  });
}

export interface WorkspacePanelPrefs {
  leftAutoHide: boolean;
  leftWidth: number;
}

export const WORKSPACE_PANEL_PREFS_KEY = 'pageworks.workspace.panelPrefs.v1';
export const DEFAULT_LEFT_RAIL_WIDTH = 228;
export const MIN_LEFT_RAIL_WIDTH = 200;
export const MAX_LEFT_RAIL_WIDTH = 360;

export function clampLeftRailWidth(width: number): number {
  if (!Number.isFinite(width)) return DEFAULT_LEFT_RAIL_WIDTH;
  return Math.max(MIN_LEFT_RAIL_WIDTH, Math.min(MAX_LEFT_RAIL_WIDTH, Math.round(width)));
}

export function parseWorkspacePanelPrefs(raw: string | null): WorkspacePanelPrefs {
  if (!raw) {
    return { leftAutoHide: false, leftWidth: DEFAULT_LEFT_RAIL_WIDTH };
  }
  try {
    const parsed = JSON.parse(raw);
    return {
      leftAutoHide: Boolean(parsed?.leftAutoHide),
      leftWidth: clampLeftRailWidth(Number(parsed?.leftWidth)),
    };
  } catch {
    return { leftAutoHide: false, leftWidth: DEFAULT_LEFT_RAIL_WIDTH };
  }
}

export function loadWorkspacePanelPrefs(): WorkspacePanelPrefs {
  try {
    if (typeof localStorage === 'undefined') {
      return { leftAutoHide: false, leftWidth: DEFAULT_LEFT_RAIL_WIDTH };
    }
    return parseWorkspacePanelPrefs(localStorage.getItem(WORKSPACE_PANEL_PREFS_KEY));
  } catch {
    return { leftAutoHide: false, leftWidth: DEFAULT_LEFT_RAIL_WIDTH };
  }
}

export function saveWorkspacePanelPrefs(prefs: WorkspacePanelPrefs): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const normalized: WorkspacePanelPrefs = {
      leftAutoHide: Boolean(prefs.leftAutoHide),
      leftWidth: clampLeftRailWidth(prefs.leftWidth),
    };
    localStorage.setItem(WORKSPACE_PANEL_PREFS_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

export function computeLibraryStats(items: WorkspaceItem[]) {
  let formalCount = 0;
  let deckCount = 0;
  let approvedCount = 0;
  let openCheckCount = 0;
  const statusCounts: Record<string, number> = {
    Approved: 0,
    'In Review': 0,
    Draft: 0,
    Planned: 0,
    'Sync Required': 0,
    Deprecated: 0,
  };

  for (const item of items) {
    if (item.mode === '16:9 Presentation') deckCount += 1;
    else formalCount += 1;
    if (item.status === 'Approved') approvedCount += 1;
    if (item.status) {
      statusCounts[item.status] = (statusCounts[item.status] || 0) + 1;
    }
    openCheckCount += getWorkspaceItemSummary(item).issueCount;
  }

  return {
    total: items.length,
    formalCount,
    deckCount,
    approvedCount,
    openCheckCount,
    statusCounts,
  };
}
