/**
 * Pure keyboard navigation, blur dismissal, and active-option scroll helpers
 * for WAI-ARIA combobox + listbox select controls
 * (WCAG 2.2 SC 2.1.1, SC 2.4.11, Techniques G90, G202, C43; Failure F55).
 */

export interface SelectListboxOption {
  value: string;
  disabled?: boolean;
}

export type SelectKeyAction =
  | { type: 'noop'; preventDefault?: boolean }
  | { type: 'open'; activeIdx: number; preventDefault: true }
  | { type: 'move'; activeIdx: number; preventDefault: true }
  | { type: 'select'; index: number; preventDefault: true }
  | { type: 'close-escape'; preventDefault: true; stopPropagation: true; restoreFocus: true }
  | { type: 'close-tab'; preventDefault: false; restoreFocus: false };

export interface ResolveSelectKeyParams {
  key: string;
  open: boolean;
  disabled?: boolean;
  options: readonly SelectListboxOption[];
  value: string;
  activeIdx: number;
}

export interface BlurContainerLike {
  contains(node: Node | null): boolean;
}

export interface ShouldCloseOnBlurParams {
  open: boolean;
  container: BlurContainerLike | null;
  relatedTarget: Node | null;
  isPointerDownOnOption?: boolean;
}

export interface ScrollableOptionLike {
  scrollIntoView?: (options?: ScrollIntoViewOptions) => void;
}

export interface ListboxElementLike {
  querySelectorAll(selector: string): ArrayLike<ScrollableOptionLike>;
}

/** Returns the index of the first or last enabled option, or -1 if none are enabled. */
export function getEdgeSelectIndex(
  options: readonly SelectListboxOption[],
  edge: 'first' | 'last'
): number {
  if (options.length === 0) return -1;
  if (edge === 'first') {
    for (let i = 0; i < options.length; i += 1) {
      if (!options[i]?.disabled) return i;
    }
    return -1;
  }
  for (let i = options.length - 1; i >= 0; i -= 1) {
    if (!options[i]?.disabled) return i;
  }
  return -1;
}

/**
 * Returns the index of the currently selected option if it is enabled,
 * otherwise falls back to the first enabled option (or -1 if none are enabled).
 */
export function getInitialSelectIndex(
  options: readonly SelectListboxOption[],
  value: string
): number {
  const selectedIdx = options.findIndex((opt) => opt.value === value && !opt.disabled);
  if (selectedIdx >= 0) return selectedIdx;
  return getEdgeSelectIndex(options, 'first');
}

/**
 * Computes the next enabled option index for ArrowDown (+1) or ArrowUp (-1),
 * skipping disabled options and wrapping cleanly at list boundaries.
 */
export function getNextSelectIndex(
  options: readonly SelectListboxOption[],
  currentIndex: number,
  step: 1 | -1
): number {
  const len = options.length;
  if (len === 0) return -1;
  if (currentIndex < 0 || currentIndex >= len) {
    return getEdgeSelectIndex(options, step === 1 ? 'first' : 'last');
  }
  for (let offset = 1; offset <= len; offset += 1) {
    const idx = (currentIndex + offset * step + len) % len;
    if (!options[idx]?.disabled) return idx;
  }
  return -1;
}

/**
 * Resolves the state transition for a combobox trigger keydown event.
 * Tab / Shift+Tab closes without preventDefault or focus restoration (WCAG SC 2.4.11, Failure F55).
 * Escape closes with preventDefault, stopPropagation, and focus restoration.
 */
export function resolveSelectKeyAction({
  key,
  open,
  disabled = false,
  options,
  value,
  activeIdx,
}: ResolveSelectKeyParams): SelectKeyAction {
  if (disabled) return { type: 'noop' };

  if (key === 'Tab') {
    if (!open) return { type: 'noop' };
    return { type: 'close-tab', preventDefault: false, restoreFocus: false };
  }

  if (key === 'Escape') {
    if (!open) return { type: 'noop' };
    return {
      type: 'close-escape',
      preventDefault: true,
      stopPropagation: true,
      restoreFocus: true,
    };
  }

  if (key === 'ArrowDown') {
    if (!open) {
      return {
        type: 'open',
        activeIdx: getInitialSelectIndex(options, value),
        preventDefault: true,
      };
    }
    const next = getNextSelectIndex(options, activeIdx, 1);
    return next >= 0
      ? { type: 'move', activeIdx: next, preventDefault: true }
      : { type: 'noop', preventDefault: true };
  }

  if (key === 'ArrowUp') {
    if (!open) {
      return {
        type: 'open',
        activeIdx: getInitialSelectIndex(options, value),
        preventDefault: true,
      };
    }
    const prev = getNextSelectIndex(options, activeIdx, -1);
    return prev >= 0
      ? { type: 'move', activeIdx: prev, preventDefault: true }
      : { type: 'noop', preventDefault: true };
  }

  if (key === 'Home' && open) {
    const first = getEdgeSelectIndex(options, 'first');
    return first >= 0
      ? { type: 'move', activeIdx: first, preventDefault: true }
      : { type: 'noop', preventDefault: true };
  }

  if (key === 'End' && open) {
    const last = getEdgeSelectIndex(options, 'last');
    return last >= 0
      ? { type: 'move', activeIdx: last, preventDefault: true }
      : { type: 'noop', preventDefault: true };
  }

  if ((key === 'Enter' || key === ' ') && open) {
    const opt = activeIdx >= 0 ? options[activeIdx] : undefined;
    if (opt && !opt.disabled) {
      return { type: 'select', index: activeIdx, preventDefault: true };
    }
    return { type: 'noop', preventDefault: true };
  }

  return { type: 'noop' };
}

/**
 * Returns true when a container blur event should dismiss an open listbox.
 * Protects active pointer-down interactions on option items from premature dismissal.
 */
export function shouldCloseOnContainerBlur({
  open,
  container,
  relatedTarget,
  isPointerDownOnOption = false,
}: ShouldCloseOnBlurParams): boolean {
  if (!open || isPointerDownOnOption) return false;
  if (!relatedTarget) return true;
  if (container && container.contains(relatedTarget)) return false;
  return true;
}

/**
 * Scrolls the active `[role="option"]` element into view using `{ block: 'nearest' }`
 * so keyboard navigation keeps active options visible without jumping outer page scroll.
 */
export function scrollActiveOptionIntoView(
  listbox: ListboxElementLike | null,
  activeIdx: number
): boolean {
  if (!listbox || activeIdx < 0) return false;
  const items = listbox.querySelectorAll('[role="option"]');
  const target = items[activeIdx];
  if (!target || typeof target.scrollIntoView !== 'function') return false;
  target.scrollIntoView({ block: 'nearest' });
  return true;
}
