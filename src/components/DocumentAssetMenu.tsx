import React from 'react';
import type { WorkspaceAssetEntry } from '../utils/workspaceAssets';
import {
  AdjustmentsHorizontalIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
  CloseIcon,
  DuplicateIcon,
  EyeIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
  WarningIcon,
} from './Icons';

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

interface DocumentAssetMenuProps {
  menuRef: React.RefObject<HTMLDivElement | null>;
  position: { left: number; top: number; maxHeight: number };
  entry: WorkspaceAssetEntry;
  /** Shows the actions for the whole selection instead of those for `entry`. */
  isMultiMenu: boolean;
  selectedCount: number;
  isProseSection: boolean;
  onInsertSelected: () => void;
  onDeleteSelected: () => void;
  onClearSelection: () => void;
  onInsert: (entry: WorkspaceAssetEntry) => void;
  onInspect: (entry: WorkspaceAssetEntry) => void;
  onCopyMarkdown: (entry: WorkspaceAssetEntry) => void;
  onRename: (entry: WorkspaceAssetEntry) => void;
  onReplace: (entry: WorkspaceAssetEntry) => void;
  onSvgAction: (entry: WorkspaceAssetEntry, mode: 'sanitize' | 'preset') => void;
  onDownload: (entry: WorkspaceAssetEntry) => void;
  onDelete: (entry: WorkspaceAssetEntry) => void;
}

/** Floating actions menu of the Figures panel, for one figure or for the selection. */
export function DocumentAssetMenu({
  menuRef,
  position,
  entry,
  isMultiMenu,
  selectedCount,
  isProseSection,
  onInsertSelected,
  onDeleteSelected,
  onClearSelection,
  onInsert,
  onInspect,
  onCopyMarkdown,
  onRename,
  onReplace,
  onSvgAction,
  onDownload,
  onDelete,
}: DocumentAssetMenuProps) {
  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={
        isMultiMenu
          ? `Actions for ${selectedCount} selected figures`
          : `Actions for ${entry.id}`
      }
      style={{
        left: `${position.left}px`,
        top: `${position.top}px`,
        maxHeight: `${position.maxHeight}px`,
        scrollbarGutter: 'auto',
      }}
      className="fixed z-50 w-52 max-w-[calc(100vw-16px)] overflow-y-auto bg-light-surface dark:bg-dark-surface border border-border-structural rounded-md shadow-popover p-space-1 flex flex-col gap-space-3 md:gap-space-1"
    >
      {isMultiMenu ? (
        <>
          <p className="px-space-2 py-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted tabular-nums">
            {selectedCount} selected
          </p>

          {selectedCount === 2 && (
            <button
              type="button"
              role="menuitem"
              disabled={!isProseSection}
              onClick={onInsertSelected}
              className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-40 disabled:cursor-not-allowed`}
            >
              <PlusIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
              <span>Insert side-by-side (2)</span>
            </button>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={onDeleteSelected}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-status-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg`}
          >
            <TrashIcon className="w-4 h-4" />
            <span>Delete ({selectedCount})</span>
          </button>

          <div className="my-space-1 border-t border-border-structural" />

          <button
            type="button"
            role="menuitem"
            onClick={onClearSelection}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-text-muted dark:text-dark-on-surface-muted hover:bg-light-control dark:hover:bg-dark-control`}
          >
            <CloseIcon className="w-4 h-4" />
            <span>Clear selection</span>
          </button>
        </>
      ) : (
        <>
          <button
            type="button"
            role="menuitem"
            disabled={!isProseSection}
            onClick={() => onInsert(entry)}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-40 disabled:cursor-not-allowed`}
          >
            <PlusIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
            <span>Insert at cursor</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => onInspect(entry)}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
          >
            <EyeIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
            <span>Inspect</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => onCopyMarkdown(entry)}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
          >
            <DuplicateIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
            <span>Copy Markdown</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => onRename(entry)}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
          >
            <PencilIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
            <span>Rename</span>
          </button>

          <button
            type="button"
            role="menuitem"
            onClick={() => onReplace(entry)}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
          >
            <ArrowPathIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
            <span>Replace figure</span>
          </button>

          {entry.format === 'svg' && (
            <>
              {entry.svgNeedsSanitize && (
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => onSvgAction(entry, 'sanitize')}
                  className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-warning-bg dark:text-dark-on-warning-bg hover:bg-light-warning-bg/70 dark:hover:bg-dark-warning-bg/60`}
                >
                  <WarningIcon className="w-4 h-4" />
                  <span>Sanitize SVG</span>
                </button>
              )}
              <button
                type="button"
                role="menuitem"
                onClick={() => onSvgAction(entry, 'preset')}
                className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
              >
                <AdjustmentsHorizontalIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                <span>Apply normative vector preset</span>
              </button>
            </>
          )}

          <button
            type="button"
            role="menuitem"
            onClick={() => onDownload(entry)}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
          >
            <ArrowDownTrayIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
            <span>Download figure</span>
          </button>

          <div className="my-space-1 border-t border-border-structural" />

          <button
            type="button"
            role="menuitem"
            onClick={() => onDelete(entry)}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-status-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg`}
          >
            <TrashIcon className="w-4 h-4" />
            <span>Delete</span>
          </button>
        </>
      )}
    </div>
  );
}
