import React from 'react';
import type { AssetRename } from '../hooks/useAssetRename';
import { DocumentAssetEntry, getAssetStemAndExt } from '../utils/figureAssets';

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

interface DocumentAssetRenameFieldProps {
  entry: DocumentAssetEntry;
  rename: AssetRename;
}

/** Inline field that renames a figure in the Figures panel. */
export function DocumentAssetRenameField({ entry, rename }: DocumentAssetRenameFieldProps) {
  const { ext } = getAssetStemAndExt(entry.id, entry.dataUri);

  return (
    <div
      className="flex flex-col gap-space-3 md:gap-space-2"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center gap-1">
        <input
          ref={rename.inputRef}
          type="text"
          aria-label="New figure name"
          value={rename.draft}
          onChange={(e) => rename.change(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              rename.commit();
            } else if (e.key === 'Escape') {
              e.preventDefault();
              rename.finish(entry.id);
            }
          }}
          className={`${FOCUS_RING} min-w-0 flex-1 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-surface dark:bg-dark-surface border border-light-primary dark:border-dark-primary font-code text-code-md text-light-on-surface dark:text-dark-on-surface`}
        />
        <span className="font-code text-[11px] text-text-muted dark:text-dark-on-surface-muted shrink-0">
          {ext}
        </span>
      </div>
      {rename.error && (
        <p role="alert" className="text-[11px] text-status-danger dark:text-dark-danger leading-tight">
          {rename.error}
        </p>
      )}
      <div className="flex items-center gap-space-3 md:gap-space-1">
        <button
          type="button"
          onClick={rename.commit}
          className={`${FOCUS_RING} inline-flex items-center px-space-2 min-h-space-11 md:min-h-[30px] rounded-sm bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-label-sm`}
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => rename.finish(entry.id)}
          className={`${FOCUS_RING} px-space-2 min-h-space-11 md:min-h-[30px] rounded-sm text-label-sm text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface`}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
