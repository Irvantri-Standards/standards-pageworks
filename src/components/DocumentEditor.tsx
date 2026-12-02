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
  countRealisedDocumentWords,
  countWordsInText,
  runDocumentPreflight,
  stripMarkdownSyntaxForWords,
} from '../utils/preflight';
import { formatTimestamp, saveActiveFormalDraft } from '../utils/storage';
import { getThemeTooltip } from '../utils/theme';
import { A4PreviewPane, PreviewMode } from './A4PreviewPane';
import { CommandPaletteDialog } from './CommandPaletteDialog';
import { DocumentOutlineRail } from './DocumentOutlineRail';
import { DocumentSectionPanels } from './DocumentSectionPanels';
import { ExportDialog } from './ExportDialog';
import {
  ArrowLeftIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  IrvantriLogo,
  SearchIcon,
  ThemeIcon,
} from './Icons';
import { StatusBadge } from './StatusBadge';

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
  const [draft, setDraft] = useState<FormalDocumentDraft>(initialDraft);
  const [outlineWidth, setOutlineWidth] = useState(228);
  const [pagesWidth, setPagesWidth] = useState(352);
  const [outlineAutoHide, setOutlineAutoHide] = useState(false);
  const [pagesAutoHide, setPagesAutoHide] = useState(false);
  const [previewMode, setPreviewMode] = useState<PreviewMode>('single');
  const [previewZoom, setPreviewZoom] = useState<number>(1);
  const [showLineNumbers, setShowLineNumbers] = useState(false);
  const [paperWidth, setPaperWidth] = useState(false);
  const [autoWrap, setAutoWrap] = useState(true);
  const [editorOptsOpen, setEditorOptsOpen] = useState(false);
  const [checksExpanded, setChecksExpanded] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const editorOptsRef = useRef<HTMLDivElement>(null);

  const skipNextSyncRef = useRef(true);

  useEffect(() => {
    skipNextSyncRef.current = true;
    setDraft(initialDraft);
  }, [initialDraft.docId]);

  useEffect(() => {
    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }
    const updatedLib = saveActiveFormalDraft(draft);
    onUpdateLibraryItems(updatedLib);
  }, [draft, onUpdateLibraryItems]);

  // Keep draft updater pure; persistence and library sync run after commit
  const updateDraft = (updater: (prev: FormalDocumentDraft) => FormalDocumentDraft) => {
    setDraft((prev) => ({
      ...updater(prev),
      updatedAt: new Date().toISOString(),
    }));
  };

  // Global keyboard shortcut: Cmd/Ctrl + K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Close Editor Options popover on outside click or Escape
  useEffect(() => {
    if (!editorOptsOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (editorOptsRef.current && !editorOptsRef.current.contains(e.target as Node)) {
        setEditorOptsOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setEditorOptsOpen(false);
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [editorOptsOpen]);

  const distIncludePdf = draft.distIncludePdf ?? true;
  const revIncludePdf = draft.revIncludePdf ?? true;
  const contentsSettings = draft.contentsSettings ?? DEFAULT_CONTENTS;
  const backpageSettings = draft.backpageSettings ?? DEFAULT_BACKPAGE;

  const preflight = useMemo(
    () =>
      runDocumentPreflight({
        cover: draft.cover,
        sections: draft.sections,
        distributionRows: draft.distributionRows,
        revisionRows: draft.revisionRows,
        distIncludePdf,
        revIncludePdf,
      }),
    [
      draft.cover,
      draft.sections,
      draft.distributionRows,
      draft.revisionRows,
      distIncludePdf,
      revIncludePdf,
    ]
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

  const renumberChapters = (list: DocumentSection[]): DocumentSection[] => {
    let chNum = 0;
    return list.map((sec) => {
      if (sec.group === 'chapters') {
        chNum += 1;
        return { ...sec, num: String(chNum) };
      }
      return sec;
    });
  };

  const selectSection = (id: string) => {
    updateDraft((prev) => ({ ...prev, activeId: id }));
  };

  const handleReorderChapter = (draggedId: string, targetId: string) => {
    updateDraft((prev) => {
      const fromIdx = prev.sections.findIndex((s) => s.id === draggedId);
      const toIdx = prev.sections.findIndex((s) => s.id === targetId);
      if (fromIdx < 0 || toIdx < 0 || fromIdx === toIdx) return prev;
      const next = [...prev.sections];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return { ...prev, sections: renumberChapters(next) };
    });
  };

  const handleChapterAction = (
    action: 'move-top' | 'move-bottom' | 'duplicate' | 'delete',
    chapterId: string
  ) => {
    const chIndices = draft.sections
      .map((s, idx) => (s.group === 'chapters' ? idx : -1))
      .filter((i) => i >= 0);
    const curSecIdx = draft.sections.findIndex((s) => s.id === chapterId);
    if (curSecIdx === -1) return;

    if (action === 'move-top') {
      const firstChIdx = chIndices[0];
      if (curSecIdx > firstChIdx) {
        updateDraft((prev) => {
          const next = [...prev.sections];
          const [moved] = next.splice(curSecIdx, 1);
          next.splice(firstChIdx, 0, moved);
          return { ...prev, sections: renumberChapters(next) };
        });
      }
      return;
    }

    if (action === 'move-bottom') {
      const lastChIdx = chIndices[chIndices.length - 1];
      if (curSecIdx < lastChIdx) {
        updateDraft((prev) => {
          const next = [...prev.sections];
          const [moved] = next.splice(curSecIdx, 1);
          next.splice(lastChIdx, 0, moved);
          return { ...prev, sections: renumberChapters(next) };
        });
      }
      return;
    }

    if (action === 'duplicate') {
      const orig = draft.sections[curSecIdx];
      const copyId = `ch-${Date.now().toString(36)}`;
      updateDraft((prev) => {
        const next = [...prev.sections];
        next.splice(curSecIdx + 1, 0, {
          id: copyId,
          group: 'chapters',
          num: '',
          label: `${orig.label} (Copy)`,
          type: 'prose',
          body: orig.body,
        });
        return {
          ...prev,
          activeId: copyId,
          sections: renumberChapters(next),
        };
      });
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
            const idx = prev.sections.findIndex((s) => s.id === chapterId);
            if (idx === -1) return prev;
            const next = [...prev.sections];
            next.splice(idx, 1);
            const renumbered = renumberChapters(next);
            const nextActive =
              prev.activeId === chapterId
                ? (renumbered[Math.min(idx, renumbered.length - 1)] || renumbered[0]).id
                : prev.activeId;
            return {
              ...prev,
              activeId: nextActive,
              sections: renumbered,
            };
          });
        },
      });
    }
  };

  const handleAddSection = (kind: 'chapter' | 'appendix') => {
    if (kind === 'chapter') {
      const id = `ch-${Date.now().toString(36)}`;
      updateDraft((prev) => {
        const next = [...prev.sections];
        let insertIdx = next.findIndex((s) => s.group === 'back');
        if (insertIdx === -1) insertIdx = next.length;
        const chCount = next.filter((s) => s.group === 'chapters').length + 1;
        next.splice(insertIdx, 0, {
          id,
          group: 'chapters',
          num: String(chCount),
          label: 'New Chapter',
          type: 'prose',
          body: `**${chCount}.1.1** Write chapter requirements here.`,
        });
        return {
          ...prev,
          activeId: id,
          sections: renumberChapters(next),
        };
      });
      return;
    }

    const existingApps = draft.sections.filter((s) => s.id.startsWith('app'));
    const letter = String.fromCharCode(65 + existingApps.length);
    const id = `app${letter}-${Date.now().toString(36)}`;
    updateDraft((prev) => {
      const next = [...prev.sections];
      let insertIdx = next.findIndex((s) => s.id === 'history');
      if (insertIdx === -1) insertIdx = next.length;
      next.splice(insertIdx, 0, {
        id,
        group: 'back',
        label: `Appendix ${letter} — Supporting Material`,
        type: 'prose',
        body: `- [ ] Supporting item for Appendix ${letter}`,
      });
      return { ...prev, activeId: id, sections: next };
    });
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

    if (item.fixType === 'insert-table-source' && typeof item.lineIdx === 'number') {
      updateDraft((prev) => {
        const nextSections = prev.sections.map((s) => {
          if (s.id !== sec.id) return s;
          const lines = s.body.split('\n');
          lines.splice(item.lineIdx! + 1, 0, '', 'Source: Internal register.');
          return { ...s, body: lines.join('\n') };
        });
        return { ...prev, sections: nextSections };
      });
      return;
    }

    if (item.fixType === 'demote-h1' && typeof item.lineIdx === 'number') {
      updateDraft((prev) => {
        const nextSections = prev.sections.map((s) => {
          if (s.id !== sec.id) return s;
          const lines = s.body.split('\n');
          if (lines[item.lineIdx!] !== undefined) {
            lines[item.lineIdx!] = lines[item.lineIdx!].replace(/^#\s+/, '## ');
          }
          return { ...s, body: lines.join('\n') };
        });
        return { ...prev, sections: nextSections };
      });
      return;
    }

    if (typeof item.lineIdx === 'number') {
      setTimeout(() => {
        const ta = textareaRef.current;
        if (!ta) return;
        const lines = ta.value.split('\n');
        let start = 0;
        for (let k = 0; k < item.lineIdx! && k < lines.length; k++) {
          start += lines[k].length + 1;
        }
        const end = start + (lines[item.lineIdx!] ? lines[item.lineIdx!].length : 0);
        ta.focus();
        ta.setSelectionRange(start, end);
      }, 40);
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

  const docTitle = (draft.cover['cov-title'] || 'Untitled Document').trim();
  const docCode = (draft.cover['cov-id'] || 'PRC-014').trim();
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
      <header className="chrome-bar h-12 shrink-0 bg-light-surface dark:bg-dark-surface-tint border-b border-border-subtle dark:border-dark-informative-bg px-space-4 sm:px-space-5 flex items-center justify-between gap-space-4">
        <div className="flex items-center gap-space-2 min-w-0 overflow-hidden">
          <button
            id="btn-back-workspace"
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
            id="btn-open-cover"
            type="button"
            onClick={() => selectSection('cover')}
            title={`Open Cover and metadata (${docCode})`}
            className="inline-flex items-center gap-space-2 min-h-space-11 px-space-2 rounded-sm hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] min-w-0 transition-colors duration-state-change"
          >
            <span
              id="topbar-doc-title"
              className="font-headline text-label-lg text-light-deep dark:text-dark-deep truncate"
            >
              {docTitle}
            </span>
          </button>

          <StatusBadge id="topbar-status-badge" status={docStatus} />
        </div>

        <div className="flex items-center gap-space-2 shrink-0">
          <button
            id="btn-command-palette"
            type="button"
            onClick={() => setPaletteOpen(true)}
            aria-label="Search or run command (Ctrl+K)"
            title="Search or run… (Ctrl+K)"
            className="inline-flex items-center justify-center min-h-space-11 min-w-space-11 rounded-sm text-light-on-surface-muted dark:text-dark-on-surface-tint hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change"
          >
            <SearchIcon className="w-4 h-4" />
          </button>

          <button
            id="btn-theme-toggle"
            type="button"
            onClick={onCycleTheme}
            aria-label="Switch interface theme"
            title={getThemeTooltip(themeMode)}
            className="inline-flex items-center justify-center min-h-space-11 min-w-space-11 rounded-sm text-light-on-surface-muted dark:text-dark-on-surface-tint hover:bg-light-surface-muted dark:hover:bg-dark-primary/15 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change"
          >
            <ThemeIcon mode={themeMode} />
          </button>

          <button
            id="btn-open-export"
            type="button"
            data-primary-action="true"
            onClick={() => setExportOpen(true)}
            className="inline-flex items-center justify-center gap-space-2 min-h-space-11 min-w-space-11 px-space-4 bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary rounded-sm shadow-[0_1px_2px_rgba(15,23,42,0.08)] hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover active:scale-[0.98] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change ease-state-change whitespace-nowrap"
          >
            <span className="text-label-lg">Export</span>
            {totalChecks > 0 && (
              <span
                id="topbar-check-count"
                className="inline-flex items-center justify-center px-space-2 py-0.5 rounded-sm bg-light-on-primary/20 dark:bg-dark-on-primary/15 text-label-sm tabular-nums"
              >
                {totalChecks}
              </span>
            )}
          </button>
        </div>
      </header>

      {/* Main 3-Pane Workspace */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        <DocumentOutlineRail
          sections={sections}
          activeId={activeSec.id}
          onSelectSection={selectSection}
          onReorderChapter={handleReorderChapter}
          onChapterAction={handleChapterAction}
          onAddSection={handleAddSection}
          widthPx={outlineWidth}
          autoHide={outlineAutoHide}
          onToggleAutoHide={() => setOutlineAutoHide((p) => !p)}
        />

        {!outlineAutoHide && (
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
            className="w-1.5 shrink-0 cursor-col-resize bg-transparent hover:bg-light-primary/25 dark:hover:bg-dark-primary/25 active:bg-light-primary dark:active:bg-dark-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary flex items-center justify-center group transition-colors duration-state-change"
          >
            <span
              className="w-0.5 h-8 rounded-full bg-border-default dark:bg-dark-surface-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-state-change"
              aria-hidden="true"
            />
          </div>
        )}

        {/* Center Writing Surface */}
        <main
          id="writing-surface"
          className="flex-1 min-w-0 min-h-0 overflow-hidden px-space-6 md:px-space-8 py-space-6 flex flex-col bg-light-canvas dark:bg-dark-canvas"
        >
          <div
            className={`w-full flex-1 min-h-0 writing-column flex flex-col gap-space-6 ${
              paperWidth ? 'writing-column--paper' : ''
            }`}
          >
            {/* Section Header + Editor Options Popover */}
            <div className="shrink-0 flex flex-col gap-0.5 px-9">
              <div className="flex items-end justify-between gap-space-3">
                <span
                  id="section-group-label"
                  className="text-label-sm text-light-primary dark:text-dark-primary"
                >
                  {sectionGroupText}
                </span>

                <div ref={editorOptsRef} className="relative">
                  <button
                    id="btn-editor-options"
                    type="button"
                    aria-expanded={editorOptsOpen}
                    aria-controls="editor-options-popover"
                    onClick={() => setEditorOptsOpen((p) => !p)}
                    className="inline-flex items-center gap-1.5 min-h-space-11 px-space-2 py-1 rounded-sm text-label-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change"
                  >
                    <svg
                      className="w-4 h-4 shrink-0"
                      xmlns="http://www.w3.org/2000/svg"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth="1.5"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 0 0-3 0m-9.75 0h9.75"
                      />
                    </svg>
                    <span>Editor</span>
                  </button>

                  {editorOptsOpen && (
                    <div
                      id="editor-options-popover"
                      role="region"
                      aria-label="Editor options and section stats"
                      className="absolute right-0 top-full mt-space-1 z-30 w-64 bg-light-surface dark:bg-dark-surface border border-border-default dark:border-dark-surface-muted rounded-md shadow-[0_8px_24px_rgba(15,23,42,0.08)] p-space-3 flex flex-col gap-space-3"
                    >
                      {activeSec.type === 'prose' && (
                        <div className="flex items-center justify-between text-code-md font-code text-text-muted dark:text-dark-on-surface-muted pb-space-2 border-b border-border-subtle dark:border-dark-surface-muted tabular-nums">
                          <span id="section-word-count">{sectionWordCount} words</span>
                          <span id="section-line-count">{sectionLineCount} lines</span>
                        </div>
                      )}

                      <div className="flex flex-col gap-space-1">
                        <button
                          id="toggle-line-numbers"
                          type="button"
                          disabled={activeSec.type !== 'prose'}
                          aria-pressed={showLineNumbers}
                          onClick={() => setShowLineNumbers((p) => !p)}
                          className={`w-full flex items-center justify-between gap-space-2 min-h-space-11 px-space-2 py-space-2 rounded-sm border text-label-sm focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change disabled:opacity-50 disabled:cursor-not-allowed ${
                            showLineNumbers && activeSec.type === 'prose'
                              ? 'border-light-primary/25 dark:border-dark-primary/25 bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
                              : 'border-transparent text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                          }`}
                        >
                          <span className="inline-flex items-center gap-space-2">
                            <span>Line numbers</span>
                          </span>
                          {activeSec.type !== 'prose' && (
                            <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                              Markdown only
                            </span>
                          )}
                        </button>

                        <button
                          id="toggle-paper-width"
                          type="button"
                          aria-pressed={paperWidth}
                          title="Constrain editor to A4 paper width (210mm)"
                          onClick={() => setPaperWidth((p) => !p)}
                          className={`w-full flex items-center justify-between gap-space-2 min-h-space-11 px-space-2 py-space-2 rounded-sm border text-label-sm focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change ${
                            paperWidth
                              ? 'border-light-primary/25 dark:border-dark-primary/25 bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
                              : 'border-transparent text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                          }`}
                        >
                          <span className="inline-flex items-center gap-space-2">
                            <span>Paper width</span>
                          </span>
                        </button>

                        <button
                          id="toggle-auto-wrap"
                          type="button"
                          disabled={activeSec.type !== 'prose'}
                          aria-pressed={autoWrap}
                          title="Wrap long lines automatically"
                          onClick={() => setAutoWrap((p) => !p)}
                          className={`w-full flex items-center justify-between gap-space-2 min-h-space-11 px-space-2 py-space-2 rounded-sm border text-label-sm focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change disabled:opacity-50 disabled:cursor-not-allowed ${
                            autoWrap && activeSec.type === 'prose'
                              ? 'border-light-primary/25 dark:border-dark-primary/25 bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
                              : 'border-transparent text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                          }`}
                        >
                          <span className="inline-flex items-center gap-space-2">
                            <span>Auto-wrap</span>
                          </span>
                          {activeSec.type !== 'prose' && (
                            <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                              Markdown only
                            </span>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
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
              onChangeProseBody={(body) =>
                updateDraft((prev) => ({
                  ...prev,
                  sections: prev.sections.map((s) =>
                    s.id === activeSec.id ? { ...s, body } : s
                  ),
                }))
              }
              showLineNumbers={showLineNumbers}
              autoWrap={autoWrap}
              textareaRef={textareaRef}
              onRequestConfirm={onRequestConfirm}
            />

            {/* Collapsible Section Checks Strip */}
            {activeChecks.length > 0 && (
              <section
                id="section-checks-strip"
                aria-label="Checks in this section"
                className="shrink-0 mx-9 bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md overflow-hidden"
              >
                <button
                  id="btn-toggle-checks"
                  type="button"
                  aria-expanded={checksExpanded}
                  onClick={() => setChecksExpanded((p) => !p)}
                  className="w-full min-h-space-11 px-space-4 py-space-3 flex items-center justify-between gap-space-3 hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change"
                >
                  <span className="inline-flex items-center gap-space-2">
                    <span
                      id="checks-dot"
                      className="w-2 h-2 rounded-full bg-status-warning shrink-0"
                      aria-hidden="true"
                    />
                    <span
                      id="checks-summary-text"
                      className="text-label-lg text-light-on-surface dark:text-dark-on-surface"
                    >
                      {activeChecks.length} check
                      {activeChecks.length === 1 ? '' : 's'} in this section
                    </span>
                  </span>
                  {checksExpanded ? (
                    <ChevronDownIcon className="w-5 h-5 text-text-muted dark:text-dark-on-surface-muted" />
                  ) : (
                    <ChevronRightIcon className="w-5 h-5 text-text-muted dark:text-dark-on-surface-muted" />
                  )}
                </button>

                {checksExpanded && (
                  <div
                    id="section-checks-list"
                    className="max-h-[28vh] overflow-y-auto border-t border-border-subtle dark:border-dark-surface-muted divide-y divide-border-subtle dark:divide-dark-surface-muted"
                  >
                    {activeChecks.map((it, idx) => (
                      <div
                        key={idx}
                        className="px-space-4 py-space-3 flex items-center justify-between gap-space-4 bg-light-warning-bg/50 dark:bg-dark-warning-bg/40"
                      >
                        <div className="flex items-center gap-space-2 min-w-0">
                          {it.standard && (
                            <span className="font-code text-code-md text-light-on-warning-bg dark:text-dark-on-warning-bg shrink-0">
                              {it.standard}
                            </span>
                          )}
                          <span className="text-body-md text-light-on-surface dark:text-dark-on-surface">
                            {it.msg}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => applyCheckFix(activeSec, it)}
                          className="min-h-space-11 px-space-3 text-label-lg text-light-primary dark:text-dark-primary hover:underline shrink-0"
                        >
                          Fix
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}
          </div>
        </main>

        {!pagesAutoHide && (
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
            className="w-1.5 shrink-0 cursor-col-resize bg-transparent hover:bg-light-primary/25 dark:hover:bg-dark-primary/25 active:bg-light-primary dark:active:bg-dark-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary flex items-center justify-center group transition-colors duration-state-change"
          >
            <span
              className="w-0.5 h-8 rounded-full bg-border-default dark:bg-dark-surface-muted opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-state-change"
              aria-hidden="true"
            />
          </div>
        )}

        <A4PreviewPane
          sections={sections}
          activeId={activeSec.id}
          onSelectSection={selectSection}
          cover={draft.cover}
          distributionRows={draft.distributionRows}
          revisionRows={draft.revisionRows}
          distIncludePdf={distIncludePdf}
          revIncludePdf={revIncludePdf}
          backpageSettings={backpageSettings}
          previewMode={previewMode}
          onChangePreviewMode={setPreviewMode}
          previewZoom={previewZoom}
          onChangePreviewZoom={setPreviewZoom}
          widthPx={pagesWidth}
          autoHide={pagesAutoHide}
          onToggleAutoHide={() => setPagesAutoHide((p) => !p)}
        />
      </div>

      {/* Bottom Status Bar */}
      <footer className="chrome-footer h-7 shrink-0 bg-light-surface dark:bg-dark-surface-tint border-t border-border-subtle dark:border-dark-informative-bg px-space-4 flex items-center justify-between gap-space-4 text-text-muted dark:text-dark-on-surface-tint">
        <div className="flex items-center gap-space-2 min-w-0 overflow-hidden">
          <span className="inline-flex items-center gap-1.5 text-[12px] leading-[16px] shrink-0">
            <span className="w-1.5 h-1.5 rounded-none bg-status-success" aria-hidden="true" />
            <span>Saved in this browser</span>
          </span>
          <span className="hidden sm:inline shrink-0" aria-hidden="true">
            ·
          </span>
          <span
            id="status-section-pos"
            className="font-code text-code-md hidden sm:inline tabular-nums shrink-0"
          >
            Section {activeIdx + 1} of {sections.length}
          </span>
          <span className="hidden lg:inline shrink-0" aria-hidden="true">
            ·
          </span>
          <span
            id="status-timestamps"
            title={`Created: ${formatTimestamp(draft.createdAt)} · Modified: ${formatTimestamp(draft.updatedAt)}`}
            className="hidden lg:inline font-code text-code-md tabular-nums truncate"
          >
            Modified <span id="cov-updated-at">{formatTimestamp(draft.updatedAt)}</span>
          </span>
        </div>

        <div className="flex items-center gap-space-2 font-code text-code-md tabular-nums shrink-0">
          <span id="status-word-count" className="whitespace-nowrap">
            {totalRealisedWords} words
          </span>
          <span aria-hidden="true">·</span>
          <span id="status-page-pos" className="whitespace-nowrap">
            Page {activeIdx + 1} of {sections.length}
          </span>
          <button
            id="btn-status-checks"
            type="button"
            onClick={() => setExportOpen(true)}
            className="inline-flex items-center gap-space-1 px-2 py-0.5 rounded-sm bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary hover:bg-light-informative-bg dark:hover:bg-dark-informative-bg text-label-sm whitespace-nowrap shrink-0 transition-colors duration-state-change focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px]"
          >
            {totalChecks > 0
              ? `${totalChecks} check${totalChecks === 1 ? '' : 's'}`
              : 'All checks pass'}
          </button>
        </div>
      </footer>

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
      />
    </div>
  );
}
