import { activateSkipLink } from '../utils/skipLink';
import { coverText } from '../utils/coverFields';
import { listXrefTargets } from '../utils/snippets';
import { getUntitledFolioTitle } from '../utils/nomenclature';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AuthoringMode,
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
import {
  isReviewWatermarkEligibleStatus,
  resolveShowReviewWatermark,
  resolveShowRunningHeaderSection,
} from '../utils/documentFrame';
import { computeDocumentExportScope, ExportScopeMode } from '../utils/exportScope';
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
import { DocumentFlow, expandSectionsToA4Pages } from '../utils/markdownTable';
import { useCompactViewport } from '../hooks/useCompactViewport';
import { useDocumentAssets } from '../hooks/useDocumentAssets';
import { A4FlowMeasurer } from './A4FlowMeasurer';
import { A4PreviewPane } from './A4PreviewPane';
import { DocumentAssetsPanel } from './DocumentAssetsPanel';
import { DocumentExportPanel, DocumentPrintRoot } from './DocumentExportPanel';
import { DocumentOutlineRail } from './DocumentOutlineRail';
import { DocumentSectionPanels } from './DocumentSectionPanels';
import { DocumentEditorOptions } from './DocumentEditorOptions';
import { EditorCompactHeader } from './EditorSidebarChrome';
import { PreflightCheckGroup, WorkbenchPreflightPanel } from './WorkbenchPreflightPanel';
import { WorkbenchRightSidebar } from './WorkbenchRightSidebar';
import { WorkbenchSidebar } from './WorkbenchSidebar';

interface DocumentEditorProps {
  initialDraft: FormalDocumentDraft;
  libraryItems: WorkspaceItem[];
  workspaceAssets: FigureAssetMap;
  onUpdateWorkspaceAssets: (next: FigureAssetMap) => void;
  onUpdateLibraryItems: (items: WorkspaceItem[]) => void;
  onPersistLibraryItems: (items: WorkspaceItem[]) => void;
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
  onCreateFolio,
  onDuplicateFolios,
  onExportFoliosJson,
  onDeleteFolios,
  themeMode,
  onCycleTheme,
  onRequestConfirm,
}: DocumentEditorProps) {
  const [draft, setDraft] = useState<FormalDocumentDraft>(
    () => extractInlineFiguresFromDraft(initialDraft).draft
  );
  const [sidebarState, setSidebarState] = useState<WorkbenchSidebarState>(
    INITIAL_WORKBENCH_SIDEBAR_STATE
  );
  const [sidebarDrawerWidth, setSidebarDrawerWidth] = useState(260);
  const [exportScopeMode, setExportScopeMode] = useState<ExportScopeMode>('all');
  const [exportSectionId, setExportSectionId] = useState<string>(
    () => initialDraft.sections[0]?.id || 'cover'
  );
  const [exportPageRange, setExportPageRange] = useState<string>('1');
  const [rightSidebarState, setRightSidebarState] = useState<WorkbenchRightSidebarState>(
    INITIAL_RIGHT_SIDEBAR_STATE
  );
  const [pagesWidth, setPagesWidth] = useState(420);
  const isCompact = useCompactViewport();
  const [compactDrawer, setCompactDrawer] = useState<'none' | 'sidebar' | 'pages'>('none');
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [showLineNumbers, setShowLineNumbers] = useState(true);
  const [paperWidth, setPaperWidth] = useState(false);
  const [autoWrap, setAutoWrap] = useState(true);
  const [assetViewMode, setAssetViewMode] = useState<AssetViewMode>(() =>
    getSavedAssetViewMode()
  );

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

  // Global keyboard shortcut: Cmd/Ctrl + K opens Omnisearch; Escape closes compact drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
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
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [compactDrawer, isCompact]);

  const distIncludePdf = draft.distIncludePdf ?? true;
  const revIncludePdf = draft.revIncludePdf ?? true;
  const contentsSettings = draft.contentsSettings ?? DEFAULT_CONTENTS;
  const backpageSettings = draft.backpageSettings ?? DEFAULT_BACKPAGE;
  const showRunningHeaderSection = resolveShowRunningHeaderSection(draft);
  const docStatus = (draft.cover['cov-status'] || 'Draft').trim();
  const reviewWatermarkDisabled = !isReviewWatermarkEligibleStatus(docStatus);
  const showReviewWatermark = resolveShowReviewWatermark(draft, docStatus);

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
        reviewWatermarkEnabled: showReviewWatermark,
      }),
    [
      draft.cover,
      draft.sections,
      draft.distributionRows,
      draft.revisionRows,
      effectiveAssets,
      distIncludePdf,
      revIncludePdf,
      showReviewWatermark,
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

  const openRightTab = (panel: WorkbenchRightPanel) => {
    if (isCompact) {
      if (compactDrawer === 'pages' && rightSidebarState.activePanel === panel) {
        setCompactDrawer('none');
        return;
      }
      setRightSidebarState((prev) => openRightSidebarPanel(prev, panel));
      setCompactDrawer('pages');
      return;
    }
    setRightSidebarState((prev) => openRightSidebarPanel(prev, panel));
  };

  const openExportPanel = () => openRightTab('export');
  const openPreflightPanel = () => openRightTab('preflight');
  const openPreviewDrawer = () => openRightTab('preview');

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

  const insertTableSnippet = () => {
    if (!activeSec || activeSec.type !== 'prose') return;
    const snippet =
      '\n\nTable: Summary table\n\n| Column | Value |\n| --- | --- |\n| Item | Detail |\n\nSource: Internal register.\n';
    updateDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === activeSec.id ? { ...s, body: `${s.body.trimEnd()}${snippet}` } : s
      ),
    }));
  };

  const docTitle = coverText(draft.cover, 'cov-title') || getUntitledFolioTitle('Formal Document');
  const docCode = coverText(draft.cover, 'cov-id');
  const docVersion = coverText(draft.cover, 'cov-version') || 'v0.1.0';
  const sectionGroupText =
    activeSec.group === 'chapters'
      ? `Chapter ${activeSec.num}`
      : activeSec.group === 'front'
        ? 'Front sections'
        : 'Back sections';
  const totalChecks = allIssues.length;

  const preflightGroups = useMemo<PreflightCheckGroup[]>(() => {
    return sections
      .filter((sec) => (sec.checkItems?.length || 0) > 0)
      .map((sec) => ({
        id: sec.id,
        label: sec.num ? `Ch. ${sec.num} · ${sec.label}` : sec.label,
        isCurrent: sec.id === activeSec.id,
        items: (sec.checkItems || []).map((item) => ({
          issue: item,
          onFix: () => {
            if (isCompact) setCompactDrawer('none');
            applyCheckFix(sec, item);
          },
        })),
      }));
  }, [sections, activeSec.id, isCompact]);

  const omnisearchEntries = useMemo<OmnisearchEntry[]>(() => {
    const entries: OmnisearchEntry[] = [];

    if (allIssues.length > 0) {
      const top = allIssues[0];
      entries.push({
        id: 'action-fix-top',
        group: 'actions',
        title: 'Fix top preflight check',
        badge: top.item.standard || 'Check',
        badgeTone: 'warning',
        searchText: `${top.item.msg} ${top.sec.label} preflight fix warning`,
        onSelect: () => applyCheckFix(top.sec, top.item),
      });
    }

    entries.push({
      id: 'action-open-preflight',
      group: 'actions',
      title: 'Review preflight checks',
      badge: allIssues.length > 0 ? `${allIssues.length}` : 'Pass',
      badgeTone: allIssues.length > 0 ? 'warning' : 'muted',
      searchText: 'preflight checks normative compliance inspect',
      onSelect: openPreflightPanel,
    });

    entries.push({
      id: 'action-export-pdf',
      group: 'actions',
      title: 'Print to digital PDF',
      badge: 'Export',
      searchText: 'export pdf print digital press',
      onSelect: openExportPanel,
    });

    if (activeSec.type === 'prose') {
      entries.push({
        id: 'action-insert-table',
        group: 'actions',
        title: 'Insert Table',
        badge: 'E05',
        searchText: 'table insert markdown source',
        onSelect: insertTableSnippet,
      });
    }

    entries.push(
      {
        id: 'action-add-chapter',
        group: 'actions',
        title: 'Add chapter',
        badge: '+ New',
        searchText: 'chapter section add new',
        onSelect: () => handleAddSection('chapter'),
      },
      {
        id: 'action-add-appendix',
        group: 'actions',
        title: 'Add appendix',
        badge: '+ New',
        searchText: 'appendix section add new',
        onSelect: () => handleAddSection('appendix'),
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
        subtitle: item.mode === '16:9 Presentation' ? '16:9 Deck' : 'A4 Document',
        searchText: `${item.code} ${item.title} ${item.mode} ${item.status}`,
        onSelect: () => {
          if (item.id !== draft.docId) onSwitchLibraryItem(item);
        },
      });
    });

    sections.forEach((sec) => {
      entries.push({
        id: `section-${sec.id}`,
        group: 'clauses',
        code: sec.num ? `Ch ${sec.num}` : sec.group === 'front' ? 'Front' : 'Back',
        title: sec.label,
        badge: sec.checks?.length
          ? `${sec.checks.length} check${sec.checks.length === 1 ? '' : 's'}`
          : undefined,
        searchText: `${sec.label} ${sec.num || ''} ${sec.group} ${sec.id}`,
        onSelect: () => selectSection(sec.id),
      });
    });

    [...exportXrefIndex.anchors.values()].forEach((anchor) => {
      entries.push({
        id: `xref-${anchor.id}`,
        group: 'clauses',
        code: anchor.label,
        title: anchor.title || anchor.label,
        subtitle: `Page ${anchor.pageNum}`,
        searchText: `${anchor.id} ${anchor.label} ${anchor.title} ${anchor.kind}`,
        onSelect: () => {
          if (typeof anchor.lineIdx === 'number') {
            focusSectionLine(anchor.sectionId, anchor.lineIdx);
          } else {
            selectSection(anchor.sectionId);
          }
        },
      });
    });

    assetIndex.entries.forEach((entry) => {
      const firstUsage = entry.usages[0];
      entries.push({
        id: `fig-${entry.id}`,
        group: 'figures',
        code: entry.id,
        title: firstUsage ? `Used in ${firstUsage.sectionLabel}` : 'Unused workspace figure',
        badge: entry.format.toUpperCase(),
        searchText: `${entry.id} ${entry.format} figure asset ${firstUsage?.sectionLabel || ''}`,
        targetPanel: firstUsage ? undefined : 'figures',
        onSelect: () => {
          if (firstUsage) {
            focusSectionLine(firstUsage.sectionId, firstUsage.lineIdx);
          }
        },
      });
    });

    return entries;
  }, [
    allIssues,
    activeSec,
    themeMode,
    libraryItems,
    draft.docId,
    sections,
    exportXrefIndex,
    assetIndex.entries,
  ]);

  return (
    <div className="pw-print-shell flex-1 min-h-0 overflow-hidden flex flex-col bg-light-canvas text-light-on-canvas dark:bg-dark-canvas dark:text-dark-on-canvas font-body transition-colors duration-state-change ease-state-change">
      <div
        className="irvantri-accent-bar h-0.5 w-full bg-brand-accent shrink-0"
        aria-hidden="true"
      />

      <a
        href="#writing-surface"
        onClick={(e) => activateSkipLink(e, 'writing-surface')}
        className="sr-only focus:not-sr-only focus:fixed focus:top-space-2 focus:left-space-2 focus:z-50 focus:px-space-4 focus:py-space-2 focus:bg-light-primary focus:text-light-on-primary focus:rounded-sm"
      >
        Skip to writing surface
      </a>

      {/* Compact (< 1024 px) drawer bar only; desktop is sidebar-first with zero top bar */}
      {isCompact && (
        <EditorCompactHeader
          kind="document"
          folioTitle={docTitle}
          folioStatus={docStatus}
          totalChecks={totalChecks}
          leftDrawerOpen={compactDrawer === 'sidebar'}
          rightDrawerOpen={compactDrawer === 'pages'}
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
            selectSection('cover');
            setCompactDrawer('none');
          }}
          onOpenPreview={openPreviewDrawer}
          onOpenExport={openExportPanel}
        />
      )}

      {/* Main 3-Pane Workspace */}
      <div className="flex-1 flex min-h-0 overflow-x-clip overflow-y-hidden relative">
        {isCompact && compactDrawer !== 'none' && (
          <div
            aria-hidden="true"
            onClick={() => setCompactDrawer('none')}
            className="absolute inset-0 z-20 bg-light-deep/25 dark:bg-black/50"
          />
        )}

        <WorkbenchSidebar
          kind="document"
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
            title: docTitle,
            code: docCode || 'Unassigned',
            version: docVersion,
            status: docStatus,
            owner: coverText(draft.cover, 'cov-owner'),
            issueDate: coverText(draft.cover, 'cov-date'),
            nextReview: coverText(draft.cover, 'cov-next-review'),
            classification: coverText(draft.cover, 'cov-classification'),
            editButtonLabel: 'Edit Cover metadata',
            onEditMetadata: () => selectSection('cover'),
          }}
          outlineTitle="Outline"
          outlinePositionLabel={`${activeIdx + 1}/${sections.length}`}
          outlinePanel={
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
              createdAtLabel={formatTimestamp(draft.createdAt)}
              updatedAtLabel={formatTimestamp(draft.updatedAt)}
            />
          }
          libraryItems={libraryItems}
          currentFolioId={draft.docId}
          onSwitchLibraryItem={onSwitchLibraryItem}
          onCreateFolio={onCreateFolio}
          onDuplicateFolios={onDuplicateFolios}
          onExportFoliosJson={onExportFoliosJson}
          onDeleteFolios={onDeleteFolios}
          figuresCount={assetIndex.totalCount}
          figuresPanel={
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
          omnisearchEntries={omnisearchEntries}
        />

        {/* Center Writing Surface */}
        <main
          id="writing-surface"
          tabIndex={-1}
          className="focus:outline-none flex-1 min-w-0 min-h-0 overflow-hidden px-space-4 sm:px-space-8 py-space-5 sm:py-space-6 flex flex-col bg-light-surface dark:bg-dark-canvas"
        >
          <div
            className={`w-full flex-1 min-h-0 writing-column flex flex-col gap-space-4 sm:gap-space-5 ${
              paperWidth ? 'writing-column--paper' : ''
            }`}
          >
            {/* Chapter Title & Subtle Telemetry */}
            <div className="shrink-0 flex flex-col gap-space-1">
              <div className="flex items-center justify-between gap-space-4">
                <span
                  id="section-group-label"
                  className="font-code text-[12px] leading-[18px] text-light-primary dark:text-dark-primary"
                >
                  {sectionGroupText}
                </span>

                <div className="flex items-center gap-space-2 shrink-0">
                  <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted tabular-nums whitespace-nowrap">
                    {activeSec.type === 'prose'
                      ? `${sectionWordCount} words · ${sectionLineCount} lines`
                      : `${totalRealisedWords} words`}
                  </span>
                  <DocumentEditorOptions
                    isProse={activeSec.type === 'prose'}
                    paperWidth={paperWidth}
                    onTogglePaperWidth={() => setPaperWidth((p) => !p)}
                    showLineNumbers={showLineNumbers}
                    onToggleLineNumbers={() => setShowLineNumbers((p) => !p)}
                    autoWrap={autoWrap}
                    onToggleAutoWrap={() => setAutoWrap((p) => !p)}
                    showRunningHeaderSection={showRunningHeaderSection}
                    onToggleRunningHeaderSection={() =>
                      updateDraft((prev) => ({
                        ...prev,
                        showRunningHeaderSection: !resolveShowRunningHeaderSection(prev),
                      }))
                    }
                    showReviewWatermark={showReviewWatermark}
                    onToggleReviewWatermark={() =>
                      updateDraft((prev) => ({
                        ...prev,
                        showReviewWatermark: !resolveShowReviewWatermark(
                          prev,
                          (prev.cover['cov-status'] || 'Draft').trim()
                        ),
                      }))
                    }
                    reviewWatermarkDisabled={reviewWatermarkDisabled}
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
                className="w-full bg-transparent border-0 border-b border-transparent focus:border-border-default dark:focus:border-dark-primary focus:outline-none focus:ring-0 px-0 pt-0 pb-0.5 font-headline text-[22px] leading-[28px] tracking-[-0.25px] font-bold text-light-deep dark:text-dark-deep placeholder:text-text-muted"
              />
            </div>

            <DocumentSectionPanels
              activeSection={activeSec}
              xrefTargets={xrefTargets}
              cover={draft.cover}
              onChangeCover={(nextCover) =>
                updateDraft((prev) => {
                  const nextStatus = (nextCover['cov-status'] || '').trim();
                  // E02 §5.3.4: the watermark never carries into an Approved or
                  // Deprecated release, even if it was switched on earlier (#185).
                  const clearWatermark =
                    prev.showReviewWatermark === true &&
                    !isReviewWatermarkEligibleStatus(nextStatus);
                  return {
                    ...prev,
                    cover: nextCover,
                    ...(clearWatermark ? { showReviewWatermark: false } : {}),
                  };
                })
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
          </div>
        </main>

        <WorkbenchRightSidebar
          kind="document"
          state={rightSidebarState}
          onChangeState={setRightSidebarState}
          drawerWidth={pagesWidth}
          onChangeDrawerWidth={setPagesWidth}
          minWidth={300}
          maxWidth={560}
          compact={isCompact}
          compactOpen={compactDrawer === 'pages'}
          onCloseCompact={() => setCompactDrawer('none')}
          folioCode={docCode || 'Unassigned'}
          folioStatus={docStatus}
          onEditMetadata={() => selectSection('cover')}
          previewPanel={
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
              showRunningHeaderSection={showRunningHeaderSection}
              showReviewWatermark={showReviewWatermark}
              assets={effectiveAssets}
              previewZoom={previewZoom}
              onChangePreviewZoom={setPreviewZoom}
              flow={flow}
            />
          }
          preflightCheckCount={totalChecks}
          preflightPanel={
            <WorkbenchPreflightPanel
              kind="document"
              totalChecks={totalChecks}
              groups={preflightGroups}
              readyNote={
                docStatus === 'Approved'
                  ? 'Ready for digital and press PDF export.'
                  : 'Ready for digital PDF export. Set status to Approved for press PDF.'
              }
              onOpenExport={openExportPanel}
            />
          }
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
              showRunningHeaderSection={showRunningHeaderSection}
              showReviewWatermark={showReviewWatermark}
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
              onOpenPreflight={openPreflightPanel}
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

      <DocumentPrintRoot
        printPages={exportScopeComputation.printPages}
        expandedPrintablePages={expandedPrintablePages}
        sections={sections}
        cover={draft.cover}
        distributionRows={draft.distributionRows}
        revisionRows={draft.revisionRows}
        backpageSettings={backpageSettings}
        showRunningHeaderSection={showRunningHeaderSection}
        showReviewWatermark={showReviewWatermark}
        assets={effectiveAssets}
        xrefIndex={exportXrefIndex}
      />
    </div>
  );
}
