import React from 'react';
import { ArrowLeftIcon, EyeIcon, ListBulletIcon } from './Icons';
import { StatusBadge } from './StatusBadge';

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

export interface EditorCompactHeaderProps {
  kind: 'document' | 'deck';
  folioTitle: string;
  folioStatus: string;
  totalChecks: number;
  leftDrawerOpen: boolean;
  rightDrawerOpen: boolean;
  onToggleLeftDrawer: () => void;
  onBackHome: () => void;
  onOpenIdentity: () => void;
  onOpenPreview: () => void;
  onOpenExport: () => void;
}

/**
 * Compact (< 1024 px) utility bar shown only when desktop sidebars collapse into overlay drawers.
 * Never rendered on desktop viewports.
 */
export function EditorCompactHeader({
  kind,
  folioTitle,
  folioStatus,
  totalChecks,
  leftDrawerOpen,
  rightDrawerOpen,
  onToggleLeftDrawer,
  onBackHome,
  onOpenIdentity,
  onOpenPreview,
  onOpenExport,
}: EditorCompactHeaderProps) {
  const isDeck = kind === 'deck';
  return (
    <div className="editor-compact-header lg:hidden min-h-[44px] py-0 md:py-space-1 shrink-0 bg-light-surface dark:bg-dark-surface-tint border-b border-border-subtle dark:border-dark-informative-bg px-space-2 flex items-center justify-between gap-space-3 md:gap-space-2">
      <div className="flex-1 flex items-center gap-space-3 md:gap-space-1 min-w-0 overflow-hidden">
        <button
          id="btn-compact-left-drawer"
          type="button"
          onClick={onToggleLeftDrawer}
          aria-expanded={leftDrawerOpen}
          aria-label={isDeck ? 'Toggle slides panel' : 'Toggle outline panel'}
          title={isDeck ? 'Slides panel' : 'Outline panel'}
          className={`${FOCUS_RING} inline-flex items-center justify-center min-h-space-11 min-w-space-11 rounded-sm text-light-on-surface-muted dark:text-dark-deep hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 transition-colors duration-state-change shrink-0`}
        >
          <ListBulletIcon className="w-4 h-4" />
        </button>

        <button
          id="btn-compact-back"
          type="button"
          onClick={onBackHome}
          aria-label="Back to workspace"
          title="Back to workspace"
          className={`${FOCUS_RING} inline-flex items-center justify-center min-h-space-11 min-w-space-11 rounded-sm text-light-on-surface-muted dark:text-dark-deep hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 transition-colors duration-state-change shrink-0`}
        >
          <ArrowLeftIcon className="w-4 h-4" />
        </button>

        <button
          id="btn-compact-identity"
          type="button"
          onClick={onOpenIdentity}
          title={isDeck ? 'Deck settings' : 'Cover'}
          className={`${FOCUS_RING} inline-flex items-center gap-space-1 min-h-space-11 min-w-space-11 md:min-w-0 px-space-2 rounded-sm hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 max-w-full transition-colors duration-state-change`}
        >
          <span className="font-headline text-label-lg text-light-deep dark:text-dark-deep truncate">
            {folioTitle}
          </span>
        </button>

        <span className="hidden sm:inline-flex shrink-0">
          <StatusBadge status={folioStatus} />
        </span>
      </div>

      <div className="flex items-center gap-space-3 md:gap-space-1 shrink-0">
        <button
          id="btn-compact-preview"
          type="button"
          onClick={onOpenPreview}
          aria-expanded={rightDrawerOpen}
          aria-label="Preview panel"
          title="Preview"
          className={`${FOCUS_RING} inline-flex items-center justify-center min-h-space-11 min-w-space-11 rounded-sm text-light-on-surface-muted dark:text-dark-deep hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 transition-colors duration-state-change`}
        >
          <EyeIcon className="w-4 h-4" />
        </button>

        <button
          id="btn-compact-export"
          type="button"
          data-primary-action="true"
          onClick={onOpenExport}
          className={`${FOCUS_RING} inline-flex items-center justify-center gap-space-1 min-h-space-11 px-space-1 min-[360px]:px-space-3 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary rounded-sm shadow-action hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover transition-colors duration-state-change whitespace-nowrap`}
        >
          <span className="text-label-lg">Export</span>
          {totalChecks > 0 && (
            <span className="inline-flex items-center justify-center px-space-1 min-[360px]:px-space-2 py-space-1 rounded-sm bg-light-on-primary/20 dark:bg-dark-on-primary/85 dark:text-dark-primary font-semibold text-label-sm tabular-nums">
              {totalChecks}
            </span>
          )}
        </button>
      </div>
    </div>
  );
}
