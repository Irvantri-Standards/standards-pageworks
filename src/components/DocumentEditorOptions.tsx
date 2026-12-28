import { useEffect, useRef, useState } from 'react';
import { AdjustmentsHorizontalIcon } from './Icons';

// Section-header `Editor options` popover: paper width, line numbers and
// auto-wrap toggles (prose sections only), the per-document running-header
// section-name toggle (#186) and review watermark toggle (#185), plus
// section / document word count. Closes on outside click or Escape.

interface DocumentEditorOptionsProps {
  isProse: boolean;
  paperWidth: boolean;
  onTogglePaperWidth: () => void;
  showLineNumbers: boolean;
  onToggleLineNumbers: () => void;
  autoWrap: boolean;
  onToggleAutoWrap: () => void;
  /** Document setting (saved with the draft), unlike the editor-view toggles above. */
  showRunningHeaderSection: boolean;
  onToggleRunningHeaderSection: () => void;
  /** Document setting (saved with the draft). Off by default (E02 §5.3.3 is MAY). */
  showReviewWatermark: boolean;
  onToggleReviewWatermark: () => void;
  /** True when the status is Approved or Deprecated (E02 §5.3.4); the toggle is disabled. */
  reviewWatermarkDisabled: boolean;
  sectionWordCount: number;
  sectionLineCount: number;
  totalRealisedWords: number;
}

export function DocumentEditorOptions({
  isProse,
  paperWidth,
  onTogglePaperWidth,
  showLineNumbers,
  onToggleLineNumbers,
  autoWrap,
  onToggleAutoWrap,
  showRunningHeaderSection,
  onToggleRunningHeaderSection,
  showReviewWatermark,
  onToggleReviewWatermark,
  reviewWatermarkDisabled,
  sectionWordCount,
  sectionLineCount,
  totalRealisedWords,
}: DocumentEditorOptionsProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close Editor Options popover on outside click or Escape
  useEffect(() => {
    if (!open) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        id="btn-editor-options"
        type="button"
        aria-label="Editor options"
        title="Editor options"
        aria-expanded={open}
        aria-controls="editor-options-popover"
        onClick={() => setOpen((p) => !p)}
        className={`inline-flex items-center justify-center min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] rounded-sm focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change ${
          open
            ? 'bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
            : 'text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
        }`}
      >
        <AdjustmentsHorizontalIcon className="w-4 h-4" />
      </button>

      {open && (
        <div
          id="editor-options-popover"
          role="region"
          aria-label="Editor options and word count"
          className="absolute right-0 top-full mt-1 z-30 w-56 max-w-[calc(100vw-16px)] bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-popover p-space-1 flex flex-col gap-space-3 md:gap-space-1"
        >
          <button
            id="toggle-paper-width"
            type="button"
            aria-pressed={paperWidth}
            title="Constrain editor to A4 paper width (210mm)"
            onClick={onTogglePaperWidth}
            className="w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center justify-between gap-space-3 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change"
          >
            <span>Paper width</span>
            <span
              aria-hidden="true"
              className={`inline-flex items-center w-7 h-4 border-2 border-transparent rounded-sm transition-colors duration-state-change shrink-0 ${
                paperWidth
                  ? 'bg-light-primary dark:bg-dark-primary justify-end'
                  : 'bg-border-subtle dark:bg-dark-surface-muted justify-start'
              }`}
            >
              <span className="w-3 h-3 rounded-sm bg-white shadow-card" />
            </span>
          </button>

          {isProse && (
            <>
              <button
                id="toggle-line-numbers"
                type="button"
                aria-pressed={showLineNumbers}
                onClick={onToggleLineNumbers}
                className="w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center justify-between gap-space-3 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change"
              >
                <span>Line numbers</span>
                <span
                  aria-hidden="true"
                  className={`inline-flex items-center w-7 h-4 border-2 border-transparent rounded-sm transition-colors duration-state-change shrink-0 ${
                    showLineNumbers
                      ? 'bg-light-primary dark:bg-dark-primary justify-end'
                      : 'bg-border-subtle dark:bg-dark-surface-muted justify-start'
                  }`}
                >
                  <span className="w-3 h-3 rounded-sm bg-white shadow-card" />
                </span>
              </button>

              <button
                id="toggle-auto-wrap"
                type="button"
                aria-pressed={autoWrap}
                title="Wrap long lines automatically"
                onClick={onToggleAutoWrap}
                className="w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center justify-between gap-space-3 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change"
              >
                <span>Auto-wrap</span>
                <span
                  aria-hidden="true"
                  className={`inline-flex items-center w-7 h-4 border-2 border-transparent rounded-sm transition-colors duration-state-change shrink-0 ${
                    autoWrap
                      ? 'bg-light-primary dark:bg-dark-primary justify-end'
                      : 'bg-border-subtle dark:bg-dark-surface-muted justify-start'
                  }`}
                >
                  <span className="w-3 h-3 rounded-sm bg-white shadow-card" />
                </span>
              </button>
            </>
          )}

          {/* Document settings use the same row padding and switch geometry as the view options above. */}
          <div className="mt-1 pt-1 flex flex-col gap-space-3 md:gap-space-1 border-t border-border-subtle dark:border-dark-surface-muted">
            <button
              id="toggle-running-header-section"
              type="button"
              aria-pressed={showRunningHeaderSection}
              title="Show the current section name in the running header of every body page"
              onClick={onToggleRunningHeaderSection}
              className="w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center justify-between gap-space-3 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change"
            >
              <span>Section name in header</span>
              <span
                aria-hidden="true"
                className={`inline-flex items-center w-7 h-4 border-2 border-transparent rounded-sm transition-colors duration-state-change shrink-0 ${
                  showRunningHeaderSection
                    ? 'bg-light-primary dark:bg-dark-primary justify-end'
                    : 'bg-border-subtle dark:bg-dark-surface-muted justify-start'
                }`}
              >
                <span className="w-3 h-3 rounded-sm bg-white shadow-card" />
              </span>
            </button>

            <button
              id="toggle-review-watermark"
              type="button"
              aria-pressed={showReviewWatermark}
              disabled={reviewWatermarkDisabled}
              title={
                reviewWatermarkDisabled
                  ? 'Review watermark is unavailable: Approved and Deprecated documents never carry one (E02 §5.3.4)'
                  : 'Show a diagonal status watermark on every body page (E02 §5.3.3)'
              }
              onClick={onToggleReviewWatermark}
              className="w-full min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm flex items-center justify-between gap-space-3 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed disabled:pointer-events-none"
            >
              <span>Review watermark</span>
              <span
                aria-hidden="true"
                className={`inline-flex items-center w-7 h-4 border-2 border-transparent rounded-sm transition-colors duration-state-change shrink-0 ${
                  showReviewWatermark
                    ? 'bg-light-primary dark:bg-dark-primary justify-end'
                    : 'bg-border-subtle dark:bg-dark-surface-muted justify-start'
                }`}
              >
                <span className="w-3 h-3 rounded-sm bg-white shadow-card" />
              </span>
            </button>
            {reviewWatermarkDisabled && (
              <p className="px-2 pb-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                Removed automatically for Approved and Deprecated status (E02 §5.3.4).
              </p>
            )}
          </div>

          <div
            title={
              isProse
                ? `${sectionWordCount} section words · ${sectionLineCount} lines · ${totalRealisedWords} total document words`
                : `${totalRealisedWords} total document words`
            }
            className="mt-space-1 pt-space-2 px-space-2 pb-space-1 border-t border-border-subtle dark:border-dark-surface-muted text-label-sm text-text-muted dark:text-dark-on-surface-muted tabular-nums"
          >
            {isProse ? (
              <span>
                <span id="section-word-count">{sectionWordCount}</span>
                <span aria-hidden="true"> / </span>
                <span id="status-word-count">{totalRealisedWords} words</span>
              </span>
            ) : (
              <span id="status-word-count">{totalRealisedWords} words total</span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
