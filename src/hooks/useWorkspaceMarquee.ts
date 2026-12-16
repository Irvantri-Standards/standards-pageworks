import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  applyMarqueeSelection,
  areSelectionsEqual,
  clearSelection,
  ExplorerSelectionState,
  getMarqueeMode,
  normalizeRect,
  rectsIntersect,
} from '../utils/workspaceSelection';
import { WorkspaceMarqueeBox } from '../components/WorkspaceLibraryTable';

const MARQUEE_THRESHOLD_PX = 4;

export interface UseWorkspaceMarqueeOptions {
  visibleIds: string[];
  effectiveSelection: ExplorerSelectionState;
  onSelectionChange: (next: ExplorerSelectionState) => void;
  onPreviewOpenChange: (open: boolean) => void;
}

export interface UseWorkspaceMarqueeResult {
  marqueeBox: WorkspaceMarqueeBox | null;
  librarySurfaceRef: React.RefObject<HTMLDivElement | null>;
  rowElementsRef: React.MutableRefObject<Map<string, HTMLTableRowElement>>;
  marqueeJustFinishedRef: React.MutableRefObject<boolean>;
  handleLibraryMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void;
}

/**
 * Manages desktop file-explorer marquee drag selection and empty-space click clearing
 * for the Workspace Library table, cleaning up window listeners safely on unmount.
 */
export function useWorkspaceMarquee({
  visibleIds,
  effectiveSelection,
  onSelectionChange,
  onPreviewOpenChange,
}: UseWorkspaceMarqueeOptions): UseWorkspaceMarqueeResult {
  const [marqueeBox, setMarqueeBox] = useState<WorkspaceMarqueeBox | null>(null);

  const librarySurfaceRef = useRef<HTMLDivElement>(null);
  const rowElementsRef = useRef<Map<string, HTMLTableRowElement>>(new Map());
  const marqueeJustFinishedRef = useRef(false);
  const activeCleanupRef = useRef<(() => void) | null>(null);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      activeCleanupRef.current?.();
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleLibraryMouseDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (e.button !== 0) return;
      const target = e.target as HTMLElement;
      // Ignore interactions with buttons, links, inputs, or column headers
      if (target.closest('button, a, input, select, textarea, thead')) return;

      const surfaceEl = librarySurfaceRef.current;
      if (!surfaceEl) return;

      // Clean up any stale drag session before starting a new one
      activeCleanupRef.current?.();

      const originX = e.clientX;
      const originY = e.clientY;
      const startedOnRow = Boolean(target.closest('tbody tr'));
      const baseIds = new Set(effectiveSelection.selectedIds);
      const baseAnchorId = effectiveSelection.anchorId;
      const mode = getMarqueeMode({
        ctrlKey: e.ctrlKey,
        metaKey: e.metaKey,
        shiftKey: e.shiftKey,
      });

      let isDraggingMarquee = false;
      let rafId: number | null = null;
      let pendingCoords: { x: number; y: number } | null = null;
      let lastSelection: ExplorerSelectionState = {
        selectedIds: baseIds,
        anchorId: baseAnchorId,
      };
      let previewOpened = false;

      const updateMarquee = (clientX: number, clientY: number) => {
        const surfaceRect = surfaceEl.getBoundingClientRect();
        const dragRect = normalizeRect(originX, originY, clientX, clientY);

        // Clamp visual box to the visible scroll container viewport
        const clampedLeft = Math.max(dragRect.left, surfaceRect.left);
        const clampedTop = Math.max(dragRect.top, surfaceRect.top);
        const clampedRight = Math.min(dragRect.right, surfaceRect.right);
        const clampedBottom = Math.min(dragRect.bottom, surfaceRect.bottom);

        setMarqueeBox({
          left: clampedLeft - surfaceRect.left + surfaceEl.scrollLeft,
          top: clampedTop - surfaceRect.top + surfaceEl.scrollTop,
          width: Math.max(0, clampedRight - clampedLeft),
          height: Math.max(0, clampedBottom - clampedTop),
        });

        const hitIds: string[] = [];
        for (const id of visibleIds) {
          const rowEl = rowElementsRef.current.get(id);
          if (!rowEl) continue;
          const rowRect = rowEl.getBoundingClientRect();
          if (
            rectsIntersect(dragRect, {
              left: rowRect.left,
              top: rowRect.top,
              right: rowRect.right,
              bottom: rowRect.bottom,
            })
          ) {
            hitIds.push(id);
          }
        }

        const nextIds = applyMarqueeSelection(baseIds, hitIds, mode);
        const nextSelection: ExplorerSelectionState = {
          selectedIds: nextIds,
          anchorId: hitIds[0] ?? baseAnchorId,
        };
        if (!areSelectionsEqual(lastSelection, nextSelection)) {
          lastSelection = nextSelection;
          onSelectionChange(nextSelection);
        }
        if (nextIds.size > 0 && !previewOpened) {
          previewOpened = true;
          onPreviewOpenChange(true);
        }
      };

      const onMove = (ev: MouseEvent) => {
        const dist = Math.hypot(ev.clientX - originX, ev.clientY - originY);
        if (!isDraggingMarquee && dist >= MARQUEE_THRESHOLD_PX) {
          isDraggingMarquee = true;
          document.body.style.userSelect = 'none';
          window.getSelection()?.removeAllRanges();
        }
        if (isDraggingMarquee) {
          ev.preventDefault();
          pendingCoords = { x: ev.clientX, y: ev.clientY };
          if (rafId === null) {
            rafId = window.requestAnimationFrame(() => {
              rafId = null;
              if (pendingCoords) {
                const { x, y } = pendingCoords;
                pendingCoords = null;
                updateMarquee(x, y);
              }
            });
          }
        }
      };

      const cleanupListeners = () => {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        pendingCoords = null;
        window.removeEventListener('mousemove', onMove);
        window.removeEventListener('mouseup', onUp);
        document.body.style.userSelect = '';
        activeCleanupRef.current = null;
      };

      const onUp = () => {
        const finalCoords = isDraggingMarquee ? pendingCoords : null;
        cleanupListeners();

        if (isDraggingMarquee) {
          if (finalCoords) {
            updateMarquee(finalCoords.x, finalCoords.y);
          }
          setMarqueeBox(null);
          marqueeJustFinishedRef.current = true;
          if (resetTimerRef.current !== null) {
            window.clearTimeout(resetTimerRef.current);
          }
          resetTimerRef.current = window.setTimeout(() => {
            marqueeJustFinishedRef.current = false;
            resetTimerRef.current = null;
          }, 0);
        } else if (!startedOnRow) {
          // Plain click on empty library space clears selection and hides right panel
          onSelectionChange(clearSelection());
          onPreviewOpenChange(false);
        }
      };

      activeCleanupRef.current = cleanupListeners;
      window.addEventListener('mousemove', onMove);
      window.addEventListener('mouseup', onUp);
    },
    [visibleIds, effectiveSelection, onSelectionChange, onPreviewOpenChange]
  );

  return {
    marqueeBox,
    librarySurfaceRef,
    rowElementsRef,
    marqueeJustFinishedRef,
    handleLibraryMouseDown,
  };
}
