import { coverText } from '../utils/coverFields';
import { listXrefTargets } from '../utils/snippets';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ConfirmDialogConfig,
  DocumentSection,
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
import {
  applyDiagramPreset,
  decodeSvgDataUri,
  encodeSvgDataUri,
  sanitizeDiagramSvg,
  summarizeDiagramSvgIssues,
} from '../utils/diagramSvg';
import {
  deriveAltFromFilename,
  estimateBase64DataUriChars,
  extractInlineFiguresFromDraft,
  registerFigureAsset,
  validateFigureFile,
} from '../utils/figures';
import {
  buildInsertAssetMarkdown,
  deleteDocumentAsset,
  DocumentAssetEntry,
  indexDocumentAssets,
  insertMarkdownBlockAtPosition,
  removeUnusedDocumentAssets,
  renameDocumentAsset,
  replaceDocumentAsset,
} from '../utils/figureAssets';
import {
  checkLocalStorageBudgetForChars,
  formatTimestamp,
  saveActiveFormalDraft,
} from '../utils/storage';
import { getPrintableSections } from '../utils/exportFiles';
import { DocumentFlow, expandSectionsToA4Pages } from '../utils/markdownTable';
import { useCompactViewport } from '../hooks/useCompactViewport';
import { A4FlowMeasurer } from './A4FlowMeasurer';
import { A4PreviewPane, PreviewMode } from './A4PreviewPane';
import { CommandPaletteDialog } from './CommandPaletteDialog';
import { DocumentAssetsPanel } from './DocumentAssetsPanel';
import { DocumentOutlineRail } from './DocumentOutlineRail';
import { DocumentSectionPanels } from './DocumentSectionPanels';
import { ExportDialog } from './ExportDialog';
import { DocumentEditorOptions } from './DocumentEditorOptions';
import { DocumentEditorTopBar } from './DocumentEditorTopBar';
import { DocumentSectionChecks } from './DocumentSectionChecks';

interface DocumentEditorProps {
  initialDraft: FormalDocumentDraft;
  libraryItems: WorkspaceItem[];
  onUpdateLibraryItems: (items: WorkspaceItem[]) => void;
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
  onUpdateLibraryItems,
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
  const [outlineWidth, setOutlineWidth] = useState(228);
  const [pagesWidth, setPagesWidth] = useState(352);
  const [outlineAutoHide, setOutlineAutoHide] = useState(false);
  const [pagesAutoHide, setPagesAutoHide] = useState(false);
  const isCompact = useCompactViewport();
  const [compactDrawer, setCompactDrawer] = useState<'none' | 'outline' | 'pages'>('none');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('single');
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [showLineNumbers, setShowLineNumbers] = useState(false);
  const [paperWidth, setPaperWidth] = useState(false);
  const [autoWrap, setAutoWrap] = useState(true);
  const [checksExpanded, setChecksExpanded] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const skipNextSyncRef = useRef(true);

  useEffect(() => {
    skipNextSyncRef.current = true;
    setDraft(extractInlineFiguresFromDraft(initialDraft).draft);
  }, [initialDraft.docId]);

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

  const basePreflight = useMemo(
    () =>
      runDocumentPreflight({
        cover: draft.cover,
        sections: draft.sections,
        distributionRows: draft.distributionRows,
        revisionRows: draft.revisionRows,
        distIncludePdf,
        revIncludePdf,
        assets: draft.assets,
      }),
    [
      draft.cover,
      draft.sections,
      draft.distributionRows,
      draft.revisionRows,
      draft.assets,
      distIncludePdf,
      revIncludePdf,
    ]
  );
  const preflight = useMemo(
    () => addCoverOverflowIssues(addPageOverflowIssues(basePreflight, flowedPages), coverFit),
    [basePreflight, flowedPages, coverFit]
  );

  const xrefTargets = useMemo(() => listXrefTargets(draft.sections), [draft.sections]);
  const assetIndex = useMemo(
    () => indexDocumentAssets(draft.sections, draft.assets),
    [draft.sections, draft.assets]
  );
  const sections = preflight.sectionsWithChecks;
  const allIssues = preflight.allIssues;
  const activeIdx = Math.max(
    0,
    sections.findIndex((s) => s.id === draft.activeId)
  );
  const activeSec = sections[activeIdx] || sections[0];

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
      updateDraft((prev) => {
        let nextAssets = prev.assets;
        const nextSections = prev.sections.map((s) => {
          if (s.id !== sec.id) return s;
          const fixed = applyDraftLineFix(s.body, nextAssets, item);
          nextAssets = fixed.assets;
          return { ...s, body: fixed.body };
        });
        return {
          ...prev,
          sections: nextSections,
          ...(nextAssets ? { assets: nextAssets } : {}),
        };
      });
      return;
    }

    if (typeof item.lineIdx === 'number') {
      focusSectionLine(sec.id, item.lineIdx);
    }
  };

  const readFileAsDataUri = (file: File) =>
    new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error(`Could not read "${file.name}".`));
      reader.readAsDataURL(file);
    });

  const handleUploadAssets = async (
    fileList: FileList | File[]
  ): Promise<{ ok: boolean; message?: string; error?: string }> => {
    const files = Array.from(fileList);
    if (files.length === 0) return { ok: false };

    let totalEstimatedChars = 0;
    for (const file of files) {
      const check = validateFigureFile(file);
      if (!check.ok) {
        return { ok: false, error: check.error || 'Unsupported figure file.' };
      }
      totalEstimatedChars += estimateBase64DataUriChars(file.size);
    }
    const budgetCheck = checkLocalStorageBudgetForChars(totalEstimatedChars * 2);
    if (!budgetCheck.ok) {
      return {
        ok: false,
        error: budgetCheck.error || 'Not enough offline browser storage to upload file.',
      };
    }

    try {
      const encoded = await Promise.all(
        files.map(async (f) => ({
          name: f.name,
          alt: deriveAltFromFilename(f.name),
          dataUri: await readFileAsDataUri(f),
        }))
      );
      let addedCount = 0;
      let reusedCount = 0;
      let previewAssets = draft.assets;
      for (const item of encoded) {
        const reg = registerFigureAsset({
          name: item.name,
          alt: item.alt,
          dataUri: item.dataUri,
          assets: previewAssets,
        });
        previewAssets = reg.assets;
        if (reg.reused) reusedCount += 1;
        else addedCount += 1;
      }
      updateDraft((prev) => {
        let nextAssets = prev.assets;
        for (const item of encoded) {
          const reg = registerFigureAsset({
            name: item.name,
            alt: item.alt,
            dataUri: item.dataUri,
            assets: nextAssets,
          });
          nextAssets = reg.assets;
        }
        return { ...prev, ...(nextAssets ? { assets: nextAssets } : {}) };
      });
      const message =
        addedCount > 0 && reusedCount > 0
          ? `Uploaded ${addedCount} file${addedCount === 1 ? '' : 's'} (${reusedCount} already existed).`
          : addedCount > 0
            ? `Uploaded ${addedCount} file${addedCount === 1 ? '' : 's'}.`
            : `${reusedCount === 1 ? 'File is' : 'Files are'} already uploaded in this document.`;
      return { ok: true, message };
    } catch {
      return { ok: false, error: 'Could not read the selected file. Please try again.' };
    }
  };

  const handleInsertAssetsAtCursor = (entries: DocumentAssetEntry[]) => {
    if (activeSec.type !== 'prose' || entries.length === 0) return;
    const snippet = buildInsertAssetMarkdown(entries);
    if (!snippet) return;
    const ta = textareaRef.current;
    const currentBody = activeSec.body || '';
    const selStart = ta ? ta.selectionStart : currentBody.length;
    const selEnd = ta ? ta.selectionEnd : currentBody.length;
    const { nextBody, nextCursorPos } = insertMarkdownBlockAtPosition(
      currentBody,
      selStart,
      selEnd,
      snippet
    );
    updateDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) =>
        s.id === activeSec.id ? { ...s, body: nextBody } : s
      ),
    }));
    if (isCompact) setCompactDrawer('none');
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.setSelectionRange(nextCursorPos, nextCursorPos);
    });
  };

  const handleRenameAsset = (
    oldId: string,
    newName: string
  ): { ok: boolean; message?: string; error?: string } => {
    const res = renameDocumentAsset(draft.sections, draft.assets, oldId, newName);
    if (!res.ok) return { ok: false, error: res.error };
    if (res.newId === oldId) return { ok: true };
    updateDraft((prev) => {
      const applied = renameDocumentAsset(prev.sections, prev.assets, oldId, newName);
      if (!applied.ok) return prev;
      return { ...prev, sections: applied.sections, assets: applied.assets };
    });
    const refNote =
      res.updatedRefs > 0
        ? ` and updated ${res.updatedRefs} reference${res.updatedRefs === 1 ? '' : 's'}`
        : '';
    return { ok: true, message: `Renamed to "${res.newId}"${refNote}.` };
  };

  const handleReplaceAsset = async (
    assetId: string,
    file: File
  ): Promise<{ ok: boolean; message?: string; error?: string }> => {
    const check = validateFigureFile(file);
    if (!check.ok) return { ok: false, error: check.error || 'Unsupported figure file.' };

    const oldChars = draft.assets?.[assetId]?.length || 0;
    const estimatedNextChars = estimateBase64DataUriChars(file.size);
    const netDeltaChars = Math.max(0, estimatedNextChars - oldChars);
    if (netDeltaChars > 0) {
      const budgetCheck = checkLocalStorageBudgetForChars(netDeltaChars * 2);
      if (!budgetCheck.ok) {
        return {
          ok: false,
          error: budgetCheck.error || 'Not enough offline browser storage to replace file.',
        };
      }
    }

    try {
      const dataUri = await readFileAsDataUri(file);
      const preview = replaceDocumentAsset(draft.sections, draft.assets, assetId, dataUri);
      if (!preview) return { ok: false, error: `Asset "${assetId}" was not found.` };

      updateDraft((prev) => {
        const applied = replaceDocumentAsset(prev.sections, prev.assets, assetId, dataUri);
        if (!applied) return prev;
        return { ...prev, sections: applied.sections, assets: applied.assets };
      });

      if (preview.extensionChanged) {
        const refNote =
          preview.updatedRefs > 0
            ? ` and updated ${preview.updatedRefs} reference${preview.updatedRefs === 1 ? '' : 's'}`
            : '';
        return {
          ok: true,
          message: `Replaced "${assetId}" with "${preview.nextId}"${refNote}.`,
        };
      }
      return { ok: true, message: `Replaced "${assetId}" in place.` };
    } catch {
      return { ok: false, error: `Could not read "${file.name}". Please try again.` };
    }
  };

  const handleSvgAssetAction = (
    assetId: string,
    mode: 'sanitize' | 'preset'
  ): { ok: boolean; message?: string; error?: string } => {
    const currentUri = draft.assets?.[assetId];
    if (!currentUri) return { ok: false, error: `Asset "${assetId}" was not found.` };
    const decoded = decodeSvgDataUri(currentUri);
    if (!decoded) return { ok: false, error: `"${assetId}" is not a readable SVG file.` };

    const result = mode === 'preset' ? applyDiagramPreset(decoded) : sanitizeDiagramSvg(decoded);
    if (!result.svg) {
      return {
        ok: false,
        error: `"${assetId}" has no usable SVG root (${summarizeDiagramSvgIssues(result.issues) || 'invalid SVG'}).`,
      };
    }

    const nextUri = encodeSvgDataUri(result.svg);
    updateDraft((prev) => {
      if (!prev.assets || !Object.prototype.hasOwnProperty.call(prev.assets, assetId)) return prev;
      return { ...prev, assets: { ...prev.assets, [assetId]: nextUri } };
    });

    const summary = summarizeDiagramSvgIssues(result.issues);
    if (mode === 'preset') {
      return {
        ok: true,
        message: summary
          ? `Diagram preset applied to "${assetId}" (removed ${summary}).`
          : `Diagram preset applied to "${assetId}".`,
      };
    }
    return {
      ok: true,
      message: summary
        ? `Sanitized "${assetId}" (removed ${summary}).`
        : `"${assetId}" is already compliant with E05 §5.6.4.`,
    };
  };

  const handleRequestDeleteAsset = (entry: DocumentAssetEntry) => {
    const usageNote =
      entry.totalUsages > 0
        ? ` It is referenced ${entry.totalUsages} time${entry.totalUsages === 1 ? '' : 's'} (${entry.usages.map((u) => u.sectionLabel).join(', ')}). Deleting it will flag those links until updated or removed.`
        : ' It is not referenced in any section.';
    onRequestConfirm({
      title: 'Delete uploaded file',
      message: `Delete "${entry.id}" from this document?${usageNote}`,
      confirmLabel: 'Delete file',
      onConfirm: () => {
        updateDraft((prev) => {
          const nextAssets = deleteDocumentAsset(prev.assets, entry.id);
          const { assets: _ignored, ...rest } = prev;
          return nextAssets ? { ...rest, assets: nextAssets } : rest;
        });
      },
    });
  };

  const handleRequestCleanUnused = () => {
    const count = assetIndex.unusedCount;
    if (count === 0) return;
    onRequestConfirm({
      title: 'Clean up unused files',
      message: `Remove ${count} unused uploaded file${count === 1 ? '' : 's'} from this document? Referenced figures will not be affected.`,
      confirmLabel: `Remove ${count} unused`,
      onConfirm: () => {
        updateDraft((prev) => {
          const { assets: nextAssets } = removeUnusedDocumentAssets(prev.sections, prev.assets);
          const { assets: _ignored, ...rest } = prev;
          return nextAssets ? { ...rest, assets: nextAssets } : rest;
        });
      },
    });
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

  const docTitle = coverText(draft.cover, 'cov-title') || 'Untitled document';
  const docCode = coverText(draft.cover, 'cov-id');
  const docStatus = (draft.cover['cov-status'] || 'Draft').trim();
  const sectionGroupText =
    activeSec.group === 'chapters'
      ? `Chapter ${activeSec.num}`
      : activeSec.group === 'front'
        ? 'Front matter'
        : 'Back matter';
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
        themeMode={themeMode}
        onBackHome={onBackHome}
        onOpenCover={() => selectSection('cover')}
        onOpenPalette={() => setPaletteOpen(true)}
        onCycleTheme={onCycleTheme}
        onOpenExport={() => setExportOpen(true)}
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
              isProseSection={activeSec.type === 'prose'}
              onUploadFiles={handleUploadAssets}
              onInsertAssets={handleInsertAssetsAtCursor}
              onJumpToUsage={focusSectionLine}
              onRenameAsset={handleRenameAsset}
              onReplaceAsset={handleReplaceAsset}
              onSvgAction={handleSvgAssetAction}
              onRequestDeleteAsset={handleRequestDeleteAsset}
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
              assets={draft.assets}
              assetEntries={assetIndex.entries}
              onChangeProseBody={(body, nextAssets) =>
                updateDraft((prev) => ({
                  ...prev,
                  sections: prev.sections.map((s) =>
                    s.id === activeSec.id ? { ...s, body } : s
                  ),
                  ...(nextAssets !== undefined ? { assets: nextAssets } : {}),
                }))
              }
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
          assets={draft.assets}
          previewMode={previewMode}
          onChangePreviewMode={setPreviewMode}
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
              aria-label="Resize page preview panel"
              aria-valuemin={260}
              aria-valuemax={520}
              aria-valuenow={pagesWidth}
              tabIndex={0}
              title="Drag to resize page preview panel"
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
        />
      </div>

      <A4FlowMeasurer
        sections={printableDraftSections}
        cover={draft.cover}
        distributionRows={draft.distributionRows}
        revisionRows={draft.revisionRows}
        backpageSettings={backpageSettings}
        assets={draft.assets}
        onFlow={setFlow}
        onCoverFit={setCoverFit}
      />

      <CommandPaletteDialog
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        sections={sections}
        onSelectSection={selectSection}
        onFixIssue={applyCheckFix}
        onOpenExport={() => setExportOpen(true)}
        onTogglePagesRail={() => setPagesAutoHide((p) => !p)}
        onToggleOutlineRail={() => setOutlineAutoHide((p) => !p)}
        onChangePreviewMode={setPreviewMode}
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

      <ExportDialog
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        draft={draft}
        sections={sections}
        cover={draft.cover}
        distributionRows={draft.distributionRows}
        revisionRows={draft.revisionRows}
        backpageSettings={backpageSettings}
        allIssues={allIssues}
        onFixIssue={applyCheckFix}
        flow={flow}
      />
    </div>
  );
}
