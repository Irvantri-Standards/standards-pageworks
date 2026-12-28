import React from 'react';
import type { AssetRename } from '../hooks/useAssetRename';
import { assetFormatLabel, AssetViewMode } from '../utils/assetView';
import { getRenderableFigureSrc } from '../utils/diagramSvg';
import { formatAssetBytes } from '../utils/figureAssets';
import type { AnchorRectLike } from '../utils/popoverPosition';
import type { WorkspaceAssetEntry } from '../utils/workspaceAssets';
import type { SelectionModifiers } from '../utils/workspaceSelection';
import { DocumentAssetRenameField } from './DocumentAssetRenameField';
import { DocumentAssetUsages } from './DocumentAssetUsages';
import { EllipsisVerticalIcon, PlusIcon, WarningIcon } from './Icons';

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

interface DocumentAssetCardProps {
  entry: WorkspaceAssetEntry;
  viewMode: AssetViewMode;
  currentDocId?: string;
  isProseSection: boolean;
  isSelected: boolean;
  isMenuOpen: boolean;
  isRenaming: boolean;
  rename: AssetRename;
  onSelect: (id: string, modifiers: SelectionModifiers) => void;
  onInspect: (id: string) => void;
  onInsert: (entry: WorkspaceAssetEntry) => void;
  onOpenMenu: (id: string, anchorRect: AnchorRectLike, align: 'start' | 'end') => void;
  onCloseMenu: () => void;
  onCardKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>, entry: WorkspaceAssetEntry) => void;
  onCardDragStart: (e: React.DragEvent<HTMLLIElement>, entry: WorkspaceAssetEntry) => void;
  onJumpToUsage: (sectionId: string, lineIdx: number) => void;
}

/** One figure of the Figures panel, as a grid tile or a list row, with its inline rename field. */
export function DocumentAssetCard({
  entry,
  viewMode,
  currentDocId,
  isProseSection,
  isSelected,
  isMenuOpen,
  isRenaming,
  rename,
  onSelect,
  onInspect,
  onInsert,
  onOpenMenu,
  onCloseMenu,
  onCardKeyDown,
  onCardDragStart,
  onJumpToUsage,
}: DocumentAssetCardProps) {
  const thumbSrc =
    entry.format === 'svg' ? getRenderableFigureSrc(entry.dataUri) : entry.dataUri;
  const formatLabel = assetFormatLabel(entry.format);

  const usages = (
    <DocumentAssetUsages
      entry={entry}
      currentDocId={currentDocId}
      compactGrid={viewMode === 'grid'}
      onInspect={onInspect}
      onJumpToUsage={onJumpToUsage}
    />
  );

  const handleCardContextMenu = (e: React.MouseEvent<HTMLLIElement>) => {
    if (isRenaming) return;
    e.preventDefault();
    e.stopPropagation();
    if (!isSelected) {
      onSelect(entry.id, {});
    }
    onOpenMenu(
      entry.id,
      {
        left: e.clientX,
        top: e.clientY,
        right: e.clientX,
        bottom: e.clientY,
        width: 0,
        height: 0,
      },
      'start'
    );
  };

  if (viewMode === 'grid') {
    return (
      <li
        data-asset-id={entry.id}
        draggable={!isRenaming}
        onDragStart={(e) => onCardDragStart(e, entry)}
        onContextMenu={handleCardContextMenu}
        className={`group relative p-space-2 rounded-sm border transition-colors duration-state-change flex flex-col gap-space-3 md:gap-space-2 select-none ${
          isSelected
            ? 'bg-light-tint-strong dark:bg-dark-tint-strong border-light-primary/45 dark:border-dark-primary/45'
            : 'bg-light-control/45 dark:bg-dark-canvas/70 border-transparent hover:bg-light-control dark:hover:bg-dark-control'
        }`}
      >
        <div className="relative aspect-[16/10] @[240px]:aspect-[4/3] w-full rounded-sm bg-light-surface border border-border-structural overflow-hidden">
          <button
            type="button"
            aria-label={`Select ${entry.id}`}
            title={`Select ${entry.id} (double-click to inspect)`}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(entry.id, {
                ctrlKey: e.ctrlKey,
                metaKey: e.metaKey,
                shiftKey: e.shiftKey,
              });
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              onInspect(entry.id);
            }}
            className={`${FOCUS_RING} w-full h-full flex items-center justify-center p-space-2 hover:bg-light-surface-tint/20 transition-colors duration-state-change`}
          >
            {thumbSrc ? (
              <img
                src={thumbSrc}
                alt=""
                className="max-w-full max-h-full object-contain"
              />
            ) : (
              <WarningIcon className="w-5 h-5 text-status-warning" />
            )}
          </button>

          {!isRenaming && (
            <div
              className={`absolute top-1 right-1 flex items-center gap-space-3 md:gap-space-1 transition-opacity duration-state-change ${
                isMenuOpen
                  ? 'opacity-100'
                  : 'opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100'
              }`}
            >
              <button
                type="button"
                disabled={!isProseSection}
                aria-label={`Insert ${entry.id} at cursor`}
                title={
                  isProseSection
                    ? `Insert ${entry.id} at cursor`
                    : 'Switch to a chapter or appendix to insert'
                }
                onClick={(e) => {
                  e.stopPropagation();
                  onInsert(entry);
                }}
                className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm bg-light-surface/95 dark:bg-dark-surface/95 text-light-primary dark:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-40 disabled:cursor-not-allowed shadow-card`}
              >
                <PlusIcon className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={isMenuOpen}
                aria-label={`Actions for ${entry.id}`}
                title="Figure actions"
                onClick={(e) => {
                  e.stopPropagation();
                  if (isMenuOpen) {
                    onCloseMenu();
                    return;
                  }
                  onOpenMenu(entry.id, e.currentTarget.getBoundingClientRect(), 'end');
                }}
                className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm bg-light-surface/95 dark:bg-dark-surface/95 text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface shadow-card`}
              >
                <EllipsisVerticalIcon className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {isRenaming ? (
          <DocumentAssetRenameField entry={entry} rename={rename} />
        ) : (
          <>
            <button
              type="button"
              data-asset-focus-btn="true"
              aria-pressed={isSelected}
              onClick={(e) =>
                onSelect(entry.id, {
                  ctrlKey: e.ctrlKey,
                  metaKey: e.metaKey,
                  shiftKey: e.shiftKey,
                })
              }
              onDoubleClick={() => {
                if (isProseSection) onInsert(entry);
              }}
              onKeyDown={(e) => onCardKeyDown(e, entry)}
              className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] text-left flex flex-col justify-center gap-space-1 rounded-sm min-w-0`}
            >
              <span
                title={entry.id}
                className={`font-code text-code-md truncate leading-tight ${
                  isSelected
                    ? 'font-semibold text-light-deep dark:text-dark-deep'
                    : 'text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                {entry.id}
              </span>
              <span className="text-[11px] leading-tight text-text-muted dark:text-dark-on-surface-muted tabular-nums">
                {entry.isRaster ? 'Image' : entry.format === 'svg' ? 'Vector' : formatLabel}
                {' · '}
                {formatLabel} · {formatAssetBytes(entry.estimatedBytes)}
              </span>
            </button>
            {usages}
          </>
        )}
      </li>
    );
  }

  // Compact, filename-first List view
  return (
    <li
      data-asset-id={entry.id}
      draggable={!isRenaming}
      onDragStart={(e) => onCardDragStart(e, entry)}
      onContextMenu={handleCardContextMenu}
      className={`group p-space-2 rounded-sm border transition-colors duration-state-change flex flex-col gap-space-3 md:gap-space-2 select-none ${
        isSelected
          ? 'bg-light-tint-strong dark:bg-dark-tint-strong border-light-primary/45 dark:border-dark-primary/45'
          : 'bg-transparent border-transparent hover:bg-light-control dark:hover:bg-dark-control'
      }`}
    >
      {isRenaming ? (
        <DocumentAssetRenameField entry={entry} rename={rename} />
      ) : (
        <>
          <div className="relative flex items-center gap-space-3 md:gap-space-2">
            <button
              type="button"
              aria-label={`Select ${entry.id}`}
              title={`Select ${entry.id} (double-click to inspect)`}
              onClick={(e) => {
                e.stopPropagation();
                onSelect(entry.id, {
                  ctrlKey: e.ctrlKey,
                  metaKey: e.metaKey,
                  shiftKey: e.shiftKey,
                });
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onInspect(entry.id);
              }}
              className={`${FOCUS_RING} w-space-11 h-space-11 md:w-9 md:h-9 shrink-0 rounded-sm bg-light-surface border border-border-structural hover:border-light-primary/60 dark:hover:border-dark-primary/60 flex items-center justify-center overflow-hidden p-space-1 transition-colors duration-state-change`}
            >
              {thumbSrc ? (
                <img
                  src={thumbSrc}
                  alt=""
                  className="max-w-full max-h-full object-contain"
                />
              ) : (
                <WarningIcon className="w-4 h-4 text-status-warning" />
              )}
            </button>

            <button
              type="button"
              data-asset-focus-btn="true"
              aria-pressed={isSelected}
              onClick={(e) =>
                onSelect(entry.id, {
                  ctrlKey: e.ctrlKey,
                  metaKey: e.metaKey,
                  shiftKey: e.shiftKey,
                })
              }
              onDoubleClick={() => {
                if (isProseSection) onInsert(entry);
              }}
              onKeyDown={(e) => onCardKeyDown(e, entry)}
              className={`${FOCUS_RING} flex-1 min-w-0 min-h-space-11 md:min-h-[30px] text-left flex flex-col justify-center gap-space-1 rounded-sm`}
            >
              <span
                title={entry.id}
                className={`font-code text-code-md truncate leading-tight ${
                  isSelected
                    ? 'font-semibold text-light-deep dark:text-dark-deep'
                    : 'text-light-on-surface dark:text-dark-on-surface'
                }`}
              >
                {entry.id}
              </span>
              <span className="text-[11px] leading-tight text-text-muted dark:text-dark-on-surface-muted tabular-nums">
                {entry.isRaster ? 'Image' : entry.format === 'svg' ? 'Vector' : formatLabel}
                {' · '}
                {formatLabel} · {formatAssetBytes(entry.estimatedBytes)}
              </span>
            </button>

            <div className="shrink-0 flex items-center gap-space-3 md:gap-space-1">
              <button
                type="button"
                disabled={!isProseSection}
                aria-label={`Insert ${entry.id} at cursor`}
                title={
                  isProseSection
                    ? `Insert ${entry.id} at cursor`
                    : 'Switch to a chapter or appendix to insert'
                }
                onClick={(e) => {
                  e.stopPropagation();
                  onInsert(entry);
                }}
                className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] hidden sm:inline-flex items-center justify-center rounded-sm text-light-on-control dark:text-dark-on-control hover:bg-light-control-hover dark:hover:bg-dark-control-hover disabled:opacity-35 disabled:cursor-not-allowed transition-opacity duration-state-change sm:opacity-0 sm:pointer-events-none sm:group-hover:opacity-100 sm:group-hover:pointer-events-auto sm:group-focus-within:opacity-100 sm:group-focus-within:pointer-events-auto ${
                  isSelected
                    ? 'bg-light-tint-strong dark:bg-dark-tint-strong text-light-on-tint-strong dark:text-dark-on-tint-strong'
                    : 'bg-light-control dark:bg-dark-control'
                }`}
              >
                <PlusIcon className="w-4 h-4" />
              </button>

              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={isMenuOpen}
                aria-label={`Actions for ${entry.id}`}
                title="Figure actions"
                onClick={(e) => {
                  e.stopPropagation();
                  if (isMenuOpen) {
                    onCloseMenu();
                    return;
                  }
                  onOpenMenu(entry.id, e.currentTarget.getBoundingClientRect(), 'end');
                }}
                className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-control-hover dark:hover:bg-dark-control-hover hover:text-light-on-control dark:hover:text-dark-on-control transition-colors duration-state-change`}
              >
                <EllipsisVerticalIcon className="w-4 h-4" />
              </button>
            </div>
          </div>

          {usages}
        </>
      )}
    </li>
  );
}
