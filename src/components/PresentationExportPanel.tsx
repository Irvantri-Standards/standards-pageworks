import React, { useEffect, useRef, useState } from 'react';
import { PreflightIssue, PresentationDraft, SlideItem } from '../types/pageworks';
import {
  downloadBlobFile,
  downloadJsonFile,
  sanitizeFilenamePart,
  triggerScopedPrint,
} from '../utils/exportFiles';
import { formatSlideLayoutLabel } from '../utils/nomenclature';
import { CheckCircleIcon, WarningIcon } from './Icons';
import { SlideSheetFrame } from './SlideSheetFrame';

interface PresentationExportPanelProps {
  deck: PresentationDraft;
  allIssues: { slide: SlideItem; issue: PreflightIssue }[];
  onFixSlideIssue: (slideId: string) => void;
  onOpenPreflight?: () => void;
}

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

export function PresentationExportPanel({
  deck,
  allIssues,
  onFixSlideIssue,
  onOpenPreflight,
}: PresentationExportPanelProps) {
  const finishDeckInputRef = useRef<HTMLInputElement>(null);
  const [exportConfirmed, setExportConfirmed] = useState(false);
  const [finishNotice, setFinishNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [isFinishing, setIsFinishing] = useState(false);

  useEffect(() => {
    setExportConfirmed(false);
  }, [deck.docId, allIssues.length]);

  const handleDownloadDeckJson = () => {
    const stem = sanitizeFilenamePart(deck.code || deck.title, 'deck');
    const filename = `${stem}.pageworks.json`;
    downloadJsonFile(deck, filename);
    setFinishNotice({ kind: 'ok', text: `Exported "${filename}".` });
  };

  const handlePrintDeckPdf = () => {
    if (allIssues.length > 0) return;
    setExportConfirmed(true);
    triggerScopedPrint('deck');
  };

  const handleFinishSavedDeckPdf = async (file: File) => {
    setIsFinishing(true);
    setFinishNotice(null);
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const bookmarks = deck.slides.map((slide, idx) => ({
        title: `Slide ${slide.num}: ${slide.title || formatSlideLayoutLabel(slide.layout)}`,
        pageNumber: idx + 1,
      }));
      const { finishPdfBytes } = await import('../utils/pdfFinish');
      const finishedBytes = await finishPdfBytes(bytes, {
        title: `${deck.code} · ${deck.title}`,
        author: deck.owner || 'Irvantri Standards',
        subject: `16:9 Presentation · ${deck.status} · ${deck.version}`,
        keywords: ['Irvantri Standards', '16:9 Presentation', deck.code, deck.version],
        language: 'en-US',
        bookmarks,
      });
      const stem = sanitizeFilenamePart(deck.code || deck.title, 'deck');
      const outName = `${stem}-${sanitizeFilenamePart(deck.version, 'v1')}-finished.pdf`;
      downloadBlobFile(
        new Blob([new Uint8Array(finishedBytes)], { type: 'application/pdf' }),
        outName
      );
      setFinishNotice({
        kind: 'ok',
        text: `Downloaded "${outName}" with ISO 32000-1 metadata and ${bookmarks.length} slide bookmarks.`,
      });
    } catch {
      setFinishNotice({
        kind: 'err',
        text: 'Could not read that PDF file. Please choose a PDF saved from the Print dialog.',
      });
    } finally {
      setIsFinishing(false);
    }
  };

  const blocked = allIssues.length > 0;

  return (
    <div
      id="pw-deck-export-panel"
      role="tabpanel"
      aria-labelledby="btn-deck-tab-export"
      className="flex-1 min-h-0 overflow-y-auto px-space-4 pt-space-2 pb-space-4 flex flex-col gap-space-3"
    >
      <input
        ref={finishDeckInputRef}
        id="input-finish-deck-pdf"
        type="file"
        accept="application/pdf,.pdf"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            void handleFinishSavedDeckPdf(file);
          }
          e.target.value = '';
        }}
      />

      {/* Live E04 §5.2 Preflight Status & Non-Blocking Jump List */}
      {exportConfirmed ? (
        <div
          id="deck-export-checks-box"
          role="status"
          className="p-space-3 bg-light-success-bg dark:bg-dark-success-bg rounded-md border border-status-success/25 flex flex-col gap-space-2"
        >
          <div className="flex items-start gap-space-2 min-w-0">
            <CheckCircleIcon className="w-4 h-4 text-status-success shrink-0 mt-0.5" />
            <p className="text-[12px] leading-[17px] text-light-on-success-bg dark:text-dark-on-success-bg">
              16:9 print dialog opened for {deck.code} {deck.version}. Choose Save as PDF, Margins:
              None, Background graphics: On.
            </p>
          </div>
          <button
            type="button"
            onClick={handlePrintDeckPdf}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[36px] px-space-3 rounded-sm bg-light-surface dark:bg-dark-surface border border-status-success/30 text-label-lg text-light-on-success-bg dark:text-dark-on-success-bg hover:opacity-90`}
          >
            Print again
          </button>
        </div>
      ) : !blocked ? (
        <div
          id="deck-export-checks-box"
          role="status"
          className="p-space-3 bg-light-success-bg dark:bg-dark-success-bg rounded-md border border-status-success/25 flex items-start gap-space-2"
        >
          <CheckCircleIcon className="w-4 h-4 text-status-success shrink-0 mt-0.5" />
          <p className="text-[12px] leading-[17px] font-medium text-light-on-success-bg dark:text-dark-on-success-bg">
            All checks pass — ready for 16:9 PDF export
          </p>
        </div>
      ) : (
        <div
          id="deck-export-checks-box"
          role="alert"
          className="p-space-3 bg-light-warning-bg dark:bg-dark-warning-bg rounded-md border border-status-warning/20 flex flex-col gap-space-2"
        >
          <div className="flex items-center justify-between gap-space-2">
            <div className="flex items-center gap-space-2 min-w-0">
              <WarningIcon className="w-4 h-4 text-status-warning shrink-0" />
              <p className="text-label-lg text-light-on-warning-bg dark:text-dark-on-warning-bg truncate">
                {allIssues.length} check{allIssues.length === 1 ? '' : 's'} remaining
              </p>
            </div>
            {onOpenPreflight && (
              <button
                type="button"
                onClick={onOpenPreflight}
                className={`${FOCUS_RING} shrink-0 px-space-2 py-0.5 rounded-sm text-label-sm text-light-primary dark:text-dark-primary hover:bg-light-surface/70 dark:hover:bg-dark-surface/60 transition-colors duration-state-change cursor-pointer`}
              >
                Preflight
              </button>
            )}
          </div>
          <div className="flex flex-col gap-space-2 max-h-56 overflow-y-auto">
            {allIssues.map(({ slide, issue }, idx) => (
              <div
                key={`${slide.id}-${idx}`}
                className="flex items-start justify-between gap-space-2 pt-space-2 border-t border-status-warning/15 first:border-t-0 first:pt-0"
              >
                <span className="text-[12px] leading-[17px] text-light-on-surface dark:text-dark-on-surface min-w-0 break-words">
                  <span className="font-semibold">Slide {slide.num}:</span> {issue.msg}
                </span>
                <button
                  type="button"
                  onClick={() => onFixSlideIssue(slide.id)}
                  className={`${FOCUS_RING} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-lg text-light-primary dark:text-dark-primary hover:bg-light-surface/70 dark:hover:bg-dark-surface/60 shrink-0`}
                >
                  Fix
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Step 1: Print deck to PDF */}
      <div className="p-space-3 bg-light-surface dark:bg-dark-canvas border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-card flex flex-col gap-space-3">
        <div className="flex flex-col gap-space-1">
          <p className="text-label-lg text-light-deep dark:text-dark-deep">
            Step 1 · Print deck to PDF
          </p>
          <p className="text-[12px] leading-[17px] text-text-muted dark:text-dark-on-surface-muted">
            Choose Save as PDF, 16:9, Margins: None, and Background graphics: On.
          </p>
        </div>
        <button
          id="btn-print-deck-pdf"
          type="button"
          disabled={blocked}
          onClick={handlePrintDeckPdf}
          className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[36px] px-space-3 rounded-sm text-label-lg transition-colors duration-state-change ${
            blocked
              ? 'bg-light-surface-muted dark:bg-dark-surface-muted text-text-muted cursor-not-allowed'
              : 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover shadow-action'
          }`}
        >
          {blocked ? 'Blocked' : 'Print to PDF'}
        </button>
      </div>

      {/* Step 2: Finish deck to PDF */}
      <div className="p-space-3 bg-light-surface dark:bg-dark-canvas border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-card flex flex-col gap-space-3">
        <div className="flex flex-col gap-space-1">
          <p className="text-label-lg text-light-deep dark:text-dark-deep">
            Step 2 · Finish deck to PDF
          </p>
          <p className="text-[12px] leading-[17px] text-text-muted dark:text-dark-on-surface-muted">
            Adds ISO 32000-1 title, author, language, and slide bookmarks to the saved PDF.
          </p>
        </div>
        <button
          id="btn-finish-deck-pdf"
          type="button"
          disabled={isFinishing || blocked}
          onClick={() => finishDeckInputRef.current?.click()}
          className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[36px] px-space-3 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted rounded-sm text-label-lg hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-50 disabled:cursor-not-allowed`}
        >
          {isFinishing ? 'Finishing…' : 'Choose saved PDF'}
        </button>
      </div>

      {/* Save local copy */}
      <div className="p-space-3 bg-light-surface dark:bg-dark-canvas border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-card flex flex-col gap-space-2">
        <span className="text-label-lg text-light-deep dark:text-dark-deep">
          Save local copy
        </span>
        <button
          id="btn-export-deck-json"
          type="button"
          onClick={handleDownloadDeckJson}
          className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[36px] px-space-3 rounded-sm bg-light-surface dark:bg-dark-surface border border-border-default dark:border-dark-surface-muted text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
        >
          Export deck as JSON
        </button>
        {finishNotice && (
          <p
            role={finishNotice.kind === 'err' ? 'alert' : 'status'}
            className={`text-[12px] leading-[17px] ${
              finishNotice.kind === 'err'
                ? 'text-status-danger dark:text-dark-danger'
                : 'text-status-success dark:text-dark-on-success-bg'
            }`}
          >
            {finishNotice.text}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Hidden-on-screen print target. Must be rendered as a direct child of `.pw-print-shell`
 * (ADR 0005 / `@media print` hides every other sibling).
 */
export function PresentationPrintRoot({ deck }: { deck: PresentationDraft }) {
  return (
    <div id="print-export-root" className="hidden print:block bg-light-surface text-light-on-surface">
      {deck.slides.map((slide) => (
        <SlideSheetFrame
          key={slide.id}
          slide={slide}
          deck={deck}
          totalSlides={deck.slides.length}
          className="pw-print-page pw-print-slide mx-auto"
        />
      ))}
    </div>
  );
}
