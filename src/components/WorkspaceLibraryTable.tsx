import React, { useState } from 'react';
import { AuthoringMode, FigureAssetMap, WorkspaceItem } from '../types/pageworks';
import { handleMenuTriggerKeyDown } from '../hooks/useMenuFocus';
import { MenuInitialFocus } from '../utils/menuFocus';
import { formatFolioFormatLabel, getUntitledFolioTitle } from '../utils/nomenclature';
import { formatTimestamp } from '../utils/storage';
import { getWorkspaceItemSummary, WorkspaceItemSummary } from '../utils/workspace';
import { SelectionModifiers } from '../utils/workspaceSelection';
import { EllipsisVerticalIcon } from './Icons';
import { StatusBadge } from './StatusBadge';

export interface WorkspaceMarqueeBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

interface WorkspaceLibraryTableProps {
  totalItemsCount: number;
  filtered: { item: WorkspaceItem; idx: number }[];
  summaryById?: Map<string, WorkspaceItemSummary>;
  workspaceAssets?: FigureAssetMap;
  selectedIds: Set<string>;
  selectedItems: WorkspaceItem[];
  marqueeBox: WorkspaceMarqueeBox | null;
  librarySurfaceRef: React.RefObject<HTMLDivElement | null>;
  rowElementsRef: React.MutableRefObject<Map<string, HTMLTableRowElement>>;
  onLibraryMouseDown: (e: React.MouseEvent<HTMLDivElement>) => void;
  onRowClick: (e: React.MouseEvent<HTMLTableRowElement>, id: string) => void;
  onRowKeySelect: (id: string, mods: SelectionModifiers) => void;
  onRowDoubleClick: (e: React.MouseEvent<HTMLTableRowElement>, item: WorkspaceItem) => void;
  onRowContextMenu: (e: React.MouseEvent<HTMLTableRowElement>, item: WorkspaceItem) => void;
  activeMenuRowId?: string | null;
  onOpenRowMenuAt: (
    clientX: number,
    clientY: number,
    item: WorkspaceItem,
    options?: {
      triggerRowId?: string;
      initialFocus?: MenuInitialFocus;
      returnFocusTo?: HTMLElement | null;
      toggle?: boolean;
    }
  ) => void;
  onOpenItem: (item: WorkspaceItem) => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onClearSelection: () => void;
  onLoadSample: (mode: AuthoringMode) => void;
  onResetFilters: () => void;
}

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

export const WorkspaceLibraryTable = React.memo(function WorkspaceLibraryTable({
  totalItemsCount,
  filtered,
  summaryById,
  workspaceAssets,
  selectedIds,
  selectedItems,
  marqueeBox,
  librarySurfaceRef,
  rowElementsRef,
  onLibraryMouseDown,
  onRowClick,
  onRowKeySelect,
  onRowDoubleClick,
  onRowContextMenu,
  activeMenuRowId,
  onOpenRowMenuAt,
  onOpenItem,
  onDuplicateSelected,
  onDeleteSelected,
  onClearSelection,
  onLoadSample,
  onResetFilters,
}: WorkspaceLibraryTableProps) {
  const hasSelection = selectedItems.length > 0;
  const [focusedRowId, setFocusedRowId] = useState<string | null>(null);

  const visibleIds = filtered.map(({ item }) => item.id);
  const activeTabStopId =
    (focusedRowId && visibleIds.includes(focusedRowId) && focusedRowId) ||
    visibleIds.find((id) => selectedIds.has(id)) ||
    visibleIds[0] ||
    null;

  const focusRowAtIndex = (targetIdx: number, extendSelection: boolean, mods: SelectionModifiers) => {
    const clamped = Math.max(0, Math.min(filtered.length - 1, targetIdx));
    const targetItem = filtered[clamped]?.item;
    if (!targetItem) return;
    setFocusedRowId(targetItem.id);
    const el = rowElementsRef.current.get(targetItem.id);
    el?.focus();
    el?.scrollIntoView({ block: 'nearest' });
    if (extendSelection) {
      onRowKeySelect(targetItem.id, mods);
    }
  };

  return (
    <>
      {/* Compact Selection Action Strip on Mobile/Tablet (< lg where desktop right rail is hidden) */}
      {hasSelection && (
        <div className="flex lg:hidden shrink-0 px-space-4 py-space-2 bg-light-surface-tint dark:bg-dark-surface-tint border-b border-border-subtle dark:border-dark-surface-muted items-center justify-between gap-space-2 flex-wrap">
          <span className="text-label-lg text-light-deep dark:text-dark-deep tabular-nums">
            {selectedItems.length} selected
          </span>
          <div className="flex flex-wrap items-center gap-space-2">
            {selectedItems.length === 1 && (
              <button
                type="button"
                onClick={() => onOpenItem(selectedItems[0])}
                className={`${FOCUS_RING} min-h-space-11 px-space-3 rounded-sm bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-label-lg whitespace-nowrap`}
              >
                Open
              </button>
            )}
            <button
              type="button"
              onClick={onDuplicateSelected}
              className={`${FOCUS_RING} min-h-space-11 px-space-3 rounded-sm bg-light-surface dark:bg-dark-surface border border-border-default dark:border-dark-surface-muted text-label-lg whitespace-nowrap`}
            >
              Duplicate
            </button>
            <button
              type="button"
              onClick={onDeleteSelected}
              className={`${FOCUS_RING} min-h-space-11 px-space-3 rounded-sm bg-light-danger text-light-on-danger dark:bg-dark-danger dark:text-dark-on-danger text-label-lg whitespace-nowrap`}
            >
              Delete
            </button>
            <button
              type="button"
              onClick={onClearSelection}
              className={`${FOCUS_RING} min-h-space-11 px-space-2 rounded-sm text-label-sm text-light-primary dark:text-dark-primary whitespace-nowrap`}
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="flex-1 min-h-[280px] px-space-6 py-space-12 flex flex-col items-center justify-center text-center gap-space-3">
          <div className="flex flex-col items-center gap-space-2 max-w-[48ch]">
            <h3 className="font-headline text-headline-md text-light-deep dark:text-dark-deep text-balance">
              {totalItemsCount === 0
                ? 'Your workspace is empty'
                : 'No matching folios'}
            </h3>
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
              {totalItemsCount === 0
                ? 'Use Create folio or Import folio above, drop .pageworks.json, .md, .html, .htm, or .txt folios anywhere in this window, or explore a starter sample.'
                : 'No folios match your filters — reset the format and status filters.'}
            </p>
          </div>

          {totalItemsCount === 0 ? (
            <div className="flex flex-wrap items-center justify-center gap-x-space-4 gap-y-space-1 pt-space-1">
              <button
                type="button"
                onClick={() => onLoadSample('Formal Document')}
                className={`${FOCUS_RING} min-h-space-11 px-space-2 text-label-lg text-light-primary dark:text-dark-primary hover:underline rounded-sm whitespace-nowrap`}
              >
                Load Governance guide (document)
              </button>
              <span
                className="hidden sm:inline text-border-default dark:text-dark-surface-muted"
                aria-hidden="true"
              >
                ·
              </span>
              <button
                type="button"
                onClick={() => onLoadSample('16:9 Presentation')}
                className={`${FOCUS_RING} min-h-space-11 px-space-2 text-label-lg text-light-primary dark:text-dark-primary hover:underline rounded-sm whitespace-nowrap`}
              >
                Load Governance briefing (deck)
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onResetFilters}
              className={`${FOCUS_RING} min-h-space-11 px-space-4 bg-light-surface dark:bg-dark-surface border border-border-default dark:border-dark-surface-muted rounded-sm text-label-lg hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint whitespace-nowrap`}
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div
          ref={librarySurfaceRef}
          id="workspace-library-surface"
          onMouseDown={onLibraryMouseDown}
          className="flex-1 relative select-none"
        >
          <table
            role="grid"
            aria-multiselectable="true"
            aria-label="Workspace folios"
            className="w-full table-fixed text-left border-collapse"
          >
            <thead className="sticky top-[56px] z-10 bg-light-canvas dark:bg-dark-canvas rounded-t-md">
              <tr className="border-b border-border-subtle dark:border-dark-surface-muted text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                <th scope="col" className="hidden sm:table-cell w-36 pl-space-4 pr-space-3 py-2">
                  Identifier
                </th>
                <th scope="col" className="pl-space-4 sm:pl-space-3 pr-space-3 py-2">
                  Folio
                </th>
                <th scope="col" className="hidden sm:table-cell w-28 px-space-3 py-2">
                  Status
                </th>
                <th scope="col" className="hidden md:table-cell w-20 px-space-3 py-2">
                  Checks
                </th>
                <th
                  scope="col"
                  className={`${
                    hasSelection ? 'hidden 2xl:table-cell' : 'hidden lg:table-cell'
                  } w-32 px-space-3 py-2`}
                >
                  Updated
                </th>
                <th scope="col" className="w-[52px] md:w-11 pr-space-2 py-2 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border-subtle dark:divide-dark-surface-muted text-body-md">
              {filtered.map(({ item }, rowIdx) => {
                const isSelected = selectedIds.has(item.id);
                const itemSummary =
                  summaryById?.get(item.id) ?? getWorkspaceItemSummary(item, workspaceAssets);

                return (
                  <tr
                    key={item.id}
                    ref={(el) => {
                      if (el) rowElementsRef.current.set(item.id, el);
                      else rowElementsRef.current.delete(item.id);
                    }}
                    data-row-id={item.id}
                    tabIndex={item.id === activeTabStopId ? 0 : -1}
                    aria-selected={isSelected}
                    onFocus={() => setFocusedRowId(item.id)}
                    onClick={(e) => {
                      setFocusedRowId(item.id);
                      onRowClick(e, item.id);
                    }}
                    onDoubleClick={(e) => onRowDoubleClick(e, item)}
                    onContextMenu={(e) => onRowContextMenu(e, item)}
                    onKeyDown={(e) => {
                      if (e.target !== e.currentTarget) return;
                      if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        focusRowAtIndex(rowIdx + 1, e.shiftKey, {
                          ctrlKey: e.ctrlKey,
                          metaKey: e.metaKey,
                          shiftKey: e.shiftKey,
                        });
                      } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        focusRowAtIndex(rowIdx - 1, e.shiftKey, {
                          ctrlKey: e.ctrlKey,
                          metaKey: e.metaKey,
                          shiftKey: e.shiftKey,
                        });
                      } else if (e.key === 'Home') {
                        e.preventDefault();
                        focusRowAtIndex(0, e.shiftKey, {
                          ctrlKey: e.ctrlKey,
                          metaKey: e.metaKey,
                          shiftKey: e.shiftKey,
                        });
                      } else if (e.key === 'End') {
                        e.preventDefault();
                        focusRowAtIndex(filtered.length - 1, e.shiftKey, {
                          ctrlKey: e.ctrlKey,
                          metaKey: e.metaKey,
                          shiftKey: e.shiftKey,
                        });
                      } else if (e.key === ' ') {
                        e.preventDefault();
                        const toggleSoleSelected =
                          isSelected && selectedIds.size === 1 && !e.shiftKey;
                        onRowKeySelect(item.id, {
                          ctrlKey: e.ctrlKey || toggleSoleSelected,
                          metaKey: e.metaKey,
                          shiftKey: e.shiftKey,
                        });
                      } else if (e.key === 'Enter') {
                        e.preventDefault();
                        onOpenItem(item);
                      } else if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
                        e.preventDefault();
                        const rect = e.currentTarget.getBoundingClientRect();
                        onOpenRowMenuAt(rect.right - 220, rect.bottom + 4, item);
                      }
                    }}
                    className={`group cursor-default transition-colors duration-state-change focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[-2px] ${
                      isSelected
                        ? 'bg-light-surface-tint dark:bg-dark-surface-tint/80'
                        : 'hover:bg-light-surface-tint/40 dark:hover:bg-dark-surface-tint/30'
                    }`}
                  >
                    <td
                      title={item.code || '—'}
                      className="hidden sm:table-cell pl-space-4 pr-space-3 py-2 font-code text-code-md text-light-deep dark:text-dark-deep tabular-nums truncate"
                    >
                      {item.code || '—'}
                    </td>

                    <td className="pl-space-4 sm:pl-space-3 pr-space-3 py-2 min-w-0">
                      <div className="flex flex-col min-w-0">
                        <div className="flex items-center gap-space-2 sm:hidden mb-0.5">
                          <span className="font-code text-code-md text-light-primary dark:text-dark-primary tabular-nums shrink-0">
                            {item.code || '—'}
                          </span>
                          <StatusBadge status={item.status} />
                        </div>
                        <span
                          title={item.title || getUntitledFolioTitle(item.mode)}
                          className={`text-label-lg truncate ${
                            isSelected
                              ? 'text-light-primary dark:text-dark-primary'
                              : 'text-light-on-surface dark:text-dark-on-surface'
                          }`}
                        >
                          {item.title || getUntitledFolioTitle(item.mode)}
                        </span>
                        <span
                          className={`text-code-md truncate ${
                            isSelected
                              ? 'text-status-neutral dark:text-dark-on-surface-muted'
                              : 'text-text-muted dark:text-dark-on-surface-muted'
                          }`}
                        >
                          {formatFolioFormatLabel(item.mode)} · {itemSummary.unitCountLabel}
                        </span>
                      </div>
                    </td>

                    <td className="hidden sm:table-cell px-space-3 py-2 whitespace-nowrap">
                      <StatusBadge status={item.status} />
                    </td>

                    <td className="hidden md:table-cell px-space-3 py-2 whitespace-nowrap tabular-nums">
                      {itemSummary.issueCount === 0 ? (
                        <span className="text-body-md text-status-success dark:text-dark-on-success-bg">
                          Pass
                        </span>
                      ) : (
                        <span className="text-label-lg text-light-on-warning-bg dark:text-dark-on-warning-bg">
                          {itemSummary.issueCount}{' '}
                          {itemSummary.issueCount === 1 ? 'check' : 'checks'}
                        </span>
                      )}
                    </td>

                    <td
                      className={`${
                        hasSelection ? 'hidden 2xl:table-cell' : 'hidden lg:table-cell'
                      } px-space-3 py-2 text-body-md ${
                        isSelected
                          ? 'text-status-neutral dark:text-dark-on-surface-muted'
                          : 'text-text-muted dark:text-dark-on-surface-muted'
                      } tabular-nums whitespace-nowrap`}
                      title={item.createdAt ? `Created: ${item.createdAt}` : undefined}
                    >
                      {formatTimestamp(item.updatedAt || item.createdAt)}
                    </td>

                    <td
                      className="pr-space-2 py-2 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                      onMouseDown={(e) => e.stopPropagation()}
                      onDoubleClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        aria-label={`Actions for ${item.title || getUntitledFolioTitle(item.mode)}`}
                        aria-haspopup="menu"
                        aria-expanded={activeMenuRowId === item.id}
                        aria-controls={
                          activeMenuRowId === item.id ? 'workspace-row-context-menu' : undefined
                        }
                        title="More actions (or right-click row)"
                        onClick={(e) => {
                          const rect = e.currentTarget.getBoundingClientRect();
                          onOpenRowMenuAt(rect.right - 208, rect.bottom + 4, item, {
                            triggerRowId: item.id,
                            initialFocus: 'first',
                            returnFocusTo: e.currentTarget,
                            toggle: true,
                          });
                        }}
                        onKeyDown={(e) => {
                          handleMenuTriggerKeyDown(
                            e,
                            activeMenuRowId === item.id,
                            (initialFocus) => {
                              const rect = e.currentTarget.getBoundingClientRect();
                              onOpenRowMenuAt(rect.right - 208, rect.bottom + 4, item, {
                                triggerRowId: item.id,
                                initialFocus,
                                returnFocusTo: e.currentTarget,
                              });
                            }
                          );
                        }}
                        className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-light-on-surface-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface transition-opacity duration-state-change ${
                          isSelected || activeMenuRowId === item.id
                            ? 'opacity-100'
                            : 'opacity-100 sm:opacity-60 sm:group-hover:opacity-100 sm:focus-visible:opacity-100'
                        }`}
                      >
                        <EllipsisVerticalIcon className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {/* Translucent File-Explorer Marquee Selection Box */}
          {marqueeBox && (
            <div
              id="workspace-marquee-box"
              aria-hidden="true"
              style={{
                left: `${marqueeBox.left}px`,
                top: `${marqueeBox.top}px`,
                width: `${marqueeBox.width}px`,
                height: `${marqueeBox.height}px`,
              }}
              className="pointer-events-none absolute z-20 border border-light-primary dark:border-dark-primary bg-light-primary/12 dark:bg-dark-primary/18 rounded-sm"
            />
          )}
        </div>
      )}
    </>
  );
});
