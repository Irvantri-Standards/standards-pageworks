import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DocumentSection,
  PreflightIssue,
  WorkspaceItem,
} from '../types/pageworks';
import { getPaletteMru, recordPaletteMru } from '../utils/storage';
import { formatFolioFormatLabel, getUntitledFolioTitle } from '../utils/nomenclature';
import { CloseIcon, SearchIcon } from './Icons';

const SHORTCUT_LABEL =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
    ? '⌘K'
    : 'Ctrl K';

interface PaletteEntry {
  id: string;
  group: 'Checks' | 'Sections' | 'Actions' | 'Folios';
  label: string;
  badge: string;
  keywords: string;
  body?: string;
  run: () => void;
}

interface CommandPaletteDialogProps {
  open: boolean;
  onClose: () => void;
  sections: DocumentSection[];
  onSelectSection: (id: string) => void;
  onFixIssue: (sec: DocumentSection, item: PreflightIssue) => void;
  onOpenExport: () => void;
  onTogglePagesRail: () => void;
  onToggleOutlineRail: () => void;
  onChangePreviewZoom: (zoom: number) => void;
  onCycleTheme: () => void;
  proseToolsEnabled: boolean;
  onToggleLineNumbers: () => void;
  onTogglePaperWidth: () => void;
  onToggleAutoWrap: () => void;
  libraryItems: WorkspaceItem[];
  currentDocId: string;
  currentCode: string;
  onSwitchLibraryItem: (item: WorkspaceItem) => void;
}

export function CommandPaletteDialog({
  open,
  onClose,
  sections,
  onSelectSection,
  onFixIssue,
  onOpenExport,
  onTogglePagesRail,
  onToggleOutlineRail,
  onChangePreviewZoom,
  onCycleTheme,
  proseToolsEnabled,
  onToggleLineNumbers,
  onTogglePaperWidth,
  onToggleAutoWrap,
  libraryItems,
  currentDocId,
  currentCode,
  onSwitchLibraryItem,
}: CommandPaletteDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [activeIdx, setActiveIdx] = useState(0);
  const [mruTick, setMruTick] = useState(0);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      setQuery('');
      setActiveIdx(0);
      dlg.showModal();
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open]);

  const catalog = useMemo<PaletteEntry[]>(() => {
    const items: PaletteEntry[] = [];

    sections.forEach((sec) => {
      (sec.checkItems || []).forEach((it, idx) => {
        const secLabel = sec.num ? `Chapter ${sec.num}: ${sec.label}` : sec.label;
        items.push({
          id: `check:${sec.id}:${idx}`,
          group: 'Checks',
          label: `${secLabel} — ${it.msg}`,
          badge: it.standard || 'Check',
          keywords: `${secLabel} ${it.msg} ${it.standard || ''} fix`,
          run: () => {
            onSelectSection(sec.id);
            setTimeout(() => onFixIssue(sec, it), 30);
          },
        });
      });
    });

    sections.forEach((sec) => {
      const title = sec.num ? `${sec.num}. ${sec.label}` : sec.label;
      items.push({
        id: `sec:${sec.id}`,
        group: 'Sections',
        label: title,
        badge:
          sec.group === 'front'
            ? 'Front sections'
            : sec.group === 'chapters'
              ? 'Chapter'
              : 'Back sections',
        keywords: `${title} ${sec.body || ''}`,
        body: sec.body || '',
        run: () => onSelectSection(sec.id),
      });
    });

    const mru = getPaletteMru();
    const actions: Omit<PaletteEntry, 'group'>[] = [
      {
        id: 'act:export',
        label: 'Open export & preflight',
        badge: 'Export',
        keywords: 'export pdf print checks preflight',
        run: onOpenExport,
      },
      {
        id: 'act:toggle-pages',
        label: 'Toggle preview panel',
        badge: 'View',
        keywords: 'pages preview a4 panel sidebar hide show',
        run: onTogglePagesRail,
      },
      {
        id: 'act:toggle-outline',
        label: 'Toggle outline panel',
        badge: 'View',
        keywords: 'outline sidebar panel hide show',
        run: onToggleOutlineRail,
      },
      {
        id: 'act:preview-fit',
        label: 'Page preview: Fit',
        badge: 'Preview',
        keywords: 'fit pages preview zoom 100%',
        run: () => onChangePreviewZoom(1),
      },
      {
        id: 'act:preview-spread',
        label: 'Page preview: Grid',
        badge: 'Preview',
        keywords: 'grid spread two up pages preview zoom 50%',
        run: () => onChangePreviewZoom(0.5),
      },
      {
        id: 'act:theme',
        label: 'Switch interface theme (Light / Irvantri / Dark / System)',
        badge: 'Theme',
        keywords: 'theme dark light irvantri system mode',
        run: onCycleTheme,
      },
      {
        id: 'act:line-numbers',
        label: 'Toggle editor line numbers',
        badge: 'Editor',
        keywords: 'line numbers markdown',
        run: () => {
          if (proseToolsEnabled) onToggleLineNumbers();
        },
      },
      {
        id: 'act:paper-width',
        label: 'Toggle paper width column',
        badge: 'Editor',
        keywords: 'paper width writing column',
        run: onTogglePaperWidth,
      },
      {
        id: 'act:auto-wrap',
        label: 'Toggle editor auto-wrap',
        badge: 'Editor',
        keywords: 'wrap auto-wrap markdown',
        run: () => {
          if (proseToolsEnabled) onToggleAutoWrap();
        },
      },
    ];

    actions.sort((a, b) => {
      const ia = mru.indexOf(a.id);
      const ib = mru.indexOf(b.id);
      if (ia === -1 && ib === -1) return 0;
      if (ia === -1) return 1;
      if (ib === -1) return -1;
      return ia - ib;
    });
    actions.forEach((a) => items.push({ ...a, group: 'Actions' }));

    libraryItems.forEach((libItem, idx) => {
      if (libItem.id && libItem.id === currentDocId) return;
      if (!libItem.id && libItem.mode === 'Formal Document' && libItem.code === currentCode) {
        return;
      }
      items.push({
        id: `lib:${libItem.id || idx}`,
        group: 'Folios',
        label: `${libItem.code || 'DOC'} · ${libItem.title || getUntitledFolioTitle(libItem.mode)}`,
        badge: `${formatFolioFormatLabel(libItem.mode)} · ${libItem.status || 'Draft'}`,
        keywords: `${libItem.code || ''} ${libItem.title || ''} ${formatFolioFormatLabel(libItem.mode)} ${libItem.status || ''} folio open`,
        run: () => onSwitchLibraryItem(libItem),
      });
    });

    return items;
  }, [
    sections,
    libraryItems,
    currentDocId,
    currentCode,
    proseToolsEnabled,
    mruTick,
    onSelectSection,
    onFixIssue,
    onOpenExport,
    onTogglePagesRail,
    onToggleOutlineRail,
    onChangePreviewZoom,
    onCycleTheme,
    onToggleLineNumbers,
    onTogglePaperWidth,
    onToggleAutoWrap,
    onSwitchLibraryItem,
  ]);

  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (it) =>
        it.label.toLowerCase().includes(q) ||
        it.keywords.toLowerCase().includes(q)
    );
  }, [catalog, query]);

  const clampedActiveIdx =
    visibleItems.length > 0 ? Math.min(activeIdx, visibleItems.length - 1) : 0;

  const executeItem = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    recordPaletteMru(entry.id);
    setMruTick((t) => t + 1);
    onClose();
    entry.run();
  };

  const groups: PaletteEntry['group'][] = ['Checks', 'Sections', 'Actions', 'Folios'];
  const qLower = query.trim().toLowerCase();

  return (
    <dialog
      ref={dialogRef}
      id="command-dialog"
      aria-label="Command Palette"
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-lg bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted shadow-dialog p-0"
    >
      <div className="flex items-center gap-space-3 px-space-4 py-space-3 border-b border-border-subtle dark:border-dark-surface-muted">
        <SearchIcon className="w-5 h-5 text-text-muted" />
        <input
          ref={inputRef}
          id="command-search"
          type="text"
          value={query}
          autoComplete="off"
          spellCheck={false}
          role="combobox"
          aria-expanded="true"
          aria-controls="command-results"
          aria-activedescendant={
            visibleItems.length > 0 ? `command-opt-${clampedActiveIdx}` : ''
          }
          placeholder="Type a section, action, check, or folio…"
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIdx(0);
          }}
          onKeyDown={(e) => {
            if (!visibleItems.length) return;
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActiveIdx((clampedActiveIdx + 1) % visibleItems.length);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActiveIdx(
                (clampedActiveIdx - 1 + visibleItems.length) % visibleItems.length
              );
            } else if (e.key === 'Home') {
              e.preventDefault();
              setActiveIdx(0);
            } else if (e.key === 'End') {
              e.preventDefault();
              setActiveIdx(visibleItems.length - 1);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              executeItem(visibleItems[clampedActiveIdx]);
            }
          }}
          className="flex-1 bg-transparent border-0 focus:outline-none focus:ring-0 text-body-md text-light-on-surface dark:text-dark-on-surface placeholder:text-text-muted"
        />
        <button
          id="btn-close-command"
          type="button"
          onClick={onClose}
          aria-label="Close Command Palette"
          className="min-h-space-11 min-w-space-11 inline-flex items-center justify-center rounded-sm hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]"
        >
          <CloseIcon className="w-4 h-4" />
        </button>
      </div>

      <div
        id="command-results"
        role="listbox"
        aria-label="Command Palette results"
        className="p-space-3 max-h-80 overflow-y-auto flex flex-col gap-space-3"
      >
        {visibleItems.length === 0 ? (
          <p className="px-space-3 py-space-4 text-body-md text-text-muted dark:text-dark-on-surface-muted text-center">
            Nothing matches “{query}”.
          </p>
        ) : (
          groups.map((gName) => {
            const gItems = visibleItems.filter((it) => it.group === gName);
            if (!gItems.length) return null;
            return (
              <div key={gName} role="group" aria-label={gName}>
                <p className="px-space-2 pb-space-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                  {gName}
                  {gName === 'Checks' ? ` (${gItems.length})` : ''}
                </p>
                {gItems.map((it) => {
                  const globalIdx = visibleItems.indexOf(it);
                  const isSelected = globalIdx === clampedActiveIdx;
                  let snippet: string | null = null;
                  if (qLower && it.body) {
                    const pos = it.body.toLowerCase().indexOf(qLower);
                    if (pos >= 0 && !it.label.toLowerCase().includes(qLower)) {
                      const start = Math.max(0, pos - 24);
                      const end = Math.min(it.body.length, pos + qLower.length + 36);
                      snippet = `…${it.body.slice(start, end).replace(/\n+/g, ' ')}…`;
                    }
                  }

                  return (
                    <button
                      key={it.id}
                      id={`command-opt-${globalIdx}`}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIdx(globalIdx)}
                      onClick={() => executeItem(it)}
                      className={`focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 px-space-3 py-space-2 rounded-sm flex items-center justify-between gap-space-3 text-left transition-colors ${
                        isSelected
                          ? 'bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
                          : 'hover:bg-light-surface-tint/60 dark:hover:bg-dark-surface-tint/60'
                      }`}
                    >
                      <span className="min-w-0 flex-1">
                        <span className="text-body-md block leading-snug break-words">{it.label}</span>
                        {snippet && (
                          <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted truncate block">
                            {snippet}
                          </span>
                        )}
                      </span>
                      <span className="font-code text-code-md text-text-muted dark:text-dark-on-surface-muted shrink-0">
                        {it.badge}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })
        )}
      </div>
      <div className="px-space-4 py-2 border-t border-border-subtle dark:border-dark-surface-muted bg-light-canvas/60 dark:bg-dark-canvas/60 flex flex-wrap items-center justify-between gap-space-3 text-[12px] leading-[16px] text-text-muted dark:text-dark-on-surface-muted">
        <span className="flex items-center gap-space-3">
          <span><kbd className="font-code">↑↓</kbd> Navigate</span>
          <span><kbd className="font-code">Enter</kbd> Open</span>
        </span>
        <span className="flex items-center gap-space-3">
          <span><kbd className="font-code">{SHORTCUT_LABEL}</kbd> Toggle</span>
          <span><kbd className="font-code">Esc</kbd> Close</span>
        </span>
      </div>
    </dialog>
  );
}
