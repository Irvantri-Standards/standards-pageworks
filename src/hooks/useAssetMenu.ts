import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnchorRectLike, computeAnchoredPopoverPosition } from '../utils/popoverPosition';

interface AssetMenuState {
  id: string;
  anchorRect: AnchorRectLike;
  align: 'start' | 'end';
  left: number;
  top: number;
  maxHeight: number;
}

/**
 * Actions menu of one figure in the Figures panel: its position, dismissal by an outside click or
 * Escape, and the return of keyboard focus to the figure's actions button in `listRef`.
 */
export function useAssetMenu(listRef: React.RefObject<HTMLUListElement | null>) {
  const [assetMenu, setAssetMenu] = useState<AssetMenuState | null>(null);
  const assetMenuRef = useRef<HTMLDivElement>(null);

  const focusActionsButton = (id: string) =>
    listRef.current
      ?.querySelector<HTMLButtonElement>(
        `li[data-asset-id="${CSS.escape(id)}"] button[aria-haspopup="menu"]`
      )
      ?.focus();

  /** Closes the menu after its focus moved back to the figure, so a dialog opened next can return there. */
  const closeAssetMenu = () => {
    if (assetMenu) focusActionsButton(assetMenu.id);
    setAssetMenu(null);
  };

  /** A confirmed change can give the figure a new name, which replaces its row and drops the focus. */
  const recoverLostFocus = (id: string) =>
    requestAnimationFrame(() => {
      const active = document.activeElement;
      // A dialog that has just closed can still hold the focus for one frame.
      if (!active || active === document.body || active.closest('dialog:not([open])')) {
        focusActionsButton(id);
      }
    });

  useEffect(() => {
    if (!assetMenu) return;
    const handleClick = (e: MouseEvent) => {
      if (assetMenuRef.current && !assetMenuRef.current.contains(e.target as Node)) {
        setAssetMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAssetMenu();
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [assetMenu]);

  useLayoutEffect(() => {
    if (!assetMenu || !assetMenuRef.current) return;
    const rect = assetMenuRef.current.getBoundingClientRect();
    const pos = computeAnchoredPopoverPosition({
      anchorRect: assetMenu.anchorRect,
      popoverWidth: Math.ceil(rect.width) || 208,
      popoverHeight: Math.ceil(rect.height) || 280,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      align: assetMenu.align,
      gap: 4,
      margin: 8,
    });
    if (
      pos.left !== assetMenu.left ||
      pos.top !== assetMenu.top ||
      pos.maxHeight !== assetMenu.maxHeight
    ) {
      setAssetMenu((prev) =>
        prev && prev.id === assetMenu.id
          ? { ...prev, left: pos.left, top: pos.top, maxHeight: pos.maxHeight }
          : prev
      );
    }
  }, [assetMenu]);

  const openAssetMenu = (
    id: string,
    anchorRect: AnchorRectLike,
    align: 'start' | 'end'
  ) => {
    const pos = computeAnchoredPopoverPosition({
      anchorRect,
      popoverWidth: 208,
      popoverHeight: 300,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      align,
      gap: 4,
      margin: 8,
    });
    setAssetMenu({
      id,
      anchorRect,
      align,
      left: pos.left,
      top: pos.top,
      maxHeight: pos.maxHeight,
    });
  };

  return {
    assetMenu,
    assetMenuRef,
    openAssetMenu,
    /** Closes the menu and leaves the focus where it is. */
    dismissAssetMenu: () => setAssetMenu(null),
    closeAssetMenu,
    focusActionsButton,
    recoverLostFocus,
  };
}
