import React from 'react';
import { WorkspaceItem } from '../types/pageworks';
import { MenuInitialFocus } from '../utils/menuFocus';
import { getUntitledFolioTitle } from '../utils/nomenclature';
import { ActionMenu } from './ActionMenu';
import { ArrowRightIcon, DocumentIcon, DuplicateIcon, TrashIcon } from './Icons';

export interface WorkspaceRowContextMenu {
  left: number;
  top: number;
  targetIds: string[];
  /** Row ID whose action button opened the menu, used to sync aria-expanded/aria-controls. */
  triggerRowId?: string;
  /** Initial focus placement when opened via keyboard (default 'first'). */
  initialFocus?: MenuInitialFocus;
  /** Element to restore focus to on Escape (trigger button, previous focus, or row). */
  returnFocusTo?: HTMLElement | null;
}

interface WorkspaceContextMenuProps {
  id?: string;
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
  id = 'workspace-row-context-menu',
  contextMenu,
  contextMenuRef,
  items,
  onClose,
  onOpenItem,
  onDuplicateItems,
  onExportItemsJson,
  onDeleteItems,
}: WorkspaceContextMenuProps) {
  if (!contextMenu) return null;

  const targetItems = contextMenu.targetIds
    .map((targetId) => items.find((it) => it.id === targetId))
    .filter((it): it is WorkspaceItem => Boolean(it));
  if (targetItems.length === 0) return null;

  const isMulti = targetItems.length > 1;
  const triggerIsButton =
    contextMenu.returnFocusTo instanceof HTMLButtonElement
      ? contextMenu.returnFocusTo
      : null;

  const primaryActions = (
    <>
      {!isMulti && (
        <ActionMenu.Item
          onClick={() => {
            onClose();
            onOpenItem(targetItems[0]);
          }}
          className="text-label-lg whitespace-nowrap"
        >
          <ArrowRightIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
          <span>Open in editor</span>
        </ActionMenu.Item>
      )}

      <ActionMenu.Item
        onClick={() => {
          onClose();
          onDuplicateItems(targetItems);
        }}
        className="hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted whitespace-nowrap"
      >
        <DuplicateIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
        <span>{isMulti ? `Duplicate (${targetItems.length})` : 'Duplicate'}</span>
      </ActionMenu.Item>

      <ActionMenu.Item
        onClick={() => {
          onClose();
          onExportItemsJson(targetItems);
        }}
        className="hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted whitespace-nowrap"
      >
        <DocumentIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
        <span>{isMulti ? `Export as JSON (${targetItems.length})` : 'Export as JSON'}</span>
      </ActionMenu.Item>
    </>
  );

  return (
    <ActionMenu
      id={id}
      open={true}
      onClose={onClose}
      menuRef={contextMenuRef}
      initialFocus={contextMenu.initialFocus ?? 'first'}
      returnFocusTo={contextMenu.returnFocusTo}
      ignoreOutsideRefs={triggerIsButton ? [triggerIsButton] : undefined}
      focusKey={`${contextMenu.targetIds.join(',')}:${contextMenu.left}:${contextMenu.top}`}
      ariaLabel={
        isMulti
          ? `Actions for ${targetItems.length} selected folios`
          : `Actions for ${targetItems[0].title || getUntitledFolioTitle(targetItems[0].mode)}`
      }
      style={{ left: `${contextMenu.left}px`, top: `${contextMenu.top}px` }}
      className="fixed z-50 w-52 max-w-[calc(100vw-16px)]"
    >
      {isMulti ? (
        <ActionMenu.Group label={`${targetItems.length} selected`} labelClassName="tabular-nums">
          {primaryActions}
        </ActionMenu.Group>
      ) : (
        primaryActions
      )}

      <ActionMenu.Separator />

      <ActionMenu.Item
        variant="danger"
        onClick={() => {
          onClose();
          onDeleteItems(targetItems);
        }}
        className="whitespace-nowrap"
      >
        <TrashIcon className="w-4 h-4" />
        <span>{isMulti ? `Delete (${targetItems.length})` : 'Delete'}</span>
      </ActionMenu.Item>
    </ActionMenu>
  );
}
