import React, { useEffect, useRef, useState } from 'react';
import { PreflightIssue, PresentationDraft, SlideItem } from '../types/pageworks';
import {
  downloadBlobFile,
  downloadJsonFile,
  sanitizeFilenamePart,
  triggerScopedPrint,
} from '../utils/exportFiles';
import { CheckCircleIcon, CloseIcon, WarningIcon } from './Icons';
import { SlideSheetBody } from './SlideSheetBody';

interface PresentationExportDialogProps {
  open: boolean;
  onClose: () => void;
  deck: PresentationDraft;
  allIssues: { slide: SlideItem; issue: PreflightIssue }[];
}

export function PresentationExportDialog({
  open,
  onClose,
  deck,
  allIssues,
}: PresentationExportDialogProps) {
  const exportDialogRef = useRef<HTMLDialogElement>(null);
  const finishDeckInputRef = useRef<HTMLInputElement>(null);
  const [exportConfirmed, setExportConfirmed] = useState(false);
  const [finishNotice, setFinishNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [isFinishing, setIsFinishing] = useState(false);

  useEffect(() => {
    const dlg = exportDialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      setExportConfirmed(false);
      setFinishNotice(null);
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  const handleDownloadDeckJson = () => {
    const stem = sanitizeFilenamePart(deck.code || deck.title, 'deck');
    const filename = `${stem}.pageworks.json`;
    downloadJsonFile(deck, filename);
    setFinishNotice({ kind: 'ok', text: `Saved "${filename}".` });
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
        title: `Slide ${slide.num}: ${slide.title || slide.layout}`,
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

  return (
    <>
      {/* Deck Export Dialog */}
      <dialog
        ref={exportDialogRef}
        id="deck-export-dialog"
        aria-labelledby="deck-export-title"
        onClick={(e) => {
          if (e.target === exportDialogRef.current) onClose();
        }}
        onCancel={(e) => {
          e.preventDefault();
          onClose();
        }}
        className="m-auto w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-lg bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted shadow-[0_16px_40px_rgba(15,23,42,0.14)] p-space-6"
      >
        <div className="flex items-start justify-between gap-space-4 mb-space-4">
          <div>
            <h2
              id="deck-export-title"
              className="font-headline text-headline-md text-light-deep dark:text-dark-deep"
            >
              Export 16:9 Presentation
            </h2>
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted mt-space-1">
              Verify E04 §5.2 slide checks, print 16:9 widescreen PDF, finish bookmarks, or save JSON.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onClose()}
            aria-label="Close export dialog"
            className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px] min-h-space-11 min-w-space-11 inline-flex items-center justify-center rounded-sm hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>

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

        <div className="flex flex-col gap-space-4">
          {exportConfirmed ? (
            <div
              role="status"
              className="p-space-4 bg-light-success-bg dark:bg-dark-success-bg rounded-md border border-status-success/25 flex items-center justify-between gap-space-3"
            >
              <div className="flex items-center gap-space-2 min-w-0">
                <CheckCircleIcon className="w-4 h-4 text-status-success shrink-0" />
                <p className="text-body-md text-light-on-success-bg dark:text-dark-on-success-bg">
                  16:9 print dialog opened for {deck.code} {deck.version}. Choose Save as PDF, Margins: None, Background graphics: On.
                </p>
              </div>
              <button
                type="button"
                onClick={handlePrintDeckPdf}
                className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px] min-h-space-11 px-space-3 rounded-sm bg-light-surface dark:bg-dark-surface border border-status-success/30 text-label-lg text-light-on-success-bg dark:text-dark-on-success-bg whitespace-nowrap shrink-0"
              >
                Print again
              </button>
            </div>
          ) : allIssues.length === 0 ? (
            <div
              role="status"
              className="p-space-4 bg-light-success-bg dark:bg-dark-success-bg rounded-md border border-status-success/25 flex items-center gap-space-2"
            >
              <CheckCircleIcon className="w-4 h-4 text-status-success shrink-0" />
              <p className="text-label-lg text-light-on-success-bg dark:text-dark-on-success-bg">
                All E04 §5.2 checks pass — ready for 16:9 PDF export
              </p>
            </div>
          ) : (
            <div
              role="alert"
              className="p-space-4 bg-light-warning-bg dark:bg-dark-warning-bg rounded-md border border-status-warning/20 flex flex-col gap-space-2"
            >
              <div className="flex items-center gap-space-2">
                <WarningIcon className="w-4 h-4 text-status-warning shrink-0" />
                <p className="text-label-lg text-light-on-warning-bg dark:text-dark-on-warning-bg">
                  {allIssues.length} check{allIssues.length === 1 ? '' : 's'} remaining
                </p>
              </div>
              {allIssues.map(({ slide, issue }, idx) => (
                <p key={idx} className="text-body-md">
                  Slide {slide.num}: {issue.msg}
                </p>
              ))}
            </div>
          )}

          {/* Step 1: Print 16:9 PDF */}
          <div
            className={`p-space-4 bg-light-canvas dark:bg-dark-canvas border border-border-subtle dark:border-dark-surface-muted rounded-md flex items-center justify-between gap-space-4 ${
              allIssues.length > 0 ? 'opacity-75' : ''
            }`}
          >
            <div>
              <p className="text-label-lg text-light-deep dark:text-dark-deep">
                Step 1 · Print 16:9 PDF
              </p>
              <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                Choose Save as PDF, Margins: None, and Background graphics: On.
              </p>
            </div>
            <button
              id="btn-print-deck-pdf"
              type="button"
              disabled={allIssues.length > 0}
              onClick={handlePrintDeckPdf}
              className={`focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px] ${
                allIssues.length > 0
                  ? 'min-h-space-11 px-space-4 bg-light-surface-muted dark:bg-dark-surface-muted text-text-muted rounded-sm text-label-lg cursor-not-allowed whitespace-nowrap shrink-0'
                  : 'min-h-space-11 px-space-4 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary rounded-sm text-label-lg hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover whitespace-nowrap shrink-0'
              }`}
            >
              {allIssues.length > 0 ? 'Blocked' : 'Print to PDF'}
            </button>
          </div>

          {/* Step 2: Finish Saved PDF */}
          <div className="p-space-4 bg-light-canvas dark:bg-dark-canvas border border-border-subtle dark:border-dark-surface-muted rounded-md flex items-center justify-between gap-space-4">
            <div>
              <p className="text-label-lg text-light-deep dark:text-dark-deep">
                Step 2 · Finish saved PDF
              </p>
              <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                Adds ISO 32000-1 title, author, language, and slide bookmarks to the saved PDF.
              </p>
            </div>
            <button
              id="btn-finish-deck-pdf"
              type="button"
              disabled={isFinishing}
              onClick={() => finishDeckInputRef.current?.click()}
              className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px] min-h-space-11 px-space-4 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted rounded-sm text-label-lg hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint whitespace-nowrap shrink-0"
            >
              {isFinishing ? 'Finishing…' : 'Choose saved PDF…'}
            </button>
          </div>

          <div className="pt-space-2 border-t border-border-subtle dark:border-dark-surface-muted flex flex-col gap-space-2">
            <div className="flex items-center justify-between gap-space-3">
              <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                Save local copy
              </span>
              <button
                id="btn-export-deck-json"
                type="button"
                onClick={handleDownloadDeckJson}
                className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px] min-h-space-11 px-space-4 rounded-sm border border-border-default dark:border-dark-surface-muted text-label-lg hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted whitespace-nowrap"
              >
                Download JSON (.pageworks.json)
              </button>
            </div>
            {finishNotice && (
              <p
                role={finishNotice.kind === 'err' ? 'alert' : 'status'}
                className={`text-body-md ${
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
      </dialog>

      {/* Print target (Preserves Normative .slide-sheet Scale & 16:9 Page Breaks) */}
      <div id="print-export-root" className="hidden print:block bg-light-surface text-light-on-surface">
        {deck.slides.map((slide) => (
          <article
            key={slide.id}
            className="slide-sheet pw-print-page pw-print-slide mx-auto bg-light-surface text-light-on-surface p-space-12 flex flex-col gap-space-6"
          >
            <div className="flex items-center justify-between pb-space-3 border-b border-border-subtle">
              <div className="flex items-center gap-space-2">
                <span className="w-2.5 h-2.5 rounded-none bg-brand-accent" />
                <span className="text-label-lg text-light-deep">Irvantri Standards</span>
              </div>
              <span className="font-code text-code-md text-text-muted tabular-nums">
                {deck.code} · {slide.layout}
              </span>
            </div>
            <SlideSheetBody slide={slide} deck={deck} />
            <div className="pt-space-3 border-t border-border-subtle flex items-center justify-between text-text-muted">
              <span className="text-label-sm">
                {slide.footerNote || deck.owner || 'Irvantri Standards'}
              </span>
              <span className="font-code text-code-md tabular-nums">
                Slide {slide.num} of {deck.slides.length}
              </span>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
