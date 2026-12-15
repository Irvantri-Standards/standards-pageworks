import React, { useEffect, useRef, useState } from 'react';
import { DocumentSection } from '../types/pageworks';
import { ChapterAction } from '../utils/documentSections';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  DocumentIcon,
  DuplicateIcon,
  EllipsisVerticalIcon,
  GripDotsIcon,
  ListBulletIcon,
  PlusIcon,
  TrashIcon,
} from './Icons';

interface DocumentOutlineRailProps {
  sections: DocumentSection[];
  activeId: string;
  onSelectSection: (id: string) => void;
  onReorderChapter: (draggedId: string, targetId: string) => void;
  onChapterAction: (action: ChapterAction, chapterId: string) => void;
  onAddSection: (kind: 'chapter' | 'appendix') => void;
  createdAtLabel: string;
  updatedAtLabel: string;
}

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

const CHAPTER_MENU_ITEM_CLASS = `${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer`;

export function DocumentOutlineRail({
  sections,
  activeId,
  onSelectSection,
  onReorderChapter,
  onChapterAction,
  onAddSection,
  createdAtLabel,
  updatedAtLabel,
}: DocumentOutlineRailProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [chapterMenu, setChapterMenu] = useState<{
    id: string;
    left: number;
    top: number;
  } | null>(null);

  const addMenuRef = useRef<HTMLDivElement>(null);
  const chapterMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (addMenuRef.current && !addMenuRef.current.contains(e.target as Node)) {
        setAddMenuOpen(false);
      }
      if (chapterMenuRef.current && !chapterMenuRef.current.contains(e.target as Node)) {
        setChapterMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAddMenuOpen(false);
        setChapterMenu(null);
      }
    };
    document.addEventListener('mousedown', handleClick);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClick);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const frontSections = sections.filter((s) => s.group === 'front');
  const chapterSections = sections.filter((s) => s.group === 'chapters');
  const backSections = sections.filter((s) => s.group === 'back');

  const renderStatus = (sec: DocumentSection) => {
    const count = sec.checks?.length || 0;
    if (count > 0) {
      return (
        <span
          className="w-2 h-2 rounded-full bg-status-warning shrink-0"
          title={`${count} preflight check${count === 1 ? '' : 's'}`}
          aria-label={`${count} preflight check${count === 1 ? '' : 's'}`}
        />
      );
    }
    return null;
  };

  const activeChapter = chapterMenu
    ? chapterSections.find((c) => c.id === chapterMenu.id)
    : null;
  const activeChapterIdx = activeChapter
    ? chapterSections.findIndex((c) => c.id === activeChapter.id)
    : -1;
  const isFirstChapter = activeChapterIdx <= 0;
  const isLastChapter =
    activeChapterIdx === -1 || activeChapterIdx >= chapterSections.length - 1;
  const canDeleteChapter = chapterSections.length > 1;

  const rowClass = (isActive: boolean) =>
    `${FOCUS_RING} w-full min-h-space-11 md:min-h-[32px] px-[7px] py-1 rounded-sm flex items-center justify-between gap-space-2 text-left transition-colors duration-state-change cursor-pointer ${
      isActive
        ? 'bg-light-tint-strong dark:bg-dark-tint-strong text-light-on-tint-strong dark:text-dark-on-tint-strong font-medium'
        : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-control dark:hover:bg-dark-control'
    }`;

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="flex-1 min-h-0 overflow-y-auto px-space-2 pt-space-2 pb-space-4 flex flex-col gap-space-4">
        <section aria-label="Front sections">
          <p className="px-space-2 pb-space-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted">
            Front
          </p>
          <ul className="flex flex-col gap-0.5" role="list">
            {frontSections.map((sec) => {
              const isActive = sec.id === activeId;
              return (
                <li key={sec.id}>
                  <button
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onSelectSection(sec.id)}
                    className={rowClass(isActive)}
                  >
                    <span className="text-body-md truncate">{sec.label}</span>
                    {renderStatus(sec)}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-label="Chapters">
          <p className="px-space-2 pb-space-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted">
            Chapters
          </p>

          <ul className="flex flex-col gap-0.5" role="list">
            {chapterSections.map((sec) => {
              const isActive = sec.id === activeId;
              const isDragging = draggedId === sec.id;
              const isDragTarget = dragOverId === sec.id && draggedId !== sec.id;
              const isMenuOpen = chapterMenu?.id === sec.id;
              return (
                <li
                  key={sec.id}
                  draggable
                  onDragStart={(e) => {
                    setDraggedId(sec.id);
                    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
                  }}
                  onDragOver={(e) => {
                    if (!draggedId || draggedId === sec.id) return;
                    e.preventDefault();
                    setDragOverId(sec.id);
                  }}
                  onDragLeave={() => setDragOverId(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverId(null);
                    if (draggedId && draggedId !== sec.id) {
                      onReorderChapter(draggedId, sec.id);
                    }
                    setDraggedId(null);
                  }}
                  onDragEnd={() => {
                    setDraggedId(null);
                    setDragOverId(null);
                  }}
                  className={`group flex items-center gap-0 rounded-sm transition-colors duration-state-change ${
                    isActive
                      ? 'bg-light-tint-strong dark:bg-dark-tint-strong'
                      : 'hover:bg-light-control dark:hover:bg-dark-control'
                  } ${isDragging ? 'opacity-50' : ''} ${
                    isDragTarget
                      ? 'border-t-2 border-light-primary dark:border-dark-primary'
                      : ''
                  }`}
                >
                  <span
                    title="Drag to reorder chapter"
                    className={`hidden md:inline-flex items-center justify-center overflow-hidden text-text-muted/60 cursor-grab transition-all duration-state-change shrink-0 ${
                      isMenuOpen
                        ? 'w-4 ml-1 opacity-100'
                        : 'w-0 ml-0 opacity-0 group-hover:w-4 group-hover:ml-1 group-hover:opacity-100 group-focus-within:w-4 group-focus-within:ml-1 group-focus-within:opacity-100'
                    }`}
                  >
                    <GripDotsIcon className="w-3.5 h-3.5" />
                  </span>

                  <button
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onSelectSection(sec.id)}
                    className={`${FOCUS_RING} flex-1 min-w-0 min-h-space-11 md:min-h-[32px] px-[7px] py-1 rounded-sm flex items-center justify-between gap-space-2 text-left transition-colors duration-state-change cursor-pointer ${
                      isActive
                        ? 'text-light-on-tint-strong dark:text-dark-on-tint-strong font-medium'
                        : 'text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    <span className="text-body-md truncate">
                      {sec.num ? `${sec.num}. ` : ''}
                      {sec.label}
                    </span>
                    {renderStatus(sec)}
                  </button>

                  <button
                    type="button"
                    aria-haspopup="menu"
                    aria-expanded={isMenuOpen}
                    aria-label={`Chapter ${sec.num ? `${sec.num} ` : ''}actions`}
                    title="Chapter actions"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (isMenuOpen) {
                        setChapterMenu(null);
                        return;
                      }
                      const rect = e.currentTarget.getBoundingClientRect();
                      const left = Math.min(window.innerWidth - 220, Math.max(12, rect.left));
                      const openAbove = rect.bottom + 250 > window.innerHeight;
                      const top = openAbove
                        ? Math.max(12, rect.top - 250)
                        : rect.bottom + 4;
                      setChapterMenu({ id: sec.id, left, top });
                    }}
                    className={`${FOCUS_RING} inline-flex items-center justify-center rounded-sm shrink-0 text-text-muted dark:text-dark-on-surface-muted hover:bg-light-control-hover dark:hover:bg-dark-control-hover hover:text-light-on-control dark:hover:text-dark-on-control transition-all duration-state-change cursor-pointer overflow-hidden ${
                      isMenuOpen
                        ? 'min-h-space-11 min-w-space-11 md:min-h-[28px] md:min-w-[26px] md:w-[26px] mr-0.5 opacity-100'
                        : 'min-h-space-11 min-w-space-11 md:min-h-[28px] md:min-w-0 md:w-0 md:opacity-0 md:group-hover:w-[26px] md:group-hover:mr-0.5 md:group-hover:opacity-100 md:group-focus-within:w-[26px] md:group-focus-within:mr-0.5 md:group-focus-within:opacity-100'
                    }`}
                  >
                    <EllipsisVerticalIcon className="w-4 h-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>

        <section aria-label="Back sections">
          <p className="px-space-2 pb-space-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted">
            Back
          </p>
          <ul className="flex flex-col gap-0.5" role="list">
            {backSections.map((sec) => {
              const isActive = sec.id === activeId;
              return (
                <li key={sec.id}>
                  <button
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onSelectSection(sec.id)}
                    className={rowClass(isActive)}
                  >
                    <span className="text-body-md truncate">{sec.label}</span>
                    {renderStatus(sec)}
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      {/* Sticky Bottom Action: Add section (matches Upload figures) */}
      <div ref={addMenuRef} className="relative shrink-0 px-space-4 pt-space-2">
        <button
          id="btn-add-section"
          type="button"
          aria-expanded={addMenuOpen}
          aria-haspopup="menu"
          onClick={() => setAddMenuOpen((prev) => !prev)}
          className={`${FOCUS_RING} w-full inline-flex items-center justify-center gap-space-2 min-h-space-11 md:min-h-[36px] px-space-3 bg-light-control dark:bg-dark-control text-light-on-control dark:text-dark-on-control rounded-sm hover:bg-light-control-hover dark:hover:bg-dark-control-hover active:scale-[0.98] transition-colors duration-state-change cursor-pointer`}
        >
          <PlusIcon className="w-4 h-4" />
          <span className="text-label-lg">Add section</span>
        </button>

        {addMenuOpen && (
          <div
            role="menu"
            aria-label="Add section"
            className="absolute inset-x-space-4 bottom-full mb-1 z-30 bg-light-surface dark:bg-dark-surface border border-border-structural rounded-md shadow-popover p-1.5 flex flex-col gap-0.5"
          >
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setAddMenuOpen(false);
                onAddSection('chapter');
              }}
              className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint cursor-pointer`}
            >
              <DocumentIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
              <span>New chapter</span>
            </button>
            <button
              type="button"
              role="menuitem"
              onClick={() => {
                setAddMenuOpen(false);
                onAddSection('appendix');
              }}
              className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint cursor-pointer`}
            >
              <ListBulletIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
              <span>New appendix</span>
            </button>
          </div>
        )}
      </div>

      {/* Subtle Updated Timestamp Footer */}
      <div
        id="status-timestamps"
        title={`Saved in this browser · Created: ${createdAtLabel} · Updated: ${updatedAtLabel}`}
        className="shrink-0 px-space-4 py-space-3 flex items-center justify-between gap-space-2 text-label-sm text-text-muted dark:text-dark-on-surface-muted"
      >
        <span className="inline-flex items-center gap-1.5 shrink-0">
          <span className="w-1.5 h-1.5 rounded-none bg-status-success" aria-hidden="true" />
          <span>Updated</span>
        </span>
        <span id="cov-updated-at" className="tabular-nums truncate">
          {updatedAtLabel}
        </span>
      </div>

      {chapterMenu && (
        <div
          ref={chapterMenuRef}
          role="menu"
          aria-label="Chapter actions"
          style={{ left: `${chapterMenu.left}px`, top: `${chapterMenu.top}px` }}
          className="fixed z-40 w-52 max-w-[calc(100vw-16px)] bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-popover p-1.5 flex flex-col gap-0.5"
        >
          <button
            type="button"
            role="menuitem"
            disabled={isFirstChapter}
            onClick={() => {
              const target = chapterMenu.id;
              setChapterMenu(null);
              onChapterAction('move-top', target);
            }}
            className={CHAPTER_MENU_ITEM_CLASS}
          >
            <ArrowUpIcon className="w-4 h-4 text-text-muted" />
            <span>Move to top</span>
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={isFirstChapter}
            onClick={() => {
              const target = chapterMenu.id;
              setChapterMenu(null);
              onChapterAction('move-up', target);
            }}
            className={CHAPTER_MENU_ITEM_CLASS}
          >
            <ArrowUpIcon className="w-4 h-4 text-text-muted" />
            <span>Move up</span>
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={isLastChapter}
            onClick={() => {
              const target = chapterMenu.id;
              setChapterMenu(null);
              onChapterAction('move-down', target);
            }}
            className={CHAPTER_MENU_ITEM_CLASS}
          >
            <ArrowDownIcon className="w-4 h-4 text-text-muted" />
            <span>Move down</span>
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={isLastChapter}
            onClick={() => {
              const target = chapterMenu.id;
              setChapterMenu(null);
              onChapterAction('move-bottom', target);
            }}
            className={CHAPTER_MENU_ITEM_CLASS}
          >
            <ArrowDownIcon className="w-4 h-4 text-text-muted" />
            <span>Move to bottom</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const target = chapterMenu.id;
              setChapterMenu(null);
              onChapterAction('duplicate', target);
            }}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint cursor-pointer`}
          >
            <DuplicateIcon className="w-4 h-4 text-text-muted" />
            <span>Duplicate chapter</span>
          </button>
          <div
            className="border-t border-border-subtle dark:border-dark-surface-muted my-space-1"
            role="separator"
          />
          <button
            type="button"
            role="menuitem"
            disabled={!canDeleteChapter}
            onClick={() => {
              const target = chapterMenu.id;
              setChapterMenu(null);
              onChapterAction('delete', target);
            }}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer`}
          >
            <TrashIcon className="w-4 h-4" />
            <span>Delete chapter</span>
          </button>
        </div>
      )}
    </div>
  );
}
