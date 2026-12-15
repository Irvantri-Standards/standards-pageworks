/**
 * Pure keyboard navigation and type-ahead helpers for WAI-ARIA menu widgets
 * (WAI-ARIA APG Menu Button Pattern; WCAG 2.2 SC 2.1.1, SC 2.4.3, Technique G90).
 */

export type MenuInitialFocus = 'first' | 'last';

export interface MenuNavItem {
  disabled: boolean;
  text: string;
}

/** Returns the index of the first or last enabled item, or -1 if none are enabled. */
export function getEdgeEnabledIndex(
  items: readonly MenuNavItem[],
  edge: MenuInitialFocus
): number {
  if (items.length === 0) return -1;
  if (edge === 'first') {
    for (let i = 0; i < items.length; i++) {
      if (!items[i].disabled) return i;
    }
    return -1;
  }
  for (let i = items.length - 1; i >= 0; i--) {
    if (!items[i].disabled) return i;
  }
  return -1;
}

/** Returns the initial enabled item index when a menu opens via first/last intent. */
export function getInitialEnabledIndex(
  items: readonly MenuNavItem[],
  initialFocus: MenuInitialFocus = 'first'
): number {
  return getEdgeEnabledIndex(items, initialFocus);
}

/**
 * Computes the next enabled item index for ArrowDown (+1) or ArrowUp (-1),
 * skipping disabled items and wrapping cleanly at list boundaries.
 */
export function getNextEnabledIndex(
  items: readonly MenuNavItem[],
  currentIndex: number,
  direction: 1 | -1
): number {
  const count = items.length;
  if (count === 0) return -1;

  // If focus is not currently on a valid item, jump to the appropriate boundary.
  if (currentIndex < 0 || currentIndex >= count) {
    return getEdgeEnabledIndex(items, direction === 1 ? 'first' : 'last');
  }

  for (let step = 1; step <= count; step++) {
    const candidate = (currentIndex + direction * step + count) % count;
    if (!items[candidate].disabled) {
      return candidate;
    }
  }
  return -1;
}

/**
 * Finds the next enabled menu item whose trimmed label starts with `char`
 * (case-insensitive), searching strictly after `currentIndex` and wrapping around.
 */
export function findTypeAheadIndex(
  items: readonly MenuNavItem[],
  currentIndex: number,
  char: string
): number {
  const needle = char.trim().toLowerCase();
  if (!needle || items.length === 0) return -1;

  const count = items.length;
  const start = currentIndex >= 0 && currentIndex < count ? currentIndex : -1;

  for (let step = 1; step <= count; step++) {
    const candidate = (start + step) % count;
    const item = items[candidate];
    if (item.disabled) continue;
    const label = item.text.trim().toLowerCase();
    if (label.startsWith(needle)) {
      return candidate;
    }
  }
  return -1;
}

/** Returns true for single printable non-space character keys suitable for menu type-ahead. */
export function isPrintableTypeAheadKey(event: {
  key: string;
  ctrlKey: boolean;
  metaKey: boolean;
  altKey: boolean;
}): boolean {
  if (event.ctrlKey || event.metaKey || event.altKey) return false;
  return event.key.length === 1 && event.key.trim().length === 1;
}
