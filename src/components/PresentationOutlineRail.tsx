import React, { useEffect, useRef, useState } from 'react';
import { PreflightIssue, SlideItem, SlideLayoutKind } from '../types/pageworks';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  DuplicateIcon,
  EllipsisVerticalIcon,
  GripDotsIcon,
  TrashIcon,
} from './Icons';

export type SlideMenuAction = 'move-top' | 'move-up' | 'move-down' | 'duplicate' | 'delete';

interface PresentationOutlineRailProps {
  slides: SlideItem[];
  activeSlideId: string;
  slideChecksMap: Map<string, PreflightIssue[]>;
  onSelectSlide: (id: string) => void;
  onReorderSlide: (fromId: string, toId: string) => void;
  onSlideAction: (action: SlideMenuAction, id: string) => void;
  onAddSlide: () => void;
  updatedAtLabel: string;
}

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

type SlideGroupLabel = 'Opening' | 'Boards' | 'Closing';

function getSlideGroupLabel(layout: SlideLayoutKind): SlideGroupLabel {
  if (layout === 'Title Cover') return 'Opening';
  if (layout === 'Closing Sign-off') return 'Closing';
  return 'Boards';
}

export function PresentationOutlineRail({
  slides,
  activeSlideId,
  slideChecksMap,
  onSelectSlide,
  onReorderSlide,
  onSlideAction,
  onAddSlide,
  updatedAtLabel,
}: PresentationOutlineRailProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [slideMenu, setSlideMenu] = useState<{ id: string; left: number; top: number } | null>(null);

  const slideMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (slideMenuRef.current && !slideMenuRef.current.contains(e.target as Node)) {
        setSlideMenu(null);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSlideMenu(null);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const menuSlideIdx = slideMenu ? slides.findIndex((s) => s.id === slideMenu.id) : -1;
  const isFirst = menuSlideIdx <= 0;
  const isLast = menuSlideIdx === -1 || menuSlideIdx >= slides.length - 1;
  const canDelete = slides.length > 1;
  const slideGroups = slides.reduce<{ label: SlideGroupLabel; items: SlideItem[] }[]>(
    (acc, slide) => {
      const label = getSlideGroupLabel(slide.layout);
      const prev = acc[acc.length - 1];
      if (prev && prev.label === label) {
        prev.items.push(slide);
      } else {
        acc.push({ label, items: [slide] });
      }
      return acc;
    },
    []
  );

  // Place "+ Add" on the first Boards section header if present, otherwise on the first group
  const boardsGroupIdx = slideGroups.findIndex((g) => g.label === 'Boards');
  const addButtonGroupIdx = boardsGroupIdx >= 0 ? boardsGroupIdx : 0;

  const renderStatus = (slide: SlideItem) => {
    const count = (slideChecksMap.get(slide.id) || []).length;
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

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className="flex-1 min-h-0 overflow-y-auto px-space-2 pt-space-2 pb-space-4 flex flex-col gap-space-4">
        {slideGroups.map((group, groupIdx) => (
          <section key={`${group.label}-${groupIdx}`} aria-label={group.label}>
            <div className="flex items-center justify-between px-space-2 pb-space-1">
              <p className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                {group.label}
              </p>
              {groupIdx === addButtonGroupIdx && (
                <button
                  id="btn-add-slide"
                  type="button"
                  onClick={onAddSlide}
                  className={`${FOCUS_RING} -mr-1.5 text-light-primary dark:text-dark-primary hover:text-light-primary-hover dark:hover:text-dark-primary-hover text-label-sm px-1.5 py-0.5 rounded-sm transition-colors duration-state-change shrink-0 cursor-pointer`}
                >
                  + Add
                </button>
              )}
            </div>
            <ul className="flex flex-col gap-0.5" role="list">
              {group.items.map((slide) => {
                const isActive = slide.id === activeSlideId;
                const isDragging = draggedId === slide.id;
                const isDragOver = dragOverId === slide.id && draggedId !== slide.id;
                return (
                  <li
                    key={slide.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggedId(slide.id);
                      e.dataTransfer.effectAllowed = 'move';
                      e.dataTransfer.setData('text/plain', slide.id);
                    }}
                    onDragOver={(e) => {
                      e.preventDefault();
                      e.dataTransfer.dropEffect = 'move';
                      if (dragOverId !== slide.id) setDragOverId(slide.id);
                    }}
                    onDragLeave={() => {
                      if (dragOverId === slide.id) setDragOverId(null);
                    }}
                    onDrop={(e) => {
                      e.preventDefault();
                      const fromId = draggedId || e.dataTransfer.getData('text/plain');
                      setDraggedId(null);
                      setDragOverId(null);
                      if (fromId && fromId !== slide.id) {
                        onReorderSlide(fromId, slide.id);
                      }
                    }}
                    onDragEnd={() => {
                      setDraggedId(null);
                      setDragOverId(null);
                    }}
                    className={`group flex items-center gap-0 rounded-sm border transition-colors duration-state-change ${
                      isActive
                        ? 'bg-light-surface dark:bg-dark-surface-tint border-border-subtle dark:border-dark-primary/40 shadow-card'
                        : 'border-transparent hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                    } ${isDragging ? 'opacity-45' : ''} ${
                      isDragOver ? 'ring-2 ring-light-primary dark:ring-dark-primary' : ''
                    }`}
                  >
                    <span
                      title="Drag to reorder slide"
                      className={`hidden md:inline-flex items-center justify-center overflow-hidden text-text-muted/60 cursor-grab transition-all duration-state-change shrink-0 ${
                        slideMenu?.id === slide.id
                          ? 'w-4 ml-1 opacity-100'
                          : 'w-0 ml-0 opacity-0 group-hover:w-4 group-hover:ml-1 group-hover:opacity-100 group-focus-within:w-4 group-focus-within:ml-1 group-focus-within:opacity-100'
                      }`}
                    >
                      <GripDotsIcon className="w-3.5 h-3.5" />
                    </span>

                    <button
                      type="button"
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => onSelectSlide(slide.id)}
                      className={`${FOCUS_RING} flex-1 min-w-0 min-h-space-11 md:min-h-[32px] px-[7px] py-1 rounded-sm flex items-center justify-between gap-space-2 text-left transition-colors duration-state-change cursor-pointer ${
                        isActive
                          ? 'text-light-deep dark:text-dark-on-surface font-medium'
                          : 'text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <span className="text-body-md truncate">
                        {slide.num}. {slide.title || 'Untitled slide'}
                      </span>
                      {renderStatus(slide)}
                    </button>

                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={slideMenu?.id === slide.id}
                      aria-label={`Slide ${slide.num} actions`}
                      title="Slide actions"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (slideMenu?.id === slide.id) {
                          setSlideMenu(null);
                          return;
                        }
                        const rect = e.currentTarget.getBoundingClientRect();
                        const left = Math.min(window.innerWidth - 220, Math.max(12, rect.left));
                        const openAbove = rect.bottom + 190 > window.innerHeight;
                        const top = openAbove ? Math.max(12, rect.top - 190) : rect.bottom + 4;
                        setSlideMenu({ id: slide.id, left, top });
                      }}
                      className={`${FOCUS_RING} inline-flex items-center justify-center rounded-sm shrink-0 text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface transition-all duration-state-change cursor-pointer overflow-hidden ${
                        slideMenu?.id === slide.id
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
        ))}
      </div>

      {/* Subtle Updated Timestamp Footer */}
      <div
        title={`Saved in this browser · Updated: ${updatedAtLabel}`}
        className="shrink-0 px-space-4 py-space-3 flex items-center justify-between gap-space-2 text-label-sm text-text-muted dark:text-dark-on-surface-muted"
      >
        <span className="inline-flex items-center gap-1.5 shrink-0">
          <span className="w-1.5 h-1.5 rounded-none bg-status-success" aria-hidden="true" />
          <span>Updated</span>
        </span>
        <span className="tabular-nums truncate">{updatedAtLabel}</span>
      </div>

      {slideMenu && (
        <div
          ref={slideMenuRef}
          role="menu"
          aria-label="Slide actions"
          style={{ left: `${slideMenu.left}px`, top: `${slideMenu.top}px` }}
          className="fixed z-40 w-52 max-w-[calc(100vw-16px)] bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-popover p-1.5 flex flex-col gap-0.5"
        >
          <button
            type="button"
            role="menuitem"
            disabled={isFirst}
            onClick={() => {
              const target = slideMenu.id;
              setSlideMenu(null);
              onSlideAction('move-top', target);
            }}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer`}
          >
            <ArrowUpIcon className="w-4 h-4 text-text-muted" />
            <span>Move to top</span>
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={isFirst}
            onClick={() => {
              const target = slideMenu.id;
              setSlideMenu(null);
              onSlideAction('move-up', target);
            }}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer`}
          >
            <ArrowUpIcon className="w-4 h-4 text-text-muted" />
            <span>Move up</span>
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={isLast}
            onClick={() => {
              const target = slideMenu.id;
              setSlideMenu(null);
              onSlideAction('move-down', target);
            }}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer`}
          >
            <ArrowDownIcon className="w-4 h-4 text-text-muted" />
            <span>Move down</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              const target = slideMenu.id;
              setSlideMenu(null);
              onSlideAction('duplicate', target);
            }}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint cursor-pointer`}
          >
            <DuplicateIcon className="w-4 h-4 text-text-muted" />
            <span>Duplicate</span>
          </button>
          <div className="my-0.5 border-t border-border-subtle dark:border-dark-surface-muted" />
          <button
            type="button"
            role="menuitem"
            disabled={!canDelete}
            onClick={() => {
              const target = slideMenu.id;
              setSlideMenu(null);
              onSlideAction('delete', target);
            }}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-status-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer`}
          >
            <TrashIcon className="w-4 h-4" />
            <span>Delete slide</span>
          </button>
        </div>
      )}
    </div>
  );
}
