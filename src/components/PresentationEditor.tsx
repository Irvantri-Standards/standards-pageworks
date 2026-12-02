import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ConfirmDialogConfig,
  DocumentStatus,
  PreflightIssue,
  PresentationDraft,
  SlideItem,
  SlideLayoutKind,
  ThemeMode,
} from '../types/pageworks';
import {
  downloadBlobFile,
  downloadJsonFile,
  sanitizeFilenamePart,
  triggerScopedPrint,
} from '../utils/exportFiles';
import { parseSlideComparisonTable } from '../utils/markdownInline';
import { countWordsInText, runPresentationPreflight } from '../utils/preflight';
import { formatTimestamp, savePresentationItem } from '../utils/storage';
import { getThemeTooltip } from '../utils/theme';
import { CustomSelect } from './CustomSelect';
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  CloseIcon,
  DuplicateIcon,
  IrvantriLogo,
  PlusIcon,
  ThemeIcon,
  TrashIcon,
  WarningIcon,
} from './Icons';
import { StatusBadge } from './StatusBadge';

interface PresentationEditorProps {
  initialDeck: PresentationDraft;
  onUpdateLibraryItems: (items: import('../types/pageworks').WorkspaceItem[]) => void;
  onBackHome: () => void;
  themeMode: ThemeMode;
  onCycleTheme: () => void;
  onRequestConfirm: (config: ConfirmDialogConfig) => void;
}

const SLIDE_LAYOUT_OPTIONS: { value: SlideLayoutKind; label: string; sublabel: string }[] = [
  { value: 'Title Cover', label: 'Title Cover', sublabel: 'Opening title & subtitle' },
  { value: 'Executive Summary', label: 'Executive Summary', sublabel: 'Key takeaway callouts' },
  { value: 'Two-Column Split', label: 'Two-Column Split', sublabel: 'Balanced dual blocks' },
  { value: 'Metric Grid', label: 'Metric Grid', sublabel: 'Value | Label KPI tiles' },
  { value: 'Comparison Table', label: 'Comparison Table', sublabel: 'Col A | Col B rows' },
  { value: 'Process Timeline', label: 'Process Timeline', sublabel: 'Sequential numbered steps' },
  { value: 'Closing Sign-off', label: 'Closing Sign-off', sublabel: 'Approval & next review' },
];

const DECK_STATUS_OPTIONS: { value: DocumentStatus; label: string }[] = [
  { value: 'Planned', label: 'Planned' },
  { value: 'Draft', label: 'Draft' },
  { value: 'In Review', label: 'In Review' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Sync Required', label: 'Sync Required' },
  { value: 'Deprecated', label: 'Deprecated' },
];

function SlideSheetBody({
  slide,
  deck,
}: {
  slide: SlideItem;
  deck: PresentationDraft;
}) {
  const lines = slide.body
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  if (slide.layout === 'Title Cover') {
    return (
      <div className="flex-1 flex flex-col justify-center gap-space-4">
        <span className="font-code text-code-md text-light-primary uppercase tracking-wider">
          {deck.code} · {deck.version}
        </span>
        <h2 className="font-headline text-[42px] leading-[48px] font-extrabold tracking-tight text-light-deep text-balance">
          {slide.title || 'Untitled Slide'}
        </h2>
        {lines.length > 0 && (
          <p className="text-[20px] leading-[30px] text-text-muted max-w-[740px]">
            {lines.join(' ')}
          </p>
        )}
        <div className="pt-space-4 flex items-center gap-space-6 text-body-md text-text-muted font-code">
          <span>Owner: {deck.owner || 'Unassigned'}</span>
          <span>Date: {deck.date}</span>
          <span>Status: {deck.status}</span>
        </div>
      </div>
    );
  }

  if (slide.layout === 'Metric Grid') {
    const metrics = lines.slice(0, 6).map((l) => {
      const parts = l.split('|').map((p) => p.trim());
      return {
        value: parts[0] || '—',
        label: parts.slice(1).join(' · ') || 'Metric',
      };
    });
    return (
      <div className="flex-1 flex flex-col gap-space-6">
        <h2 className="font-headline text-headline-lg text-light-deep">{slide.title}</h2>
        <div className="grid grid-cols-2 gap-space-4 flex-1 content-start">
          {metrics.map((m, idx) => (
            <div
              key={idx}
              className="p-space-5 bg-light-surface-muted border border-border-subtle rounded-md border-t-[3px] border-t-light-primary flex flex-col gap-space-1"
            >
              <span className="font-headline text-headline-kpi text-light-primary tabular-nums">
                {m.value}
              </span>
              <span className="text-body-lg text-light-on-surface">{m.label}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slide.layout === 'Two-Column Split') {
    const mid = Math.ceil(lines.length / 2);
    const left = lines.slice(0, mid);
    const right = lines.slice(mid);
    return (
      <div className="flex-1 flex flex-col gap-space-6">
        <h2 className="font-headline text-headline-lg text-light-deep">{slide.title}</h2>
        <div className="grid grid-cols-2 gap-space-6 flex-1">
          <div className="p-space-5 bg-light-surface-muted border border-border-subtle rounded-md flex flex-col gap-space-2">
            {left.map((l, i) => (
              <p key={i} className="text-body-lg text-light-on-surface">
                {l.replace(/^[-*]\s+/, '• ')}
              </p>
            ))}
          </div>
          <div className="p-space-5 bg-light-informative-bg border border-light-primary/20 rounded-md flex flex-col gap-space-2">
            {right.map((l, i) => (
              <p key={i} className="text-body-lg text-light-on-surface">
                {l.replace(/^[-*]\s+/, '• ')}
              </p>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (slide.layout === 'Comparison Table') {
    const parsed = parseSlideComparisonTable(lines);
    const isTwoCol = (parsed?.headers.length ?? 0) === 2;
    return (
      <div className="flex-1 flex flex-col gap-space-6">
        <h2 className="font-headline text-headline-lg text-light-deep">{slide.title}</h2>
        {parsed && (
          <div className="border border-border-subtle rounded-md overflow-hidden">
            <table className="w-full border-collapse text-body-lg">
              <thead>
                <tr className="bg-light-surface-muted text-light-deep font-semibold">
                  {parsed.headers.map((header, cIdx) => (
                    <th
                      key={cIdx}
                      scope="col"
                      className={`px-space-5 py-space-3 ${
                        isTwoCol && cIdx === 1 ? 'text-right' : 'text-left'
                      }`}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {parsed.rows.map((cells, rIdx) => (
                  <tr key={rIdx} className="border-t border-border-subtle text-light-on-surface">
                    {cells.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-space-5 py-space-3 align-top ${
                          isTwoCol && cIdx === 1
                            ? 'font-code text-code-md text-right tabular-nums'
                            : 'text-left'
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    );
  }

  if (slide.layout === 'Process Timeline') {
    return (
      <div className="flex-1 flex flex-col gap-space-6">
        <h2 className="font-headline text-headline-lg text-light-deep">{slide.title}</h2>
        <div className="flex flex-col gap-space-3">
          {lines.map((l, idx) => (
            <div
              key={idx}
              className="flex items-start gap-space-4 p-space-4 bg-light-surface-muted border border-border-subtle rounded-md"
            >
              <span className="w-8 h-8 rounded-sm bg-light-primary text-light-on-primary font-code text-code-md inline-flex items-center justify-center shrink-0 tabular-nums">
                {idx + 1}
              </span>
              <p className="text-body-lg text-light-on-surface pt-0.5">
                {l.replace(/^\d+[.)]\s*/, '')}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (slide.layout === 'Closing Sign-off') {
    return (
      <div className="flex-1 flex flex-col justify-between gap-space-6">
        <div className="flex flex-col gap-space-4">
          <h2 className="font-headline text-headline-lg text-light-deep">{slide.title}</h2>
          {lines.map((l, idx) => (
            <p key={idx} className="text-body-lg text-light-on-surface">
              {l}
            </p>
          ))}
        </div>
        <div className="p-space-5 bg-light-surface-muted border border-border-subtle rounded-md grid grid-cols-3 gap-space-4 text-body-md">
          <div>
            <span className="text-label-sm text-text-muted block uppercase">Code</span>
            <span className="font-code text-code-md text-light-deep">{deck.code}</span>
          </div>
          <div>
            <span className="text-label-sm text-text-muted block uppercase">Owner</span>
            <span>{deck.owner || '—'}</span>
          </div>
          <div>
            <span className="text-label-sm text-text-muted block uppercase">Status</span>
            <span>{deck.status}</span>
          </div>
        </div>
      </div>
    );
  }

  // Executive Summary (default)
  return (
    <div className="flex-1 flex flex-col gap-space-5">
      <h2 className="font-headline text-headline-lg text-light-deep">{slide.title}</h2>
      <div className="p-space-5 bg-light-informative-bg border border-light-primary/25 rounded-md flex flex-col gap-space-3">
        {lines.map((l, idx) => (
          <p key={idx} className="text-body-lg text-light-on-surface">
            {l.replace(/^[-*]\s+/, '• ')}
          </p>
        ))}
      </div>
    </div>
  );
}

export function PresentationEditor({
  initialDeck,
  onUpdateLibraryItems,
  onBackHome,
  themeMode,
  onCycleTheme,
  onRequestConfirm,
}: PresentationEditorProps) {
  const [deck, setDeck] = useState<PresentationDraft>(initialDeck);
  const [deckSettingsOpen, setDeckSettingsOpen] = useState(false);
  const [checksExpanded, setChecksExpanded] = useState(true);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportConfirmed, setExportConfirmed] = useState(false);
  const [finishNotice, setFinishNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [isFinishing, setIsFinishing] = useState(false);
  const [previewWidth, setPreviewWidth] = useState(420);

  const previewViewportRef = useRef<HTMLDivElement>(null);
  const exportDialogRef = useRef<HTMLDialogElement>(null);
  const finishDeckInputRef = useRef<HTMLInputElement>(null);

  const skipNextSyncRef = useRef(true);

  useEffect(() => {
    skipNextSyncRef.current = true;
    setDeck(initialDeck);
  }, [initialDeck.docId]);

  useEffect(() => {
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    const updatedLib = savePresentationItem(deck);
    onUpdateLibraryItems(updatedLib);
  }, [deck, onUpdateLibraryItems]);

  useEffect(() => {
    const el = previewViewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => setPreviewWidth(el.clientWidth || 420);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const dlg = exportDialogRef.current;
    if (!dlg) return;
    if (exportOpen && !dlg.open) {
      setExportConfirmed(false);
      setFinishNotice(null);
      dlg.showModal();
    } else if (!exportOpen && dlg.open) {
      dlg.close();
    }
  }, [exportOpen]);

  const updateDeck = (updater: (prev: PresentationDraft) => PresentationDraft) => {
    setDeck((prev) => ({
      ...updater(prev),
      updatedAt: new Date().toISOString(),
    }));
  };

  const renumberSlides = (slides: SlideItem[]): SlideItem[] =>
    slides.map((s, idx) => ({ ...s, num: idx + 1 }));

  const slideChecksMap = useMemo(() => runPresentationPreflight(deck), [deck]);

  const allIssues = useMemo(() => {
    const out: { slide: SlideItem; issue: PreflightIssue }[] = [];
    deck.slides.forEach((s) => {
      (slideChecksMap.get(s.id) || []).forEach((issue) => out.push({ slide: s, issue }));
    });
    return out;
  }, [deck.slides, slideChecksMap]);

  const activeIdx = Math.max(
    0,
    deck.slides.findIndex((s) => s.id === deck.activeSlideId)
  );
  const activeSlide = deck.slides[activeIdx] || deck.slides[0];
  const activeIssues = slideChecksMap.get(activeSlide.id) || [];

  const totalWords = useMemo(
    () =>
      deck.slides.reduce(
        (acc, s) => acc + countWordsInText(`${s.title} ${s.body}`),
        0
      ),
    [deck.slides]
  );

  const availPreviewW = Math.max(220, previewWidth - 32);
  const slideScale = availPreviewW / 960;
  const scaledSlideW = Math.round(960 * slideScale);
  const scaledSlideH = Math.round(540 * slideScale);

  const handleAddSlide = () => {
    const newId = `slide-${Date.now().toString(36)}`;
    updateDeck((prev) => {
      const nextSlides = renumberSlides([
        ...prev.slides,
        {
          id: newId,
          num: prev.slides.length + 1,
          title: 'New Normative Slide',
          layout: 'Executive Summary',
          body: '- Key point one\n- Key point two',
          speakerNotes: '',
          footerNote: `Irvantri Standards · ${prev.owner || 'Owner'}`,
        },
      ]);
      return { ...prev, activeSlideId: newId, slides: nextSlides };
    });
  };

  const handleDuplicateSlide = (slide: SlideItem) => {
    const copyId = `slide-${Date.now().toString(36)}`;
    updateDeck((prev) => {
      const idx = prev.slides.findIndex((s) => s.id === slide.id);
      const next = [...prev.slides];
      next.splice(idx + 1, 0, {
        ...slide,
        id: copyId,
        title: `${slide.title} (Copy)`,
      });
      return {
        ...prev,
        activeSlideId: copyId,
        slides: renumberSlides(next),
      };
    });
  };

  const handleDeleteSlide = (slide: SlideItem) => {
    if (deck.slides.length <= 1) return;
    onRequestConfirm({
      title: 'Delete slide',
      message: `Remove Slide ${slide.num} ("${slide.title || 'Untitled'}") from this deck?`,
      confirmLabel: 'Delete slide',
      onConfirm: () => {
        updateDeck((prev) => {
          const idx = prev.slides.findIndex((s) => s.id === slide.id);
          const next = prev.slides.filter((s) => s.id !== slide.id);
          const renumbered = renumberSlides(next);
          const nextActive =
            prev.activeSlideId === slide.id
              ? (renumbered[Math.min(idx, renumbered.length - 1)] || renumbered[0]).id
              : prev.activeSlideId;
          return { ...prev, activeSlideId: nextActive, slides: renumbered };
        });
      },
    });
  };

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
      downloadBlobFile(new Blob([new Uint8Array(finishedBytes)], { type: 'application/pdf' }), outName);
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
    <div className="pw-print-shell h-screen overflow-hidden flex flex-col bg-light-canvas text-light-on-canvas dark:bg-dark-canvas dark:text-dark-on-canvas font-body transition-colors duration-state-change ease-state-change">
      <div
        className="irvantri-accent-bar h-0.5 w-full bg-brand-accent shrink-0"
        aria-hidden="true"
      />

      {/* Top Bar */}
      <header className="chrome-bar h-12 shrink-0 bg-light-surface dark:bg-dark-surface-tint border-b border-border-subtle dark:border-dark-informative-bg px-space-4 sm:px-space-5 flex items-center justify-between gap-space-4">
        <div className="flex items-center gap-space-2 min-w-0 overflow-hidden">
          <button
            type="button"
            onClick={onBackHome}
            aria-label="Back to Standards Pageworks workspace"
            title="Back to Standards Pageworks workspace"
            className="inline-flex items-center justify-center min-h-space-11 min-w-space-11 rounded-sm text-light-on-surface-muted dark:text-dark-on-surface-tint hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change shrink-0"
          >
            <ArrowLeftIcon className="w-4 h-4" />
          </button>

          <IrvantriLogo className="w-6 h-6" />

          <div className="hidden sm:flex items-center gap-space-2 shrink-0">
            <span className="font-headline text-label-lg text-light-deep dark:text-dark-deep whitespace-nowrap">
              Standards Pageworks
            </span>
            <span className="text-border-default" aria-hidden="true">
              /
            </span>
          </div>

          <button
            type="button"
            onClick={() => setDeckSettingsOpen((p) => !p)}
            title="Edit deck metadata"
            className="inline-flex items-center gap-space-2 min-h-space-11 px-space-2 rounded-sm hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] min-w-0 transition-colors duration-state-change"
          >
            <span className="font-headline text-label-lg text-light-deep dark:text-dark-deep truncate">
              {deck.title}
            </span>
          </button>

          <StatusBadge id="topbar-status-badge" status={deck.status} />
        </div>

        <div className="flex items-center gap-space-2 shrink-0">
          <button
            type="button"
            onClick={() => setDeckSettingsOpen((p) => !p)}
            className="min-h-space-11 px-space-3 rounded-sm text-label-lg text-light-on-surface-muted dark:text-dark-on-surface-tint hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 whitespace-nowrap"
          >
            Deck Settings
          </button>

          <button
            type="button"
            onClick={onCycleTheme}
            aria-label="Switch interface theme"
            title={getThemeTooltip(themeMode)}
            className="inline-flex items-center justify-center min-h-space-11 min-w-space-11 rounded-sm text-light-on-surface-muted dark:text-dark-on-surface-tint hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change"
          >
            <ThemeIcon mode={themeMode} />
          </button>

          <button
            type="button"
            data-primary-action="true"
            onClick={() => setExportOpen(true)}
            className="inline-flex items-center justify-center gap-space-2 min-h-space-11 min-w-space-11 px-space-4 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary rounded-sm shadow-[0_1px_2px_rgba(15,23,42,0.08)] hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover active:scale-[0.98] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change ease-state-change whitespace-nowrap"
          >
            <span className="text-label-lg">Export Deck</span>
            {allIssues.length > 0 && (
              <span className="inline-flex items-center justify-center px-space-2 py-0.5 rounded-sm bg-light-on-primary/20 dark:bg-dark-on-primary/15 text-label-sm tabular-nums">
                {allIssues.length}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main 3-Pane Deck Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Left Slide Outline Rail */}
        <aside
          aria-label="Slide outline"
          className="chrome-rail w-56 shrink-0 bg-light-surface dark:bg-dark-surface border-r border-border-subtle dark:border-dark-surface-muted flex flex-col min-h-0"
        >
          <div className="shrink-0 px-space-3 py-2 border-b border-border-subtle dark:border-dark-surface-muted flex items-center justify-between">
            <span className="text-label-lg text-light-deep dark:text-dark-deep">Slides</span>
            <span className="font-code text-code-md text-text-muted dark:text-dark-on-surface-muted tabular-nums">
              16:9 · E04
            </span>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto p-space-3 flex flex-col gap-0.5">
            {deck.slides.map((slide) => {
              const isActive = slide.id === activeSlide.id;
              const issues = slideChecksMap.get(slide.id) || [];
              return (
                <div key={slide.id} className="flex items-center gap-0.5">
                  <button
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() =>
                      updateDeck((prev) => ({ ...prev, activeSlideId: slide.id }))
                    }
                    className={`flex-1 min-w-0 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm flex items-center justify-between gap-space-2 text-left transition-colors duration-state-change ${
                      isActive
                        ? 'text-light-primary dark:text-dark-primary font-semibold bg-light-surface-tint/60 dark:bg-dark-surface-tint/60'
                        : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                    }`}
                  >
                    <span className="text-body-md truncate">
                      {slide.num}. {slide.title || 'Untitled'}
                    </span>
                    {issues.length > 0 ? (
                      <span className="px-1.5 py-0.5 rounded-sm bg-light-warning-bg dark:bg-dark-warning-bg text-light-on-warning-bg dark:text-dark-on-warning-bg text-label-sm tabular-nums shrink-0">
                        {issues.length}
                      </span>
                    ) : (
                      <CheckIcon className="w-3.5 h-3.5 text-status-success dark:text-dark-on-success-bg" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label="Duplicate slide"
                    title="Duplicate slide"
                    onClick={() => handleDuplicateSlide(slide)}
                    className="min-h-space-11 md:min-h-[28px] min-w-7 inline-flex items-center justify-center rounded-sm text-text-muted hover:text-light-primary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted"
                  >
                    <DuplicateIcon className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={deck.slides.length <= 1}
                    aria-label="Delete slide"
                    title="Delete slide"
                    onClick={() => handleDeleteSlide(slide)}
                    className="min-h-space-11 md:min-h-[28px] min-w-7 inline-flex items-center justify-center rounded-sm text-text-muted hover:text-status-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <TrashIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>

          <div className="shrink-0 p-space-3 border-t border-border-subtle dark:border-dark-surface-muted">
            <button
              id="btn-add-section"
              type="button"
              onClick={handleAddSlide}
              className="w-full inline-flex items-center justify-center gap-space-2 min-h-space-11 px-space-3 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted rounded-sm hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint transition-colors duration-state-change"
            >
              <PlusIcon className="w-4 h-4" />
              <span className="text-label-lg">Add slide</span>
            </button>
            <div
              title={`Saved in this browser · Modified: ${formatTimestamp(deck.updatedAt)}`}
              className="mt-space-2 px-space-1 flex items-center justify-between gap-space-2 text-label-sm text-text-muted dark:text-dark-on-surface-muted"
            >
              <span className="inline-flex items-center gap-1.5 shrink-0">
                <span className="w-1.5 h-1.5 rounded-none bg-status-success" aria-hidden="true" />
                <span>Saved</span>
              </span>
              <span className="font-code tabular-nums truncate">
                {formatTimestamp(deck.updatedAt)}
              </span>
            </div>
          </div>
        </aside>

        {/* Center Slide Authoring Surface */}
        <main
          id="writing-surface"
          className="flex-1 min-w-0 min-h-0 overflow-y-auto px-space-6 md:px-space-8 py-space-6 flex flex-col gap-space-5 bg-light-canvas dark:bg-dark-canvas"
        >
          {deckSettingsOpen && (
            <section
              aria-label="Presentation deck metadata"
              className="irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md p-space-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-4"
            >
              <div className="sm:col-span-2 flex flex-col gap-space-1">
                <label className="text-label-sm text-text-muted">Deck title</label>
                <input
                  type="text"
                  value={deck.title}
                  onChange={(e) =>
                    updateDeck((prev) => ({ ...prev, title: e.target.value }))
                  }
                  className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md"
                />
              </div>
              <div className="flex flex-col gap-space-1">
                <label className="text-label-sm text-text-muted">Code</label>
                <input
                  type="text"
                  value={deck.code}
                  onChange={(e) =>
                    updateDeck((prev) => ({ ...prev, code: e.target.value }))
                  }
                  className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm font-code text-code-md"
                />
              </div>
              <div className="flex flex-col gap-space-1">
                <span className="text-label-sm text-text-muted">Status</span>
                <CustomSelect
                  ariaLabel="Deck status"
                  value={deck.status}
                  options={DECK_STATUS_OPTIONS}
                  onChange={(val) =>
                    updateDeck((prev) => ({ ...prev, status: val as DocumentStatus }))
                  }
                  triggerClassName="bg-light-canvas dark:bg-dark-canvas"
                />
              </div>
              <div className="flex flex-col gap-space-1">
                <label className="text-label-sm text-text-muted">Owner</label>
                <input
                  type="text"
                  value={deck.owner}
                  onChange={(e) =>
                    updateDeck((prev) => ({ ...prev, owner: e.target.value }))
                  }
                  className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md"
                />
              </div>
              <div className="flex flex-col gap-space-1">
                <label className="text-label-sm text-text-muted">Version</label>
                <input
                  type="text"
                  value={deck.version}
                  onChange={(e) =>
                    updateDeck((prev) => ({ ...prev, version: e.target.value }))
                  }
                  className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm font-code text-code-md"
                />
              </div>
              <div className="flex flex-col gap-space-1">
                <label className="text-label-sm text-text-muted">Date</label>
                <input
                  type="text"
                  value={deck.date}
                  onChange={(e) =>
                    updateDeck((prev) => ({ ...prev, date: e.target.value }))
                  }
                  className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm font-code text-code-md"
                />
              </div>
            </section>
          )}

          <div className="flex flex-col gap-space-1">
            <div className="flex items-center justify-between gap-space-2">
              <span className="text-label-sm text-light-primary dark:text-dark-primary">
                Slide {activeSlide.num} of {deck.slides.length}
              </span>
              <span className="font-code text-code-md text-text-muted dark:text-dark-on-surface-muted tabular-nums whitespace-nowrap">
                {totalWords} words
              </span>
            </div>
            <input
              type="text"
              aria-label="Slide headline"
              value={activeSlide.title}
              onChange={(e) => {
                const title = e.target.value;
                updateDeck((prev) => ({
                  ...prev,
                  slides: prev.slides.map((s) =>
                    s.id === activeSlide.id ? { ...s, title } : s
                  ),
                }));
              }}
              className="w-full bg-transparent border-0 border-b border-transparent focus:border-border-default dark:focus:border-dark-primary focus:outline-none focus:ring-0 px-0 pt-0 pb-space-1 font-headline text-headline-lg text-light-deep dark:text-dark-deep"
            />
          </div>

          <div className="irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md p-space-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col gap-space-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-space-4">
              <div className="flex flex-col gap-space-1">
                <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  Normative layout (E04 §5.2)
                </span>
                <CustomSelect
                  ariaLabel="Normative slide layout"
                  value={activeSlide.layout}
                  options={SLIDE_LAYOUT_OPTIONS}
                  onChange={(val) =>
                    updateDeck((prev) => ({
                      ...prev,
                      slides: prev.slides.map((s) =>
                        s.id === activeSlide.id
                          ? { ...s, layout: val as SlideLayoutKind }
                          : s
                      ),
                    }))
                  }
                  triggerClassName="bg-light-canvas dark:bg-dark-canvas"
                />
              </div>

              <div className="flex flex-col gap-space-1">
                <label className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  Footer attribution
                </label>
                <input
                  type="text"
                  value={activeSlide.footerNote || ''}
                  placeholder="Irvantri Standards · Owner"
                  onChange={(e) => {
                    const footerNote = e.target.value;
                    updateDeck((prev) => ({
                      ...prev,
                      slides: prev.slides.map((s) =>
                        s.id === activeSlide.id ? { ...s, footerNote } : s
                      ),
                    }));
                  }}
                  className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md"
                />
              </div>
            </div>

            <div className="flex flex-col gap-space-1">
              <label className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Slide content (up to 12 lines for 16:9 compliance)
              </label>
              <textarea
                rows={8}
                value={activeSlide.body}
                onChange={(e) => {
                  const body = e.target.value;
                  updateDeck((prev) => ({
                    ...prev,
                    slides: prev.slides.map((s) =>
                      s.id === activeSlide.id ? { ...s, body } : s
                    ),
                  }));
                }}
                placeholder="Write concise slide bullets, or Value | Label pairs for Metric Grid and Comparison Table."
                className="w-full p-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md leading-relaxed font-body resize-y"
              />
            </div>

            <div className="flex flex-col gap-space-1">
              <label className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Speaker notes
              </label>
              <textarea
                rows={3}
                value={activeSlide.speakerNotes}
                onChange={(e) => {
                  const speakerNotes = e.target.value;
                  updateDeck((prev) => ({
                    ...prev,
                    slides: prev.slides.map((s) =>
                      s.id === activeSlide.id ? { ...s, speakerNotes } : s
                    ),
                  }));
                }}
                placeholder="Presenter notes (excluded from 16:9 slide output)…"
                className="w-full p-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md resize-y"
              />
            </div>
          </div>

          {activeIssues.length > 0 && (
            <section
              aria-label="Checks in this slide"
              className="shrink-0 bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md overflow-hidden"
            >
              <button
                type="button"
                aria-expanded={checksExpanded}
                onClick={() => setChecksExpanded((p) => !p)}
                className="w-full min-h-space-11 px-space-4 py-space-3 flex items-center justify-between gap-space-3 hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted"
              >
                <span className="inline-flex items-center gap-space-2">
                  <span className="w-2 h-2 rounded-full bg-status-warning shrink-0" />
                  <span className="text-label-lg">
                    {activeIssues.length} check{activeIssues.length === 1 ? '' : 's'} on
                    this slide
                  </span>
                </span>
                {checksExpanded ? (
                  <ChevronDownIcon className="w-5 h-5 text-text-muted" />
                ) : (
                  <ChevronRightIcon className="w-5 h-5 text-text-muted" />
                )}
              </button>
              {checksExpanded && (
                <div className="border-t border-border-subtle dark:border-dark-surface-muted divide-y divide-border-subtle dark:divide-dark-surface-muted">
                  {activeIssues.map((it, i) => (
                    <div
                      key={i}
                      className="px-space-4 py-space-3 bg-light-warning-bg/50 dark:bg-dark-warning-bg/40 flex items-center gap-space-2"
                    >
                      {it.standard && (
                        <span className="font-code text-code-md text-light-on-warning-bg dark:text-dark-on-warning-bg shrink-0">
                          {it.standard}
                        </span>
                      )}
                      <span className="text-body-md">{it.msg}</span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </main>

        {/* Right Live 16:9 Slide Preview Rail */}
        <aside
          aria-label="Live 16:9 slide preview"
          className="chrome-rail w-80 xl:w-[440px] shrink-0 bg-light-surface-muted dark:bg-dark-surface border-l border-border-subtle dark:border-dark-surface-muted flex flex-col min-h-0"
        >
          <div className="shrink-0 px-space-4 py-space-3 bg-light-surface dark:bg-dark-surface border-b border-border-subtle dark:border-dark-surface-muted flex items-center justify-between">
            <span className="text-label-lg text-light-deep dark:text-dark-deep">
              Slide preview
            </span>
            <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
              16:9 · Always light
            </span>
          </div>

          <div
            ref={previewViewportRef}
            className="flex-1 min-h-0 overflow-y-auto p-space-4 flex flex-col items-center gap-space-4"
          >
            {deck.slides.map((slide) => {
              const isSelected = slide.id === activeSlide.id;
              return (
                <div
                  key={slide.id}
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    updateDeck((prev) => ({ ...prev, activeSlideId: slide.id }))
                  }
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      updateDeck((prev) => ({ ...prev, activeSlideId: slide.id }));
                    }
                  }}
                  style={{ width: `${scaledSlideW}px`, height: `${scaledSlideH}px` }}
                  className={`relative shrink-0 overflow-hidden shadow-[0_8px_24px_rgba(15,23,42,0.10)] rounded-sm cursor-pointer ${
                    isSelected ? 'ring-2 ring-light-primary dark:ring-dark-primary' : ''
                  }`}
                >
                  <article
                    style={{ transform: `scale(${slideScale})` }}
                    className="slide-sheet bg-light-surface text-light-on-surface border border-border-default p-space-12 flex flex-col gap-space-6"
                  >
                    <div className="flex items-center justify-between pb-space-3 border-b border-border-subtle">
                      <div className="flex items-center gap-space-2">
                        <span className="w-2.5 h-2.5 rounded-none bg-brand-accent" />
                        <span className="text-label-lg text-light-deep">
                          Irvantri Standards
                        </span>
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
                </div>
              );
            })}
          </div>
        </aside>
      </div>

      {/* Deck Export Dialog */}
      <dialog
        ref={exportDialogRef}
        id="deck-export-dialog"
        aria-labelledby="deck-export-title"
        onClick={(e) => {
          if (e.target === exportDialogRef.current) setExportOpen(false);
        }}
        onCancel={(e) => {
          e.preventDefault();
          setExportOpen(false);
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
            onClick={() => setExportOpen(false)}
            aria-label="Close export dialog"
            className="min-h-space-11 min-w-space-11 inline-flex items-center justify-center rounded-sm hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted"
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
                className="min-h-space-11 px-space-3 rounded-sm bg-light-surface dark:bg-dark-surface border border-status-success/30 text-label-lg text-light-on-success-bg dark:text-dark-on-success-bg whitespace-nowrap shrink-0"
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
              className={
                allIssues.length > 0
                  ? 'min-h-space-11 px-space-4 bg-light-surface-muted dark:bg-dark-surface-muted text-text-muted rounded-sm text-label-lg cursor-not-allowed whitespace-nowrap shrink-0'
                  : 'min-h-space-11 px-space-4 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary rounded-sm text-label-lg hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover whitespace-nowrap shrink-0'
              }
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
              className="min-h-space-11 px-space-4 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted rounded-sm text-label-lg hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint whitespace-nowrap shrink-0"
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
                className="min-h-space-11 px-space-4 rounded-sm border border-border-default dark:border-dark-surface-muted text-label-lg hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted whitespace-nowrap"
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
    </div>
  );
}
