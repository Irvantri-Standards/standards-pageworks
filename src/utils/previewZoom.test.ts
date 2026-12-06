import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampPreviewZoom,
  computePreviewStageLayout,
  formatPreviewZoomLabel,
  isSpreadZoom,
  stepPreviewZoom,
} from './previewZoom';

test('clampPreviewZoom bounds zoom cleanly between 50% and 150%', () => {
  assert.equal(clampPreviewZoom(0.2), 0.5);
  assert.equal(clampPreviewZoom(2.4), 1.5);
  assert.equal(clampPreviewZoom(Number.NaN), 1);
  assert.equal(clampPreviewZoom(0.7500001), 0.75);
});

test('isSpreadZoom enables 2-up grid at 50% and stays 1-column above 50%', () => {
  assert.equal(isSpreadZoom(0.5), true);
  assert.equal(isSpreadZoom(0.4), true);
  assert.equal(isSpreadZoom(0.55), false);
  assert.equal(isSpreadZoom(1), false);
  assert.equal(isSpreadZoom(1.5), false);
});

test('formatPreviewZoomLabel shows Grid at 50%, Fit at 100%, and percentages otherwise', () => {
  assert.equal(formatPreviewZoomLabel(0.5), 'Grid');
  assert.equal(formatPreviewZoomLabel(0.75), '75%');
  assert.equal(formatPreviewZoomLabel(1), 'Fit');
  assert.equal(formatPreviewZoomLabel(1.25), '125%');
  assert.equal(formatPreviewZoomLabel(1.5), '150%');
});

test('stepPreviewZoom steps cleanly across canonical zoom stops in both directions', () => {
  assert.equal(stepPreviewZoom(1, -1), 0.75);
  assert.equal(stepPreviewZoom(0.75, -1), 0.5);
  assert.equal(stepPreviewZoom(0.5, -1), 0.5);
  assert.equal(stepPreviewZoom(0.5, 1), 0.75);
  assert.equal(stepPreviewZoom(0.75, 1), 1);
  assert.equal(stepPreviewZoom(1, 1), 1.25);
  assert.equal(stepPreviewZoom(1.25, 1), 1.5);
  assert.equal(stepPreviewZoom(1.5, 1), 1.5);
  // Intermediate slider values snap to nearest directional stop
  assert.equal(stepPreviewZoom(0.85, -1), 0.75);
  assert.equal(stepPreviewZoom(0.85, 1), 1);
});

test('computePreviewStageLayout fits two columns without overflow at 50% and scales cleanly at Fit and 150%', () => {
  const spread = computePreviewStageLayout({
    viewportWidth: 328,
    baseWidth: 794,
    baseHeight: 1123,
    zoom: 0.5,
  });
  assert.equal(spread.isSpread, true);
  assert.equal(spread.cols, 2);
  assert.equal(spread.label, 'Grid');
  assert.equal(spread.scaledW * 2 + 12 <= 300, true);

  const fit = computePreviewStageLayout({
    viewportWidth: 328,
    baseWidth: 794,
    baseHeight: 1123,
    zoom: 1,
  });
  assert.equal(fit.isSpread, false);
  assert.equal(fit.cols, 1);
  assert.equal(fit.label, 'Fit');
  assert.equal(fit.scaledW, 300);

  const zoomed = computePreviewStageLayout({
    viewportWidth: 328,
    baseWidth: 794,
    baseHeight: 1123,
    zoom: 1.5,
  });
  assert.equal(zoomed.isSpread, false);
  assert.equal(zoomed.scaledW, 450);
  assert.equal(zoomed.label, '150%');
});

test('computePreviewStageLayout honors explicit single, scroll, and grid modes and reports scalePercent', () => {
  const single = computePreviewStageLayout({
    viewportWidth: 460,
    baseWidth: 794,
    baseHeight: 1123,
    zoom: 1,
    mode: 'single',
    paddingPx: 48,
  });
  assert.equal(single.mode, 'single');
  assert.equal(single.isSpread, false);
  assert.equal(single.cols, 1);
  assert.equal(single.scalePercent, Math.round((412 / 794) * 100));

  const gridAtFit = computePreviewStageLayout({
    viewportWidth: 460,
    baseWidth: 794,
    baseHeight: 1123,
    zoom: 1,
    mode: 'grid',
    paddingPx: 48,
  });
  assert.equal(gridAtFit.mode, 'grid');
  assert.equal(gridAtFit.isSpread, true);
  assert.equal(gridAtFit.cols, 2);
  assert.equal(gridAtFit.scaledW * 2 + 12 <= 412, true);
});

