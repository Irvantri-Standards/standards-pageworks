import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AuthoringMode,
  ConfirmDialogConfig,
  DocumentStatus,
  PreflightIssue,
  PresentationDraft,
  SlideItem,
  SlideLayoutKind,
  ThemeMode,
  WorkspaceItem,
} from '../types/pageworks';
import { computeSlideFingerprint } from '../utils/flowCache';
import {
  addSlideOverflowIssues,
  countWordsInText,
  runPresentationPreflight,
} from '../utils/preflight';
import { activateSkipLink } from '../utils/skipLink';
import { formatTimestamp } from '../utils/storage';
import {
  computePreviewStageLayout,
  PREVIEW_ZOOM_DEFAULT,
  PreviewViewMode,
} from '../utils/previewZoom';
import {
  INITIAL_WORKBENCH_SIDEBAR_STATE,
  OmnisearchEntry,
  openOmnisearchPanel,
  WorkbenchSidebarState,
} from '../utils/workbenchSidebar';
import {
  INITIAL_RIGHT_SIDEBAR_STATE,
  openRightSidebarPanel,
  WorkbenchRightPanel,
  WorkbenchRightSidebarState,
} from '../utils/workbenchRightSidebar';
import { formatFolioFormatLabel, formatSlideLayoutLabel, getUntitledFolioTitle } from '../utils/nomenclature';
import { useCompactViewport } from '../hooks/useCompactViewport';
import { CustomSelect } from './CustomSelect';
import { FormInput } from './FormInput';
import { FormTextarea } from './FormTextarea';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
} from './Icons';
import { EditorCompactHeader } from './EditorSidebarChrome';
import {
  PresentationExportPanel,
  PresentationPrintRoot,
} from './PresentationExportPanel';
import { PresentationOutlineRail, SlideMenuAction } from './PresentationOutlineRail';
import { PreviewZoomBar } from './PreviewZoomBar';
import { SlideSheetFrame } from './SlideSheetFrame';
import { PreflightCheckGroup, WorkbenchPreflightPanel } from './WorkbenchPreflightPanel';
import { WorkbenchRightSidebar } from './WorkbenchRightSidebar';
import { WorkbenchSidebar } from './WorkbenchSidebar';

interface PresentationEditorProps {
  initialDeck: PresentationDraft;
  libraryItems: WorkspaceItem[];
  onSave: (edit: PresentationDraft) => void;
  onBackHome: () => void;
  onSwitchLibraryItem: (item: WorkspaceItem) => void;
  onCreateFolio: (mode: AuthoringMode) => void;
  onDuplicateFolios?: (targets: WorkspaceItem[]) => void;
  onExportFoliosJson?: (targets: WorkspaceItem[]) => void;
  onDeleteFolios?: (targets: WorkspaceItem[], onDeleted?: () => void) => void;
  themeMode: ThemeMode;
  onCycleTheme: () => void;
  onRequestConfirm: (config: ConfirmDialogConfig) => void;
}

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
  libraryItems,
  onSave,
  onBackHome,
  onSwitchLibraryItem,
  onCreateFolio,
  onDuplicateFolios,
  onExportFoliosJson,
  onDeleteFolios,
  themeMode,
  onCycleTheme,
  onRequestConfirm,
}: PresentationEditorProps) {
  const [deck, setDeck] = useState<PresentationDraft>(initialDeck);
  const [deckSettingsOpen, setDeckSettingsOpen] = useState(false);
  const [sidebarState, setSidebarState] = useState<WorkbenchSidebarState>(
    INITIAL_WORKBENCH_SIDEBAR_STATE
  );
  const [sidebarDrawerWidth, setSidebarDrawerWidth] = useState(260);
  const [rightSidebarState, setRightSidebarState] = useState<WorkbenchRightSidebarState>(
    INITIAL_RIGHT_SIDEBAR_STATE
  );
  const [previewMode, setPreviewMode] = useState<PreviewViewMode>('single');
  const [zoomBarOpen, setZoomBarOpen] = useState(false);
  const [rightWidth, setRightWidth] = useState(420);
  const isCompact = useCompactViewport();
  const [compactDrawer, setCompactDrawer] = useState<'none' | 'sidebar' | 'preview'>('none');
  const [previewWidth, setPreviewWidth] = useState(400);
  const [previewZoom, setPreviewZoom] = useState<number>(PREVIEW_ZOOM_DEFAULT);

  const previewViewportRef = useRef<HTMLDivElement>(null);
  const slideMeasurerRef = useRef<HTMLDivElement>(null);
  const [overflowSlideIds, setOverflowSlideIds] = useState<string[]>([]);
  const slideOverflowCacheRef = useRef<Map<string, { fingerprint: string; overflows: boolean }>>(
    new Map()
  );
  const slideFontGenerationRef = useRef<number>(0);
  const slideMeasureFrameRef = useRef<number>(0);
  const latestDeckRef = useRef<PresentationDraft>(deck);
  latestDeckRef.current = deck;

  const skipNextSyncRef = useRef(true);

  useEffect(() => {
    skipNextSyncRef.current = true;
    slideOverflowCacheRef.current.clear();
    setDeck(initialDeck);
  }, [initialDeck]);

  useEffect(() => {
    if (!isCompact) setCompactDrawer('none');
  }, [isCompact]);

  useEffect(() => {
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    onSave(deck);
  }, [deck, onSave]);

  useEffect(() => {
    if (rightSidebarState.activePanel !== 'preview') return;
    const el = previewViewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => setPreviewWidth(el.clientWidth || 400);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [rightWidth, rightSidebarState.activePanel, isCompact, compactDrawer]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSidebarState((prev) => openOmnisearchPanel(prev));
        if (isCompact) setCompactDrawer('sidebar');
        requestAnimationFrame(() => {
          const input = document.getElementById('omnisearch-input') as HTMLInputElement | null;
          input?.focus();
          input?.select();
        });
      } else if (e.key === 'Escape' && compactDrawer !== 'none') {
        setCompactDrawer('none');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [compactDrawer, isCompact]);

  const measureSlidesRef = useRef<() => void>(() => {});
  measureSlidesRef.current = () => {
    const root = slideMeasurerRef.current;
    if (!root) return;
    const curDeck = latestDeckRef.current;
    const totalSlides = curDeck.slides.length;
    const fontGen = slideFontGenerationRef.current;
    const cache = slideOverflowCacheRef.current;

    const activeIds = new Set<string>(curDeck.slides.map((s) => s.id));
    for (const cachedId of Array.from(cache.keys())) {
      if (!activeIds.has(cachedId)) cache.delete(cachedId);
    }

    let sheetById: Map<string, HTMLElement> | null = null;
    const overflowing: string[] = [];

    for (const slide of curDeck.slides) {
      const fp = computeSlideFingerprint(slide, curDeck, totalSlides, fontGen);
      const cached = cache.get(slide.id);
      if (cached && cached.fingerprint === fp) {
        if (cached.overflows) overflowing.push(slide.id);
        continue;
      }

      if (!sheetById) {
        sheetById = new Map<string, HTMLElement>();
        root.querySelectorAll<HTMLElement>('[data-slide-measure-id]').forEach((el) => {
          const id = el.getAttribute('data-slide-measure-id');
          if (id) sheetById!.set(id, el);
        });
      }
      const sheet = sheetById.get(slide.id);
      if (!sheet) continue;

      const body = sheet.querySelector<HTMLElement>('[data-slide-body]');
      const bodyOverflows = body ? body.scrollHeight > body.clientHeight + 2 : false;
      const sheetOverflows = sheet.scrollHeight > sheet.clientHeight + 2;
      const overflows = bodyOverflows || sheetOverflows;
      cache.set(slide.id, { fingerprint: fp, overflows });
      if (overflows) overflowing.push(slide.id);
    }

    setOverflowSlideIds((prev) =>
      prev.length === overflowing.length && prev.every((id, idx) => id === overflowing[idx])
        ? prev
        : overflowing
    );
  };

  const scheduleSlideMeasureRef = useRef<() => void>(() => {});
  scheduleSlideMeasureRef.current = () => {
    cancelAnimationFrame(slideMeasureFrameRef.current);
    slideMeasureFrameRef.current = requestAnimationFrame(() => measureSlidesRef.current());
  };

  // Invalidate slide overflow cache on font load (`document.fonts.ready` and `loadingdone`).
  useEffect(() => {
    const fonts = typeof document !== 'undefined' ? document.fonts : undefined;
    if (!fonts) return;
    let active = true;
    const onFontsLoaded = () => {
      if (!active) return;
      slideFontGenerationRef.current += 1;
      slideOverflowCacheRef.current.clear();
      scheduleSlideMeasureRef.current();
    };
    fonts.ready.then(onFontsLoaded).catch(() => undefined);
    fonts.addEventListener?.('loadingdone', onFontsLoaded);
    return () => {
      active = false;
      cancelAnimationFrame(slideMeasureFrameRef.current);
      fonts.removeEventListener?.('loadingdone', onFontsLoaded);
    };
  }, []);

  // Measure only dirty slides at true 960 × 540 px after paint so wrapped text that
  // overflows the 16:9 frame raises a blocking E04 §5.2.3 preflight check (defect audit H4).
  useEffect(() => {
    scheduleSlideMeasureRef.current();
    return () => {
      cancelAnimationFrame(slideMeasureFrameRef.current);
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
        paddingPx: 48,
        minAvailableWidth: 180,
        mode: previewMode,
      }),
    [previewWidth, previewZoom, previewMode]
  );
  const {
    isSpread: isSlideSpread,
    scale: slideScale,
    scaledW: scaledSlideW,
    scaledH: scaledSlideH,
    scalePercent: slideScalePercent,
  } = slidePreviewLayout;

  const isRightPreviewVisible = isCompact
    ? compactDrawer === 'preview' && rightSidebarState.activePanel === 'preview'
    : rightSidebarState.activePanel === 'preview';

  useEffect(() => {
    if (!isRightPreviewVisible || previewMode === 'single') return;
    const container = previewViewportRef.current;
    if (!container) return;
    const stages = container.querySelectorAll<HTMLElement>('[data-preview-slide]');
    for (const el of stages) {
      if (el.dataset.previewSlide === deck.activeSlideId) {
        el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' });
        break;
      }
    }
  }, [deck.activeSlideId, isSlideSpread, isRightPreviewVisible, previewMode]);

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

  const deckTitle = deck.title || getUntitledFolioTitle('16:9 Presentation');

  const openDeckRightTab = (panel: WorkbenchRightPanel) => {
    if (isCompact) {
      if (compactDrawer === 'preview' && rightSidebarState.activePanel === panel) {
        setCompactDrawer('none');
        return;
      }
      setRightSidebarState((prev) => openRightSidebarPanel(prev, panel));
      setCompactDrawer('preview');
      return;
    }
    setRightSidebarState((prev) => openRightSidebarPanel(prev, panel));
  };

  const openDeckExportPanel = () => openDeckRightTab('export');
  const openDeckPreflightPanel = () => openDeckRightTab('preflight');
  const openDeckPreviewDrawer = () => openDeckRightTab('preview');

  const preflightGroups = useMemo<PreflightCheckGroup[]>(() => {
    return deck.slides
      .filter((s) => (slideChecksMap.get(s.id)?.length || 0) > 0)
      .map((s) => ({
        id: s.id,
        label: `Slide ${s.num} · ${s.title || formatSlideLayoutLabel(s.layout)}`,
        isCurrent: s.id === activeSlide.id,
        items: (slideChecksMap.get(s.id) || []).map((issue) => ({
          issue,
          actionLabel: s.id === activeSlide.id ? 'Edit' : 'Jump',
          onFix: () => {
            setDeck((prev) =>
              prev.activeSlideId === s.id ? prev : { ...prev, activeSlideId: s.id }
            );
            if (isCompact) setCompactDrawer('none');
          },
        })),
      }));
  }, [deck.slides, slideChecksMap, activeSlide.id, isCompact]);

  const omnisearchEntries = useMemo<OmnisearchEntry[]>(() => {
    const entries: OmnisearchEntry[] = [];

    if (allIssues.length > 0) {
      const top = allIssues[0];
      entries.push({
        id: 'action-fix-top',
        group: 'actions',
        title: 'Jump to top preflight check',
        badge: top.issue.standard || 'Check',
        badgeTone: 'warning',
        searchText: `${top.issue.msg} ${top.slide.title} preflight fix warning`,
        onSelect: () =>
          setDeck((prev) =>
            prev.activeSlideId === top.slide.id
              ? prev
              : { ...prev, activeSlideId: top.slide.id }
          ),
      });
    }

    entries.push(
      {
        id: 'action-open-preflight',
        group: 'actions',
        title: 'Review preflight checks',
        badge: allIssues.length > 0 ? `${allIssues.length}` : 'Pass',
        badgeTone: allIssues.length > 0 ? 'warning' : 'muted',
        searchText: 'preflight checks normative compliance inspect',
        onSelect: openDeckPreflightPanel,
      },
      {
        id: 'action-export-pdf',
        group: 'actions',
        title: 'Print to digital PDF',
        badge: 'Export',
        searchText: 'export pdf print digital deck',
        onSelect: openDeckExportPanel,
      },
      {
        id: 'action-add-slide',
        group: 'actions',
        title: 'Add slide',
        badge: '+ New',
        searchText: 'slide add new board',
        onSelect: handleAddSlide,
      },
      {
        id: 'action-toggle-meta',
        group: 'actions',
        title: deckSettingsOpen ? 'Hide deck metadata' : 'Edit deck metadata',
        badge: 'Deck',
        searchText: 'metadata deck title owner status',
        onSelect: () => setDeckSettingsOpen((p) => !p),
      },
      {
        id: 'action-toggle-theme',
        group: 'actions',
        title: 'Switch interface theme',
        badge: themeMode,
        searchText: 'theme dark light irvantri',
        onSelect: onCycleTheme,
      }
    );

    libraryItems.forEach((item) => {
      entries.push({
        id: `folio-${item.id}`,
        group: 'folios',
        code: item.code,
        title: item.title,
        badge: item.status,
        subtitle: formatFolioFormatLabel(item.mode),
        searchText: `${item.code} ${item.title} ${item.mode} ${item.status}`,
        onSelect: () => {
          if (item.id !== deck.docId) onSwitchLibraryItem(item);
        },
      });
    });

    deck.slides.forEach((s) => {
      const checks = slideChecksMap.get(s.id) || [];
      entries.push({
        id: `slide-${s.id}`,
        group: 'clauses',
        code: `Slide ${s.num}`,
        title: s.title || 'Untitled slide',
        badge:
          checks.length > 0
            ? `${checks.length} check${checks.length === 1 ? '' : 's'}`
            : undefined,
        subtitle: formatSlideLayoutLabel(s.layout),
        searchText: `${s.title} ${s.layout} ${formatSlideLayoutLabel(s.layout)} ${s.body} slide ${s.num}`,
        onSelect: () =>
          setDeck((prev) =>
            prev.activeSlideId === s.id ? prev : { ...prev, activeSlideId: s.id }
          ),
      });
    });

    return entries;
  }, [allIssues, deckSettingsOpen, themeMode, libraryItems, deck.docId, deck.slides, slideChecksMap]);

  return (
    <div className="pw-print-shell flex-1 min-h-0 overflow-hidden flex flex-col bg-light-canvas text-light-on-canvas dark:bg-dark-canvas dark:text-dark-on-canvas font-body transition-colors duration-state-change ease-state-change">

      <a
        href="#writing-surface"
        onClick={(e) => activateSkipLink(e, 'writing-surface')}
        className="sr-only focus:not-sr-only focus:fixed focus:top-space-2 focus:left-space-2 focus:z-50 focus:px-space-4 focus:py-space-2 focus:bg-light-primary focus:text-light-on-primary focus:rounded-sm"
      >
        Skip to writing surface
      </a>
      <div
        className="irvantri-accent-bar h-0.5 w-full bg-brand-accent shrink-0"
        aria-hidden="true"
      />

      {/* Compact (< 1024 px) drawer bar only; desktop is sidebar-first with zero top bar */}
      {isCompact && (
        <EditorCompactHeader
          kind="deck"
          folioTitle={deckTitle}
          folioStatus={deck.status}
          totalChecks={allIssues.length}
          leftDrawerOpen={compactDrawer === 'sidebar'}
          rightDrawerOpen={compactDrawer === 'preview'}
          onToggleLeftDrawer={() => {
            if (compactDrawer === 'sidebar') {
              setCompactDrawer('none');
            } else {
              setSidebarState((prev) => ({
                ...prev,
                activePanel: prev.activePanel ?? 'outline',
              }));
              setCompactDrawer('sidebar');
            }
          }}
          onBackHome={onBackHome}
          onOpenIdentity={() => {
            setDeckSettingsOpen((p) => !p);
            setCompactDrawer('none');
          }}
          onOpenPreview={openDeckPreviewDrawer}
          onOpenExport={openDeckExportPanel}
        />
      )}

      {/* Main 3-Pane Deck Workspace */}
      <div className="flex-1 flex min-h-0 overflow-x-clip overflow-y-hidden relative">
        {isCompact && compactDrawer !== 'none' && (
          <div
            aria-hidden="true"
            onClick={() => setCompactDrawer('none')}
            className="absolute inset-0 z-20 bg-light-deep/25 dark:bg-black/50"
          />
        )}

        <WorkbenchSidebar
          kind="deck"
          state={sidebarState}
          onChangeState={setSidebarState}
          drawerWidth={sidebarDrawerWidth}
          onChangeDrawerWidth={setSidebarDrawerWidth}
          compact={isCompact}
          compactOpen={compactDrawer === 'sidebar'}
          onCloseCompact={() => setCompactDrawer('none')}
          themeMode={themeMode}
          onCycleTheme={onCycleTheme}
          onBackHome={onBackHome}
          metadata={{
            title: deckTitle,
            code: deck.code || 'Unassigned',
            version: deck.version || 'v0.1.0',
            status: deck.status,
            owner: deck.owner,
            issueDate: deck.date,
            editButtonLabel: deckSettingsOpen ? 'Hide deck metadata' : 'Edit deck metadata',
            onEditMetadata: () => setDeckSettingsOpen((p) => !p),
          }}
          outlineTitle="Slides"
          outlinePositionLabel={`${activeIdx + 1}/${deck.slides.length}`}
          outlinePanel={
            <PresentationOutlineRail
              slides={deck.slides}
              activeSlideId={activeSlide.id}
              slideChecksMap={slideChecksMap}
              onSelectSlide={(id) => {
                setDeck((prev) =>
                  prev.activeSlideId === id ? prev : { ...prev, activeSlideId: id }
                );
                if (isCompact) setCompactDrawer('none');
              }}
              onReorderSlide={handleReorderSlide}
              onSlideAction={handleSlideAction}
              onAddSlide={handleAddSlide}
              updatedAtLabel={formatTimestamp(deck.updatedAt)}
            />
          }
          libraryItems={libraryItems}
          currentFolioId={deck.docId}
          onSwitchLibraryItem={onSwitchLibraryItem}
          onCreateFolio={onCreateFolio}
          onDuplicateFolios={onDuplicateFolios}
          onExportFoliosJson={onExportFoliosJson}
          onDeleteFolios={onDeleteFolios}
          omnisearchEntries={omnisearchEntries}
        />

        {/* Center Slide Authoring Surface */}
        <main
          id="writing-surface"
          tabIndex={-1}
          className="focus:outline-none flex-1 min-w-0 min-h-0 overflow-y-auto px-space-4 sm:px-space-8 py-space-5 sm:py-space-6 flex flex-col gap-space-4 bg-light-surface dark:bg-dark-canvas"
        >
          {deckSettingsOpen && (
            <section
              aria-label="Deck metadata"
              className="irvantri-card-blue bg-light-canvas dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md p-space-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-4"
            >
              <div className="sm:col-span-2 flex flex-col gap-space-1">
                <label htmlFor="deck-meta-title" className="text-label-sm text-text-muted">Title</label>
                <FormInput
                  id="deck-meta-title"
                  type="text"
                  surface="surface"
                  value={deck.title}
                  onChange={(e) =>
                    updateDeck((prev) => ({ ...prev, title: e.target.value }))
                  }
                />
              </div>
              <div className="flex flex-col gap-space-1">
                <label htmlFor="deck-meta-code" className="text-label-sm text-text-muted">Identifier</label>
                <FormInput
                  id="deck-meta-code"
                  type="text"
                  surface="surface"
                  mono
                  value={deck.code}
                  onChange={(e) =>
                    updateDeck((prev) => ({ ...prev, code: e.target.value }))
                  }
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
                  triggerClassName="bg-light-surface dark:bg-dark-canvas"
                />
              </div>
              <div className="sm:col-span-2 flex flex-col gap-space-1">
                <label htmlFor="deck-meta-owner" className="text-label-sm text-text-muted">Owner</label>
                <FormInput
                  id="deck-meta-owner"
                  type="text"
                  surface="surface"
                  value={deck.owner}
                  onChange={(e) =>
                    updateDeck((prev) => ({ ...prev, owner: e.target.value }))
                  }
                />
              </div>
              <div className="flex flex-col gap-space-1">
                <label htmlFor="deck-meta-version" className="text-label-sm text-text-muted">Version</label>
                <FormInput
                  id="deck-meta-version"
                  type="text"
                  surface="surface"
                  mono
                  value={deck.version}
                  onChange={(e) =>
                    updateDeck((prev) => ({ ...prev, version: e.target.value }))
                  }
                />
              </div>
              <div className="flex flex-col gap-space-1">
                <label htmlFor="deck-meta-date" className="text-label-sm text-text-muted">Issue date</label>
                <FormInput
                  id="deck-meta-date"
                  type="text"
                  surface="surface"
                  className="tabular-nums"
                  value={deck.date}
                  onChange={(e) =>
                    updateDeck((prev) => ({ ...prev, date: e.target.value }))
                  }
                />
              </div>
            </section>
          )}

          {/* Flush Slide Editorial Header */}
          <div className="flex flex-col gap-space-1">
            <div className="flex items-center justify-between gap-space-2">
              <span className="text-[12px] font-medium text-light-primary dark:text-dark-primary tabular-nums">
                Slide {activeSlide.num} of {deck.slides.length}
              </span>
              <span className="text-[11px] text-text-muted dark:text-dark-on-surface-muted tabular-nums whitespace-nowrap">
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
              className="w-full min-h-space-11 bg-transparent border-0 border-b border-transparent focus:border-border-default dark:focus:border-dark-primary focus:outline-none focus:ring-0 px-0 pt-0 pb-space-1 font-headline text-[22px] leading-[1.28] font-bold tracking-[-0.02em] text-light-deep dark:text-dark-deep"
            />
          </div>

          {/* Slide Fields */}
          <div className="flex flex-col gap-space-4 pt-space-1 border-t border-border-subtle dark:border-dark-surface-muted">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-space-4 pt-space-3">
              <div className="flex flex-col gap-space-1">
                <span className="text-[12px] font-medium text-text-muted dark:text-dark-on-surface-muted">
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
                  triggerClassName="bg-light-canvas dark:bg-dark-surface"
                />
              </div>

              <div className="flex flex-col gap-space-1">
                <label htmlFor="slide-footer-note" className="text-[12px] font-medium text-text-muted dark:text-dark-on-surface-muted">
                  Footer attribution
                </label>
                <FormInput
                  id="slide-footer-note"
                  type="text"
                  surface="surface-dark"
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
                />
              </div>
            </div>

            <div className="flex flex-col gap-space-1">
              <label htmlFor="slide-body-input" className="text-[12px] font-medium text-text-muted dark:text-dark-on-surface-muted">
                Body
              </label>
              <FormTextarea
                id="slide-body-input"
                rows={9}
                mono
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
                className="resize-y"
              />
            </div>

            <div className="flex flex-col gap-space-1">
              <label htmlFor="slide-speaker-notes" className="text-[12px] font-medium text-text-muted dark:text-dark-on-surface-muted">
                Speaker notes
              </label>
              <FormTextarea
                id="slide-speaker-notes"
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
                className="resize-y"
              />
            </div>
          </div>
        </main>

        {/* Mirrored Right Panel: Preview, Preflight, and Export */}
        <WorkbenchRightSidebar
          kind="deck"
          state={rightSidebarState}
          onChangeState={setRightSidebarState}
          drawerWidth={rightWidth}
          onChangeDrawerWidth={setRightWidth}
          minWidth={300}
          maxWidth={620}
          compact={isCompact}
          compactOpen={compactDrawer === 'preview'}
          onCloseCompact={() => setCompactDrawer('none')}
          folioCode={deck.code || 'Unassigned'}
          folioStatus={deck.status}
          onEditMetadata={() => setDeckSettingsOpen((p) => !p)}
          previewPanel={
            <div
              id="pw-deck-panel-preview"
              role="region"
              aria-labelledby="right-panel-title"
              className="flex-1 min-h-0 flex flex-col"
            >
              {/* Deck Preview Stage Controls */}
              <div className="shrink-0 min-h-9 mt-space-1 px-space-4 flex flex-wrap items-center justify-between gap-space-3 md:gap-space-2">
                {/* Keep desktop row wrapping independent of whether the navigation arrows are visible. */}
                <div className="flex shrink-0 items-center gap-space-3 md:min-h-[30px] md:min-w-0 md:grow md:basis-40 md:gap-space-1">
                  {previewMode === 'single' && deck.slides.length > 1 && (
                    <button
                      type="button"
                      disabled={activeIdx <= 0}
                      onClick={() => {
                        const target = deck.slides[Math.max(0, activeIdx - 1)];
                        if (target) setDeck((prev) => ({ ...prev, activeSlideId: target.id }));
                      }}
                      aria-label="Previous slide"
                      title="Previous slide"
                      className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] inline-flex items-center justify-center shrink-0 w-space-11 h-space-11 md:w-[30px] md:h-[30px] rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-deep dark:hover:text-dark-deep disabled:opacity-35 disabled:cursor-not-allowed transition-colors duration-state-change cursor-pointer"
                    >
                      <ChevronLeftIcon className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <span
                    id="status-slide-pos"
                    className="text-[11px] font-medium text-text-muted dark:text-dark-on-surface-muted tabular-nums whitespace-nowrap md:truncate"
                  >
                    Slide {activeSlide.num} of {deck.slides.length}
                  </span>
                  {previewMode === 'single' && deck.slides.length > 1 && (
                    <button
                      type="button"
                      disabled={activeIdx >= deck.slides.length - 1}
                      onClick={() => {
                        const target = deck.slides[Math.min(deck.slides.length - 1, activeIdx + 1)];
                        if (target) setDeck((prev) => ({ ...prev, activeSlideId: target.id }));
                      }}
                      aria-label="Next slide"
                      title="Next slide"
                      className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] inline-flex items-center justify-center shrink-0 w-space-11 h-space-11 md:w-[30px] md:h-[30px] rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-deep dark:hover:text-dark-deep disabled:opacity-35 disabled:cursor-not-allowed transition-colors duration-state-change cursor-pointer"
                    >
                      <ChevronRightIcon className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="ml-auto flex flex-wrap items-center justify-end gap-space-3 md:flex-nowrap md:gap-space-2">
                  <div
                    role="group"
                    aria-label="Preview view mode"
                    className="inline-flex items-center p-space-1 gap-space-3 md:gap-0 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted shrink-0"
                  >
                    {(['single', 'scroll', 'grid'] as PreviewViewMode[]).map((mode) => {
                      const selected = previewMode === mode;
                      const label =
                        mode === 'single' ? 'Single' : mode === 'scroll' ? 'Scroll' : 'Grid';
                      return (
                        <button
                          key={mode}
                          id={`btn-deck-preview-mode-${mode}`}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setPreviewMode(mode)}
                          className={`focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] inline-flex items-center justify-center min-w-space-11 min-h-space-11 md:min-w-0 md:min-h-[30px] px-space-2 rounded-sm text-[11px] font-medium transition-colors duration-state-change cursor-pointer ${
                            selected
                              ? 'bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
                              : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-deep dark:hover:text-dark-deep'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    id="btn-deck-preview-zoom-toggle"
                    type="button"
                    aria-expanded={zoomBarOpen}
                    aria-label={`Slide preview zoom ${slideScalePercent}%. Toggle zoom controls`}
                    title={zoomBarOpen ? 'Hide zoom controls' : 'Adjust preview zoom'}
                    onClick={() => setZoomBarOpen((prev) => !prev)}
                    className={`focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] inline-flex items-center justify-center shrink-0 w-space-12 min-h-space-11 md:min-h-[30px] px-space-1 rounded-sm text-[11px] tabular-nums whitespace-nowrap transition-colors duration-state-change cursor-pointer ${
                      zoomBarOpen
                        ? 'bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
                        : 'text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-deep dark:hover:text-dark-deep'
                    }`}
                  >
                    {slideScalePercent}%
                  </button>
                </div>
              </div>

              {zoomBarOpen && (
                <PreviewZoomBar
                  zoom={previewZoom}
                  onChangeZoom={setPreviewZoom}
                  idPrefix="deck-preview"
                />
              )}

              <div
                id="deck-preview-viewport"
                ref={previewViewportRef}
                tabIndex={0}
                role="region"
                aria-label="Slide preview"
                data-preview-layout={previewMode === 'grid' ? 'spread' : previewMode}
                className="flex-1 min-h-0 overflow-auto px-space-4 pb-space-6 pt-space-3 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[-2px]"
              >
                <div
                  className={
                    isSlideSpread
                      ? 'w-full grid grid-cols-2 items-start justify-items-center gap-space-3'
                      : 'w-fit min-w-full flex flex-col items-center gap-space-5'
                  }
                >
                  {(previewMode === 'single' ? [activeSlide] : deck.slides).map((slide) => {
                    const isSelected = slide.id === activeSlide.id;
                    const showActiveRing = isSelected && previewMode !== 'single';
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
                        className={`relative shrink-0 overflow-hidden bg-light-surface shadow-popover rounded-none cursor-pointer ${
                          showActiveRing
                            ? 'ring-2 ring-light-primary dark:ring-dark-primary'
                            : 'ring-1 ring-black/5 dark:ring-white/10'
                        }`}
                      >
                        <SlideSheetFrame
                          slide={slide}
                          deck={deck}
                          totalSlides={deck.slides.length}
                          style={{ transform: `scale(${slideScale})` }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          }
          preflightCheckCount={allIssues.length}
          preflightPanel={
            <WorkbenchPreflightPanel
              kind="deck"
              totalChecks={allIssues.length}
              groups={preflightGroups}
              readyNote="All E04 slide compliance checks pass — ready for 16:9 PDF export."
              onOpenExport={openDeckExportPanel}
            />
          }
          exportPanel={
            <PresentationExportPanel
              deck={deck}
              allIssues={allIssues}
              onFixSlideIssue={(slideId) => {
                setDeck((prev) =>
                  prev.activeSlideId === slideId ? prev : { ...prev, activeSlideId: slideId }
                );
                if (isCompact) setCompactDrawer('none');
              }}
              onOpenPreflight={openDeckPreflightPanel}
            />
          }
        />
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

      <PresentationPrintRoot deck={deck} />
    </div>
  );
}
