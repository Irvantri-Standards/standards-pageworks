import { ThemeMode } from '../types/pageworks';
import { getThemeTooltip } from '../utils/theme';
import { ArrowLeftIcon, IrvantriLogo, SearchIcon, ThemeIcon } from './Icons';
import { StatusBadge } from './StatusBadge';

const SHORTCUT_LABEL =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
    ? '⌘K'
    : 'Ctrl K';

// Formal Document editor `.chrome-bar` (DESIGN.md §5 finalized top chrome):
// back, lockup, document title → Cover, status badge, command palette,
// theme toggle, and the `Export` primary action with its check-count badge.

interface DocumentEditorTopBarProps {
  docTitle: string;
  docCode: string;
  docStatus: string;
  totalChecks: number;
  showExportButton?: boolean;
  themeMode: ThemeMode;
  onBackHome: () => void;
  onOpenCover: () => void;
  onOpenPalette: () => void;
  onCycleTheme: () => void;
  onOpenExport: () => void;
}

export function DocumentEditorTopBar({
  docTitle,
  docCode,
  docStatus,
  totalChecks,
  showExportButton = true,
  themeMode,
  onBackHome,
  onOpenCover,
  onOpenPalette,
  onCycleTheme,
  onOpenExport,
}: DocumentEditorTopBarProps) {
  return (
    <header className="chrome-bar h-12 shrink-0 bg-light-surface dark:bg-dark-surface-tint border-b border-border-subtle dark:border-dark-informative-bg px-space-2 sm:px-space-5 flex items-center justify-between gap-space-1 sm:gap-space-4">
      <div className="flex-1 flex items-center gap-space-1 sm:gap-space-2 min-w-0 overflow-hidden">
        <button
          id="btn-back-workspace"
          type="button"
          onClick={onBackHome}
          aria-label="Back to workspace"
          title="Back to workspace"
          className="inline-flex items-center justify-center min-h-space-11 min-w-space-11 rounded-sm text-light-on-surface-muted dark:text-dark-deep hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change shrink-0"
        >
          <ArrowLeftIcon className="w-4 h-4" />
        </button>

        <IrvantriLogo className="hidden sm:block w-6 h-6 shrink-0" />

        <div className="hidden sm:flex items-center gap-space-2 shrink-0">
          <span className="font-headline text-label-lg text-light-deep dark:text-dark-deep whitespace-nowrap">
            Pageworks
          </span>
          <span className="text-border-default" aria-hidden="true">
            /
          </span>
        </div>

        <h1 className="m-0 min-w-0 flex items-center">
          <button
            id="btn-open-cover"
            type="button"
            onClick={onOpenCover}
            title={`Cover and metadata (${docCode || 'no identifier yet'})`}
            className="inline-flex items-center gap-space-2 min-h-space-11 px-space-1.5 sm:px-space-2 rounded-sm hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-w-0 max-w-full transition-colors duration-state-change"
          >
            <span
              id="topbar-doc-title"
              className="font-headline text-label-lg text-light-deep dark:text-dark-deep truncate"
            >
              {docTitle}
            </span>
          </button>
        </h1>

        <span className="shrink-0">
          <StatusBadge id="topbar-status-badge" status={docStatus} />
        </span>
      </div>

      <div className="flex items-center gap-space-1 sm:gap-space-2 shrink-0">
        <button
          id="btn-command-palette"
          type="button"
          onClick={onOpenPalette}
          aria-label={`Command Palette (${SHORTCUT_LABEL})`}
          aria-keyshortcuts="Control+K Meta+K"
          title={`Command Palette (${SHORTCUT_LABEL})`}
          className="inline-flex items-center justify-center min-h-space-11 min-w-space-11 rounded-sm text-light-on-surface-muted dark:text-dark-deep hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change"
        >
          <SearchIcon className="w-4 h-4" />
        </button>

        <button
          id="btn-theme-toggle"
          type="button"
          onClick={onCycleTheme}
          aria-label="Switch interface theme"
          title={getThemeTooltip(themeMode)}
          className="inline-flex items-center justify-center min-h-space-11 min-w-space-11 rounded-sm text-light-on-surface-muted dark:text-dark-deep hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change"
        >
          <ThemeIcon mode={themeMode} />
        </button>

        {showExportButton && (
          <button
            id="btn-open-export"
            type="button"
            data-primary-action="true"
            onClick={onOpenExport}
            className="inline-flex items-center justify-center gap-space-1 sm:gap-space-2 min-h-space-11 min-w-space-11 px-space-3 sm:px-space-4 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary rounded-sm shadow-action hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover active:scale-[0.98] focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change ease-state-change whitespace-nowrap"
          >
            <span className="text-label-lg">Export</span>
            {totalChecks > 0 && (
              <span
                id="topbar-check-count"
                className="inline-flex items-center justify-center px-space-2 py-0.5 rounded-sm bg-light-on-primary/20 dark:bg-dark-on-primary/85 dark:text-dark-primary font-semibold text-label-sm tabular-nums"
              >
                {totalChecks}
              </span>
            )}
          </button>
        )}
      </div>
    </header>
  );
}
