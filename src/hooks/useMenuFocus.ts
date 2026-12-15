import React, { useCallback, useEffect, useRef } from 'react';
import {
  findTypeAheadIndex,
  getEdgeEnabledIndex,
  getInitialEnabledIndex,
  getNextEnabledIndex,
  isPrintableTypeAheadKey,
  MenuInitialFocus,
  MenuNavItem,
} from '../utils/menuFocus';

export type FocusTarget =
  | React.RefObject<HTMLElement | null>
  | HTMLElement
  | null
  | undefined;

export interface UseMenuFocusOptions {
  open: boolean;
  menuRef: React.RefObject<HTMLElement | null>;
  onClose: () => void;
  initialFocus?: MenuInitialFocus;
  /** Element or ref to restore focus to on Escape. Defaults to previously focused element. */
  returnFocusTo?: FocusTarget;
  /** Elements or refs excluded from outside-click dismissal (e.g. the toggle trigger button). */
  ignoreOutsideRefs?: FocusTarget[];
  /** Optional key that re-runs initial focus placement when the menu switches targets while open. */
  focusKey?: string | number;
}

function resolveElement(target: FocusTarget): HTMLElement | null {
  if (!target) return null;
  if ('current' in target) return target.current;
  return target;
}

function isItemDisabled(el: HTMLElement): boolean {
  return (
    (el as HTMLButtonElement).disabled === true ||
    el.getAttribute('aria-disabled') === 'true'
  );
}

function getMenuItems(menuEl: HTMLElement | null): HTMLElement[] {
  if (!menuEl) return [];
  return Array.from(menuEl.querySelectorAll<HTMLElement>('[role="menuitem"]'));
}

function toNavItems(elements: HTMLElement[]): MenuNavItem[] {
  return elements.map((el) => ({
    disabled: isItemDisabled(el),
    text: el.textContent || el.getAttribute('aria-label') || '',
  }));
}

function syncRovingTabIndex(elements: HTMLElement[], activeIndex: number): void {
  elements.forEach((el, idx) => {
    const disabled = isItemDisabled(el);
    el.tabIndex = !disabled && idx === activeIndex ? 0 : -1;
  });
}

/**
 * Keyboard trigger helper for WAI-ARIA Menu Button triggers.
 * Opens the menu on ArrowDown (first item) or ArrowUp (last item).
 */
export function handleMenuTriggerKeyDown(
  event: React.KeyboardEvent<HTMLElement>,
  isOpen: boolean,
  onOpen: (initialFocus: MenuInitialFocus) => void
): void {
  if (isOpen) return;
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    onOpen('first');
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    onOpen('last');
  }
}

/**
 * Manages focus transfer on open, roving tabIndex, Arrow/Home/End/type-ahead navigation,
 * outside-click dismissal, Tab dismissal without focus trapping, and Escape focus restoration
 * for WAI-ARIA `role="menu"` popovers.
 */
export function useMenuFocus({
  open,
  menuRef,
  onClose,
  initialFocus = 'first',
  returnFocusTo,
  ignoreOutsideRefs,
  focusKey,
}: UseMenuFocusOptions) {
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  const returnFocusToRef = useRef(returnFocusTo);
  returnFocusToRef.current = returnFocusTo;

  const ignoreOutsideRefsRef = useRef(ignoreOutsideRefs);
  ignoreOutsideRefsRef.current = ignoreOutsideRefs;

  const restoreFocus = useCallback(() => {
    const explicit = resolveElement(returnFocusToRef.current);
    const target =
      explicit && explicit.isConnected
        ? explicit
        : previousFocusRef.current && previousFocusRef.current.isConnected
          ? previousFocusRef.current
          : null;
    if (target) {
      target.focus({ preventScroll: true });
    }
  }, []);

  // Capture previously focused element and transfer focus into the menu on open.
  useEffect(() => {
    if (!open) return;

    const active = document.activeElement;
    if (active instanceof HTMLElement && active !== document.body) {
      if (!menuRef.current?.contains(active)) {
        previousFocusRef.current = active;
      }
    }

    const menuEl = menuRef.current;
    if (!menuEl) return;

    const elements = getMenuItems(menuEl);
    const targetIdx = getInitialEnabledIndex(toNavItems(elements), initialFocus);
    syncRovingTabIndex(elements, targetIdx);

    if (targetIdx >= 0) {
      elements[targetIdx].focus({ preventScroll: true });
    }
  }, [open, initialFocus, focusKey, menuRef]);

  // Dismiss on outside mousedown without stealing focus from the clicked target.
  useEffect(() => {
    if (!open) return;
    const handleOutsideMouseDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (menuRef.current?.contains(target)) return;
      const ignored = ignoreOutsideRefsRef.current;
      if (ignored) {
        for (const entry of ignored) {
          const el = resolveElement(entry);
          if (el && el.contains(target)) return;
        }
      }
      onCloseRef.current();
    };
    document.addEventListener('mousedown', handleOutsideMouseDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideMouseDown);
    };
  }, [open, menuRef]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLElement>) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        onCloseRef.current();
        restoreFocus();
        return;
      }

      if (event.key === 'Tab') {
        // Close without trapping focus so Tab / Shift+Tab continues naturally.
        onCloseRef.current();
        return;
      }

      const elements = getMenuItems(menuRef.current);
      if (elements.length === 0) return;

      const navItems = toNavItems(elements);
      const currentIdx = elements.findIndex((el) => el === document.activeElement);
      let nextIdx = -1;

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        event.stopPropagation();
        nextIdx = getNextEnabledIndex(navItems, currentIdx, 1);
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        event.stopPropagation();
        nextIdx = getNextEnabledIndex(navItems, currentIdx, -1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        event.stopPropagation();
        nextIdx = getEdgeEnabledIndex(navItems, 'first');
      } else if (event.key === 'End') {
        event.preventDefault();
        event.stopPropagation();
        nextIdx = getEdgeEnabledIndex(navItems, 'last');
      } else if (isPrintableTypeAheadKey(event)) {
        event.preventDefault();
        event.stopPropagation();
        nextIdx = findTypeAheadIndex(navItems, currentIdx, event.key);
      }

      if (nextIdx >= 0) {
        syncRovingTabIndex(elements, nextIdx);
        elements[nextIdx].focus({ preventScroll: true });
      }
    },
    [menuRef, restoreFocus]
  );

  const handleFocusCapture = useCallback(
    (event: React.FocusEvent<HTMLElement>) => {
      const target = event.target as HTMLElement | null;
      if (!target || target.getAttribute('role') !== 'menuitem') return;
      const elements = getMenuItems(menuRef.current);
      const idx = elements.indexOf(target);
      if (idx >= 0 && !isItemDisabled(target)) {
        syncRovingTabIndex(elements, idx);
      }
    },
    [menuRef]
  );

  return {
    handleKeyDown,
    handleFocusCapture,
    restoreFocus,
  };
}
