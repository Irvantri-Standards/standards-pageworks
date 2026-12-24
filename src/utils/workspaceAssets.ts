import {
  DocumentSection,
  FigureAssetMap,
  FormalDocumentDraft,
  WorkspaceItem,
} from '../types/pageworks';
import { auditSvgFigureSrc, summarizeDiagramSvgIssues } from './diagramSvg';
import {
  classifyFigureSrc,
  collectReferencedFigureAssetIds,
  FIGURE_ASSET_PREFIX,
  getFigureAssetId,
  sanitizeFigureAssetMap,
} from './figures';
import {
  AssetUsageRef,
  DocumentAssetEntry,
  DocumentAssetIndex,
  estimateDataUriDecodedBytes,
  getAssetStemAndExt,
  normalizeRenamedAssetId,
  rewriteAssetRefInSections,
} from './figureAssets';

export interface WorkspaceAssetDocUsage {
  docId: string;
  code: string;
  title: string;
  status: string;
  isApproved: boolean;
  count: number;
  sections: AssetUsageRef[];
}

export interface WorkspaceAssetEntry extends DocumentAssetEntry {
  docUsages: WorkspaceAssetDocUsage[];
  usedInDocCount: number;
  approvedDocCount: number;
  totalWorkspaceUsages: number;
}

export interface WorkspaceAssetIndex extends Omit<DocumentAssetIndex, 'entries'> {
  entries: WorkspaceAssetEntry[];
  usedAcrossWorkspaceCount: number;
  unusedAcrossWorkspaceCount: number;
}

export type WorkspaceAssetFilter = 'all' | 'used' | 'unused' | 'issues';

const ASSET_IMAGE_REF_RE = /!\[([^\]]*)\]\((asset:[^)\s]+)(\s+"[^"]*")?\)/gi;

function formatShortSectionLabel(sec: DocumentSection): string {
  if (sec.group === 'chapters' && sec.num) return `Ch. ${sec.num}`;
  const appM = /^Appendix\s+([A-Z])/i.exec(sec.label || '');
  if (appM) return `App. ${appM[1].toUpperCase()}`;
  return sec.label || sec.id;
}

function scanSectionUsages(sections: DocumentSection[]): Map<string, AssetUsageRef[]> {
  const usageByAsset = new Map<string, Map<string, AssetUsageRef>>();
  for (const sec of sections) {
    if (sec.type !== 'prose' || !sec.body || !/asset:/i.test(sec.body)) continue;
    const lines = sec.body.split('\n');
    let inFence = false;
    for (let i = 0; i < lines.length; i++) {
      const trimmed = lines[i].trim();
      if (/^```/.test(trimmed)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
      for (const m of lines[i].matchAll(ASSET_IMAGE_REF_RE)) {
        const assetId = getFigureAssetId(m[2]);
        if (!assetId) continue;
        let secMap = usageByAsset.get(assetId);
        if (!secMap) {
          secMap = new Map();
          usageByAsset.set(assetId, secMap);
        }
        const existing = secMap.get(sec.id);
        if (existing) {
          existing.count += 1;
        } else {
          secMap.set(sec.id, {
            sectionId: sec.id,
            sectionLabel: formatShortSectionLabel(sec),
            lineIdx: i,
            count: 1,
          });
        }
      }
    }
  }
  const out = new Map<string, AssetUsageRef[]>();
  usageByAsset.forEach((secMap, id) => {
    out.set(id, Array.from(secMap.values()));
  });
  return out;
}

/**
 * Resolves the effective asset map for rendering/preflight by layering the global
 * workspace store with any legacy per-document `draft.assets` fallback.
 */
export function resolveEffectiveAssets(
  workspaceAssets?: FigureAssetMap,
  legacyDraftAssets?: FigureAssetMap
): FigureAssetMap | undefined {
  const hasGlobal = Boolean(workspaceAssets && Object.keys(workspaceAssets).length > 0);
  const hasLegacy = Boolean(legacyDraftAssets && Object.keys(legacyDraftAssets).length > 0);
  if (!hasGlobal && !hasLegacy) return undefined;
  if (!hasLegacy) return workspaceAssets;
  if (!hasGlobal) return legacyDraftAssets;
  return { ...legacyDraftAssets, ...workspaceAssets };
}

/**
 * Merges incoming assets into the global workspace asset map without overwriting
 * existing different files. Identical payloads reuse the existing ID; colliding IDs
 * with different bytes are allocated a unique suffix and rewritten in `sections`.
 */
export function mergeAssetsIntoWorkspace(
  workspaceAssets: FigureAssetMap,
  incomingAssets: FigureAssetMap | undefined,
  sections?: DocumentSection[]
): {
  workspaceAssets: FigureAssetMap;
  sections: DocumentSection[] | undefined;
  remappedIds: Record<string, string>;
  addedCount: number;
  reusedCount: number;
} {
  const cleanIncoming = sanitizeFigureAssetMap(incomingAssets);
  if (!cleanIncoming) {
    return {
      workspaceAssets,
      sections,
      remappedIds: {},
      addedCount: 0,
      reusedCount: 0,
    };
  }

  let nextWorkspace: FigureAssetMap = { ...workspaceAssets };
  let nextSections = sections;
  const remappedIds: Record<string, string> = {};
  let addedCount = 0;
  let reusedCount = 0;

  for (const [rawId, uri] of Object.entries(cleanIncoming)) {
    const existingExact = Object.entries(nextWorkspace).find(([, val]) => val === uri);
    if (existingExact) {
      reusedCount += 1;
      if (existingExact[0] !== rawId) {
        remappedIds[rawId] = existingExact[0];
      }
      continue;
    }

    let targetId = rawId;
    if (Object.prototype.hasOwnProperty.call(nextWorkspace, targetId)) {
      const { stem, ext } = getAssetStemAndExt(rawId, uri);
      let suffix = 2;
      while (Object.prototype.hasOwnProperty.call(nextWorkspace, `${stem}-${suffix}${ext}`)) {
        suffix += 1;
      }
      targetId = `${stem}-${suffix}${ext}`;
      remappedIds[rawId] = targetId;
    }

    nextWorkspace = { ...nextWorkspace, [targetId]: uri };
    addedCount += 1;
  }

  if (nextSections && Object.keys(remappedIds).length > 0) {
    // Rename in two passes: a new name can also be the old name of another figure.
    const renames = Object.entries(remappedIds).map(([oldId, newId], i) => [oldId, `pw-rename-${i}`, newId]);
    for (const [oldId, tempId] of renames) {
      nextSections = rewriteAssetRefInSections(nextSections, oldId, tempId).sections;
    }
    for (const [, tempId, newId] of renames) {
      nextSections = rewriteAssetRefInSections(nextSections, tempId, newId).sections;
    }
  }

  return {
    workspaceAssets: nextWorkspace,
    sections: nextSections,
    remappedIds,
    addedCount,
    reusedCount,
  };
}

/**
 * Losslessly migrates legacy per-document `draft.assets` from workspace library items
 * into the global workspace asset store and strips duplicate per-document copies.
 */
export function migrateLegacyLibraryAssets(
  items: WorkspaceItem[],
  workspaceAssets: FigureAssetMap
): {
  items: WorkspaceItem[];
  workspaceAssets: FigureAssetMap;
  migratedDocs: number;
  addedAssets: number;
} {
  let nextWorkspace = workspaceAssets;
  let migratedDocs = 0;
  let addedAssets = 0;

  const nextItems = items.map((item) => {
    if (item.mode !== 'Formal Document' || !item.draft?.assets) return item;
    const keys = Object.keys(item.draft.assets);
    if (keys.length === 0) {
      const { assets: _empty, ...restDraft } = item.draft;
      return { ...item, draft: restDraft };
    }
    const merged = mergeAssetsIntoWorkspace(
      nextWorkspace,
      item.draft.assets,
      item.draft.sections
    );
    nextWorkspace = merged.workspaceAssets;
    addedAssets += merged.addedCount;
    migratedDocs += 1;
    const { assets: _stripped, ...restDraft } = item.draft;
    return {
      ...item,
      draft: {
        ...restDraft,
        sections: merged.sections || restDraft.sections,
      },
    };
  });

  return {
    items: migratedDocs > 0 ? nextItems : items,
    workspaceAssets: nextWorkspace,
    migratedDocs,
    addedAssets,
  };
}

/**
 * Indexes every asset in the global workspace store alongside its usages across all
 * workspace documents (and active draft sections when editing a document).
 */
export function indexWorkspaceAssets(
  items: WorkspaceItem[],
  workspaceAssets: FigureAssetMap,
  activeDraft?: FormalDocumentDraft | null
): WorkspaceAssetIndex {
  const effectiveMap = resolveEffectiveAssets(workspaceAssets, activeDraft?.assets) || {};
  const docUsagesByAsset = new Map<string, WorkspaceAssetDocUsage[]>();
  const activeSecUsagesByAsset = activeDraft
    ? scanSectionUsages(activeDraft.sections)
    : null;

  const seenDocIds = new Set<string>();
  const scanDoc = (
    docId: string,
    code: string,
    title: string,
    status: string,
    sections: DocumentSection[]
  ) => {
    if (seenDocIds.has(docId)) return;
    seenDocIds.add(docId);
    const secMap =
      activeDraft && activeDraft.docId === docId && activeSecUsagesByAsset
        ? activeSecUsagesByAsset
        : scanSectionUsages(sections);
    secMap.forEach((secRefs, assetId) => {
      const count = secRefs.reduce((sum, u) => sum + u.count, 0);
      if (count <= 0) return;
      const list = docUsagesByAsset.get(assetId) || [];
      list.push({
        docId,
        code: code || 'DOC',
        title: title || 'Untitled',
        status: status || 'Draft',
        isApproved: (status || '').trim() === 'Approved',
        count,
        sections: secRefs,
      });
      docUsagesByAsset.set(assetId, list);
    });
  };

  if (activeDraft) {
    scanDoc(
      activeDraft.docId,
      (activeDraft.cover['cov-id'] || '').trim(),
      (activeDraft.cover['cov-title'] || '').trim(),
      (activeDraft.cover['cov-status'] || 'Draft').trim(),
      activeDraft.sections
    );
  }

  for (const item of items) {
    if (item.mode !== 'Formal Document' || !item.draft) continue;
    scanDoc(
      item.id,
      (item.code || item.draft.cover['cov-id'] || '').trim(),
      (item.title || item.draft.cover['cov-title'] || '').trim(),
      (item.status || item.draft.cover['cov-status'] || 'Draft').trim(),
      item.draft.sections
    );
  }

  const keys = Object.keys(effectiveMap).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
  );

  let unusedCount = 0;
  let usedAcrossWorkspaceCount = 0;
  let unusedAcrossWorkspaceCount = 0;
  let totalStoredChars = 0;
  let totalEstimatedBytes = 0;

  const entries: WorkspaceAssetEntry[] = keys.map((id) => {
    const dataUri = effectiveMap[id];
    const cls = classifyFigureSrc(dataUri);
    const format: WorkspaceAssetEntry['format'] =
      cls.format === 'png' ||
      cls.format === 'jpeg' ||
      cls.format === 'svg' ||
      cls.format === 'unsupported'
        ? cls.format
        : 'malformed';
    const svgAudit = format === 'svg' ? auditSvgFigureSrc(dataUri) : null;
    const svgNeedsSanitize = Boolean(svgAudit && !svgAudit.ok);
    const svgIssueSummary =
      svgAudit && !svgAudit.ok ? summarizeDiagramSvgIssues(svgAudit.issues) : undefined;

    const docUsages = docUsagesByAsset.get(id) || [];
    const totalWorkspaceUsages = docUsages.reduce((sum, d) => sum + d.count, 0);
    const usedInDocCount = docUsages.length;
    const approvedDocCount = docUsages.filter((d) => d.isApproved).length;

    const activeUsages = activeSecUsagesByAsset ? activeSecUsagesByAsset.get(id) || [] : [];
    const activeTotal = activeUsages.reduce((sum, u) => sum + u.count, 0);

    if (totalWorkspaceUsages > 0) {
      usedAcrossWorkspaceCount += 1;
    } else {
      unusedAcrossWorkspaceCount += 1;
    }

    // In DocumentEditor, `usages` & `totalUsages` stay scoped to the active document
    // so section jump chips work seamlessly, while `unusedCount` reflects workspace-wide
    // unused count so Clean Unused never removes assets needed by another document.
    const usages = activeDraft ? activeUsages : docUsages.flatMap((d) => d.sections);
    const totalUsages = activeDraft ? activeTotal : totalWorkspaceUsages;
    if (totalWorkspaceUsages === 0) unusedCount += 1;

    const estimatedBytes = estimateDataUriDecodedBytes(dataUri);
    const storedChars = id.length + dataUri.length;
    totalStoredChars += storedChars;
    totalEstimatedBytes += estimatedBytes;

    return {
      id,
      ref: `${FIGURE_ASSET_PREFIX}${id}`,
      dataUri,
      format,
      isRaster: cls.isRaster,
      estimatedBytes,
      storedChars,
      svgNeedsSanitize,
      svgIssueSummary,
      usages,
      totalUsages,
      docUsages,
      usedInDocCount,
      approvedDocCount,
      totalWorkspaceUsages,
    };
  });

  return {
    entries,
    totalCount: entries.length,
    unusedCount,
    usedAcrossWorkspaceCount,
    unusedAcrossWorkspaceCount,
    totalStoredChars,
    totalEstimatedBytes,
  };
}

/**
 * Renames a workspace asset and atomically rewrites every `asset:<oldId>` reference
 * across all Formal Documents in `items` (and `activeDraft` if provided).
 */
export function renameWorkspaceAsset(
  items: WorkspaceItem[],
  workspaceAssets: FigureAssetMap,
  oldId: string,
  rawNewName: string,
  activeDraft?: FormalDocumentDraft | null
):
  | {
      ok: true;
      newId: string;
      workspaceAssets: FigureAssetMap;
      items: WorkspaceItem[];
      activeDraft: FormalDocumentDraft | null | undefined;
      updatedRefs: number;
      updatedDocs: number;
    }
  | { ok: false; error: string } {
  if (!Object.prototype.hasOwnProperty.call(workspaceAssets, oldId)) {
    return { ok: false, error: `Asset "${oldId}" was not found.` };
  }
  const dataUri = workspaceAssets[oldId];
  const check = normalizeRenamedAssetId(rawNewName, oldId, dataUri, workspaceAssets);
  if (!check.ok) return check;
  if (check.unchanged) {
    return {
      ok: true,
      newId: oldId,
      workspaceAssets,
      items,
      activeDraft,
      updatedRefs: 0,
      updatedDocs: 0,
    };
  }

  const nextWorkspaceAssets: FigureAssetMap = {};
  for (const [key, val] of Object.entries(workspaceAssets)) {
    nextWorkspaceAssets[key === oldId ? check.id : key] = val;
  }

  let updatedRefs = 0;
  let updatedDocs = 0;
  let nextActiveDraft = activeDraft;
  const activeDocId = activeDraft?.docId;

  if (activeDraft) {
    const rewritten = rewriteAssetRefInSections(activeDraft.sections, oldId, check.id);
    if (rewritten.updatedRefs > 0) {
      updatedRefs += rewritten.updatedRefs;
      updatedDocs += 1;
      nextActiveDraft = { ...activeDraft, sections: rewritten.sections };
    }
  }

  const nextItems = items.map((item) => {
    if (item.mode !== 'Formal Document' || !item.draft) return item;
    if (activeDocId && item.id === activeDocId && nextActiveDraft) {
      return { ...item, draft: nextActiveDraft };
    }
    const rewritten = rewriteAssetRefInSections(item.draft.sections, oldId, check.id);
    if (rewritten.updatedRefs === 0) return item;
    updatedRefs += rewritten.updatedRefs;
    updatedDocs += 1;
    return {
      ...item,
      draft: {
        ...item.draft,
        sections: rewritten.sections,
      },
    };
  });

  return {
    ok: true,
    newId: check.id,
    workspaceAssets: nextWorkspaceAssets,
    items: nextItems,
    activeDraft: nextActiveDraft,
    updatedRefs,
    updatedDocs,
  };
}

/**
 * Replaces a workspace asset payload in place. If the replacement has a different MIME
 * extension (e.g. `.png` -> `.svg`), migrates the asset ID and updates references
 * across every Formal Document in the workspace.
 */
export function replaceWorkspaceAsset(
  items: WorkspaceItem[],
  workspaceAssets: FigureAssetMap,
  assetId: string,
  newDataUri: string,
  activeDraft?: FormalDocumentDraft | null
): {
  nextId: string;
  workspaceAssets: FigureAssetMap;
  items: WorkspaceItem[];
  activeDraft: FormalDocumentDraft | null | undefined;
  updatedRefs: number;
  updatedDocs: number;
  extensionChanged: boolean;
} | null {
  if (!Object.prototype.hasOwnProperty.call(workspaceAssets, assetId)) return null;
  const normalizedUri = String(newDataUri || '').trim();
  if (!normalizedUri) return null;

  const { stem, ext: currentExt } = getAssetStemAndExt(assetId, workspaceAssets[assetId]);
  const { ext: nextExt } = getAssetStemAndExt(assetId, normalizedUri);

  if (nextExt === currentExt) {
    return {
      nextId: assetId,
      workspaceAssets: { ...workspaceAssets, [assetId]: normalizedUri },
      items,
      activeDraft,
      updatedRefs: 0,
      updatedDocs: 0,
      extensionChanged: false,
    };
  }

  let candidate = `${stem}${nextExt}`;
  let suffix = 2;
  while (
    candidate !== assetId &&
    Object.prototype.hasOwnProperty.call(workspaceAssets, candidate)
  ) {
    candidate = `${stem}-${suffix}${nextExt}`;
    suffix += 1;
  }

  const nextWorkspaceAssets: FigureAssetMap = {};
  for (const [key, val] of Object.entries(workspaceAssets)) {
    if (key === assetId) {
      nextWorkspaceAssets[candidate] = normalizedUri;
    } else {
      nextWorkspaceAssets[key] = val;
    }
  }

  let updatedRefs = 0;
  let updatedDocs = 0;
  let nextActiveDraft = activeDraft;
  const activeDocId = activeDraft?.docId;

  if (activeDraft) {
    const rewritten = rewriteAssetRefInSections(activeDraft.sections, assetId, candidate);
    if (rewritten.updatedRefs > 0) {
      updatedRefs += rewritten.updatedRefs;
      updatedDocs += 1;
      nextActiveDraft = { ...activeDraft, sections: rewritten.sections };
    }
  }

  const nextItems = items.map((item) => {
    if (item.mode !== 'Formal Document' || !item.draft) return item;
    if (activeDocId && item.id === activeDocId && nextActiveDraft) {
      return { ...item, draft: nextActiveDraft };
    }
    const rewritten = rewriteAssetRefInSections(item.draft.sections, assetId, candidate);
    if (rewritten.updatedRefs === 0) return item;
    updatedRefs += rewritten.updatedRefs;
    updatedDocs += 1;
    return {
      ...item,
      draft: {
        ...item.draft,
        sections: rewritten.sections,
      },
    };
  });

  return {
    nextId: candidate,
    workspaceAssets: nextWorkspaceAssets,
    items: nextItems,
    activeDraft: nextActiveDraft,
    updatedRefs,
    updatedDocs,
    extensionChanged: true,
  };
}

/** Deletes one or more asset IDs from the global workspace store. */
export function deleteWorkspaceAssets(
  workspaceAssets: FigureAssetMap,
  assetIds: ReadonlyArray<string>
): FigureAssetMap {
  if (assetIds.length === 0) return workspaceAssets;
  const dropSet = new Set(assetIds);
  const next: FigureAssetMap = {};
  for (const [key, val] of Object.entries(workspaceAssets)) {
    if (!dropSet.has(key)) next[key] = val;
  }
  return next;
}

/**
 * Removes only assets with zero references across EVERY document in the workspace.
 */
export function removeUnusedWorkspaceAssets(
  items: WorkspaceItem[],
  workspaceAssets: FigureAssetMap,
  activeDraft?: FormalDocumentDraft | null
): { workspaceAssets: FigureAssetMap; removedIds: string[] } {
  const referenced = new Set<string>();
  if (activeDraft) {
    collectReferencedFigureAssetIds(activeDraft.sections).forEach((id) => referenced.add(id));
  }
  for (const item of items) {
    if (item.mode !== 'Formal Document' || !item.draft) continue;
    if (activeDraft && item.id === activeDraft.docId) continue;
    collectReferencedFigureAssetIds(item.draft.sections).forEach((id) => referenced.add(id));
  }

  const kept: FigureAssetMap = {};
  const removedIds: string[] = [];
  for (const [key, val] of Object.entries(workspaceAssets)) {
    if (referenced.has(key)) {
      kept[key] = val;
    } else {
      removedIds.push(key);
    }
  }
  if (removedIds.length === 0) return { workspaceAssets, removedIds: [] };
  return { workspaceAssets: kept, removedIds };
}

/**
 * Bundles ONLY the assets referenced by `draft.sections` from the global store (or
 * legacy `draft.assets`) so exported `.pageworks.json` files stay 100% self-contained.
 */
export function bundleReferencedAssetsForDraft(
  draft: FormalDocumentDraft,
  workspaceAssets?: FigureAssetMap
): FigureAssetMap | undefined {
  const source = resolveEffectiveAssets(workspaceAssets, draft.assets);
  if (!source) return undefined;
  const referenced = collectReferencedFigureAssetIds(draft.sections);
  const bundled: FigureAssetMap = {};
  let count = 0;
  for (const id of referenced) {
    if (Object.prototype.hasOwnProperty.call(source, id)) {
      bundled[id] = source[id];
      count += 1;
    }
  }
  return count > 0 ? bundled : undefined;
}

export function filterWorkspaceAssets(
  entries: WorkspaceAssetEntry[],
  opts: { query: string; filter: WorkspaceAssetFilter }
): WorkspaceAssetEntry[] {
  const q = opts.query.trim().toLowerCase();
  return entries.filter((entry) => {
    if (opts.filter === 'used' && entry.totalWorkspaceUsages === 0) return false;
    if (opts.filter === 'unused' && entry.totalWorkspaceUsages > 0) return false;
    if (
      opts.filter === 'issues' &&
      !entry.isRaster &&
      !entry.svgNeedsSanitize &&
      entry.format !== 'unsupported' &&
      entry.format !== 'malformed'
    ) {
      return false;
    }
    if (!q) return true;
    if (entry.id.toLowerCase().includes(q)) return true;
    if (entry.format.toLowerCase().includes(q)) return true;
    if (
      entry.docUsages.some(
        (d) => d.code.toLowerCase().includes(q) || d.title.toLowerCase().includes(q)
      )
    ) {
      return true;
    }
    return false;
  });
}
