import React from 'react';
import { countOtherFolios } from '../utils/assetView';
import type { WorkspaceAssetEntry } from '../utils/workspaceAssets';

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

interface DocumentAssetUsagesProps {
  entry: WorkspaceAssetEntry;
  currentDocId?: string;
  /** Shows one link for all uses in this folio instead of one for each section. */
  compactGrid: boolean;
  onInspect: (id: string) => void;
  onJumpToUsage: (sectionId: string, lineIdx: number) => void;
}

/** Status badges of a figure and links to where it is used. */
export function DocumentAssetUsages({
  entry,
  currentDocId,
  compactGrid,
  onInspect,
  onJumpToUsage,
}: DocumentAssetUsagesProps) {
  const otherDocCount = countOtherFolios(entry.docUsages, currentDocId);

  return (
    <div className="flex flex-wrap items-center gap-space-3 md:gap-space-1">
      {entry.isRaster && (
        <span
          title="Raster PNG/JPEG blocks press PDF export (E05 §5.6.2)"
          className="px-space-2 py-space-1 rounded-sm bg-light-warning-bg dark:bg-dark-warning-bg text-[11px] leading-tight whitespace-nowrap text-light-on-warning-bg dark:text-dark-on-warning-bg"
        >
          Digital only
        </span>
      )}
      {entry.svgNeedsSanitize && (
        <span
          title={entry.svgIssueSummary || 'SVG requires sanitization (E05 §5.6.4)'}
          className="px-space-2 py-space-1 rounded-sm bg-light-danger-bg dark:bg-dark-danger-bg text-[11px] leading-tight whitespace-nowrap text-light-on-danger-bg dark:text-dark-on-danger-bg"
        >
          Needs sanitize
        </span>
      )}
      {entry.totalWorkspaceUsages === 0 ? (
        <span className="px-space-2 py-space-1 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted text-[11px] leading-tight text-text-muted dark:text-dark-on-surface-muted">
          Unused
        </span>
      ) : (
        <>
          {entry.usages.length > 0 &&
            (compactGrid ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onJumpToUsage(entry.usages[0].sectionId, entry.usages[0].lineIdx);
                }}
                title={`Jump to ${entry.usages[0].sectionLabel} (line ${entry.usages[0].lineIdx + 1})`}
                className={`${FOCUS_RING} inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-surface-tint dark:bg-dark-surface-tint text-[11px] text-light-primary dark:text-dark-primary hover:underline tabular-nums`}
              >
                {entry.usages[0].sectionLabel}
                {entry.totalUsages > 1 ? ` · ${entry.totalUsages}×` : ''}
              </button>
            ) : (
              entry.usages.map((u) => (
                <button
                  key={u.sectionId}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onJumpToUsage(u.sectionId, u.lineIdx);
                  }}
                  title={`Jump to ${u.sectionLabel} (line ${u.lineIdx + 1})`}
                  className={`${FOCUS_RING} inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-surface-tint dark:bg-dark-surface-tint text-[11px] text-light-primary dark:text-dark-primary hover:underline tabular-nums`}
                >
                  {u.sectionLabel}
                  {u.count > 1 ? ` ×${u.count}` : ''}
                </button>
              ))
            ))}
          {otherDocCount > 0 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onInspect(entry.id);
              }}
              title={`Used in ${otherDocCount} other workspace ${otherDocCount === 1 ? 'folio' : 'folios'} — click to inspect`}
              className={`${FOCUS_RING} inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted text-[11px] leading-tight text-text-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary tabular-nums`}
            >
              {entry.usages.length > 0
                ? `+${otherDocCount} ${otherDocCount === 1 ? 'folio' : 'folios'}`
                : `In ${otherDocCount} ${otherDocCount === 1 ? 'folio' : 'folios'}`}
            </button>
          )}
        </>
      )}
    </div>
  );
}
