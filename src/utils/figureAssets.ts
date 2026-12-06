import { DocumentSection, FigureAssetMap } from '../types/pageworks';
import {
  applyDiagramPreset,
  auditSvgFigureSrc,
  decodeSvgDataUri,
  encodeSvgDataUri,
  summarizeDiagramSvgIssues,
} from './diagramSvg';
import {
  buildFigureMarkdown,
  classifyFigureSrc,
  collectReferencedFigureAssetIds,
  deriveAltFromFilename,
  FIGURE_ASSET_PREFIX,
  getFigureAssetId,
  MAX_FIGURE_IMAGES,
} from './figures';

export interface AssetUsageRef {
  sectionId: string;
  sectionLabel: string;
  lineIdx: number;
  count: number;
}

export interface DocumentAssetEntry {
  id: string;
  ref: string;
  dataUri: string;
  format: 'png' | 'jpeg' | 'svg' | 'unsupported' | 'malformed';
  isRaster: boolean;
  estimatedBytes: number;
  storedChars: number;
  svgNeedsSanitize: boolean;
  svgIssueSummary?: string;
  usages: AssetUsageRef[];
  totalUsages: number;
}

export interface DocumentAssetIndex {
  entries: DocumentAssetEntry[];
  totalCount: number;
  unusedCount: number;
  totalStoredChars: number;
  totalEstimatedBytes: number;
}

const ASSET_IMAGE_REF_RE = /!\[([^\]]*)\]\((asset:[^)\s]+)(\s+"[^"]*")?\)/gi;

/** Estimates raw decoded byte size of a `data:` URI (base64 or UTF-8 URL-encoded). */
export function estimateDataUriDecodedBytes(dataUri: string): number {
  const s = String(dataUri || '').trim();
  const comma = s.indexOf(',');
  if (comma === -1) return 0;
  const header = s.slice(0, comma).toLowerCase();
  const payload = s.slice(comma + 1);
  if (!payload) return 0;
  if (header.includes(';base64')) {
    const clean = payload.replace(/\s+/g, '');
    const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
    return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
  }
  try {
    return new TextEncoder().encode(decodeURIComponent(payload)).length;
  } catch {
    return payload.length;
  }
}

/** Formats raw byte counts as concise human-readable labels (`420 B`, `14.2 KB`, `1.42 MB`). */
export function formatAssetBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb < 10 ? kb.toFixed(1) : Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

function formatShortSectionLabel(sec: DocumentSection): string {
  if (sec.group === 'chapters' && sec.num) return `Ch. ${sec.num}`;
  const appM = /^Appendix\s+([A-Z])/i.exec(sec.label || '');
  if (appM) return `App. ${appM[1].toUpperCase()}`;
  return sec.label || sec.id;
}

function canonicalExtForDataUri(dataUri: string, fallbackId?: string): string {
  const m = /^data:image\/([a-z0-9.+-]+)(?:;|,)/i.exec(String(dataUri || '').trim());
  if (m) {
    const sub = m[1].toLowerCase();
    if (sub === 'png') return '.png';
    if (sub === 'jpeg' || sub === 'jpg') return '.jpg';
    if (sub === 'svg+xml') return '.svg';
    if (sub === 'gif') return '.gif';
    if (sub === 'webp') return '.webp';
    if (sub === 'bmp') return '.bmp';
  }
  const lower = String(fallbackId || '').toLowerCase();
  const extM = /\.(png|jpe?g|svg|gif|webp|bmp)$/i.exec(lower);
  if (extM) return extM[1] === 'jpeg' ? '.jpg' : `.${extM[1]}`;
  return '.img';
}

export function getAssetStemAndExt(assetId: string, dataUri?: string): { stem: string; ext: string } {
  const ext = dataUri
    ? canonicalExtForDataUri(dataUri, assetId)
    : (/\.(png|jpe?g|svg|gif|webp|bmp)$/i.exec(assetId)?.[0].toLowerCase() || '');
  const stem = assetId.replace(/\.(png|jpe?g|svg|gif|webp|bmp|img)$/i, '');
  return { stem: stem || assetId, ext };
}

/**
 * Indexes every uploaded asset in `assets` alongside its prose section usages,
 * E05 format/Press-PDF status, SVG sanitization status, and decoded size.
 */
export function indexDocumentAssets(
  sections: DocumentSection[],
  assets?: FigureAssetMap
): DocumentAssetIndex {
  if (!assets) {
    return {
      entries: [],
      totalCount: 0,
      unusedCount: 0,
      totalStoredChars: 0,
      totalEstimatedBytes: 0,
    };
  }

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

  const keys = Object.keys(assets).sort((a, b) =>
    a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
  );

  let unusedCount = 0;
  let totalStoredChars = 0;
  let totalEstimatedBytes = 0;

  const entries: DocumentAssetEntry[] = keys.map((id) => {
    const dataUri = assets[id];
    const cls = classifyFigureSrc(dataUri);
    const format: DocumentAssetEntry['format'] =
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
    const usages = Array.from(usageByAsset.get(id)?.values() ?? []);
    const totalUsages = usages.reduce((sum, u) => sum + u.count, 0);
    if (totalUsages === 0) unusedCount += 1;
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
    };
  });

  return {
    entries,
    totalCount: entries.length,
    unusedCount,
    totalStoredChars,
    totalEstimatedBytes,
  };
}

/**
 * Normalizes and validates a user-entered rename stem, preserving the canonical
 * file extension inferred from `dataUri`.
 */
export function normalizeRenamedAssetId(
  rawName: string,
  currentId: string,
  dataUri: string,
  assets: FigureAssetMap
):
  | { ok: true; id: string; unchanged: boolean }
  | { ok: false; error: string } {
  const ext = canonicalExtForDataUri(dataUri, currentId);
  const stem = String(rawName || '')
    .trim()
    .replace(/\.(png|jpe?g|svg|gif|webp|bmp|img)$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');

  if (!stem) {
    return { ok: false, error: 'Enter a figure name using letters or numbers.' };
  }

  const candidate = `${stem}${ext}`;
  if (candidate === currentId) {
    return { ok: true, id: candidate, unchanged: true };
  }
  if (Object.prototype.hasOwnProperty.call(assets, candidate)) {
    return { ok: false, error: `A figure named "${candidate}" already exists.` };
  }
  return { ok: true, id: candidate, unchanged: false };
}

/**
 * Rewrites every `asset:<oldId>` image link in prose sections (skipping fenced
 * code blocks) to `asset:<newId>`, keeping alt text, titles, and `{#id}` anchors.
 */
export function rewriteAssetRefInSections(
  sections: DocumentSection[],
  oldId: string,
  newId: string
): { sections: DocumentSection[]; updatedRefs: number } {
  if (oldId === newId) return { sections, updatedRefs: 0 };
  let updatedRefs = 0;

  const nextSections = sections.map((sec) => {
    if (sec.type !== 'prose' || !sec.body || !/asset:/i.test(sec.body)) return sec;
    let inFence = false;
    let changed = false;
    const lines = sec.body.split('\n').map((line) => {
      const trimmed = line.trim();
      if (/^```/.test(trimmed)) {
        inFence = !inFence;
        return line;
      }
      if (inFence) return line;
      return line.replace(
        ASSET_IMAGE_REF_RE,
        (whole, alt: string, ref: string, titlePart: string | undefined) => {
          const refId = getFigureAssetId(ref);
          if (refId !== oldId) return whole;
          changed = true;
          updatedRefs += 1;
          return `![${alt}](${FIGURE_ASSET_PREFIX}${newId}${titlePart || ''})`;
        }
      );
    });
    return changed ? { ...sec, body: lines.join('\n') } : sec;
  });

  return {
    sections: updatedRefs > 0 ? nextSections : sections,
    updatedRefs,
  };
}

/** Renames an uploaded asset and atomically updates all `asset:<id>` references across sections. */
export function renameDocumentAsset(
  sections: DocumentSection[],
  assets: FigureAssetMap | undefined,
  oldId: string,
  rawNewName: string
):
  | { ok: true; newId: string; sections: DocumentSection[]; assets: FigureAssetMap; updatedRefs: number }
  | { ok: false; error: string } {
  if (!assets || !Object.prototype.hasOwnProperty.call(assets, oldId)) {
    return { ok: false, error: `Figure "${oldId}" was not found.` };
  }
  const dataUri = assets[oldId];
  const check = normalizeRenamedAssetId(rawNewName, oldId, dataUri, assets);
  if (!check.ok) return check;
  if (check.unchanged) {
    return { ok: true, newId: oldId, sections, assets, updatedRefs: 0 };
  }

  const nextAssets: FigureAssetMap = {};
  for (const [key, val] of Object.entries(assets)) {
    nextAssets[key === oldId ? check.id : key] = val;
  }
  const rewritten = rewriteAssetRefInSections(sections, oldId, check.id);
  return {
    ok: true,
    newId: check.id,
    sections: rewritten.sections,
    assets: nextAssets,
    updatedRefs: rewritten.updatedRefs,
  };
}

/**
 * Replaces an uploaded asset's payload in place. When the replacement file has a
 * different MIME extension (e.g., replacing `.png` with vector `.svg` for Press PDF),
 * migrates the asset ID extension and rewrites every prose reference automatically.
 */
export function replaceDocumentAsset(
  sections: DocumentSection[],
  assets: FigureAssetMap | undefined,
  assetId: string,
  newDataUri: string
): {
  nextId: string;
  sections: DocumentSection[];
  assets: FigureAssetMap;
  updatedRefs: number;
  extensionChanged: boolean;
} | null {
  if (!assets || !Object.prototype.hasOwnProperty.call(assets, assetId)) return null;
  const normalizedUri = String(newDataUri || '').trim();
  if (!normalizedUri) return null;

  const { stem, ext: currentExt } = getAssetStemAndExt(assetId, assets[assetId]);
  const nextExt = canonicalExtForDataUri(normalizedUri, assetId);

  if (nextExt === currentExt) {
    return {
      nextId: assetId,
      sections,
      assets: { ...assets, [assetId]: normalizedUri },
      updatedRefs: 0,
      extensionChanged: false,
    };
  }

  let candidate = `${stem}${nextExt}`;
  let suffix = 2;
  while (
    candidate !== assetId &&
    Object.prototype.hasOwnProperty.call(assets, candidate)
  ) {
    candidate = `${stem}-${suffix}${nextExt}`;
    suffix += 1;
  }

  const nextAssets: FigureAssetMap = {};
  for (const [key, val] of Object.entries(assets)) {
    if (key === assetId) {
      nextAssets[candidate] = normalizedUri;
    } else {
      nextAssets[key] = val;
    }
  }
  const rewritten = rewriteAssetRefInSections(sections, assetId, candidate);
  return {
    nextId: candidate,
    sections: rewritten.sections,
    assets: nextAssets,
    updatedRefs: rewritten.updatedRefs,
    extensionChanged: true,
  };
}

/** Deletes a single asset by ID, returning `undefined` when the asset map becomes empty. */
export function deleteDocumentAsset(
  assets: FigureAssetMap | undefined,
  assetId: string
): FigureAssetMap | undefined {
  if (!assets || !Object.prototype.hasOwnProperty.call(assets, assetId)) return assets;
  const next: FigureAssetMap = {};
  let count = 0;
  for (const [key, val] of Object.entries(assets)) {
    if (key === assetId) continue;
    next[key] = val;
    count += 1;
  }
  return count > 0 ? next : undefined;
}

/** Removes all assets not referenced by any prose section. */
export function removeUnusedDocumentAssets(
  sections: DocumentSection[],
  assets: FigureAssetMap | undefined
): { assets: FigureAssetMap | undefined; removedIds: string[] } {
  if (!assets) return { assets: undefined, removedIds: [] };
  const referenced = collectReferencedFigureAssetIds(sections);
  const kept: FigureAssetMap = {};
  const removedIds: string[] = [];
  let keptCount = 0;

  for (const [key, val] of Object.entries(assets)) {
    if (referenced.has(key)) {
      kept[key] = val;
      keptCount += 1;
    } else {
      removedIds.push(key);
    }
  }

  if (removedIds.length === 0) return { assets, removedIds: [] };
  return { assets: keptCount > 0 ? kept : undefined, removedIds };
}

export type FigureKindFilter = 'all' | 'image' | 'vector';

/** Filters indexed figure entries by kind (`all` | `image` | `vector`). */
export function filterFigureEntries(
  entries: DocumentAssetEntry[],
  kind: FigureKindFilter
): DocumentAssetEntry[] {
  if (kind === 'image') {
    return entries.filter((e) => e.format === 'png' || e.format === 'jpeg');
  }
  if (kind === 'vector') {
    return entries.filter((e) => e.format === 'svg');
  }
  return [...entries];
}

export interface FigureApprovalUsageInfo {
  code: string;
  isApproved: boolean;
}

export type FigureAssetEntryWithApproval = DocumentAssetEntry & {
  approvedDocCount?: number;
  docUsages?: ReadonlyArray<FigureApprovalUsageInfo>;
};

export type VectorPresetPreparationResult =
  | {
      ok: true;
      nextAssets: FigureAssetMap;
      changedEntries: FigureAssetEntryWithApproval[];
      approvedEntries: FigureAssetEntryWithApproval[];
      issueNotices: string[];
      additionalChars: number;
    }
  | { ok: false; error: string };

/**
 * Applies `applyDiagramPreset` (ADR 0006 SVG re-serialization) to any SVG entries
 * in `picked`, returning updated `nextAssets`, changed entries, any `Approved`-folio
 * referenced entries requiring confirmation, and net serialized character delta.
 */
export function prepareVectorPresetAssetUpdates(
  picked: ReadonlyArray<FigureAssetEntryWithApproval>,
  currentAssets?: FigureAssetMap
): VectorPresetPreparationResult {
  const baseAssets: FigureAssetMap = currentAssets ? { ...currentAssets } : {};
  const nextAssets: FigureAssetMap = { ...baseAssets };
  const changedEntries: FigureAssetEntryWithApproval[] = [];
  const approvedEntries: FigureAssetEntryWithApproval[] = [];
  const issueNotices: string[] = [];

  for (const entry of picked) {
    if (entry.format !== 'svg') continue;
    const decoded = decodeSvgDataUri(entry.dataUri);
    if (!decoded) {
      return { ok: false, error: `"${entry.id}" is not a readable SVG figure.` };
    }
    const preset = applyDiagramPreset(decoded);
    if (!preset.svg) {
      return {
        ok: false,
        error: `"${entry.id}" is not a usable SVG (${summarizeDiagramSvgIssues(preset.issues) || 'no SVG root element'}).`,
      };
    }
    const nextUri = encodeSvgDataUri(preset.svg);
    if (nextUri !== entry.dataUri) {
      nextAssets[entry.id] = nextUri;
      changedEntries.push(entry);
      if ((entry.approvedDocCount ?? 0) > 0) {
        approvedEntries.push(entry);
      }
      if (preset.issues.length > 0) {
        issueNotices.push(
          `Normative vector preset applied to "${entry.id}". Removed ${summarizeDiagramSvgIssues(preset.issues)} (E05 §5.6.4); review the figure in the preview.`
        );
      }
    }
  }

  const prevChars = currentAssets ? JSON.stringify(currentAssets).length : 0;
  const nextChars = changedEntries.length > 0 ? JSON.stringify(nextAssets).length : prevChars;
  const additionalChars = Math.max(0, nextChars - prevChars);

  return {
    ok: true,
    nextAssets,
    changedEntries,
    approvedEntries,
    issueNotices,
    additionalChars,
  };
}

/** Builds a single or 2-up side-by-side figure Markdown snippet (`E05 §5.6.3`) for stored assets. */
export function buildInsertAssetMarkdown(
  entries: ReadonlyArray<{ id: string; ref: string }>
): string {
  const limited = entries.slice(0, MAX_FIGURE_IMAGES);
  return buildFigureMarkdown(
    limited.map((entry) => ({
      alt: deriveAltFromFilename(entry.id),
      dataUri: entry.ref,
    }))
  );
}

/**
 * Pure cursor-aware Markdown block insertion for prose textareas.
 * Inserts `snippet` at `[selectionStart, selectionEnd]` with clean paragraph spacing.
 */
export function insertMarkdownBlockAtPosition(
  body: string,
  selectionStart: number,
  selectionEnd: number,
  snippet: string
): { nextBody: string; nextCursorPos: number } {
  const text = String(body || '');
  const start = Math.max(0, Math.min(text.length, selectionStart));
  const end = Math.max(start, Math.min(text.length, selectionEnd));
  const before = text.slice(0, start);
  const after = text.slice(end);
  const prefix = before.length === 0 ? '' : before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
  const suffix = after.length === 0 ? '' : after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
  const nextBody = before + prefix + snippet + suffix + after;
  const nextCursorPos = before.length + prefix.length + snippet.length;
  return { nextBody, nextCursorPos };
}

/** Decodes an image `data:` URI into a downloadable `Blob` (returns `null` if malformed). */
export function dataUriToBlob(dataUri: string): Blob | null {
  const s = String(dataUri || '').trim();
  const m = /^data:([^;,]+)((?:;[^;,]+)*?)(;base64)?,([\s\S]*)$/i.exec(s);
  if (!m) return null;
  const mime = m[1].trim() || 'application/octet-stream';
  const isBase64 = Boolean(m[3]);
  const payload = m[4];
  try {
    if (isBase64) {
      const bin = atob(payload.replace(/\s+/g, ''));
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) {
        bytes[i] = bin.charCodeAt(i);
      }
      return new Blob([bytes], { type: mime });
    }
    return new Blob([decodeURIComponent(payload)], { type: mime });
  } catch {
    return null;
  }
}
