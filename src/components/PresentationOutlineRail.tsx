import React, { useRef, useState } from 'react';
import { handleMenuTriggerKeyDown } from '../hooks/useMenuFocus';
import { PreflightIssue, SlideItem, SlideLayoutKind } from '../types/pageworks';
import { MenuInitialFocus } from '../utils/menuFocus';
import { ActionMenu } from './ActionMenu';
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
  const [slideMenu, setSlideMenu] = useState<{
    id: string;
    left: number;
    top: number;
    initialFocus: MenuInitialFocus;
    triggerEl: HTMLButtonElement | null;
  } | null>(null);

  const slideMenuRef = useRef<HTMLDivElement>(null);

  const openSlideMenu = (
    slideId: string,
    triggerEl: HTMLButtonElement,
    initialFocus: MenuInitialFocus
  ) => {
    const rect = triggerEl.getBoundingClientRect();
    const left = Math.min(window.innerWidth - 220, Math.max(12, rect.left));
    const openAbove = rect.bottom + 190 > window.innerHeight;
    const top = openAbove ? Math.max(12, rect.top - 190) : rect.bottom + 4;
    setSlideMenu({ id: slideId, left, top, initialFocus, triggerEl });
  };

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
                  className={`${FOCUS_RING} -mr-1.5 inline-flex items-center justify-center min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] px-space-2 text-light-primary dark:text-dark-primary hover:text-light-primary-hover dark:hover:text-dark-primary-hover text-label-sm rounded-sm transition-colors duration-state-change shrink-0 cursor-pointer`}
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
                    className={`group flex items-center gap-0 rounded-sm transition-colors duration-state-change ${
                      isActive
                        ? 'bg-light-tint-strong dark:bg-dark-tint-strong'
                        : 'hover:bg-light-control dark:hover:bg-dark-control'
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
                      className={`${FOCUS_RING} flex-1 min-w-0 min-h-space-11 md:min-h-[30px] px-[7px] py-1 rounded-sm flex items-center justify-between gap-space-2 text-left transition-colors duration-state-change cursor-pointer ${
                        isActive
                          ? 'text-light-on-tint-strong dark:text-dark-on-tint-strong font-medium'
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
                      aria-controls={slideMenu?.id === slide.id ? 'slide-actions-menu' : undefined}
                      aria-label={`Slide ${slide.num} actions`}
                      title="Slide actions"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (slideMenu?.id === slide.id) {
                          setSlideMenu(null);
                          return;
                        }
                        openSlideMenu(slide.id, e.currentTarget, 'first');
                      }}
                      onKeyDown={(e) => {
                        handleMenuTriggerKeyDown(e, slideMenu?.id === slide.id, (initialFocus) => {
                          openSlideMenu(slide.id, e.currentTarget, initialFocus);
                        });
                      }}
                      className={`${FOCUS_RING} inline-flex items-center justify-center min-h-space-11 min-w-space-11 md:min-h-[30px] rounded-sm shrink-0 text-text-muted dark:text-dark-on-surface-muted hover:bg-light-control-hover dark:hover:bg-dark-control-hover hover:text-light-on-control dark:hover:text-dark-on-control transition-all duration-state-change cursor-pointer overflow-hidden ${
                        slideMenu?.id === slide.id
                          ? 'md:min-w-[30px] md:w-[30px] mr-0.5 opacity-100'
                          : 'md:min-w-0 md:w-0 md:opacity-0 md:group-hover:w-[30px] md:group-hover:mr-0.5 md:group-hover:opacity-100 md:group-focus-within:w-[30px] md:group-focus-within:mr-0.5 md:group-focus-within:opacity-100'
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
        <ActionMenu
          id="slide-actions-menu"
          open={true}
          onClose={() => setSlideMenu(null)}
          menuRef={slideMenuRef}
          ariaLabel="Slide actions"
          initialFocus={slideMenu.initialFocus}
          returnFocusTo={slideMenu.triggerEl}
          ignoreOutsideRefs={slideMenu.triggerEl ? [slideMenu.triggerEl] : undefined}
          focusKey={slideMenu.id}
          style={{ left: `${slideMenu.left}px`, top: `${slideMenu.top}px` }}
          className="fixed z-40 w-52 max-w-[calc(100vw-16px)] border-border-structural"
        >
          <ActionMenu.Item
            disabled={isFirst}
            onClick={() => {
              const target = slideMenu.id;
              setSlideMenu(null);
              onSlideAction('move-top', target);
            }}
          >
            <ArrowUpIcon className="w-4 h-4 text-text-muted" />
            <span>Move to top</span>
          </ActionMenu.Item>
          <ActionMenu.Item
            disabled={isFirst}
            onClick={() => {
              const target = slideMenu.id;
              setSlideMenu(null);
              onSlideAction('move-up', target);
            }}
          >
            <ArrowUpIcon className="w-4 h-4 text-text-muted" />
            <span>Move up</span>
          </ActionMenu.Item>
          <ActionMenu.Item
            disabled={isLast}
            onClick={() => {
              const target = slideMenu.id;
              setSlideMenu(null);
              onSlideAction('move-down', target);
            }}
          >
            <ArrowDownIcon className="w-4 h-4 text-text-muted" />
            <span>Move down</span>
          </ActionMenu.Item>
          <ActionMenu.Item
            onClick={() => {
              const target = slideMenu.id;
              setSlideMenu(null);
              onSlideAction('duplicate', target);
            }}
          >
            <DuplicateIcon className="w-4 h-4 text-text-muted" />
            <span>Duplicate</span>
          </ActionMenu.Item>
          <ActionMenu.Separator />
          <ActionMenu.Item
            variant="danger"
            disabled={!canDelete}
            onClick={() => {
              const target = slideMenu.id;
              setSlideMenu(null);
              onSlideAction('delete', target);
            }}
          >
            <TrashIcon className="w-4 h-4" />
            <span>Delete slide</span>
          </ActionMenu.Item>
        </ActionMenu>
      )}
    </div>
  );
}
