import React, { useEffect, useMemo, useRef, useState } from 'react';
import { getRenderableFigureSrc } from '../utils/diagramSvg';
import { DocumentAssetEntry, formatAssetBytes } from '../utils/figureAssets';
import { MAX_FIGURE_IMAGES } from '../utils/figures';
import { ArrowLeftIcon, PhotoIcon, UploadIcon } from './Icons';

// Focused inline Asset Picker subview rendered inside `#slash-menu` (via `/` or
// gutter `+`). Strictly supports choosing an existing uploaded file (single or
// 2-up side-by-side in Figure mode) or uploading a new file—no management clutter.

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

export type AssetPickerMode = 'figure' | 'diagram';

interface AssetPickerPopoverProps {
  mode: AssetPickerMode;
  entries: DocumentAssetEntry[];
  onBack: () => void;
  onInsertEntries: (entries: DocumentAssetEntry[]) => void;
  onRequestUpload: () => void;
  onDropFiles: (files: FileList | File[]) => void;
}

export function AssetPickerPopover({
  mode,
  entries,
  onBack,
  onInsertEntries,
  onRequestUpload,
  onDropFiles,
}: AssetPickerPopoverProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [filterQuery, setFilterQuery] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const uploadBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      uploadBtnRef.current?.focus();
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const visibleEntries = useMemo(
    () => (mode === 'diagram' ? entries.filter((e) => e.format === 'svg') : entries),
    [entries, mode]
  );

  const filteredEntries = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return visibleEntries;
    return visibleEntries.filter((e) => e.id.toLowerCase().includes(q));
  }, [visibleEntries, filterQuery]);

  const selectedEntries = useMemo(
    () =>
      selectedIds
        .map((id) => visibleEntries.find((e) => e.id === id))
        .filter((e): e is DocumentAssetEntry => Boolean(e)),
    [selectedIds, visibleEntries]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_FIGURE_IMAGES) return prev;
      return [...prev, id];
    });
  };

  return (
    <div
      id="pw-asset-picker-popover"
      role="group"
      aria-label={mode === 'diagram' ? 'Insert SVG diagram' : 'Insert figure'}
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
          onDropFiles(e.dataTransfer.files);
        }
      }}
      className={`flex flex-col gap-1 rounded-sm transition-colors duration-state-change ${
        isDragging ? 'outline-2 outline-dashed outline-light-primary dark:outline-dark-primary -outline-offset-2 bg-light-surface-tint/40 dark:bg-dark-surface-tint/40' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-space-2 px-space-1 pb-space-1 border-b border-border-subtle dark:border-dark-surface-muted">
        <button
          id="btn-asset-picker-back"
          type="button"
          onClick={onBack}
          className={`${FOCUS_RING} inline-flex items-center gap-1.5 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted transition-colors duration-state-change`}
        >
          <ArrowLeftIcon className="w-3.5 h-3.5" />
          <span>Back</span>
        </button>
        <span className="pr-space-2 text-label-sm text-light-deep dark:text-dark-deep truncate">
          {mode === 'diagram' ? 'Insert SVG diagram' : 'Insert figure'}
        </span>
      </div>

      <button
        ref={uploadBtnRef}
        id="btn-asset-picker-upload"
        type="button"
        onClick={onRequestUpload}
        className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-9 px-space-3 rounded-sm bg-light-surface-tint/70 dark:bg-dark-surface-tint/60 text-light-primary dark:text-dark-primary border border-light-primary/25 dark:border-dark-primary/30 hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint inline-flex items-center justify-center gap-space-2 text-label-lg transition-colors duration-state-change`}
      >
        <UploadIcon className="w-4 h-4" />
        <span>
          {mode === 'diagram' ? 'Upload new SVG (apply preset)…' : 'Upload new image…'}
        </span>
      </button>

      {visibleEntries.length === 0 ? (
        <div className="px-space-3 py-space-4 text-center flex flex-col items-center gap-1.5">
          <PhotoIcon className="w-5 h-5 text-text-muted dark:text-dark-on-surface-muted" />
          <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
            {mode === 'diagram'
              ? 'No uploaded SVGs yet. Upload or drop an SVG file above.'
              : 'No uploaded files yet. Upload or drop PNG, JPEG, or SVG above.'}
          </p>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between px-space-2 pt-space-1">
            <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
              Uploaded {mode === 'diagram' ? 'SVGs' : 'files'} ({visibleEntries.length})
            </span>
            {mode === 'figure' && (
              <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                Click or pick 2
              </span>
            )}
          </div>

          {visibleEntries.length > 4 && (
            <div className="px-space-1 pt-0.5">
              <input
                type="search"
                aria-label="Filter uploaded files"
                placeholder={`Filter ${mode === 'diagram' ? 'SVGs' : 'files'}…`}
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-canvas dark:bg-dark-canvas border border-border-subtle dark:border-dark-surface-muted text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-text-muted`}
              />
            </div>
          )}

          <div
            role="list"
            aria-label="Uploaded files"
            style={{ scrollbarGutter: 'auto' }}
            className="max-h-56 overflow-y-auto flex flex-col gap-0.5"
          >
            {filteredEntries.length === 0 ? (
              <p className="px-space-2 py-space-3 text-center text-body-md text-text-muted dark:text-dark-on-surface-muted">
                No matching {mode === 'diagram' ? 'SVGs' : 'files'}.
              </p>
            ) : (
              filteredEntries.map((entry) => {
              const thumbSrc =
                entry.format === 'svg' ? getRenderableFigureSrc(entry.dataUri) : entry.dataUri;
              const isSelected = selectedIds.includes(entry.id);
              const selectionFull = !isSelected && selectedIds.length >= MAX_FIGURE_IMAGES;
              const formatLabel =
                entry.format === 'jpeg' ? 'JPG' : entry.format.toUpperCase();

              return (
                <div
                  key={entry.id}
                  role="listitem"
                  className={`flex items-center gap-space-2 px-space-2 py-1 rounded-sm transition-colors duration-state-change ${
                    isSelected
                      ? 'bg-light-surface-tint dark:bg-dark-surface-tint'
                      : 'hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                  }`}
                >
                  {mode === 'figure' && (
                    <input
                      type="checkbox"
                      aria-label={`Select ${entry.id} for side-by-side figure`}
                      checked={isSelected}
                      disabled={selectionFull}
                      onChange={() => toggleSelect(entry.id)}
                      className={`${FOCUS_RING} w-4 h-4 shrink-0 rounded-sm border-border-default accent-light-primary dark:accent-dark-primary cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed`}
                    />
                  )}

                  <button
                    type="button"
                    onClick={() => onInsertEntries([entry])}
                    title={`Insert ${entry.id}`}
                    className={`${FOCUS_RING} flex-1 min-w-0 min-h-space-11 md:min-h-9 flex items-center gap-space-2 text-left rounded-sm`}
                  >
                    <span className="w-8 h-8 shrink-0 rounded-sm bg-light-surface border border-border-subtle flex items-center justify-center overflow-hidden p-0.5">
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
                      <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted tabular-nums">
                        {formatLabel} · {formatAssetBytes(entry.estimatedBytes)}
                      </span>
                    </span>
                  </button>
                </div>
              );
            })
            )}
          </div>

          {mode === 'figure' && selectedEntries.length > 0 && (
            <div className="pt-1.5 mt-0.5 border-t border-border-subtle dark:border-dark-surface-muted flex items-center justify-between gap-space-2">
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface`}
              >
                Clear
              </button>
              <button
                id="btn-asset-picker-insert-selected"
                type="button"
                onClick={() => onInsertEntries(selectedEntries)}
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
