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

    </>
  );
}
