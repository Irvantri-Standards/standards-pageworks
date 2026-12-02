export interface MorphRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t;
}

export function computeScrollProgress(
  scrollTop: number,
  heroHeight: number,
  barHeight: number
): number {
  const travel = heroHeight - barHeight;
  if (travel <= 0) return 1;
  return clamp01(scrollTop / travel);
}

export function isRectCollapsed(rect: MorphRect | null | undefined): boolean {
  return !rect || rect.width <= 0 || rect.height <= 0;
}

export function easeOutCubic(t: number): number {
  const c = clamp01(t);
  return 1 - (1 - c) ** 3;
}

export function easeInCubic(t: number): number {
  const c = clamp01(t);
  return c ** 3;
}

export function interpolateMorphRect(
  from: MorphRect,
  to: MorphRect,
  tx: number,
  ty: number
): MorphRect {
  return {
    left: lerp(from.left, to.left, tx),
    top: lerp(from.top, to.top, ty),
    width: lerp(from.width, to.width, tx),
    height: lerp(from.height, to.height, ty),
  };
}
