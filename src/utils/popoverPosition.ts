export interface AnchorRectLike {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width?: number;
  height?: number;
}

export interface AnchoredPopoverOptions {
  anchorRect: AnchorRectLike;
  popoverWidth: number;
  popoverHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  align?: 'start' | 'end' | 'center';
  gap?: number;
  margin?: number;
  preferredPlacement?: 'bottom' | 'top';
  maxCapHeight?: number;
}

export interface AnchoredPopoverPosition {
  left: number;
  top: number;
  maxHeight: number;
  placement: 'bottom' | 'top';
}

/**
 * Computes viewport-clamped `position: fixed` coordinates for an anchored
 * popover or menu, automatically flipping between below and above when space
 * on the preferred side is insufficient.
 */
export function computeAnchoredPopoverPosition({
  anchorRect,
  popoverWidth,
  popoverHeight,
  viewportWidth,
  viewportHeight,
  align = 'start',
  gap = 4,
  margin = 8,
  preferredPlacement = 'bottom',
  maxCapHeight,
}: AnchoredPopoverOptions): AnchoredPopoverPosition {
  const anchorWidth = anchorRect.width ?? Math.max(0, anchorRect.right - anchorRect.left);

  let rawLeft = anchorRect.left;
  if (align === 'end') {
    rawLeft = anchorRect.right - popoverWidth;
  } else if (align === 'center') {
    rawLeft = anchorRect.left + (anchorWidth - popoverWidth) / 2;
  }

  const maxLeft = Math.max(margin, viewportWidth - popoverWidth - margin);
  const left = Math.round(Math.max(margin, Math.min(maxLeft, rawLeft)));

  const spaceBelow = Math.max(0, viewportHeight - anchorRect.bottom - gap - margin);
  const spaceAbove = Math.max(0, anchorRect.top - gap - margin);

  let placement: 'bottom' | 'top';
  if (preferredPlacement === 'bottom') {
    placement = popoverHeight <= spaceBelow || spaceBelow >= spaceAbove ? 'bottom' : 'top';
  } else {
    placement = popoverHeight <= spaceAbove || spaceAbove >= spaceBelow ? 'top' : 'bottom';
  }

  const available = placement === 'bottom' ? spaceBelow : spaceAbove;
  const maxViewportHeight = Math.max(0, viewportHeight - margin * 2);
  const uncappedMax = available > 0 ? available : maxViewportHeight;
  const maxHeight = Math.round(
    maxCapHeight !== undefined ? Math.min(maxCapHeight, uncappedMax) : uncappedMax
  );

  const renderedHeight = Math.min(popoverHeight, maxHeight || popoverHeight);

  let top: number;
  if (placement === 'bottom') {
    const maxTop = Math.max(margin, viewportHeight - renderedHeight - margin);
    top = Math.min(anchorRect.bottom + gap, maxTop);
  } else {
    const minTop = margin;
    top = Math.max(minTop, anchorRect.top - gap - renderedHeight);
  }

  return {
    left,
    top: Math.round(top),
    maxHeight,
    placement,
  };
}

export interface ActiveSlashQuery {
  slashIndex: number;
  query: string;
}

/**
 * Extracts an active inline `/query` token immediately preceding `cursorPos` on
 * the current line, provided `/` starts the line or follows whitespace.
 */
export function extractActiveSlashQuery(
  value: string,
  cursorPos: number
): ActiveSlashQuery | null {
  if (cursorPos <= 0 || cursorPos > value.length) return null;
  const lineStart = value.lastIndexOf('\n', cursorPos - 1) + 1;
  const linePrefix = value.slice(lineStart, cursorPos);
  const relSlash = linePrefix.lastIndexOf('/');
  if (relSlash === -1) return null;

  const slashIndex = lineStart + relSlash;
  if (slashIndex > 0 && !/\s/.test(value[slashIndex - 1])) {
    return null;
  }

  const query = value.slice(slashIndex + 1, cursorPos);
  if (/\s/.test(query) || query.length > 32) {
    return null;
  }

  return { slashIndex, query };
}

/**
 * Filters slash-menu block items by case-insensitive substring matching on
 * their searchable keywords/labels.
 */
export function filterSlashMenuItems<T extends { keywords: string }>(
  items: readonly T[],
  query: string
): T[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [...items];
  return items.filter((item) => item.keywords.toLowerCase().includes(normalized));
}
