import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getRenderableFigureSrc } from '../utils/diagramSvg';
import {
  applyAssetSelection,
  AssetViewMode,
  nextAssetFocusIndex,
} from '../utils/assetView';
import {
  DocumentAssetEntry,
  FigureKindFilter,
  filterFigureEntries,
  formatAssetBytes,
} from '../utils/figureAssets';
import { MAX_FIGURE_IMAGES } from '../utils/figures';
import {
  clearSelection,
  ExplorerSelectionState,
  reconcileSelection,
} from '../utils/workspaceSelection';
import { FormInput } from './FormInput';
import {
  ArrowLeftIcon,
  ListBulletIcon,
  PhotoIcon,
  Squares2X2Icon,
  UploadIcon,
} from './Icons';

// Focused inline Figure Picker subview rendered inside `#slash-menu` (via `/` or
// gutter `+`). Supports unified `All` / `Image` / `Vector` filtering, optional
// normative vector preset for SVG figures, file-explorer selection (Click select,
// Ctrl/Shift range, Double-click or Enter to insert), arrow-key navigation, and
// synced List / Grid views.

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

export interface AssetPickerUploadOptions {
  kindFilter: FigureKindFilter;
  applyVectorPreset: boolean;
}

interface AssetPickerPopoverProps {
  entries: DocumentAssetEntry[];
  viewMode: AssetViewMode;
  onChangeViewMode: (mode: AssetViewMode) => void;
  onBack: () => void;
  onInsertEntries: (entries: DocumentAssetEntry[], applyVectorPreset: boolean) => void;
  onRequestUpload: (options: AssetPickerUploadOptions) => void;
  onDropFiles: (files: FileList | File[], options: AssetPickerUploadOptions) => void;
}

export function AssetPickerPopover({
  entries,
  viewMode,
  onChangeViewMode,
  onBack,
  onInsertEntries,
  onRequestUpload,
  onDropFiles,
}: AssetPickerPopoverProps) {
  const [selection, setSelection] = useState<ExplorerSelectionState>(() => clearSelection());
  const [kindFilter, setKindFilter] = useState<FigureKindFilter>('all');
  const [applyVectorPreset, setApplyVectorPreset] = useState(false);
  const [filterQuery, setFilterQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const uploadBtnRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      uploadBtnRef.current?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const visibleEntries = useMemo(
    () => filterFigureEntries(entries, kindFilter),
    [entries, kindFilter]
  );

  const filteredEntries = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return visibleEntries;
    return visibleEntries.filter((e) => e.id.toLowerCase().includes(q));
  }, [visibleEntries, filterQuery]);

  const filteredIds = useMemo(
    () => filteredEntries.map((e) => e.id),
    [filteredEntries]
  );

  useEffect(() => {
    setSelection((prev) => reconcileSelection(prev, filteredIds));
  }, [filteredIds]);

  const selectedEntries = useMemo(
    () => visibleEntries.filter((e) => selection.selectedIds.has(e.id)),
    [selection.selectedIds, visibleEntries]
  );

  const handleSelectItem = (
    id: string,
    modifiers: { ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean }
  ) => {
    const clickedEntry = visibleEntries.find((e) => e.id === id);
    const hasSelectedVector =
      selection.selectedIds.size > 0 &&
      visibleEntries.some((e) => selection.selectedIds.has(e.id) && e.format === 'svg');
    const maxSelectCount =
      kindFilter === 'vector' || clickedEntry?.format === 'svg' || hasSelectedVector
        ? 1
        : MAX_FIGURE_IMAGES;
    setSelection((prev) =>
      applyAssetSelection(prev, id, filteredIds, modifiers, maxSelectCount)
    );
  };

  return (
    <div
      id="pw-asset-picker-popover"
      role="group"
      aria-label="Insert figure"
      onDragOver={(e) => {
        if (e.dataTransfer?.types?.includes('Files')) {
          e.preventDefault();
          e.stopPropagation();
          e.dataTransfer.dropEffect = 'copy';
          if (!isDragging) setIsDragging(true);
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget.contains(e.relatedTarget as Node | null)) return;
        setIsDragging(false);
      }}
      onDrop={(e) => {
        if (e.dataTransfer?.files && e.dataTransfer.files.length > 0) {
          e.preventDefault();
          e.stopPropagation();
          setIsDragging(false);
          onDropFiles(e.dataTransfer.files, { kindFilter, applyVectorPreset });
        }
      }}
      className={`flex flex-col gap-space-3 md:gap-space-1 rounded-sm transition-colors duration-state-change ${
        isDragging ? 'outline-2 outline-dashed outline-light-primary dark:outline-dark-primary -outline-offset-2 bg-light-surface-tint/40 dark:bg-dark-surface-tint/40' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-space-2 px-space-1 pb-space-1 border-b border-border-subtle dark:border-dark-surface-muted">
        <button
          id="btn-asset-picker-back"
          type="button"
          onClick={onBack}
          className={`${FOCUS_RING} inline-flex items-center gap-space-2 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted transition-colors duration-state-change`}
        >
          <ArrowLeftIcon className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <span className="pr-space-2 text-label-sm text-light-deep dark:text-dark-deep truncate">
          Insert figure
        </span>
      </div>

      <button
        ref={uploadBtnRef}
        id="btn-asset-picker-upload"
        type="button"
        onClick={() => onRequestUpload({ kindFilter, applyVectorPreset })}
        className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-9 px-space-3 rounded-sm bg-light-surface-tint/70 dark:bg-dark-surface-tint/60 text-light-primary dark:text-dark-primary border border-light-primary/25 dark:border-dark-primary/30 hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint inline-flex items-center justify-center gap-space-2 text-label-lg transition-colors duration-state-change`}
      >
        <UploadIcon className="w-4 h-4" />
        <span>Upload figures</span>
      </button>

      <div className="flex items-center justify-between gap-space-2 px-space-1 pt-space-1">
        <div
          role="group"
          aria-label="Filter figures by type"
          className="w-full grid grid-cols-3 items-center gap-space-3 md:gap-space-1 p-space-1 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'image', label: 'Image' },
              { id: 'vector', label: 'Vector' },
            ] as const
          ).map((pill) => {
            const active = kindFilter === pill.id;
            return (
              <button
                key={pill.id}
                id={`btn-asset-picker-kind-${pill.id}`}
                type="button"
                aria-pressed={active}
                onClick={() => setKindFilter(pill.id)}
                className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm whitespace-nowrap transition-colors duration-state-change ${
                  active
                    ? 'bg-light-surface dark:bg-dark-surface text-light-deep dark:text-dark-deep shadow-card'
                    : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>
      </div>

      {kindFilter !== 'image' && (
        <label
          title="Sanitize and apply E05 §5.6.4 normative styling when uploading or inserting vector SVG figures"
          className="mx-space-1 px-space-2 py-1 rounded-sm border border-border-subtle dark:border-dark-surface-muted bg-light-canvas/60 dark:bg-dark-canvas/60 flex items-center gap-space-2 min-h-space-11 md:min-h-[30px] cursor-pointer"
        >
          <input
            id="chk-asset-picker-vector-preset"
            type="checkbox"
            checked={applyVectorPreset}
            onChange={(e) => setApplyVectorPreset(e.target.checked)}
            className="rounded-sm border-border-default text-light-primary focus:ring-light-primary shrink-0"
          />
          <span className="text-label-sm text-light-on-surface dark:text-dark-on-surface">
            Apply normative vector preset
          </span>
        </label>
      )}

      {visibleEntries.length === 0 ? (
        <div className="px-space-3 py-space-4 text-center flex flex-col items-center gap-space-2">
          <PhotoIcon className="w-5 h-5 text-text-muted dark:text-dark-on-surface-muted" />
          <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
            {entries.length === 0
              ? 'No figures uploaded yet. Upload or drop PNG, JPEG, or SVG above.'
              : kindFilter === 'image'
                ? 'No image figures uploaded yet. Upload or drop PNG or JPEG above.'
                : 'No vector figures uploaded yet. Upload or drop an SVG above.'}
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-space-2 px-space-1 pt-space-1">
            <span
              title="Double-click a figure to insert"
              className="text-label-sm text-text-muted dark:text-dark-on-surface-muted truncate"
            >
              Uploaded figures ({visibleEntries.length})
            </span>
            <div
              role="group"
              aria-label="Figure view mode"
              className="inline-flex items-center gap-space-3 md:gap-space-1 p-space-1 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted shrink-0"
            >
              <button
                id="btn-asset-picker-view-list"
                type="button"
                aria-label="List view"
                aria-pressed={viewMode === 'list'}
                title="List view"
                onClick={() => onChangeViewMode('list')}
                className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm transition-colors duration-state-change ${
                  viewMode === 'list'
                    ? 'bg-light-surface dark:bg-dark-surface text-light-deep dark:text-dark-deep shadow-card'
                    : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <ListBulletIcon className="w-3.5 h-3.5" />
              </button>
              <button
                id="btn-asset-picker-view-grid"
                type="button"
                aria-label="Grid view"
                aria-pressed={viewMode === 'grid'}
                title="Grid view"
                onClick={() => onChangeViewMode('grid')}
                className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm transition-colors duration-state-change ${
                  viewMode === 'grid'
                    ? 'bg-light-surface dark:bg-dark-surface text-light-deep dark:text-dark-deep shadow-card'
                    : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <Squares2X2Icon className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {visibleEntries.length > 4 && (
            <div className="px-space-1 pt-space-1">
              <FormInput
                type="search"
                density="none"
                aria-label="Filter uploaded figures"
                placeholder="Filter figures…"
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                className="min-h-space-11 md:min-h-[36px] px-space-2"
              />
            </div>
          )}

          <div
            ref={listboxRef}
            role="listbox"
            aria-label="Uploaded figures"
            aria-multiselectable={kindFilter !== 'vector'}
            style={{ scrollbarGutter: 'auto' }}
            className={
              viewMode === 'grid' && filteredEntries.length > 0
                ? 'max-h-56 overflow-y-auto grid grid-cols-2 gap-space-3 md:gap-space-2'
                : 'max-h-56 overflow-y-auto flex flex-col gap-space-3 md:gap-space-1'
            }
          >
            {filteredEntries.length === 0 ? (
              <p className="px-space-2 py-space-3 text-center text-body-md text-text-muted dark:text-dark-on-surface-muted">
                No matching figures.
              </p>
            ) : (
              filteredEntries.map((entry, idx) => {
                const thumbSrc =
                  entry.format === 'svg' ? getRenderableFigureSrc(entry.dataUri) : entry.dataUri;
                const isSelected = selection.selectedIds.has(entry.id);
                const formatLabel =
                  entry.format === 'jpeg' ? 'JPG' : entry.format.toUpperCase();
                const kindLabel = entry.isRaster
                  ? 'Image'
                  : entry.format === 'svg'
                    ? 'Vector'
                    : null;

                const itemEvents = {
                  onClick: (e: React.MouseEvent<HTMLButtonElement>) => {
                    handleSelectItem(entry.id, {
                      ctrlKey: e.ctrlKey,
                      metaKey: e.metaKey,
                      shiftKey: e.shiftKey,
                    });
                  },
                  onDoubleClick: () => {
                    onInsertEntries([entry], applyVectorPreset);
                  },
                  onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>) => {
                    if (
                      e.key === 'ArrowDown' ||
                      e.key === 'ArrowUp' ||
                      e.key === 'Home' ||
                      e.key === 'End'
                    ) {
                      e.preventDefault();
                      const nextIdx = nextAssetFocusIndex(idx, e.key, filteredEntries.length);
                      if (nextIdx >= 0) {
                        const options = listboxRef.current?.querySelectorAll<HTMLButtonElement>(
                          'button[role="option"]'
                        );
                        options?.[nextIdx]?.focus();
                      }
                      return;
                    }
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (selectedEntries.length > 0 && isSelected) {
                        onInsertEntries(selectedEntries, applyVectorPreset);
                      } else {
                        onInsertEntries([entry], applyVectorPreset);
                      }
                    } else if (e.key === ' ') {
                      e.preventDefault();
                      handleSelectItem(entry.id, {
                        ctrlKey: kindFilter !== 'vector' && entry.format !== 'svg',
                      });
                    }
                  },
                };

                const statusTag = entry.svgNeedsSanitize ? (
                  <span className="px-1 py-space-1 rounded-sm bg-light-danger-bg dark:bg-dark-danger-bg text-[10px] leading-none text-light-on-danger-bg dark:text-dark-on-danger-bg shrink-0">
                    Needs sanitize
                  </span>
                ) : entry.isRaster ? (
                  <span className="px-1 py-space-1 rounded-sm bg-light-warning-bg dark:bg-dark-warning-bg text-[10px] leading-none text-light-on-warning-bg dark:text-dark-on-warning-bg shrink-0">
                    Digital only
                  </span>
                ) : null;

                if (viewMode === 'grid') {
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      title={`${entry.id} — Click to select, double-click to insert`}
                      {...itemEvents}
                      className={`${FOCUS_RING} p-space-2 rounded-sm border text-left flex flex-col gap-1 transition-colors duration-state-change ${
                        isSelected
                          ? 'bg-light-surface-tint dark:bg-dark-surface-tint border-light-primary/50 dark:border-dark-primary/50'
                          : 'bg-light-canvas/60 dark:bg-dark-canvas/60 border-border-subtle dark:border-dark-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                      }`}
                    >
                      <span className="aspect-[4/3] w-full rounded-sm bg-light-surface border border-border-subtle flex items-center justify-center overflow-hidden p-space-1">
                        {thumbSrc ? (
                          <img
                            src={thumbSrc}
                            alt=""
                            className="max-w-full max-h-full object-contain"
                          />
                        ) : (
                          <PhotoIcon className="w-4 h-4 text-text-muted" />
                        )}
                      </span>
                      <span className="font-code text-code-md text-light-on-surface dark:text-dark-on-surface truncate w-full">
                        {entry.id}
                      </span>
                      <span className="flex flex-wrap items-center justify-between gap-1 w-full">
                        <span className="text-[11px] text-text-muted dark:text-dark-on-surface-muted tabular-nums">
                          {kindLabel ? `${kindLabel} · ` : ''}
                          {formatLabel} · {formatAssetBytes(entry.estimatedBytes)}
                        </span>
                        {statusTag}
                      </span>
                    </button>
                  );
                }

                return (
                  <button
                    key={entry.id}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    title={`${entry.id} — Click to select, double-click to insert`}
                    {...itemEvents}
                    className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[44px] px-space-2 py-1 rounded-sm border flex items-center gap-space-2 text-left transition-colors duration-state-change ${
                      isSelected
                        ? 'bg-light-surface-tint dark:bg-dark-surface-tint border-light-primary/40 dark:border-dark-primary/40'
                        : 'border-transparent hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                    }`}
                  >
                    <span className="w-8 h-8 shrink-0 rounded-sm bg-light-surface border border-border-subtle flex items-center justify-center overflow-hidden p-space-1">
                      {thumbSrc ? (
                        <img
                          src={thumbSrc}
                          alt=""
                          className="max-w-full max-h-full object-contain"
                        />
                      ) : (
                        <PhotoIcon className="w-4 h-4 text-text-muted" />
                      )}
                    </span>
                    <span className="flex-1 min-w-0 flex flex-col">
                      <span className="font-code text-code-md text-light-on-surface dark:text-dark-on-surface truncate">
                        {entry.id}
                      </span>
                      <span className="flex items-center gap-space-2">
                        <span className="text-[11px] text-text-muted dark:text-dark-on-surface-muted tabular-nums">
                          {kindLabel ? `${kindLabel} · ` : ''}
                          {formatLabel} · {formatAssetBytes(entry.estimatedBytes)}
                        </span>
                        {statusTag}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>

          {selectedEntries.length > 0 && (
            <div className="pt-space-2 mt-space-1 border-t border-border-subtle dark:border-dark-surface-muted flex items-center justify-between gap-space-3 md:gap-space-2">
              <button
                type="button"
                onClick={() => setSelection(clearSelection())}
                className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface`}
              >
                Clear
              </button>
              <button
                id="btn-asset-picker-insert-selected"
                type="button"
                onClick={() => onInsertEntries(selectedEntries, applyVectorPreset)}
                className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-3 rounded-sm bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-label-sm hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover whitespace-nowrap`}
              >
                {selectedEntries.length === 2 ? 'Insert side-by-side (2)' : 'Insert figure'}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
