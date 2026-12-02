import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clamp01,
  computeScrollProgress,
  easeInCubic,
  easeOutCubic,
  interpolateMorphRect,
  isRectCollapsed,
  lerp,
} from './launchpadMorph';

test('computeScrollProgress clamps cleanly across scroll range and zero-travel heights', () => {
  assert.equal(computeScrollProgress(0, 256, 56), 0);
  assert.equal(computeScrollProgress(100, 256, 56), 0.5);
  assert.equal(computeScrollProgress(300, 256, 56), 1);
  assert.equal(computeScrollProgress(0, 56, 56), 1);
  assert.equal(clamp01(Number.NaN), 0);
});

test('lerp and cubic easings hit exact endpoints and smooth curves', () => {
  assert.equal(lerp(10, 50, 0.25), 20);
  assert.equal(easeOutCubic(0), 0);
  assert.equal(easeOutCubic(1), 1);
  assert.ok(easeOutCubic(0.5) > 0.5);
  assert.equal(easeInCubic(0), 0);
  assert.equal(easeInCubic(1), 1);
  assert.ok(easeInCubic(0.5) < 0.5);
});

test('interpolateMorphRect and isRectCollapsed handle valid and hidden targets', () => {
  assert.equal(isRectCollapsed(null), true);
  assert.equal(isRectCollapsed({ left: 0, top: 0, width: 0, height: 40 }), true);
  assert.equal(isRectCollapsed({ left: 10, top: 20, width: 100, height: 40 }), false);

  const mid = interpolateMorphRect(
    { left: 100, top: 200, width: 200, height: 44 },
    { left: 20, top: 10, width: 100, height: 34 },
    0.5,
    0.5
  );
  assert.deepEqual(mid, { left: 60, top: 105, width: 150, height: 39 });
});
