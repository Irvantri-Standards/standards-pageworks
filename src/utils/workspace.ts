import { EMPTY_MARK } from './coverFields';
import { FigureAssetMap, WorkspaceItem } from '../types/pageworks';
import { runDocumentPreflight, runPresentationPreflight } from './preflight';
import { resolveEffectiveAssets } from './workspaceAssets';

export type WorkspaceSortKey = 'updated-desc' | 'title-asc' | 'code-asc';

export interface WorkspaceItemSummary {
  issueCount: number;
  topIssues: string[];
  unitCountLabel: string;
  version: string;
  owner: string;
}

export function getWorkspaceItemSummary(
  item: WorkspaceItem,
  workspaceAssets?: FigureAssetMap
): WorkspaceItemSummary {
  if (item.mode === '16:9 Presentation' && item.presentation) {
    const map = runPresentationPreflight(item.presentation);
    const issues: string[] = [];
    map.forEach((arr) => arr.forEach((it) => issues.push(it.msg)));
    const slideCount = item.presentation.slides.length;
    return {
      issueCount: issues.length,
      topIssues: issues.slice(0, 3),
      unitCountLabel: `${slideCount} slide${slideCount === 1 ? '' : 's'}`,
      version: item.presentation.version || EMPTY_MARK,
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
      assets: resolveEffectiveAssets(workspaceAssets, item.draft.assets),
    });
    const secCount = item.draft.sections.length;
    return {
      issueCount: result.allIssues.length,
      topIssues: result.allIssues.slice(0, 3).map((e) => e.item.msg),
      unitCountLabel: `${secCount} section${secCount === 1 ? '' : 's'}`,
      version: item.draft.cover['cov-version'] || EMPTY_MARK,
      owner: item.draft.cover['cov-owner'] || 'Unassigned',
    };
  }

  return {
    issueCount: 0,
    topIssues: [],
    unitCountLabel: item.mode === '16:9 Presentation' ? '1 slide' : '10 sections',
    version: EMPTY_MARK,
    owner: 'Unassigned',
  };
}

export interface WorkspaceSummaryCache {
  assets: FigureAssetMap | undefined;
  byItem: WeakMap<WorkspaceItem, WorkspaceItemSummary>;
}

export function buildWorkspaceSummaryMap(
  items: WorkspaceItem[],
  workspaceAssets?: FigureAssetMap,
  previousCache?: WorkspaceSummaryCache | null
): {
  summaryById: Map<string, WorkspaceItemSummary>;
  cache: WorkspaceSummaryCache;
} {
  const byItem =
    previousCache && previousCache.assets === workspaceAssets
      ? previousCache.byItem
      : new WeakMap<WorkspaceItem, WorkspaceItemSummary>();

  const summaryById = new Map<string, WorkspaceItemSummary>();

  for (const item of items) {
    let summary = byItem.get(item);
    if (!summary) {
      summary = getWorkspaceItemSummary(item, workspaceAssets);
      byItem.set(item, summary);
    }
    summaryById.set(item.id, summary);
  }

  return {
    summaryById,
    cache: {
      assets: workspaceAssets,
      byItem,
    },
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
      const matchM = opts.mode === 'all' || item.mode === opts.mode;
      const matchS = opts.status === 'all' || item.status === opts.status;
      if (!matchM || !matchS) return false;
      if (!q) return true;
      if (item.title.toLowerCase().includes(q) || item.code.toLowerCase().includes(q)) {
        return true;
      }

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

      return sectionText.includes(q);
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

export type LibraryStats = ReturnType<typeof computeLibraryStats>;

export function computeLibraryStatsFromSummaries(
  items: WorkspaceItem[],
  summaryById: Map<string, WorkspaceItemSummary>,
  workspaceAssets?: FigureAssetMap
): LibraryStats {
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
    const summary = summaryById.get(item.id) ?? getWorkspaceItemSummary(item, workspaceAssets);
    openCheckCount += summary.issueCount;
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

export function computeLibraryStats(
  items: WorkspaceItem[],
  workspaceAssets?: FigureAssetMap
) {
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
    openCheckCount += getWorkspaceItemSummary(item, workspaceAssets).issueCount;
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
