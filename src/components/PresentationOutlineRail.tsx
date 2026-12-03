import React, { useEffect, useRef, useState } from 'react';
import { PreflightIssue, SlideItem } from '../types/pageworks';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  DuplicateIcon,
  EllipsisVerticalIcon,
  GripDotsIcon,
  PlusIcon,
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
  widthPx: number;
  autoHide: boolean;
  onToggleAutoHide: () => void;
  updatedAtLabel: string;
}

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]';

export function PresentationOutlineRail({
  slides,
  activeSlideId,
  slideChecksMap,
  onSelectSlide,
  onReorderSlide,
  onSlideAction,
  onAddSlide,
  widthPx,
  autoHide,
  onToggleAutoHide,
  updatedAtLabel,
}: PresentationOutlineRailProps) {
  const [hoverOpen, setHoverOpen] = useState(false);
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

  const activeIndex = Math.max(
    0,
    slides.findIndex((s) => s.id === activeSlideId)
  );

  const menuSlideIdx = slideMenu ? slides.findIndex((s) => s.id === slideMenu.id) : -1;
  const isFirst = menuSlideIdx <= 0;
  const isLast = menuSlideIdx === -1 || menuSlideIdx >= slides.length - 1;
  const canDelete = slides.length > 1;

  const renderStatus = (slide: SlideItem) => {
    const count = (slideChecksMap.get(slide.id) || []).length;
    if (count > 0) {
      return (
        <span className="px-space-2 py-0.5 rounded-sm bg-light-warning-bg dark:bg-dark-warning-bg text-light-on-warning-bg dark:text-dark-on-warning-bg text-label-sm tabular-nums shrink-0">
          {count}
        </span>
      );
    }
    return <CheckIcon className="w-4 h-4 text-status-success dark:text-dark-on-success-bg" />;
  };

  return (
    <>
      {autoHide && (
        <>
          <div
            aria-hidden="true"
            onMouseEnter={() => setHoverOpen(true)}
            className="absolute inset-y-0 left-0 w-4 z-20"
          />
          {!hoverOpen && (
            <button
              type="button"
              onClick={() => {
                setHoverOpen(false);
                onToggleAutoHide();
              }}
              aria-label="Show slides panel"
              title="Pin slides panel"
              className={`${FOCUS_RING} absolute left-0 top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center w-5 h-10 rounded-r-md bg-light-surface dark:bg-dark-surface border border-l-0 border-border-subtle dark:border-dark-surface-muted text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint shadow-[0_2px_6px_rgba(15,23,42,0.08)] transition-colors duration-state-change`}
            >
              <ChevronRightIcon className="w-3.5 h-3.5" />
            </button>
          )}
        </>
      )}

      <aside
        id="slide-outline-rail"
        aria-label="Slide outline"
        onMouseLeave={() => {
          if (autoHide) setHoverOpen(false);
        }}
        style={{ width: `${widthPx}px` }}
        className={`chrome-rail shrink-0 bg-light-surface dark:bg-dark-surface border-r border-border-subtle dark:border-dark-surface-muted flex flex-col min-h-0 transition-transform duration-surface-enter ease-surface-enter ${
          autoHide
            ? `absolute inset-y-0 left-0 z-30 shadow-[0_12px_32px_rgba(15,23,42,0.14)] ${
                hoverOpen ? 'translate-x-0' : '-translate-x-full'
              }`
            : 'relative'
        }`}
      >
        <button
          id="btn-toggle-slide-outline"
          type="button"
          onClick={() => {
            setHoverOpen(false);
            onToggleAutoHide();
          }}
          aria-label="Auto-hide slides panel"
          aria-pressed={autoHide}
          title={autoHide ? 'Pin slides panel' : 'Auto-hide slides panel'}
          className={`${FOCUS_RING} absolute left-full top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center w-5 h-10 rounded-r-md border border-l-0 border-border-subtle dark:border-dark-surface-muted shadow-[0_2px_6px_rgba(15,23,42,0.08)] transition-colors duration-state-change ${
            autoHide
              ? 'bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
              : 'bg-light-surface dark:bg-dark-surface text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint'
          }`}
        >
          {autoHide ? (
            <ChevronRightIcon className="w-3.5 h-3.5" />
          ) : (
            <ChevronLeftIcon className="w-3.5 h-3.5" />
          )}
        </button>

        <div className="shrink-0 min-h-[44px] pl-space-3 pr-[20px] py-1.5 border-b border-border-subtle dark:border-dark-surface-muted flex items-center justify-between gap-space-2">
          <span className="px-space-2 text-label-lg text-light-deep dark:text-dark-deep truncate">
            Slides
          </span>
          <span
            id="status-outline-slide-pos"
            title={`Slide ${activeIndex + 1} of ${slides.length}`}
            className="pr-space-2 font-code text-code-md text-text-muted dark:text-dark-on-surface-muted tabular-nums shrink-0"
          >
            {activeIndex + 1}/{slides.length}
          </span>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto p-space-3 flex flex-col gap-0.5">
          <ul className="flex flex-col gap-0.5" role="list">
            {slides.map((slide) => {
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
                  className={`flex items-center gap-0.5 rounded-sm transition-colors duration-state-change ${
                    isDragging ? 'opacity-45' : ''
                  } ${isDragOver ? 'ring-2 ring-light-primary dark:ring-dark-primary' : ''}`}
                >
                  <button
                    type="button"
                    aria-current={isActive ? 'page' : undefined}
                    onClick={() => onSelectSlide(slide.id)}
                    className={`${FOCUS_RING} flex-1 min-w-0 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm flex items-center justify-between gap-space-2 text-left transition-colors duration-state-change ${
                      isActive
                        ? 'text-light-primary dark:text-dark-primary font-semibold hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                        : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                    }`}
                  >
                    <span className="flex items-center gap-space-2 min-w-0">
                      <GripDotsIcon className="w-3.5 h-3.5 text-text-muted cursor-grab" />
                      <span className="text-body-md truncate">
                        {slide.num}. {slide.title || 'Untitled'}
                      </span>
                    </span>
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
                    className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm shrink-0 text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change`}
                  >
                    <EllipsisVerticalIcon className="w-4 h-4" />
                  </button>

                  <span className="w-8 flex items-center justify-end shrink-0 pr-space-2">
                    {renderStatus(slide)}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="shrink-0 p-space-3 border-t border-border-subtle dark:border-dark-surface-muted">
          <button
            id="btn-add-slide"
            type="button"
            onClick={onAddSlide}
            className={`${FOCUS_RING} w-full inline-flex items-center justify-center gap-space-2 min-h-space-11 px-space-3 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted rounded-sm hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint hover:border-light-primary/40 dark:hover:border-dark-primary/40 active:scale-[0.98] transition-colors duration-state-change`}
          >
            <PlusIcon className="w-4 h-4" />
            <span className="text-label-lg">Add slide</span>
          </button>
          <div
            title={`Saved in this browser · Modified: ${updatedAtLabel}`}
            className="mt-space-2 px-space-1 flex items-center justify-between gap-space-2 text-label-sm text-text-muted dark:text-dark-on-surface-muted"
          >
            <span className="inline-flex items-center gap-1.5 shrink-0">
              <span className="w-1.5 h-1.5 rounded-none bg-status-success" aria-hidden="true" />
              <span>Saved</span>
            </span>
            <span className="font-code tabular-nums truncate">{updatedAtLabel}</span>
          </div>
        </div>

        {slideMenu && (
          <div
            ref={slideMenuRef}
            role="menu"
            aria-label="Slide actions"
            style={{ left: `${slideMenu.left}px`, top: `${slideMenu.top}px` }}
            className="fixed z-40 w-52 bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-[0_10px_28px_rgba(15,23,42,0.12)] p-1.5 flex flex-col gap-0.5"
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
              className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-40 disabled:cursor-not-allowed`}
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
              className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-40 disabled:cursor-not-allowed`}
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
              className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-40 disabled:cursor-not-allowed`}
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
              className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`}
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
              className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-status-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg disabled:opacity-40 disabled:cursor-not-allowed`}
            >
              <TrashIcon className="w-4 h-4" />
              <span>Delete slide</span>
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
