import React from 'react';
import {
  clampPreviewZoom,
  formatPreviewZoomLabel,
  isSpreadZoom,
  PREVIEW_ZOOM_DEFAULT,
  PREVIEW_ZOOM_MAX,
  PREVIEW_ZOOM_MIN,
  PREVIEW_ZOOM_SLIDER_STEP,
  stepPreviewZoom,
} from '../utils/previewZoom';
import { MinusIcon, PlusIcon } from './Icons';

interface PreviewZoomBarProps {
  zoom: number;
  onChangeZoom: (zoom: number) => void;
  idPrefix?: string;
}

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

export function PreviewZoomBar({
  zoom,
  onChangeZoom,
  idPrefix = 'preview',
}: PreviewZoomBarProps) {
  const clamped = clampPreviewZoom(zoom);
  const spread = isSpreadZoom(clamped);
  const label = formatPreviewZoomLabel(clamped);
  const isFit = Math.abs(clamped - PREVIEW_ZOOM_DEFAULT) < 0.005;
  const atMin = clamped <= PREVIEW_ZOOM_MIN + 0.005;
  const atMax = clamped >= PREVIEW_ZOOM_MAX - 0.005;

  return (
    <div className="shrink-0 chrome-subbar px-space-3 py-space-2 bg-light-surface dark:bg-dark-surface border-b border-border-subtle dark:border-dark-surface-muted flex items-center gap-space-2">
      <button
        id={`${idPrefix}-zoom-out`}
        type="button"
        disabled={atMin}
        onClick={() => onChangeZoom(stepPreviewZoom(clamped, -1))}
        aria-label="Zoom out preview"
        title={atMin ? 'Minimum zoom (2-up spread)' : 'Zoom out (50% switches to 2-up spread)'}
        className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm shrink-0 text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-state-change`}
      >
        <MinusIcon className="w-3.5 h-3.5" />
      </button>

      <input
        id={`${idPrefix}-zoom-slider`}
        type="range"
        min={PREVIEW_ZOOM_MIN}
        max={PREVIEW_ZOOM_MAX}
        step={PREVIEW_ZOOM_SLIDER_STEP}
        value={clamped}
        aria-label="Preview zoom"
        aria-valuetext={spread ? '50%, 2-up spread' : isFit ? '100%, Fit to width' : label}
        title="Drag to zoom (far left switches to 2-up spread)"
        onChange={(e) => onChangeZoom(clampPreviewZoom(Number(e.target.value)))}
        className={`${FOCUS_RING} flex-1 min-w-0 h-1.5 rounded-full accent-light-primary dark:accent-dark-primary cursor-pointer`}
      />

      <button
        id={`${idPrefix}-zoom-in`}
        type="button"
        disabled={atMax}
        onClick={() => onChangeZoom(stepPreviewZoom(clamped, 1))}
        aria-label="Zoom in preview"
        title={atMax ? 'Maximum zoom (150%)' : 'Zoom in'}
        className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm shrink-0 text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-state-change`}
      >
        <PlusIcon className="w-3.5 h-3.5" />
      </button>

      <button
        id={`${idPrefix}-zoom-reset`}
        type="button"
        onClick={() => onChangeZoom(PREVIEW_ZOOM_DEFAULT)}
        aria-label={isFit ? 'Zoom is set to Fit width' : `Current zoom ${label}. Click to reset to Fit width`}
        title={isFit ? 'Fit to panel width (100%)' : 'Reset zoom to Fit (100%)'}
        className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] min-w-[46px] px-space-2 rounded-sm border text-label-sm tabular-nums whitespace-nowrap shrink-0 transition-colors duration-state-change ${
          isFit
            ? 'bg-light-canvas dark:bg-dark-canvas border-border-subtle dark:border-dark-surface-muted text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
            : 'bg-light-surface-tint dark:bg-dark-surface-tint border-light-primary/30 dark:border-dark-primary/40 text-light-primary dark:text-dark-primary hover:bg-light-surface-tint/80'
        }`}
      >
        {label}
      </button>
    </div>
  );
}
