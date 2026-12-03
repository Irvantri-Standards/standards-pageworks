import { DocumentSection } from '../types/pageworks';

export const ALLOWED_FIGURE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/svg+xml',
] as const;

export const ALLOWED_FIGURE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.svg'] as const;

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
  format: 'png' | 'jpeg' | 'svg' | 'unsupported' | 'remote' | 'malformed' | 'relative';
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

export function classifyFigureSrc(src: string): {
  format: ParsedFigureItem['format'];
  isAllowed: boolean;
  isRaster: boolean;
} {
  const s = String(src || '').trim();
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

export function isRasterFigureSrc(src: string): boolean {
  return classifyFigureSrc(src).isRaster;
}

/**
 * Parses a standalone figure line containing 1 or more Markdown images
 * (e.g. `![alt](src)` or side-by-side `![a](src1) ![b](src2)` per E05 §5.6.3).
 * Returns null if the line contains non-image prose text.
 */
export function parseFigureLine(line: string): ParsedFigureLine | null {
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
    const cls = classifyFigureSrc(src);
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
export function findRasterFiguresInSections(sections: DocumentSection[]): RasterFigureRef[] {
  const found: RasterFigureRef[] = [];
  for (const sec of sections) {
    if (sec.type !== 'prose' || !sec.body) continue;
    const lines = sec.body.split('\n');
    for (let i = 0; i < lines.length; i++) {
      const parsed = parseFigureLine(lines[i]);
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
