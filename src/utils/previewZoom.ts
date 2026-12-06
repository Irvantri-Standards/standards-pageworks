export const PREVIEW_ZOOM_MIN = 0.5;
export const PREVIEW_ZOOM_MAX = 1.5;
export const PREVIEW_ZOOM_DEFAULT = 1;
export const PREVIEW_ZOOM_SLIDER_STEP = 0.05;
export const PREVIEW_ZOOM_STOPS = [0.5, 0.75, 1, 1.25, 1.5] as const;

export function clampPreviewZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return PREVIEW_ZOOM_DEFAULT;
  const clamped = Math.min(PREVIEW_ZOOM_MAX, Math.max(PREVIEW_ZOOM_MIN, zoom));
  return Math.round(clamped * 100) / 100;
}

/**
 * Zooming out to the minimum stop (50%) automatically transitions the continuous
 * preview into a 2-up spread so two pages/slides fit cleanly side by side.
 */
export function isSpreadZoom(zoom: number): boolean {
  return clampPreviewZoom(zoom) <= PREVIEW_ZOOM_MIN;
}

export function stepPreviewZoom(current: number, direction: -1 | 1): number {
  const clamped = clampPreviewZoom(current);
  if (direction > 0) {
    const next = PREVIEW_ZOOM_STOPS.find((stop) => stop > clamped + 0.005);
    return next ?? PREVIEW_ZOOM_MAX;
  }
  for (let i = PREVIEW_ZOOM_STOPS.length - 1; i >= 0; i -= 1) {
    if (PREVIEW_ZOOM_STOPS[i] < clamped - 0.005) {
      return PREVIEW_ZOOM_STOPS[i];
    }
  }
  return PREVIEW_ZOOM_MIN;
}

export function formatPreviewZoomLabel(zoom: number): string {
  const clamped = clampPreviewZoom(zoom);
  if (isSpreadZoom(clamped)) return '2-up';
  if (Math.abs(clamped - PREVIEW_ZOOM_DEFAULT) < 0.005) return 'Fit';
  return `${Math.round(clamped * 100)}%`;
}

export interface PreviewStageLayoutInput {
  viewportWidth: number;
  baseWidth: number;
  baseHeight: number;
  zoom: number;
  paddingPx?: number;
  spreadGapPx?: number;
  minAvailableWidth?: number;
}

export interface PreviewStageLayout {
  zoom: number;
  isSpread: boolean;
  cols: 1 | 2;
  scale: number;
  scaledW: number;
  scaledH: number;
  label: string;
}

export function computePreviewStageLayout({
  viewportWidth,
  baseWidth,
  baseHeight,
  zoom,
  paddingPx = 28,
  spreadGapPx = 12,
  minAvailableWidth = 160,
}: PreviewStageLayoutInput): PreviewStageLayout {
  const clampedZoom = clampPreviewZoom(zoom);
  const spread = isSpreadZoom(clampedZoom);
  const availableW = Math.max(minAvailableWidth, viewportWidth - paddingPx);
  const cols: 1 | 2 = spread ? 2 : 1;
  const targetWidth = spread ? (availableW - spreadGapPx) / 2 : availableW * clampedZoom;
  const scale = targetWidth / baseWidth;
  return {
    zoom: clampedZoom,
    isSpread: spread,
    cols,
    scale,
    scaledW: Math.round(baseWidth * scale),
    scaledH: Math.round(baseHeight * scale),
    label: formatPreviewZoomLabel(clampedZoom),
  };
}
