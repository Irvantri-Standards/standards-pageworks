import { DocumentSection, FigureAssetMap, FormalDocumentDraft } from '../types/pageworks';

export const ALLOWED_FIGURE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/svg+xml',
] as const;

export const ALLOWED_FIGURE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.svg'] as const;

export const FIGURE_ASSET_PREFIX = 'asset:';

export const MAX_FIGURE_FILE_BYTES = 2 * 1024 * 1024; // 2 MB raw (~2.67 MB base64, fits in localStorage)
export const MAX_FIGURE_IMAGES = 2; // E05 §5.6.3
export const MAX_FIGURE_WIDTH_MM = 170; // E05 §5.6.3 A4 printable text block width
export const RASTER_PRINT_PPI = 300; // E05 §5.6.2

export function estimateBase64DataUriChars(rawBytes: number): number {
  if (!Number.isFinite(rawBytes) || rawBytes <= 0) return 0;
  return Math.ceil(rawBytes / 3) * 4 + 48;
}

export interface FigureFileValidation {
  ok: boolean;
  error?: string;
}

export interface ParsedFigureItem {
  alt: string;
  src: string;
  title?: string;
  format: 'png' | 'jpeg' | 'svg' | 'unsupported' | 'remote' | 'malformed' | 'relative' | 'missing';
  isAllowed: boolean;
  isRaster: boolean;
}

export interface ParsedFigureLine {
  items: ParsedFigureItem[];
  tooManyImages: boolean;
}

export interface RasterFigureRef {
  sectionId: string;
  sectionLabel: string;
  alt: string;
  lineIdx: number;
}

export function isFigureAssetRef(src: string): boolean {
  return /^asset:/i.test(String(src || '').trim());
}

export function getFigureAssetId(src: string): string | null {
  const s = String(src || '').trim();
  if (!isFigureAssetRef(s)) return null;
  const id = s.slice(FIGURE_ASSET_PREFIX.length).trim();
  return id || null;
}

/**
 * Resolves a Markdown figure `src`: `asset:<id>` references look up the draft's
 * embedded asset map (`null` when missing); all other URIs pass through unchanged.
 */
export function resolveFigureSrc(src: string, assets?: FigureAssetMap): string | null {
  const s = String(src || '').trim();
  if (!isFigureAssetRef(s)) return s;
  const id = getFigureAssetId(s);
  if (!id || !assets) return null;
  const resolved = assets[id];
  return typeof resolved === 'string' && resolved.trim() ? resolved.trim() : null;
}

/** Validates an imported `assets` map so only non-empty string entries survive. */
export function sanitizeFigureAssetMap(raw: unknown): FigureAssetMap | undefined {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return undefined;
  const out: FigureAssetMap = {};
  let count = 0;
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    const key = k.trim();
    if (key && typeof v === 'string' && v.trim()) {
      out[key] = v.trim();
      count += 1;
    }
  }
  return count > 0 ? out : undefined;
}

function inferExtensionFromDataUri(dataUri: string, filename?: string): string {
  const m = /^data:image\/([a-z0-9.+-]+)(?:;|,)/i.exec(dataUri.trim());
  if (m) {
    const subtype = m[1].toLowerCase();
    if (subtype === 'png') return '.png';
    if (subtype === 'jpeg' || subtype === 'jpg') return '.jpg';
    if (subtype === 'svg+xml') return '.svg';
    if (subtype === 'gif') return '.gif';
    if (subtype === 'webp') return '.webp';
    if (subtype === 'bmp') return '.bmp';
  }
  const lower = String(filename || '').toLowerCase().trim();
  for (const ext of ALLOWED_FIGURE_EXTENSIONS) {
    if (lower.endsWith(ext)) return ext === '.jpeg' ? '.jpg' : ext;
  }
  return '.img';
}

function slugifyAssetStem(raw: string): string {
  const stem = String(raw || '')
    .trim()
    .replace(/\.(png|jpe?g|svg|gif|webp|bmp)$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '');
  return stem || 'figure';
}

/**
 * Registers an embedded figure `data:` URI in `assets` under a clean readable ID
 * (e.g. `code-generated-image-1.png`) and returns the compact Markdown ref `asset:<id>`.
 * Reuses an existing ID when the exact same data URI is already stored.
 */
export function registerFigureAsset(params: {
  dataUri: string;
  name?: string;
  alt?: string;
  assets?: FigureAssetMap;
}): {
  assetId: string;
  ref: string;
  assets: FigureAssetMap;
  reused: boolean;
} {
  const existing = params.assets || {};
  const normalizedUri = String(params.dataUri || '').trim();
  for (const [key, value] of Object.entries(existing)) {
    if (value === normalizedUri) {
      return {
        assetId: key,
        ref: `${FIGURE_ASSET_PREFIX}${key}`,
        assets: existing,
        reused: true,
      };
    }
  }

  const ext = inferExtensionFromDataUri(normalizedUri, params.name);
  const stem = slugifyAssetStem(params.name || params.alt || 'figure');
  let assetId = `${stem}${ext}`;
  let suffix = 2;
  while (Object.prototype.hasOwnProperty.call(existing, assetId)) {
    assetId = `${stem}-${suffix}${ext}`;
    suffix += 1;
  }

  return {
    assetId,
    ref: `${FIGURE_ASSET_PREFIX}${assetId}`,
    assets: { ...existing, [assetId]: normalizedUri },
    reused: false,
  };
}

export function validateFigureFile(file: {
  name: string;
  type?: string;
  size: number;
}): FigureFileValidation {
  const mime = (file.type || '').toLowerCase().trim();
  const lowerName = (file.name || '').toLowerCase().trim();
  const hasAllowedMime = (ALLOWED_FIGURE_MIME_TYPES as readonly string[]).includes(mime);
  const hasAllowedExt = ALLOWED_FIGURE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

  if (!hasAllowedMime && !hasAllowedExt) {
    return {
      ok: false,
      error: `Unsupported image "${file.name}". E05 §5.6.2 allows PNG, JPEG, or SVG only (GIF and WebP are blocked).`,
    };
  }
  if (file.size <= 0) {
    return {
      ok: false,
      error: `Image "${file.name}" is empty and cannot be embedded.`,
    };
  }
  if (file.size > MAX_FIGURE_FILE_BYTES) {
    return {
      ok: false,
      error: `Image "${file.name}" exceeds the 2 MB offline browser storage limit (base64 encoding adds ~33%). Compress or resize it before embedding.`,
    };
  }
  return { ok: true };
}

export function deriveAltFromFilename(filename: string): string {
  const stem = String(filename || '')
    .replace(/\.[^.]+$/, '')
    .replace(/[-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!stem) return 'Embedded figure';
  return stem.charAt(0).toUpperCase() + stem.slice(1);
}

export function buildFigureMarkdown(
  images: Array<{ alt: string; dataUri: string }>,
  caption?: string
): string {
  if (images.length === 0) return '';
  const limited = images.slice(0, MAX_FIGURE_IMAGES);
  const imgLine = limited
    .map((img) => {
      const safeAlt = (img.alt || 'Embedded figure').replace(/[\[\]]/g, '').trim() || 'Embedded figure';
      return `![${safeAlt}](${img.dataUri})`;
    })
    .join(' ');
  const resolvedCaption =
    (caption || '').trim() ||
    (limited.length === 2
      ? `${limited[0].alt || 'Left panel'} and ${limited[1].alt || 'Right panel'}`
      : limited[0].alt || 'Embedded figure');
  return `${imgLine}\nFigure: ${resolvedCaption}`;
}

export function classifyFigureSrc(
  src: string,
  assets?: FigureAssetMap
): {
  format: ParsedFigureItem['format'];
  isAllowed: boolean;
  isRaster: boolean;
} {
  const s = String(src || '').trim();
  if (isFigureAssetRef(s)) {
    const resolved = resolveFigureSrc(s, assets);
    if (!resolved) {
      return { format: 'missing', isAllowed: false, isRaster: false };
    }
    if (isFigureAssetRef(resolved)) {
      return { format: 'malformed', isAllowed: false, isRaster: false };
    }
    return classifyFigureSrc(resolved);
  }
  if (/^https?:\/\//i.test(s)) {
    return { format: 'remote', isAllowed: false, isRaster: false };
  }
  if (/^(javascript:|vbscript:|file:)/i.test(s)) {
    return { format: 'malformed', isAllowed: false, isRaster: false };
  }
  if (/^data:/i.test(s)) {
    const m = /^data:image\/([a-z0-9.+-]+)(;base64|;charset=[^;,]+)?,/i.exec(s);
    if (!m) {
      return { format: 'malformed', isAllowed: false, isRaster: false };
    }
    const subtype = m[1].toLowerCase();
    const payload = s.slice(m[0].length);
    if (!payload) {
      return { format: 'malformed', isAllowed: false, isRaster: false };
    }
    if (subtype === 'png') return { format: 'png', isAllowed: true, isRaster: true };
    if (subtype === 'jpeg' || subtype === 'jpg') {
      return { format: 'jpeg', isAllowed: true, isRaster: true };
    }
    if (subtype === 'svg+xml') return { format: 'svg', isAllowed: true, isRaster: false };
    return { format: 'unsupported', isAllowed: false, isRaster: true };
  }
  const lower = s.toLowerCase().split(/[?#]/)[0];
  if (lower.endsWith('.gif') || lower.endsWith('.webp') || lower.endsWith('.bmp')) {
    return { format: 'unsupported', isAllowed: false, isRaster: true };
  }
  if (lower.endsWith('.png')) return { format: 'png', isAllowed: true, isRaster: true };
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) {
    return { format: 'jpeg', isAllowed: true, isRaster: true };
  }
  if (lower.endsWith('.svg')) return { format: 'svg', isAllowed: true, isRaster: false };
  return { format: 'relative', isAllowed: true, isRaster: false };
}

export function isRasterFigureSrc(src: string, assets?: FigureAssetMap): boolean {
  return classifyFigureSrc(src, assets).isRaster;
}

/**
 * Parses a standalone figure line containing 1 or more Markdown images
 * (e.g. `![alt](src)` or side-by-side `![a](src1) ![b](src2)` per E05 §5.6.3).
 * Returns null if the line contains non-image prose text.
 */
export function parseFigureLine(line: string, assets?: FigureAssetMap): ParsedFigureLine | null {
  const trimmed = String(line || '').trim();
  if (!trimmed.startsWith('![')) return null;

  const strippedId = trimmed.replace(/\s*\{#[A-Za-z0-9_-]+\}\s*$/, '');
  const imgRe = /!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)/g;
  const items: ParsedFigureItem[] = [];
  let remainder = strippedId;

  for (const m of strippedId.matchAll(imgRe)) {
    const alt = m[1].trim();
    const src = m[2].trim();
    const title = m[3]?.trim() || undefined;
    const cls = classifyFigureSrc(src, assets);
    items.push({ alt, src, title, ...cls });
  }

  if (items.length === 0) return null;
  remainder = strippedId.replace(imgRe, '').trim();
  if (remainder.length > 0) return null;

  return {
    items,
    tooManyImages: items.length > MAX_FIGURE_IMAGES,
  };
}

/**
 * Computes physical display width in mm for a raster image placed at 300 ppi,
 * capped to the available text block width (170 mm) and never enlarged (E05 §5.6.2).
 */
export function computeRasterDisplayWidthMm(
  pixelWidth: number,
  maxWidthMm: number = MAX_FIGURE_WIDTH_MM
): number {
  if (!Number.isFinite(pixelWidth) || pixelWidth <= 0) return maxWidthMm;
  const nativeMm = (pixelWidth / RASTER_PRINT_PPI) * 25.4;
  return Math.min(maxWidthMm, Math.round(nativeMm * 100) / 100);
}

/**
 * Finds all embedded raster (PNG/JPEG) figures across the given sections.
 * Used to enforce the E05 §5.6.2 digital-only rule blocking Press PDF export.
 */
export function findRasterFiguresInSections(
  sections: DocumentSection[],
  assets?: FigureAssetMap
): RasterFigureRef[] {
  const found: RasterFigureRef[] = [];
  for (const sec of sections) {
    if (sec.type !== 'prose' || !sec.body) continue;
    const lines = sec.body.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const parsed = parseFigureLine(lines[i], assets);
      if (!parsed) continue;
      for (const item of parsed.items) {
        if (item.isAllowed && item.isRaster) {
          found.push({
            sectionId: sec.id,
            sectionLabel: sec.num ? `Chapter ${sec.num}` : sec.label,
            alt: item.alt || 'Embedded raster figure',
            lineIdx: i,
          });
        }
      }
    }
  }
  return found;
}

const DATA_IMAGE_WITH_PAYLOAD_RE = /^data:image\/[a-z0-9.+-]+(?:;[^;,]+)*,.+/i;
const INLINE_DATA_IMAGE_RE = /!\[([^\]]*)\]\((data:image\/[^)\s]+)(\s+"[^"]*")?\)/gi;
const REF_DEF_DATA_IMAGE_RE = /^\[([^\]]+)\]:\s*(data:image\/[^\s]+)(?:\s+"([^"]*)")?\s*$/i;
const REF_IMAGE_USAGE_RE = /!\[([^\]]*)\]\[([^\]]+)\]/g;

/**
 * Extracts inline `![alt](data:image/...)` URIs and CommonMark reference-style
 * `[id]: data:image/...` definitions out of Markdown prose into `assets`,
 * rewriting them to short `![alt](asset:<id>)` links while preserving code fences.
 */
export function extractInlineFiguresFromMarkdown(
  markdown: string,
  existingAssets?: FigureAssetMap
): {
  markdown: string;
  assets: FigureAssetMap | undefined;
  extractedCount: number;
} {
  const source = String(markdown || '');
  if (!/data:image\//i.test(source)) {
    return { markdown: source, assets: existingAssets, extractedCount: 0 };
  }

  const lines = source.split('\n');
  const refDefs = new Map<string, { label: string; dataUri: string; title?: string; lineIdx: number }>();

  let inFence = false;
  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();
    if (/^```/.test(trimmed)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const defM = REF_DEF_DATA_IMAGE_RE.exec(trimmed);
    if (defM && DATA_IMAGE_WITH_PAYLOAD_RE.test(defM[2])) {
      const key = defM[1].trim().toLowerCase();
      if (!refDefs.has(key)) {
        refDefs.set(key, {
          label: defM[1].trim(),
          dataUri: defM[2].trim(),
          title: defM[3]?.trim() || undefined,
          lineIdx: i,
        });
      }
    }
  }

  let nextAssets: FigureAssetMap | undefined = existingAssets;
  let extractedCount = 0;
  const consumedDefLines = new Set<number>();

  inFence = false;
  const rewrittenLines = lines.map((line) => {
    const trimmed = line.trim();
    if (/^```/.test(trimmed)) {
      inFence = !inFence;
      return line;
    }
    if (inFence) return line;

    let updated = line.replace(
      INLINE_DATA_IMAGE_RE,
      (whole, alt: string, dataUri: string, titlePart: string | undefined) => {
        if (!DATA_IMAGE_WITH_PAYLOAD_RE.test(dataUri)) return whole;
        const reg = registerFigureAsset({
          dataUri,
          alt,
          assets: nextAssets,
        });
        nextAssets = reg.assets;
        extractedCount += 1;
        return `![${alt}](${reg.ref}${titlePart || ''})`;
      }
    );

    if (refDefs.size > 0) {
      updated = updated.replace(REF_IMAGE_USAGE_RE, (whole, alt: string, refId: string) => {
        const def = refDefs.get(refId.trim().toLowerCase());
        if (!def) return whole;
        const reg = registerFigureAsset({
          dataUri: def.dataUri,
          name: def.label,
          alt,
          assets: nextAssets,
        });
        nextAssets = reg.assets;
        consumedDefLines.add(def.lineIdx);
        extractedCount += 1;
        const titlePart = def.title ? ` "${def.title}"` : '';
        return `![${alt}](${reg.ref}${titlePart})`;
      });
    }

    return updated;
  });

  if (extractedCount === 0) {
    return { markdown: source, assets: existingAssets, extractedCount: 0 };
  }

  const finalLines =
    consumedDefLines.size > 0
      ? rewrittenLines.filter((_, idx) => !consumedDefLines.has(idx))
      : rewrittenLines;

  let resultMd = finalLines.join('\n');
  if (consumedDefLines.size > 0) {
    resultMd = resultMd.replace(/\n{3,}$/g, '\n').replace(/\n+$/g, (m) => (source.endsWith('\n') ? '\n' : m.length > 0 ? '' : ''));
  }

  return {
    markdown: resultMd,
    assets: nextAssets,
    extractedCount,
  };
}

/**
 * Migrates any legacy inline `data:image/...` figures in prose sections of a draft
 * into `draft.assets` with short `asset:<id>` references (no-op when none exist).
 */
export function extractInlineFiguresFromDraft(draft: FormalDocumentDraft): {
  draft: FormalDocumentDraft;
  extractedCount: number;
} {
  let nextAssets = draft.assets;
  let totalExtracted = 0;

  const nextSections = draft.sections.map((sec) => {
    if (sec.type !== 'prose' || !sec.body || !/data:image\//i.test(sec.body)) return sec;
    const res = extractInlineFiguresFromMarkdown(sec.body, nextAssets);
    if (res.extractedCount === 0) return sec;
    nextAssets = res.assets;
    totalExtracted += res.extractedCount;
    return { ...sec, body: res.markdown };
  });

  if (totalExtracted === 0) {
    return { draft, extractedCount: 0 };
  }

  return {
    draft: {
      ...draft,
      sections: nextSections,
      assets: nextAssets,
    },
    extractedCount: totalExtracted,
  };
}

const ASSET_IMAGE_RE = /!\[([^\]]*)\]\((asset:[^)\s]+)(\s+"[^"]*")?\)/gi;

/**
 * Expands `asset:<id>` image links for portable `.md` export:
 * untitled images become CommonMark reference links `![alt][id]` with `[id]: data:...`
 * definitions returned separately so exported Markdown stays self-contained and readable.
 */
export function expandFigureAssetsForMarkdownExport(
  markdown: string,
  assets?: FigureAssetMap
): {
  markdown: string;
  definitions: Map<string, string>;
} {
  const definitions = new Map<string, string>();
  if (!assets || Object.keys(assets).length === 0 || !/asset:/i.test(markdown)) {
    return { markdown, definitions };
  }

  let inFence = false;
  const lines = String(markdown || '').split('\n');
  const out = lines.map((line) => {
    const trimmed = line.trim();
    if (/^```/.test(trimmed)) {
      inFence = !inFence;
      return line;
    }
    if (inFence) return line;
    return line.replace(
      ASSET_IMAGE_RE,
      (whole, alt: string, ref: string, titlePart: string | undefined) => {
        const assetId = getFigureAssetId(ref);
        const dataUri = resolveFigureSrc(ref, assets);
        if (!assetId || !dataUri) return whole;
        if (titlePart) {
          return `![${alt}](${dataUri}${titlePart})`;
        }
        if (!definitions.has(assetId)) {
          definitions.set(assetId, dataUri);
        }
        return `![${alt}][${assetId}]`;
      }
    );
  });

  return { markdown: out.join('\n'), definitions };
}

/** Collects every `asset:<id>` referenced in prose sections (outside fenced code blocks). */
export function collectReferencedFigureAssetIds(sections: DocumentSection[]): Set<string> {
  const referenced = new Set<string>();
  for (const sec of sections) {
    if (sec.type !== 'prose' || !sec.body || !/asset:/i.test(sec.body)) continue;
    let inFence = false;
    for (const line of sec.body.split('\n')) {
      const trimmed = line.trim();
      if (/^```/.test(trimmed)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) continue;
      for (const m of line.matchAll(ASSET_IMAGE_RE)) {
        const id = getFigureAssetId(m[2]);
        if (id) referenced.add(id);
      }
    }
  }
  return referenced;
}

/**
 * Drops entries in `assets` not referenced by any section. Returns the same `assets`
 * object reference when nothing was pruned, or `undefined` when no assets remain.
 */
export function pruneUnusedFigureAssets(
  sections: DocumentSection[],
  assets?: FigureAssetMap
): FigureAssetMap | undefined {
  if (!assets) return undefined;
  const keys = Object.keys(assets);
  if (keys.length === 0) return undefined;

  const referenced = collectReferencedFigureAssetIds(sections);
  const kept: FigureAssetMap = {};
  let keptCount = 0;
  for (const key of keys) {
    if (referenced.has(key)) {
      kept[key] = assets[key];
      keptCount += 1;
    }
  }
  if (keptCount === keys.length) return assets;
  return keptCount > 0 ? kept : undefined;
}
