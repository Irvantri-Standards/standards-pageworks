import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
  addSlideOverflowIssues,
  countWordsInText,
  runPresentationPreflight,
} from '../utils/preflight';
import { formatTimestamp, savePresentationItem } from '../utils/storage';
import {
  computePreviewStageLayout,
  PREVIEW_ZOOM_DEFAULT,
} from '../utils/previewZoom';
import { shouldShowTopBarExport } from '../utils/responsiveControl';
import { formatSlideLayoutLabel, getUntitledFolioTitle } from '../utils/nomenclature';
import { getThemeTooltip } from '../utils/theme';
import { useCompactViewport } from '../hooks/useCompactViewport';
import { CustomSelect } from './CustomSelect';
import {
  ArrowLeftIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  IrvantriLogo,
  SearchIcon,
  ThemeIcon,
  WarningIcon,
} from './Icons';
import {
  PresentationExportPanel,
  PresentationPrintRoot,
} from './PresentationExportPanel';
import { PresentationOutlineRail, SlideMenuAction } from './PresentationOutlineRail';
import { PreviewZoomBar } from './PreviewZoomBar';
import { RailTabHeader, RailTabSpec } from './RailTabHeader';
import { SlideSheetFrame } from './SlideSheetFrame';
import { StatusBadge } from './StatusBadge';

interface PresentationEditorProps {
  initialDeck: PresentationDraft;
  onUpdateLibraryItems: (items: import('../types/pageworks').WorkspaceItem[]) => void;
  onBackHome: () => void;
  themeMode: ThemeMode;
  onCycleTheme: () => void;
  onRequestConfirm: (config: ConfirmDialogConfig) => void;
}

const SHORTCUT_LABEL =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
    ? '⌘K'
    : 'Ctrl K';

const SLIDE_LAYOUT_OPTIONS: { value: SlideLayoutKind; label: string; sublabel: string }[] = [
  {
    value: 'Title Cover',
    label: formatSlideLayoutLabel('Title Cover'),
    sublabel: 'Opening · Title and subtitle',
  },
  {
    value: 'Executive Summary',
    label: formatSlideLayoutLabel('Executive Summary'),
    sublabel: 'Boards · Key takeaway callouts',
  },
  {
    value: 'Two-Column Split',
    label: formatSlideLayoutLabel('Two-Column Split'),
    sublabel: 'Boards · Balanced dual blocks',
  },
  {
    value: 'Metric Grid',
    label: formatSlideLayoutLabel('Metric Grid'),
    sublabel: 'Boards · Value | Label KPI tiles',
  },
  {
    value: 'Comparison Table',
    label: formatSlideLayoutLabel('Comparison Table'),
    sublabel: 'Boards · Column A | Column B rows',
  },
  {
    value: 'Process Timeline',
    label: formatSlideLayoutLabel('Process Timeline'),
    sublabel: 'Boards · Sequential numbered steps',
  },
  {
    value: 'Closing Sign-off',
    label: formatSlideLayoutLabel('Closing Sign-off'),
    sublabel: 'Closing · Approval and next review',
  },
];

const DECK_STATUS_OPTIONS: { value: DocumentStatus; label: string }[] = [
  { value: 'Planned', label: 'Planned' },
  { value: 'Draft', label: 'Draft' },
  { value: 'In Review', label: 'In Review' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Sync Required', label: 'Sync Required' },
  { value: 'Deprecated', label: 'Deprecated' },
];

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
  const [rightRailTab, setRightRailTab] = useState<'preview' | 'export'>('preview');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [paletteQuery, setPaletteQuery] = useState('');
  const [leftWidth, setLeftWidth] = useState(248);
  const [leftAutoHide, setLeftAutoHide] = useState(false);
  const [rightWidth, setRightWidth] = useState(400);
  const [rightAutoHide, setRightAutoHide] = useState(false);
  const [rightHoverOpen, setRightHoverOpen] = useState(false);
  const isCompact = useCompactViewport();
  const [compactDrawer, setCompactDrawer] = useState<'none' | 'outline' | 'preview'>('none');
  const [previewWidth, setPreviewWidth] = useState(400);
  const [previewZoom, setPreviewZoom] = useState<number>(PREVIEW_ZOOM_DEFAULT);

  const previewViewportRef = useRef<HTMLDivElement>(null);
  const slideMeasurerRef = useRef<HTMLDivElement>(null);
  const [overflowSlideIds, setOverflowSlideIds] = useState<string[]>([]);

  const skipNextSyncRef = useRef(true);

  useEffect(() => {
    skipNextSyncRef.current = true;
    setDeck(initialDeck);
  }, [initialDeck.docId]);

  useEffect(() => {
    if (!isCompact) setCompactDrawer('none');
  }, [isCompact]);

  useEffect(() => {
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    const updatedLib = savePresentationItem(deck, { touchUpdatedAt: false });
    onUpdateLibraryItems(updatedLib);
  }, [deck, onUpdateLibraryItems]);

  useEffect(() => {
    if (rightRailTab !== 'preview') return;
    const el = previewViewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => setPreviewWidth(el.clientWidth || 420);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rightWidth, rightAutoHide, isCompact, compactDrawer, rightRailTab]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteQuery('');
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        if (paletteOpen) setPaletteOpen(false);
        else if (compactDrawer !== 'none') setCompactDrawer('none');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [paletteOpen, compactDrawer]);

  // Measure every slide at true 960 × 540 px so wrapped text that overflows the
  // 16:9 frame raises a blocking E04 §5.2.3 preflight check (defect audit H4).
  useLayoutEffect(() => {
    let cancelled = false;
    const measureSlides = () => {
      const root = slideMeasurerRef.current;
      if (!root || cancelled) return;
      const overflowing: string[] = [];
      root.querySelectorAll<HTMLElement>('[data-slide-measure-id]').forEach((sheet) => {
        const id = sheet.getAttribute('data-slide-measure-id');
        if (!id) return;
        const body = sheet.querySelector<HTMLElement>('[data-slide-body]');
        const bodyOverflows = body ? body.scrollHeight > body.clientHeight + 2 : false;
        const sheetOverflows = sheet.scrollHeight > sheet.clientHeight + 2;
        if (bodyOverflows || sheetOverflows) {
          overflowing.push(id);
        }
      });
      setOverflowSlideIds((prev) =>
        prev.length === overflowing.length && prev.every((id, idx) => id === overflowing[idx])
          ? prev
          : overflowing
      );
    };
    measureSlides();
    document.fonts?.ready?.then(measureSlides);
    return () => {
      cancelled = true;
    };
  }, [deck]);

  const updateDeck = (updater: (prev: PresentationDraft) => PresentationDraft) => {
    setDeck((prev) => ({
      ...updater(prev),
      updatedAt: new Date().toISOString(),
    }));
  };

  const renumberSlides = (slides: SlideItem[]): SlideItem[] =>
    slides.map((s, idx) => ({ ...s, num: idx + 1 }));

  const baseSlideChecksMap = useMemo(() => runPresentationPreflight(deck), [deck]);
  const slideChecksMap = useMemo(
    () => addSlideOverflowIssues(baseSlideChecksMap, deck.slides, new Set(overflowSlideIds)),
    [baseSlideChecksMap, deck.slides, overflowSlideIds]
  );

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

  const slidePreviewLayout = useMemo(
    () =>
      computePreviewStageLayout({
        viewportWidth: previewWidth,
        baseWidth: 960,
        baseHeight: 540,
        zoom: previewZoom,
        minAvailableWidth: 180,
      }),
    [previewWidth, previewZoom]
  );
  const {
    isSpread: isSlideSpread,
    scale: slideScale,
    scaledW: scaledSlideW,
    scaledH: scaledSlideH,
  } = slidePreviewLayout;

  useEffect(() => {
    if (rightRailTab !== 'preview') return;
    const container = previewViewportRef.current;
    if (!container) return;
    const stages = container.querySelectorAll<HTMLElement>('[data-preview-slide]');
    for (const el of stages) {
      if (el.dataset.previewSlide === deck.activeSlideId) {
        el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
        break;
      }
    }
  }, [deck.activeSlideId, rightRailTab, isSlideSpread]);

  const handleAddSlide = () => {
    const newId = `slide-${Date.now().toString(36)}`;
    updateDeck((prev) => {
      const nextSlides = renumberSlides([
        ...prev.slides,
        {
          id: newId,
          num: prev.slides.length + 1,
          title: 'New normative slide',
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
      message: `Delete Slide ${slide.num} permanently?`,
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

  const handleReorderSlide = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    updateDeck((prev) => {
      const fromIdx = prev.slides.findIndex((s) => s.id === fromId);
      const toIdx = prev.slides.findIndex((s) => s.id === toId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const next = [...prev.slides];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return { ...prev, slides: renumberSlides(next) };
    });
  };

  const handleSlideAction = (action: SlideMenuAction, id: string) => {
    const target = deck.slides.find((s) => s.id === id);
    if (!target) return;
    if (action === 'duplicate') {
      handleDuplicateSlide(target);
      return;
    }
    if (action === 'delete') {
      handleDeleteSlide(target);
      return;
    }
    updateDeck((prev) => {
      const idx = prev.slides.findIndex((s) => s.id === id);
      if (idx === -1) return prev;
      const next = [...prev.slides];
      const [moved] = next.splice(idx, 1);
      if (action === 'move-top') next.unshift(moved);
      else if (action === 'move-up') next.splice(Math.max(0, idx - 1), 0, moved);
      else if (action === 'move-down') next.splice(Math.min(next.length, idx + 1), 0, moved);
      return { ...prev, slides: renumberSlides(next) };
    });
  };

  const startResizerDrag = (side: 'left' | 'right', e: React.MouseEvent) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = side === 'left' ? leftWidth : rightWidth;
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';
    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      if (side === 'left') {
        setLeftWidth(Math.max(200, Math.min(360, startW + dx)));
      } else {
        setRightWidth(Math.max(280, Math.min(620, startW - dx)));
      }
    };
    const onUp = () => {
      document.body.style.userSelect = '';
      document.body.style.cursor = '';
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div className="pw-print-shell h-screen overflow-hidden flex flex-col bg-light-canvas text-light-on-canvas dark:bg-dark-canvas dark:text-dark-on-canvas font-body transition-colors duration-state-change ease-state-change">
      <div
        className="irvantri-accent-bar h-0.5 w-full bg-brand-accent shrink-0"
        aria-hidden="true"
      />

      {/* Top Bar */}
      <header className="chrome-bar h-12 shrink-0 bg-light-surface dark:bg-dark-surface-tint border-b border-border-subtle dark:border-dark-informative-bg px-space-2 sm:px-space-5 flex items-center justify-between gap-space-1 sm:gap-space-4">
        <div className="flex-1 flex items-center gap-space-1 sm:gap-space-2 min-w-0 overflow-hidden">
          <button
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
              type="button"
              onClick={() => setDeckSettingsOpen((p) => !p)}
              title={`Deck settings (${deck.code || 'no identifier yet'})`}
              className="inline-flex items-center gap-space-2 min-h-space-11 px-space-1.5 sm:px-space-2 rounded-sm hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-w-0 max-w-full transition-colors duration-state-change"
            >
              <span className="font-headline text-label-lg text-light-deep dark:text-dark-deep truncate">
                {deck.title || getUntitledFolioTitle('16:9 Presentation')}
              </span>
            </button>
          </h1>

          <span className="shrink-0">
            <StatusBadge id="topbar-status-badge" status={deck.status} />
          </span>
        </div>

        <div className="flex items-center gap-space-1 sm:gap-space-2 shrink-0">
          <button
            type="button"
            onClick={() => setDeckSettingsOpen((p) => !p)}
            className="hidden md:inline-flex items-center focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 px-space-3 rounded-sm text-label-lg text-light-on-surface-muted dark:text-dark-deep hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 whitespace-nowrap"
          >
            Deck settings
          </button>

          <button
            id="btn-open-deck-palette"
            type="button"
            onClick={() => {
              setPaletteQuery('');
              setPaletteOpen(true);
            }}
            aria-label={`Command Palette (${SHORTCUT_LABEL})`}
            aria-keyshortcuts="Control+K Meta+K"
            title={`Command Palette (${SHORTCUT_LABEL})`}
            className="inline-flex items-center justify-center min-h-space-11 min-w-space-11 rounded-sm text-light-on-surface-muted dark:text-dark-deep hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change shrink-0"
          >
            <SearchIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onCycleTheme}
            aria-label="Switch interface theme"
            title={getThemeTooltip(themeMode)}
            className="inline-flex items-center justify-center min-h-space-11 min-w-space-11 rounded-sm text-light-on-surface-muted dark:text-dark-deep hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change"
          >
            <ThemeIcon mode={themeMode} />
          </button>

          {shouldShowTopBarExport({ compact: isCompact, rightAutoHide }) && (
            <button
              id="btn-open-deck-export"
              type="button"
              data-primary-action="true"
              onClick={() => {
                if (isCompact && compactDrawer === 'preview' && rightRailTab === 'export') {
                  setCompactDrawer('none');
                  return;
                }
                setRightRailTab('export');
                if (isCompact) {
                  setCompactDrawer('preview');
                } else if (rightAutoHide) {
                  setRightAutoHide(false);
                }
              }}
              className="inline-flex items-center justify-center gap-space-1 sm:gap-space-2 min-h-space-11 min-w-space-11 px-space-3 sm:px-space-4 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary rounded-sm shadow-action hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover active:scale-[0.98] focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change ease-state-change whitespace-nowrap"
            >
              <span className="text-label-lg">Export</span>
              {allIssues.length > 0 && (
                <span className="inline-flex items-center justify-center px-space-2 py-0.5 rounded-sm bg-light-on-primary/20 dark:bg-dark-on-primary/85 dark:text-dark-primary font-semibold text-label-sm tabular-nums">
                  {allIssues.length}
                </span>
              )}
            </button>
          )}
        </div>
      </header>

      {/* Main 3-Pane Deck Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {isCompact && compactDrawer !== 'none' && (
          <div
            aria-hidden="true"
            onClick={() => setCompactDrawer('none')}
            className="absolute inset-0 z-20 bg-light-deep/25 dark:bg-black/50"
          />
        )}

        <PresentationOutlineRail
          slides={deck.slides}
          activeSlideId={activeSlide.id}
          slideChecksMap={slideChecksMap}
          onSelectSlide={(id) => {
            setDeck((prev) => (prev.activeSlideId === id ? prev : { ...prev, activeSlideId: id }));
            if (isCompact) setCompactDrawer('none');
          }}
          onReorderSlide={handleReorderSlide}
          onSlideAction={handleSlideAction}
          onAddSlide={handleAddSlide}
          widthPx={leftWidth}
          autoHide={leftAutoHide}
          onToggleAutoHide={() => setLeftAutoHide((p) => !p)}
          compact={isCompact}
          overlayOpen={compactDrawer === 'outline'}
          onToggleOverlay={() =>
            setCompactDrawer((cur) => (cur === 'outline' ? 'none' : 'outline'))
          }
          resizer={
            <div
              id="deck-left-resizer"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize slides panel"
              aria-valuemin={200}
              aria-valuemax={360}
              aria-valuenow={leftWidth}
              tabIndex={0}
              onMouseDown={(e) => startResizerDrag('left', e)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setLeftWidth((w) => Math.max(200, w - 16));
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  setLeftWidth((w) => Math.min(360, w + 16));
                }
              }}
              className="absolute inset-y-0 -right-1.5 z-10 w-1.5 cursor-col-resize bg-transparent hover:bg-light-primary/25 dark:hover:bg-dark-primary/25 active:bg-light-primary dark:active:bg-dark-primary focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary flex items-center justify-center group transition-colors duration-state-change"
            >
              <span
                className="w-0.5 h-8 rounded-full bg-border-default dark:bg-dark-surface-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-state-change"
                aria-hidden="true"
              />
            </div>
          }
          updatedAtLabel={formatTimestamp(deck.updatedAt)}
        />

        {/* Center Slide Authoring Surface */}
        <main
          id="writing-surface"
          className="flex-1 min-w-0 min-h-0 overflow-y-auto px-space-3 sm:px-space-6 md:px-space-8 py-space-4 sm:py-space-6 flex flex-col gap-space-5 bg-light-canvas dark:bg-dark-canvas"
        >
          {deckSettingsOpen && (
            <section
              aria-label="Deck settings"
              className="irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md p-space-5 shadow-card grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-4"
            >
              <div className="sm:col-span-2 flex flex-col gap-space-1">
                <label className="text-label-sm text-text-muted">Title</label>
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
                <label className="text-label-sm text-text-muted">Identifier</label>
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
              <div className="sm:col-span-2 flex flex-col gap-space-1">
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
                <label className="text-label-sm text-text-muted">Issue date</label>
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

          <div className="px-space-5 flex flex-col gap-space-1">
            <div className="flex items-center justify-between gap-space-2">
              <span className="text-label-sm text-light-primary dark:text-dark-primary">
                Slide {activeSlide.num} of {deck.slides.length}
              </span>
              <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted tabular-nums whitespace-nowrap">
                {totalWords} words
              </span>
            </div>
            <input
              type="text"
              aria-label="Headline"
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

          <div className="irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md p-space-5 shadow-card flex flex-col gap-space-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-space-4">
              <div className="flex flex-col gap-space-1">
                <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  Layout
                </span>
                <CustomSelect
                  ariaLabel="Layout"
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
                Body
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
                placeholder="Write up to 12 concise lines for 16:9 compliance, or Value | Label pairs for Metric Grid and Comparison Table."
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
                placeholder="Optional speaker notes…"
                className="w-full p-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md resize-y"
              />
            </div>
          </div>

          {activeIssues.length > 0 && (
            <section
              aria-label="Checks on this slide"
              className="shrink-0 bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md overflow-hidden"
            >
              <button
                type="button"
                aria-expanded={checksExpanded}
                onClick={() => setChecksExpanded((p) => !p)}
                className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-4 py-space-3 flex items-center justify-between gap-space-3 hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted"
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

        {/* Right Preview & Export Panel */}
        <aside
          id="slide-preview-rail"
          aria-label="Preview and export panel"
          onMouseLeave={() => {
            if (!isCompact && rightAutoHide) setRightHoverOpen(false);
          }}
          style={{ width: `${rightWidth}px` }}
          className={`chrome-rail shrink-0 max-w-[88vw] bg-light-surface dark:bg-dark-surface border-l border-border-subtle dark:border-dark-surface-muted flex flex-col min-h-0 transition-transform duration-surface-enter ease-surface-enter ${
            isCompact || rightAutoHide
              ? `absolute inset-y-0 right-0 z-30 shadow-[-12px_0_32px_rgba(15,23,42,0.14)] ${
                  (isCompact ? compactDrawer === 'preview' : !rightAutoHide || rightHoverOpen)
                    ? 'translate-x-0'
                    : 'translate-x-full'
                }`
              : 'relative'
          }`}
        >
          {!isCompact && rightAutoHide && (
            <div
              aria-hidden="true"
              onMouseEnter={() => setRightHoverOpen(true)}
              className="absolute inset-y-0 right-full w-4 z-20"
            />
          )}

          {!isCompact && !rightAutoHide && (
            <div
              id="deck-right-resizer"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize preview panel"
              aria-valuemin={280}
              aria-valuemax={620}
              aria-valuenow={rightWidth}
              tabIndex={0}
              onMouseDown={(e) => startResizerDrag('right', e)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setRightWidth((w) => Math.min(620, w + 16));
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  setRightWidth((w) => Math.max(280, w - 16));
                }
              }}
              className="absolute inset-y-0 -left-1.5 z-10 w-1.5 cursor-col-resize bg-transparent hover:bg-light-primary/25 dark:hover:bg-dark-primary/25 active:bg-light-primary dark:active:bg-dark-primary focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary flex items-center justify-center group transition-colors duration-state-change"
            >
              <span
                className="w-0.5 h-8 rounded-full bg-border-default dark:bg-dark-surface-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-state-change"
                aria-hidden="true"
              />
            </div>
          )}

          <button
            id="btn-toggle-slide-preview"
            type="button"
            onClick={() => {
              setRightHoverOpen(false);
              if (isCompact) {
                setCompactDrawer((cur) => (cur === 'preview' ? 'none' : 'preview'));
              } else {
                setRightAutoHide((p) => !p);
              }
            }}
            aria-label={
              isCompact
                ? compactDrawer === 'preview'
                  ? 'Hide preview and export panel'
                  : 'Show preview and export panel'
                : rightAutoHide
                  ? 'Pin preview and export panel'
                  : 'Auto-hide preview and export panel'
            }
            aria-pressed={isCompact ? compactDrawer === 'preview' : rightAutoHide}
            title={
              isCompact
                ? compactDrawer === 'preview'
                  ? 'Hide preview and export panel'
                  : 'Show preview and export panel'
                : rightAutoHide
                  ? 'Pin preview and export panel'
                  : 'Auto-hide preview and export panel'
            }
            className={`focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] absolute right-full top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center w-5 h-10 rounded-l-md border border-r-0 border-border-subtle dark:border-dark-surface-muted shadow-action transition-colors duration-state-change ${
              (isCompact ? compactDrawer !== 'preview' : rightAutoHide && !rightHoverOpen)
                ? 'bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
                : 'bg-light-surface dark:bg-dark-surface text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint'
            }`}
          >
            {(isCompact ? compactDrawer === 'preview' : !rightAutoHide || rightHoverOpen) ? (
              <ChevronRightIcon className="w-3.5 h-3.5" />
            ) : (
              <ChevronLeftIcon className="w-3.5 h-3.5" />
            )}
          </button>
          <RailTabHeader
            tabs={
              [
                {
                  id: 'preview',
                  buttonId: 'btn-deck-tab-preview',
                  panelId: 'pw-deck-panel-preview',
                  label: 'Preview',
                  badge: `${activeSlide.num}/${deck.slides.length}`,
                  badgeId: 'status-slide-pos',
                  badgeTone: 'neutral',
                  title: `Slide ${activeSlide.num} of ${deck.slides.length}`,
                },
                {
                  id: 'export',
                  buttonId: 'btn-deck-tab-export',
                  panelId: 'pw-deck-export-panel',
                  label: 'Export',
                  badge: allIssues.length > 0 ? allIssues.length : undefined,
                  badgeId: 'deck-export-check-count',
                  badgeTone: 'warning',
                  title:
                    allIssues.length > 0
                      ? `Export — ${allIssues.length} check${allIssues.length === 1 ? '' : 's'} remaining`
                      : 'Export & preflight',
                },
              ] as [RailTabSpec, RailTabSpec]
            }
            activeTab={rightRailTab}
            onChangeTab={(id) => setRightRailTab(id as 'preview' | 'export')}
            ariaLabel="Sidebar panels"
            dropdownTriggerId="btn-deck-tab-menu"
            dropdownAlign="end"
            widthHint={rightWidth}
            compact={isCompact}
          />

          {rightRailTab === 'export' ? (
            <PresentationExportPanel
              deck={deck}
              allIssues={allIssues}
              onFixSlideIssue={(slideId) => {
                setDeck((prev) =>
                  prev.activeSlideId === slideId ? prev : { ...prev, activeSlideId: slideId }
                );
                if (isCompact) setCompactDrawer('none');
              }}
            />
          ) : (
            <div
              id="pw-deck-panel-preview"
              role="tabpanel"
              aria-labelledby="btn-deck-tab-preview"
              className="flex-1 min-h-0 flex flex-col"
            >
              <PreviewZoomBar
                zoom={previewZoom}
                onChangeZoom={setPreviewZoom}
                idPrefix="deck-preview"
              />

              <div className="flex-1 min-h-0 p-space-3 bg-light-surface dark:bg-dark-surface flex flex-col">
                <div
                  id="deck-preview-viewport"
                  ref={previewViewportRef}
                  tabIndex={0}
                  role="region"
                  aria-label="Slide preview"
                  data-preview-layout={isSlideSpread ? 'spread' : 'scroll'}
                  className="flex-1 min-h-0 overflow-auto rounded-md bg-light-surface-muted dark:bg-dark-canvas border border-border-subtle dark:border-dark-surface-muted p-space-3 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[-2px]"
                >
                  <div
                    className={
                      isSlideSpread
                        ? 'w-full grid grid-cols-2 items-start justify-items-center gap-space-3'
                        : 'w-fit min-w-full flex flex-col items-center gap-space-4'
                    }
                  >
                    {deck.slides.map((slide) => {
                      const isSelected = slide.id === activeSlide.id;
                      return (
                        <div
                          key={slide.id}
                          data-preview-slide={slide.id}
                          role="button"
                          tabIndex={0}
                          onClick={() =>
                            setDeck((prev) =>
                              prev.activeSlideId === slide.id ? prev : { ...prev, activeSlideId: slide.id }
                            )
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              setDeck((prev) =>
                                prev.activeSlideId === slide.id
                                  ? prev
                                  : { ...prev, activeSlideId: slide.id }
                              );
                            }
                          }}
                          style={{ width: `${scaledSlideW}px`, height: `${scaledSlideH}px` }}
                          className={`relative shrink-0 overflow-hidden shadow-[0_8px_24px_rgba(15,23,42,0.10)] rounded-sm cursor-pointer ${
                            isSelected ? 'ring-2 ring-light-primary dark:ring-dark-primary' : ''
                          }`}
                        >
                          <SlideSheetFrame
                            slide={slide}
                            deck={deck}
                            totalSlides={deck.slides.length}
                            style={{ transform: `scale(${slideScale})` }}
                            className="border border-border-default"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </aside>
      </div>

      {/* Off-screen true-size 16:9 slide measurer for E04 §5.2.3 overflow checks */}
      <div
        ref={slideMeasurerRef}
        aria-hidden="true"
        className="pw-flow-measurer pw-flow-measurer--slide"
      >
        {deck.slides.map((slide) => (
          <SlideSheetFrame
            key={slide.id}
            slide={slide}
            deck={deck}
            totalSlides={deck.slides.length}
            measureId={slide.id}
          />
        ))}
      </div>

      {paletteOpen && (
        <div
          className="fixed inset-0 z-50 bg-light-deep/35 dark:bg-black/60 flex items-start justify-center pt-[12vh] px-space-4"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setPaletteOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Command Palette"
            className="w-full max-w-xl rounded-lg bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-subtle dark:border-dark-surface-muted shadow-dialog overflow-hidden"
          >
            <div className="flex items-center gap-space-3 px-space-4 py-space-3 border-b border-border-subtle dark:border-dark-surface-muted">
              <SearchIcon className="w-5 h-5 text-text-muted" />
              <input
                autoFocus
                type="search"
                aria-label="Jump to slide or action"
                placeholder="Jump to slide, layout, or action…"
                value={paletteQuery}
                onChange={(e) => setPaletteQuery(e.target.value)}
                className="flex-1 bg-transparent border-0 outline-none text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-text-muted"
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(false)}
                aria-label="Close command palette"
                className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] inline-flex items-center justify-center min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] rounded-sm text-text-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted"
              >
                <CloseIcon className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[340px] overflow-y-auto p-space-2 pb-space-3 flex flex-col gap-0.5">
              {(!paletteQuery.trim() ||
                'open export checks preflight pdf json'.includes(paletteQuery.trim().toLowerCase()) ||
                paletteQuery.trim().toLowerCase().includes('export') ||
                paletteQuery.trim().toLowerCase().includes('pdf')) && (
                <button
                  type="button"
                  onClick={() => {
                    setPaletteOpen(false);
                    setRightRailTab('export');
                    if (isCompact) {
                      setCompactDrawer('preview');
                    } else if (rightAutoHide) {
                      setRightAutoHide(false);
                    }
                  }}
                  className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 md:min-h-[30px] px-space-3 py-1.5 rounded-sm flex items-center justify-between gap-space-3 text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
                >
                  <span className="text-body-md truncate">Open export &amp; preflight</span>
                  <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted shrink-0">
                    Export
                  </span>
                </button>
              )}
              {deck.slides
                .filter((s) => {
                  const q = paletteQuery.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    `${s.num}. ${s.title}`.toLowerCase().includes(q) ||
                    s.layout.toLowerCase().includes(q) ||
                    formatSlideLayoutLabel(s.layout).toLowerCase().includes(q) ||
                    s.body.toLowerCase().includes(q)
                  );
                })
                .map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setDeck((prev) =>
                        prev.activeSlideId === s.id ? prev : { ...prev, activeSlideId: s.id }
                      );
                      setPaletteOpen(false);
                    }}
                    className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 md:min-h-[30px] px-space-3 py-1.5 rounded-sm flex items-center justify-between gap-space-3 text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
                  >
                    <span className="text-body-md truncate">
                      {s.num}. {s.title || 'Untitled slide'}
                    </span>
                    <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted shrink-0">
                      {formatSlideLayoutLabel(s.layout)}
                    </span>
                  </button>
                ))}
            </div>
            <div className="px-space-4 py-2 border-t border-border-subtle dark:border-dark-surface-muted bg-light-canvas/60 dark:bg-dark-canvas/60 flex flex-wrap items-center justify-between gap-space-3 text-[12px] leading-[16px] text-text-muted dark:text-dark-on-surface-muted">
              <span>Click or press Enter to jump to slide</span>
              <span>
                <kbd className="font-code">Esc</kbd> Close
              </span>
            </div>
          </div>
        </div>
      )}

      <PresentationPrintRoot deck={deck} />
    </div>
  );
}
