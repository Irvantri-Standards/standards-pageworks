import { coverText } from '../utils/coverFields';
import { listXrefTargets } from '../utils/snippets';
import { getUntitledFolioTitle } from '../utils/nomenclature';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ConfirmDialogConfig,
  DocumentSection,
  FigureAssetMap,
  FormalDocumentDraft,
  PreflightIssue,
  ThemeMode,
  WorkspaceItem,
} from '../types/pageworks';
import {
  addCoverOverflowIssues,
  addPageOverflowIssues,
  CoverFit,
  countRealisedDocumentWords,
  countWordsInText,
  runDocumentPreflight,
  stripMarkdownSyntaxForWords,
} from '../utils/preflight';
import {
  applyDraftLineFix,
  ChapterAction,
  duplicateChapterAt,
  getChapterIndices,
  insertAppendix,
  insertNewChapter,
  isBodyLineFix,
  moveSection,
  nextAppendixLetter,
  removeSection,
  reorderSections,
} from '../utils/documentSections';
import { extractInlineFiguresFromDraft } from '../utils/figures';
import {
  AssetViewMode,
  getSavedAssetViewMode,
  saveAssetViewMode,
} from '../utils/assetView';
import {
  mergeAssetsIntoWorkspace,
  resolveEffectiveAssets,
} from '../utils/workspaceAssets';
import { formatTimestamp, saveActiveFormalDraft } from '../utils/storage';
import { getPrintableSections } from '../utils/exportFiles';
import { buildCrossReferenceIndex } from '../utils/crossReferences';
import { computeDocumentExportScope, ExportScopeMode } from '../utils/exportScope';
import { shouldShowTopBarExport } from '../utils/responsiveControl';
import { DocumentFlow, expandSectionsToA4Pages } from '../utils/markdownTable';
import { useCompactViewport } from '../hooks/useCompactViewport';
import { useDocumentAssets } from '../hooks/useDocumentAssets';
import { A4FlowMeasurer } from './A4FlowMeasurer';
import { A4PreviewPane } from './A4PreviewPane';
import { CommandPaletteDialog } from './CommandPaletteDialog';
import { DocumentAssetsPanel } from './DocumentAssetsPanel';
import { DocumentExportPanel, DocumentPrintRoot } from './DocumentExportPanel';
import { DocumentOutlineRail } from './DocumentOutlineRail';
import { DocumentSectionPanels } from './DocumentSectionPanels';
import { DocumentEditorOptions } from './DocumentEditorOptions';
import { DocumentEditorTopBar } from './DocumentEditorTopBar';
import { DocumentSectionChecks } from './DocumentSectionChecks';

interface DocumentEditorProps {
  initialDraft: FormalDocumentDraft;
  libraryItems: WorkspaceItem[];
  workspaceAssets: FigureAssetMap;
  onUpdateWorkspaceAssets: (next: FigureAssetMap) => void;
  onUpdateLibraryItems: (items: WorkspaceItem[]) => void;
  onPersistLibraryItems: (items: WorkspaceItem[]) => void;
  onBackHome: () => void;
  onSwitchLibraryItem: (item: WorkspaceItem) => void;
  themeMode: ThemeMode;
  onCycleTheme: () => void;
  onRequestConfirm: (config: ConfirmDialogConfig) => void;
}

const DEFAULT_CONTENTS = {
  includeToc: true,
  tocDepth: 'Chapters & H2 sections (E05 default)',
  includeTof: true,
  includeLot: true,
};

const DEFAULT_BACKPAGE = {
  includeInPdf: true,
  notice: 'Controlled document — Irvantri Standards. Verify latest revision before print.',
  includeColophon: true,
};

export function DocumentEditor({
  initialDraft,
  libraryItems,
  workspaceAssets,
  onUpdateWorkspaceAssets,
  onUpdateLibraryItems,
  onPersistLibraryItems,
  onBackHome,
  onSwitchLibraryItem,
  themeMode,
  onCycleTheme,
  onRequestConfirm,
}: DocumentEditorProps) {
  const [draft, setDraft] = useState<FormalDocumentDraft>(
    () => extractInlineFiguresFromDraft(initialDraft).draft
  );
  const [leftRailTab, setLeftRailTab] = useState<'outline' | 'assets'>('outline');
  const [rightRailTab, setRightRailTab] = useState<'preview' | 'export'>('preview');
  const [exportScopeMode, setExportScopeMode] = useState<ExportScopeMode>('all');
  const [exportSectionId, setExportSectionId] = useState<string>(
    () => initialDraft.sections[0]?.id || 'cover'
  );
  const [exportPageRange, setExportPageRange] = useState<string>('1');
  const [outlineWidth, setOutlineWidth] = useState(228);
  const [pagesWidth, setPagesWidth] = useState(352);
  const [outlineAutoHide, setOutlineAutoHide] = useState(false);
  const [pagesAutoHide, setPagesAutoHide] = useState(false);
  const isCompact = useCompactViewport();
  const [compactDrawer, setCompactDrawer] = useState<'none' | 'outline' | 'pages'>('none');
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [showLineNumbers, setShowLineNumbers] = useState(false);
  const [paperWidth, setPaperWidth] = useState(false);
  const [autoWrap, setAutoWrap] = useState(true);
  const [checksExpanded, setChecksExpanded] = useState(true);
  const [assetViewMode, setAssetViewMode] = useState<AssetViewMode>(() =>
    getSavedAssetViewMode()
  );
  const [paletteOpen, setPaletteOpen] = useState(false);

  const handleChangeAssetViewMode = (mode: AssetViewMode) => {
    setAssetViewMode(mode);
    saveAssetViewMode(mode);
  };

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const skipNextSyncRef = useRef(true);

  const workspaceAssetsRef = useRef<FigureAssetMap>(workspaceAssets);
  workspaceAssetsRef.current = workspaceAssets;

  useEffect(() => {
    skipNextSyncRef.current = true;
    const extracted = extractInlineFiguresFromDraft(initialDraft).draft;
    if (extracted.assets && Object.keys(extracted.assets).length > 0) {
      const merged = mergeAssetsIntoWorkspace(
        workspaceAssetsRef.current,
        extracted.assets,
        extracted.sections
      );
      onUpdateWorkspaceAssets(merged.workspaceAssets);
      const { assets: _stripped, ...restDraft } = extracted;
      setDraft({ ...restDraft, sections: merged.sections || restDraft.sections });
    } else if (extracted.assets) {
      const { assets: _empty, ...restDraft } = extracted;
      setDraft(restDraft);
    } else {
      setDraft(extracted);
    }
  }, [initialDraft.docId, onUpdateWorkspaceAssets]);

  useEffect(() => {
    if (!isCompact) setCompactDrawer('none');
  }, [isCompact]);

  useEffect(() => {
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    const updatedLib = saveActiveFormalDraft(draft, { touchUpdatedAt: false });
    onUpdateLibraryItems(updatedLib);
  }, [draft, onUpdateLibraryItems]);

  // Keep draft updater pure; persistence and library sync run after commit
  const updateDraft = (updater: (prev: FormalDocumentDraft) => FormalDocumentDraft) => {
    setDraft((prev) => ({
      ...updater(prev),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Global keyboard shortcut: Cmd/Ctrl + K & Escape to close compact drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape' && compactDrawer !== 'none') {
        setCompactDrawer('none');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [compactDrawer]);

  const distIncludePdf = draft.distIncludePdf ?? true;
  const revIncludePdf = draft.revIncludePdf ?? true;
  const contentsSettings = draft.contentsSettings ?? DEFAULT_CONTENTS;
  const backpageSettings = draft.backpageSettings ?? DEFAULT_BACKPAGE;

  // Measured page breaks (A4FlowMeasurer) shared by the preview, the export and the checks.
  const [flow, setFlow] = useState<DocumentFlow>(() => new Map());
  const [coverFit, setCoverFit] = useState<CoverFit | null>(null);
  const printableDraftSections = useMemo(
    () =>
      getPrintableSections(draft.sections, {
        distIncludePdf,
        revIncludePdf,
        backpageIncludePdf: backpageSettings.includeInPdf,
      }),
    [draft.sections, distIncludePdf, revIncludePdf, backpageSettings.includeInPdf]
  );
  const flowedPages = useMemo(
    () => expandSectionsToA4Pages(printableDraftSections, flow),
    [printableDraftSections, flow]
  );

  const effectiveAssets = useMemo(
    () => resolveEffectiveAssets(workspaceAssets, draft.assets),
    [workspaceAssets, draft.assets]
  );

  const basePreflight = useMemo(
    () =>
      runDocumentPreflight({
        cover: draft.cover,
        sections: draft.sections,
        distributionRows: draft.distributionRows,
        revisionRows: draft.revisionRows,
        distIncludePdf,
        revIncludePdf,
        assets: effectiveAssets,
      }),
    [
      draft.cover,
      draft.sections,
      draft.distributionRows,
      draft.revisionRows,
      effectiveAssets,
      distIncludePdf,
      revIncludePdf,
    ]
  );
  const preflight = useMemo(
    () => addCoverOverflowIssues(addPageOverflowIssues(basePreflight, flowedPages), coverFit),
    [basePreflight, flowedPages, coverFit]
  );

  const xrefTargets = useMemo(() => listXrefTargets(draft.sections), [draft.sections]);
  const sections = preflight.sectionsWithChecks;
  const allIssues = preflight.allIssues;
  const activeIdx = Math.max(
    0,
    sections.findIndex((s) => s.id === draft.activeId)
  );
  const activeSec = sections[activeIdx] || sections[0];

  const printableSectionsWithChecks = useMemo(
    () =>
      getPrintableSections(sections, {
        distIncludePdf,
        revIncludePdf,
        backpageIncludePdf: backpageSettings.includeInPdf,
      }),
    [sections, distIncludePdf, revIncludePdf, backpageSettings.includeInPdf]
  );

  const expandedPrintablePages = useMemo(
    () => expandSectionsToA4Pages(printableSectionsWithChecks, flow),
    [printableSectionsWithChecks, flow]
  );

  const exportXrefIndex = useMemo(
    () =>
      buildCrossReferenceIndex({
        sections: printableSectionsWithChecks,
        expandedPages: expandedPrintablePages,
      }),
    [printableSectionsWithChecks, expandedPrintablePages]
  );

  const effectiveExportSectionId = printableSectionsWithChecks.some(
    (s) => s.id === exportSectionId
  )
    ? exportSectionId
    : printableSectionsWithChecks[0]?.id || sections[0]?.id || 'cover';

  const exportScopeComputation = useMemo(
    () =>
      computeDocumentExportScope({
        scopeMode: exportScopeMode,
        selectedSectionId: effectiveExportSectionId,
        pageRangeInput: exportPageRange,
        printableSections: printableSectionsWithChecks,
        expandedPrintablePages,
        allIssues,
        excludedCount: sections.length - printableSectionsWithChecks.length,
      }),
    [
      exportScopeMode,
      effectiveExportSectionId,
      exportPageRange,
      printableSectionsWithChecks,
      expandedPrintablePages,
      allIssues,
      sections.length,
    ]
  );

  const openExportTab = () => {
    if (isCompact && compactDrawer === 'pages' && rightRailTab === 'export') {
      setCompactDrawer('none');
      return;
    }
    setRightRailTab('export');
    if (isCompact) {
      setCompactDrawer('pages');
    } else if (pagesAutoHide) {
      setPagesAutoHide(false);
    }
  };

  const showTopBarExport = shouldShowTopBarExport({
    compact: isCompact,
    rightAutoHide: pagesAutoHide,
  });

  const {
    assetIndex,
    handleUploadAssets,
    handleInsertAssetsAtCursor,
    handleRenameAsset,
    handleReplaceAsset,
    handleSvgAssetAction,
    handleRequestDeleteAsset,
    handleRequestDeleteAssets,
    handleRequestCleanUnused,
  } = useDocumentAssets({
    draft,
    libraryItems,
    workspaceAssets,
    activeSec,
    isCompact,
    textareaRef,
    updateDraft,
    onUpdateWorkspaceAssets,
    onPersistLibraryItems,
    onRequestConfirm,
    onCloseCompactDrawer: () => setCompactDrawer('none'),
  });

  const totalRealisedWords = useMemo(
    () =>
      countRealisedDocumentWords({
        cover: draft.cover,
        sections,
        distributionRows: draft.distributionRows,
        revisionRows: draft.revisionRows,
      }),
    [draft.cover, sections, draft.distributionRows, draft.revisionRows]
  );

  const sectionWordCount = useMemo(() => {
    if (!activeSec || activeSec.type !== 'prose') return 0;
    return countWordsInText(stripMarkdownSyntaxForWords(activeSec.body));
  }, [activeSec]);

  const sectionLineCount = useMemo(() => {
    if (!activeSec || activeSec.type !== 'prose') return 1;
    return activeSec.body ? activeSec.body.split('\n').length : 1;
  }, [activeSec]);

  const selectSection = (id: string) => {
    setDraft((prev) => (prev.activeId === id ? prev : { ...prev, activeId: id }));
  };

  const handleReorderChapter = (draggedId: string, targetId: string) => {
    updateDraft((prev) => {
      const next = reorderSections(prev.sections, draggedId, targetId);
      return next ? { ...prev, sections: next } : prev;
    });
  };

  const handleChapterAction = (action: ChapterAction, chapterId: string) => {
    const chIndices = getChapterIndices(draft.sections);
    const curSecIdx = draft.sections.findIndex((s) => s.id === chapterId);
    if (curSecIdx === -1) return;

    if (action === 'move-top') {
      const firstChIdx = chIndices[0];
      if (curSecIdx > firstChIdx) {
        updateDraft((prev) => ({
          ...prev,
          sections: moveSection(prev.sections, curSecIdx, firstChIdx),
        }));
      }
      return;
    }

    if (action === 'move-bottom') {
      const lastChIdx = chIndices[chIndices.length - 1];
      if (curSecIdx < lastChIdx) {
        updateDraft((prev) => ({
          ...prev,
          sections: moveSection(prev.sections, curSecIdx, lastChIdx),
        }));
      }
      return;
    }

    if (action === 'duplicate') {
      const orig = draft.sections[curSecIdx];
      const copyId = `ch-${Date.now().toString(36)}`;
      updateDraft((prev) => ({
        ...prev,
        activeId: copyId,
        sections: duplicateChapterAt(prev.sections, curSecIdx, orig, copyId),
      }));
      return;
    }

    if (action === 'delete') {
      if (chIndices.length <= 1) return;
      const target = draft.sections[curSecIdx];
      const label = target.num ? `Chapter ${target.num}: ${target.label}` : target.label;
      onRequestConfirm({
        title: 'Delete chapter',
        message: `Are you sure you want to delete "${label}"? This action cannot be undone.`,
        confirmLabel: 'Delete chapter',
        onConfirm: () => {
          updateDraft((prev) => {
            const result = removeSection(prev.sections, chapterId, prev.activeId);
            return result ? { ...prev, ...result } : prev;
          });
        },
      });
    }
  };

  const handleAddSection = (kind: 'chapter' | 'appendix') => {
    if (kind === 'chapter') {
      const id = `ch-${Date.now().toString(36)}`;
      updateDraft((prev) => ({
        ...prev,
        activeId: id,
        sections: insertNewChapter(prev.sections, id),
      }));
      return;
    }

    const letter = nextAppendixLetter(draft.sections);
    const id = `app${letter}-${Date.now().toString(36)}`;
    updateDraft((prev) => ({
      ...prev,
      activeId: id,
      sections: insertAppendix(prev.sections, id, letter),
    }));
  };

  const focusSectionLine = (sectionId: string, lineIdx: number) => {
    if (sectionId !== draft.activeId) {
      selectSection(sectionId);
    }
    if (isCompact) setCompactDrawer('none');
    setTimeout(() => {
      const ta = textareaRef.current;
      if (!ta) return;
      const lines = ta.value.split('\n');
      let start = 0;
      for (let k = 0; k < lineIdx && k < lines.length; k++) {
        start += lines[k].length + 1;
      }
      const end = start + (lines[lineIdx] ? lines[lineIdx].length : 0);
      ta.focus();
      ta.setSelectionRange(start, end);
    }, 40);
  };

  const applyCheckFix = (sec: DocumentSection, item: PreflightIssue) => {
    if (sec.id !== draft.activeId) {
      selectSection(sec.id);
    }

    if (item.fieldId) {
      setTimeout(() => {
        const el = document.getElementById(item.fieldId!);
        el?.focus();
      }, 40);
      return;
    }

    if (isBodyLineFix(item)) {
      let nextAssets = effectiveAssets;
      const targetSec = draft.sections.find((s) => s.id === sec.id);
      if (targetSec) {
        const previewFix = applyDraftLineFix(targetSec.body, nextAssets, item);
        nextAssets = previewFix.assets;
        if (nextAssets && nextAssets !== effectiveAssets) {
          onUpdateWorkspaceAssets(nextAssets);
        }
        updateDraft((prev) => ({
          ...prev,
          sections: prev.sections.map((s) =>
            s.id === sec.id ? { ...s, body: previewFix.body } : s
          ),
        }));
      }
      return;
    }

    if (typeof item.lineIdx === 'number') {
      focusSectionLine(sec.id, item.lineIdx);
    }
  };

  const startResizerDrag = (
    e: React.MouseEvent,
    side: 'outline' | 'pages'
  ) => {
    e.preventDefault();
    const startX = e.clientX;
    const startW = side === 'outline' ? outlineWidth : pagesWidth;
    document.body.style.userSelect = 'none';
    document.body.style.cursor = 'col-resize';

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      if (side === 'outline') {
        setOutlineWidth(Math.min(380, Math.max(200, startW + dx)));
      } else {
        setPagesWidth(Math.min(520, Math.max(260, startW - dx)));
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

  const docTitle = coverText(draft.cover, 'cov-title') || getUntitledFolioTitle('Formal Document');
  const docCode = coverText(draft.cover, 'cov-id');
  const docStatus = (draft.cover['cov-status'] || 'Draft').trim();
  const sectionGroupText =
    activeSec.group === 'chapters'
      ? `Chapter ${activeSec.num}`
      : activeSec.group === 'front'
        ? 'Front sections'
        : 'Back sections';
  const activeChecks = activeSec.checkItems || [];
  const totalChecks = allIssues.length;

  return (
    <div className="pw-print-shell h-screen overflow-hidden flex flex-col bg-light-canvas text-light-on-canvas dark:bg-dark-canvas dark:text-dark-on-canvas font-body transition-colors duration-state-change ease-state-change">
      <div
        className="irvantri-accent-bar h-0.5 w-full bg-brand-accent shrink-0"
        aria-hidden="true"
      />

      <a
        href="#writing-surface"
        className="sr-only focus:not-sr-only focus:fixed focus:top-space-2 focus:left-space-2 focus:z-50 focus:px-space-4 focus:py-space-2 focus:bg-light-primary focus:text-light-on-primary focus:rounded-sm"
      >
        Skip to writing surface
      </a>

      {/* Top Bar */}
      <DocumentEditorTopBar
        docTitle={docTitle}
        docCode={docCode}
        docStatus={docStatus}
        totalChecks={totalChecks}
        showExportButton={showTopBarExport}
        themeMode={themeMode}
        onBackHome={onBackHome}
        onOpenCover={() => selectSection('cover')}
        onOpenPalette={() => setPaletteOpen(true)}
        onCycleTheme={onCycleTheme}
        onOpenExport={openExportTab}
      />

      {/* Main 3-Pane Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {isCompact && compactDrawer !== 'none' && (
          <div
            aria-hidden="true"
            onClick={() => setCompactDrawer('none')}
            className="absolute inset-0 z-20 bg-light-deep/25 dark:bg-black/50"
          />
        )}

        <DocumentOutlineRail
          sections={sections}
          activeId={activeSec.id}
          onSelectSection={(id) => {
            selectSection(id);
            if (isCompact) setCompactDrawer('none');
          }}
          onReorderChapter={handleReorderChapter}
          onChapterAction={handleChapterAction}
          onAddSection={handleAddSection}
          widthPx={outlineWidth}
          autoHide={outlineAutoHide}
          onToggleAutoHide={() => setOutlineAutoHide((p) => !p)}
          compact={isCompact}
          overlayOpen={compactDrawer === 'outline'}
          onToggleOverlay={() =>
            setCompactDrawer((cur) => (cur === 'outline' ? 'none' : 'outline'))
          }
          resizer={
            <div
              id="outline-resizer"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize outline panel"
              aria-valuemin={200}
              aria-valuemax={380}
              aria-valuenow={outlineWidth}
              tabIndex={0}
              title="Drag to resize outline panel"
              onMouseDown={(e) => startResizerDrag(e, 'outline')}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setOutlineWidth((w) => Math.max(200, w - 16));
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  setOutlineWidth((w) => Math.min(380, w + 16));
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
          activeIndex={activeIdx}
          createdAtLabel={formatTimestamp(draft.createdAt)}
          updatedAtLabel={formatTimestamp(draft.updatedAt)}
          activeTab={leftRailTab}
          onChangeTab={setLeftRailTab}
          assetCount={assetIndex.totalCount}
          assetsPanel={
            <DocumentAssetsPanel
              assetIndex={assetIndex}
              currentDocId={draft.docId}
              isProseSection={activeSec.type === 'prose'}
              viewMode={assetViewMode}
              onChangeViewMode={handleChangeAssetViewMode}
              onUploadFiles={handleUploadAssets}
              onInsertAssets={handleInsertAssetsAtCursor}
              onJumpToUsage={focusSectionLine}
              onOpenDocument={(docId) => {
                const target = libraryItems.find((it) => it.id === docId);
                if (target) onSwitchLibraryItem(target);
              }}
              onRenameAsset={handleRenameAsset}
              onReplaceAsset={handleReplaceAsset}
              onSvgAction={handleSvgAssetAction}
              onRequestDeleteAsset={handleRequestDeleteAsset}
              onRequestDeleteAssets={handleRequestDeleteAssets}
              onRequestCleanUnused={handleRequestCleanUnused}
            />
          }
        />

        {/* Center Writing Surface */}
        <main
          id="writing-surface"
          className="flex-1 min-w-0 min-h-0 overflow-hidden px-space-3 sm:px-space-6 md:px-space-8 py-space-4 sm:py-space-6 flex flex-col bg-light-canvas dark:bg-dark-canvas"
        >
          <div
            className={`w-full flex-1 min-h-0 writing-column flex flex-col gap-space-4 sm:gap-space-6 ${
              paperWidth ? 'writing-column--paper' : ''
            }`}
          >
            {/* Section Header + Editor Options Popover */}
            <div className="shrink-0 flex flex-col gap-0.5 px-1 sm:px-9">
              <div className="flex items-end justify-between gap-space-3">
                <span
                  id="section-group-label"
                  className="text-label-sm text-light-primary dark:text-dark-primary"
                >
                  {sectionGroupText}
                </span>

                <div className="flex items-center gap-space-2 shrink-0">
                  <DocumentEditorOptions
                    isProse={activeSec.type === 'prose'}
                    paperWidth={paperWidth}
                    onTogglePaperWidth={() => setPaperWidth((p) => !p)}
                    showLineNumbers={showLineNumbers}
                    onToggleLineNumbers={() => setShowLineNumbers((p) => !p)}
                    autoWrap={autoWrap}
                    onToggleAutoWrap={() => setAutoWrap((p) => !p)}
                    sectionWordCount={sectionWordCount}
                    sectionLineCount={sectionLineCount}
                    totalRealisedWords={totalRealisedWords}
                  />
                </div>
              </div>

              <input
                id="section-title-input"
                type="text"
                aria-label="Section title"
                value={activeSec.label}
                onChange={(e) => {
                  const val = e.target.value;
                  updateDraft((prev) => ({
                    ...prev,
                    sections: prev.sections.map((s) =>
                      s.id === activeSec.id ? { ...s, label: val } : s
                    ),
                  }));
                }}
                className="w-full bg-transparent border-0 border-b border-transparent focus:border-border-default dark:focus:border-dark-primary focus:outline-none focus:ring-0 px-0 pt-0 pb-space-1 font-headline text-headline-lg text-light-deep dark:text-dark-deep placeholder:text-text-muted"
              />
            </div>

            <DocumentSectionPanels
              activeSection={activeSec}
              xrefTargets={xrefTargets}
              cover={draft.cover}
              onChangeCover={(nextCover) =>
                updateDraft((prev) => ({ ...prev, cover: nextCover }))
              }
              missingApprover={preflight.missingApprover}
              distributionRows={draft.distributionRows}
              onChangeDistributionRows={(rows) =>
                updateDraft((prev) => ({ ...prev, distributionRows: rows }))
              }
              distIncludePdf={distIncludePdf}
              onToggleDistIncludePdf={(checked) =>
                updateDraft((prev) => ({ ...prev, distIncludePdf: checked }))
              }
              revisionRows={draft.revisionRows}
              onChangeRevisionRows={(rows) =>
                updateDraft((prev) => ({ ...prev, revisionRows: rows }))
              }
              revIncludePdf={revIncludePdf}
              onToggleRevIncludePdf={(checked) =>
                updateDraft((prev) => ({ ...prev, revIncludePdf: checked }))
              }
              contentsSettings={contentsSettings}
              onChangeContentsSettings={(next) =>
                updateDraft((prev) => ({ ...prev, contentsSettings: next }))
              }
              backpageSettings={backpageSettings}
              onChangeBackpageSettings={(next) =>
                updateDraft((prev) => ({ ...prev, backpageSettings: next }))
              }
              assets={effectiveAssets}
              assetEntries={assetIndex.entries}
              assetViewMode={assetViewMode}
              onChangeAssetViewMode={handleChangeAssetViewMode}
              onChangeProseBody={(body, nextAssets) => {
                if (nextAssets !== undefined) {
                  onUpdateWorkspaceAssets(nextAssets);
                }
                updateDraft((prev) => ({
                  ...prev,
                  sections: prev.sections.map((s) =>
                    s.id === activeSec.id ? { ...s, body } : s
                  ),
                }));
              }}
              showLineNumbers={showLineNumbers}
              autoWrap={autoWrap}
              textareaRef={textareaRef}
              onRequestConfirm={onRequestConfirm}
            />

            {/* Collapsible Section Checks Strip */}
            <DocumentSectionChecks
              checks={activeChecks}
              expanded={checksExpanded}
              onToggleExpanded={() => setChecksExpanded((p) => !p)}
              onFix={(it) => applyCheckFix(activeSec, it)}
            />
          </div>
        </main>

        <A4PreviewPane
          sections={sections}
          activeId={activeSec.id}
          onSelectSection={(id) => {
            selectSection(id);
            if (isCompact) setCompactDrawer('none');
          }}
          cover={draft.cover}
          distributionRows={draft.distributionRows}
          revisionRows={draft.revisionRows}
          distIncludePdf={distIncludePdf}
          revIncludePdf={revIncludePdf}
          backpageSettings={backpageSettings}
          assets={effectiveAssets}
          previewZoom={previewZoom}
          onChangePreviewZoom={setPreviewZoom}
          widthPx={pagesWidth}
          autoHide={pagesAutoHide}
          onToggleAutoHide={() => setPagesAutoHide((p) => !p)}
          compact={isCompact}
          overlayOpen={compactDrawer === 'pages'}
          onToggleOverlay={() =>
            setCompactDrawer((cur) => (cur === 'pages' ? 'none' : 'pages'))
          }
          resizer={
            <div
              id="pages-resizer"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize preview panel"
              aria-valuemin={260}
              aria-valuemax={520}
              aria-valuenow={pagesWidth}
              tabIndex={0}
              title="Drag to resize preview panel"
              onMouseDown={(e) => startResizerDrag(e, 'pages')}
              onKeyDown={(e) => {
                if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  setPagesWidth((w) => Math.min(520, w + 16));
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  setPagesWidth((w) => Math.max(260, w - 16));
                }
              }}
              className="absolute inset-y-0 -left-1.5 z-10 w-1.5 cursor-col-resize bg-transparent hover:bg-light-primary/25 dark:hover:bg-dark-primary/25 active:bg-light-primary dark:active:bg-dark-primary focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary flex items-center justify-center group transition-colors duration-state-change"
            >
              <span
                className="w-0.5 h-8 rounded-full bg-border-default dark:bg-dark-surface-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-state-change"
                aria-hidden="true"
              />
            </div>
          }
          flow={flow}
          activeTab={rightRailTab}
          onChangeTab={setRightRailTab}
          exportCheckCount={totalChecks}
          exportPanel={
            <DocumentExportPanel
              draft={draft}
              sections={sections}
              printableSections={printableSectionsWithChecks}
              expandedPrintablePages={expandedPrintablePages}
              xrefIndex={exportXrefIndex}
              cover={draft.cover}
              distributionRows={draft.distributionRows}
              revisionRows={draft.revisionRows}
              backpageSettings={backpageSettings}
              assets={effectiveAssets}
              scopeMode={exportScopeMode}
              onChangeScopeMode={setExportScopeMode}
              selectedSectionId={effectiveExportSectionId}
              onChangeSelectedSectionId={setExportSectionId}
              pageRangeInput={exportPageRange}
              onChangePageRangeInput={setExportPageRange}
              scopeComputation={exportScopeComputation}
              onFixIssue={(sec, item) => {
                if (isCompact) setCompactDrawer('none');
                applyCheckFix(sec, item);
              }}
            />
          }
        />
      </div>

      <A4FlowMeasurer
        sections={printableDraftSections}
        cover={draft.cover}
        distributionRows={draft.distributionRows}
        revisionRows={draft.revisionRows}
        backpageSettings={backpageSettings}
        assets={effectiveAssets}
        onFlow={setFlow}
        onCoverFit={setCoverFit}
      />

      <CommandPaletteDialog
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        sections={sections}
        onSelectSection={selectSection}
        onFixIssue={applyCheckFix}
        onOpenExport={openExportTab}
        onTogglePagesRail={() => setPagesAutoHide((p) => !p)}
        onToggleOutlineRail={() => setOutlineAutoHide((p) => !p)}
        onChangePreviewZoom={(zoom) => {
          setRightRailTab('preview');
          setPreviewZoom(zoom);
        }}
        onCycleTheme={onCycleTheme}
        proseToolsEnabled={activeSec.type === 'prose'}
        onToggleLineNumbers={() => setShowLineNumbers((p) => !p)}
        onTogglePaperWidth={() => setPaperWidth((p) => !p)}
        onToggleAutoWrap={() => setAutoWrap((p) => !p)}
        libraryItems={libraryItems}
        currentDocId={draft.docId}
        currentCode={docCode}
        onSwitchLibraryItem={onSwitchLibraryItem}
      />

      <DocumentPrintRoot
        printPages={exportScopeComputation.printPages}
        expandedPrintablePages={expandedPrintablePages}
        sections={sections}
        cover={draft.cover}
        distributionRows={draft.distributionRows}
        revisionRows={draft.revisionRows}
        backpageSettings={backpageSettings}
        assets={effectiveAssets}
        xrefIndex={exportXrefIndex}
      />
    </div>
  );
}
