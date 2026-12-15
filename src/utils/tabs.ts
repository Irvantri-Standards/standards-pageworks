/**
 * Pure keyboard navigation helper for horizontal ARIA tablists (WAI-ARIA APG Tabs Pattern).
 * Maps ArrowRight, ArrowLeft, Home, and End to the next tab index with wrap-around.
 */
export function resolveNextTabIndex(
  currentIndex: number,
  tabCount: number,
  key: string
): number | null {
  if (tabCount <= 0 || currentIndex < 0 || currentIndex >= tabCount) {
    return null;
  }

  switch (key) {
    case 'ArrowRight':
      return (currentIndex + 1) % tabCount;
    case 'ArrowLeft':
      return (currentIndex - 1 + tabCount) % tabCount;
    case 'Home':
      return 0;
    case 'End':
      return tabCount - 1;
    default:
      return null;
  }
}
