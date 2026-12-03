import { useEffect, useState } from 'react';

const COMPACT_MEDIA_QUERY = '(max-width: 1023px)';

/**
 * Tracks whether the viewport is below the 1024 px desktop 3-pane breakpoint
 * so editor rails collapse into overlay drawers and preserve >= 320 px writing width (H6).
 */
export function useCompactViewport(): boolean {
  const [isCompact, setIsCompact] = useState<boolean>(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return window.matchMedia(COMPACT_MEDIA_QUERY).matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia(COMPACT_MEDIA_QUERY);
    const update = () => setIsCompact(mq.matches);
    update();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, []);

  return isCompact;
}
