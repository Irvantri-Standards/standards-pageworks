import React from 'react';
import { WorkspaceItem } from '../types/pageworks';
import { getUntitledFolioTitle } from '../utils/nomenclature';
import { ArrowRightIcon, DocumentIcon, DuplicateIcon, TrashIcon } from './Icons';

export interface WorkspaceRowContextMenu {
  left: number;
  top: number;
  targetIds: string[];
}

interface WorkspaceContextMenuProps {
  contextMenu: WorkspaceRowContextMenu | null;
  contextMenuRef: React.RefObject<HTMLDivElement | null>;
  items: WorkspaceItem[];
  onClose: () => void;
  onOpenItem: (item: WorkspaceItem) => void;
  onDuplicateItems: (targets: WorkspaceItem[]) => void;
  onExportItemsJson: (targets: WorkspaceItem[]) => void;
  onDeleteItems: (targets: WorkspaceItem[]) => void;
}

export function WorkspaceContextMenu({
  contextMenu,
  contextMenuRef,
  items,
  onClose,
  onOpenItem,
  onDuplicateItems,
  onExportItemsJson,
  onDeleteItems,
}: WorkspaceContextMenuProps) {
  return (
    <>
      {/* File-Explorer Row Context Menu */}
      {contextMenu && (() => {
        const targetItems = contextMenu.targetIds
          .map((id) => items.find((it) => it.id === id))
          .filter((it): it is WorkspaceItem => Boolean(it));
        if (targetItems.length === 0) return null;
        const isMulti = targetItems.length > 1;

        return (
          <div
            ref={contextMenuRef}
            id="workspace-row-context-menu"
            role="menu"
            aria-label={
              isMulti
                ? `Actions for ${targetItems.length} selected folios`
                : `Actions for ${targetItems[0].title || getUntitledFolioTitle(targetItems[0].mode)}`
            }
            style={{ left: `${contextMenu.left}px`, top: `${contextMenu.top}px` }}
            className="fixed z-50 w-52 max-w-[calc(100vw-16px)] bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-popover p-1.5 flex flex-col gap-0.5"
          >
            {isMulti && (
              <p className="px-2.5 py-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted tabular-nums">
                {targetItems.length} selected
              </p>
            )}

            {!isMulti && (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  onClose();
                  onOpenItem(targetItems[0]);
                }}
                className="w-full min-h-space-11 md:min-h-[30px] px-2.5 rounded-sm flex items-center gap-space-2 text-left text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] whitespace-nowrap"
              >
                <ArrowRightIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                <span>Open in editor</span>
              </button>
            )}

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose();
                onDuplicateItems(targetItems);
              }}
              className="w-full min-h-space-11 md:min-h-[30px] px-2.5 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] whitespace-nowrap"
            >
              <DuplicateIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
              <span>{isMulti ? `Duplicate (${targetItems.length})` : 'Duplicate'}</span>
            </button>

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose();
                onExportItemsJson(targetItems);
              }}
              className="w-full min-h-space-11 md:min-h-[30px] px-2.5 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] whitespace-nowrap"
            >
              <DocumentIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
              <span>{isMulti ? `Export as JSON (${targetItems.length})` : 'Export as JSON'}</span>
            </button>

            <div className="my-1 border-t border-border-subtle dark:border-dark-surface-muted" />

            <button
              type="button"
              role="menuitem"
              onClick={() => {
                onClose();
                onDeleteItems(targetItems);
              }}
              className="w-full min-h-space-11 md:min-h-[30px] px-2.5 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-danger dark:focus-visible:outline-dark-danger focus-visible:outline-offset-[1px] whitespace-nowrap"
            >
              <TrashIcon className="w-4 h-4" />
              <span>{isMulti ? `Delete (${targetItems.length})` : 'Delete'}</span>
            </button>
          </div>
        );
      })()}

    </>
  );
}
