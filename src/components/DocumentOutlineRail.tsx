import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { DocumentSection } from '../types/pageworks';
import {
  ControlPresentation,
  resolveSingleControlMode,
} from '../utils/responsiveControl';
import { CompactSelectMenu, CompactSelectOption } from './CompactSelectMenu';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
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
  onChapterAction: (
    action: 'move-top' | 'move-bottom' | 'duplicate' | 'delete',
    chapterId: string
  ) => void;
  onAddSection: (kind: 'chapter' | 'appendix') => void;
  widthPx: number;
  autoHide: boolean;
  onToggleAutoHide: () => void;
  compact?: boolean;
  overlayOpen?: boolean;
  onToggleOverlay?: () => void;
  resizer?: React.ReactNode;
  activeIndex: number;
  createdAtLabel: string;
  updatedAtLabel: string;
  activeTab?: 'outline' | 'assets';
  onChangeTab?: (tab: 'outline' | 'assets') => void;
  assetCount?: number;
  assetsPanel?: React.ReactNode;
}

export function DocumentOutlineRail({
  sections,
  activeId,
  onSelectSection,
  onReorderChapter,
  onChapterAction,
  onAddSection,
  widthPx,
  autoHide,
  onToggleAutoHide,
  compact = false,
  overlayOpen = false,
  onToggleOverlay,
  resizer,
  activeIndex,
  createdAtLabel,
  updatedAtLabel,
  activeTab = 'outline',
  onChangeTab,
  assetCount = 0,
  assetsPanel,
}: DocumentOutlineRailProps) {
  const [hoverOpen, setHoverOpen] = useState(false);
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverId, setDragOverId] = useState<string | null>(null);
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [chapterMenu, setChapterMenu] = useState<{
    id: string;
    left: number;
    top: number;
  } | null>(null);

  const [tabsMode, setTabsMode] = useState<ControlPresentation>('inline');

  const addMenuRef = useRef<HTMLDivElement>(null);
  const chapterMenuRef = useRef<HTMLDivElement>(null);
  const outlineTabRef = useRef<HTMLButtonElement>(null);
  const assetsTabRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const outlineProbeRef = useRef<HTMLSpanElement>(null);
  const assetsProbeRef = useRef<HTMLSpanElement>(null);

  const hasRailTabs = Boolean(onChangeTab && assetsPanel);
  const sectionPosText = `${activeIndex + 1}/${sections.length}`;

  useLayoutEffect(() => {
    if (!hasRailTabs) {
      setTabsMode('inline');
      return;
    }
    const headerEl = headerRef.current;
    const outlineProbeEl = outlineProbeRef.current;
    const assetsProbeEl = assetsProbeRef.current;
    if (!headerEl || !outlineProbeEl || !assetsProbeEl) return;

    const measure = () => {
      const style = getComputedStyle(headerEl);
      const innerWidth =
        headerEl.clientWidth -
        (parseFloat(style.paddingLeft) || 0) -
        (parseFloat(style.paddingRight) || 0);
      const maxTabWidth = Math.max(
        Math.ceil(outlineProbeEl.getBoundingClientRect().width),
        Math.ceil(assetsProbeEl.getBoundingClientRect().width)
      );
      // Equal 50/50 grid-cols-2 needs 2 * maxTabWidth + track padding/gap (6px)
      const controlWidth = maxTabWidth * 2 + 6;
      setTabsMode((prev) =>
        resolveSingleControlMode({
          availableWidth: innerWidth,
          controlWidth,
          siblingWidth: 0,
          gapPx: 0,
          isCurrentlyCollapsed: prev === 'dropdown',
          hysteresisPx: 6,
        })
      );
    };

    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const ro = new ResizeObserver(measure);
    ro.observe(headerEl);
    ro.observe(outlineProbeEl);
    ro.observe(assetsProbeEl);
    return () => ro.disconnect();
  }, [hasRailTabs, activeTab, assetCount, activeIndex, sections.length, widthPx, compact]);

  const railTabOptions = useMemo<CompactSelectOption[]>(
    () => [
      {
        value: 'outline',
        label: 'Outline',
        badgeCount: sectionPosText,
      },
      {
        value: 'assets',
        label: 'Figures',
        badgeCount: assetCount > 0 ? assetCount : undefined,
      },
    ],
    [sectionPosText, assetCount]
  );

  const handleRailTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!onChangeTab) return;
    let next: 'outline' | 'assets' | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      next = activeTab === 'outline' ? 'assets' : 'outline';
    } else if (e.key === 'Home') {
      next = 'outline';
    } else if (e.key === 'End') {
      next = 'assets';
    }
    if (!next) return;
    e.preventDefault();
    onChangeTab(next);
    requestAnimationFrame(() => {
      (next === 'outline' ? outlineTabRef : assetsTabRef).current?.focus();
    });
  };

  useEffect(() => {
    if (activeTab !== 'outline') {
      setAddMenuOpen(false);
      setChapterMenu(null);
    }
  }, [activeTab]);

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
        <span className="px-space-2 py-0.5 rounded-sm bg-light-warning-bg dark:bg-dark-warning-bg text-light-on-warning-bg dark:text-dark-on-warning-bg text-label-sm tabular-nums shrink-0">
          {count}
        </span>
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

  const isOverlayMode = compact || autoHide;
  const isShown = compact ? overlayOpen : !autoHide || hoverOpen;
  const handleToggleButton = () => {
    setHoverOpen(false);
    if (compact) {
      onToggleOverlay?.();
    } else {
      onToggleAutoHide();
    }
  };

  return (
    <nav
      id="outline-rail"
      aria-label="Outline panel"
      onMouseLeave={() => {
        if (!compact && autoHide) setHoverOpen(false);
      }}
      style={{ width: `${widthPx}px` }}
      className={`chrome-rail shrink-0 max-w-[88vw] bg-light-surface dark:bg-dark-surface border-r border-border-subtle dark:border-dark-surface-muted flex flex-col min-h-0 transition-transform duration-surface-enter ease-surface-enter ${
        isOverlayMode
          ? `absolute inset-y-0 left-0 z-30 shadow-[0_12px_32px_rgba(15,23,42,0.14)] ${
              isShown ? 'translate-x-0' : '-translate-x-full'
            }`
          : 'relative'
      }`}
    >
      {!compact && autoHide && (
        <div
          aria-hidden="true"
          onMouseEnter={() => setHoverOpen(true)}
          className="absolute inset-y-0 left-full w-4 z-20"
        />
      )}

      <button
        id="btn-toggle-outline"
        type="button"
        onClick={handleToggleButton}
        aria-label={
          compact
            ? overlayOpen
              ? 'Hide outline panel'
              : 'Show outline panel'
            : autoHide
              ? 'Pin outline panel'
              : 'Auto-hide outline panel'
        }
        aria-pressed={compact ? overlayOpen : autoHide}
        title={
          compact
            ? overlayOpen
              ? 'Hide outline panel'
              : 'Show outline panel'
            : autoHide
              ? 'Pin outline panel'
              : 'Auto-hide outline panel'
        }
        className={`absolute left-full top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center w-5 h-10 rounded-r-md border border-l-0 border-border-subtle dark:border-dark-surface-muted shadow-action focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change ${
          isOverlayMode && !isShown
            ? 'bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
            : 'bg-light-surface dark:bg-dark-surface text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint'
        }`}
      >
        {isShown ? (
          <ChevronLeftIcon className="w-3.5 h-3.5" />
        ) : (
          <ChevronRightIcon className="w-3.5 h-3.5" />
        )}
      </button>

      {!isOverlayMode && resizer}

        <div
          ref={headerRef}
          className="relative shrink-0 min-h-[44px] px-space-3 py-1.5 bg-light-surface dark:bg-dark-surface border-b border-border-subtle dark:border-dark-surface-muted flex items-center justify-between gap-space-2"
        >
          {onChangeTab && assetsPanel ? (
            tabsMode === 'dropdown' ? (
              <div data-responsive-mode="dropdown" className="flex w-full min-w-0">
                <CompactSelectMenu
                  triggerId="btn-rail-tab-menu"
                  ariaLabel="Sidebar panels"
                  value={activeTab}
                  onChange={(val) => onChangeTab(val as 'outline' | 'assets')}
                  options={railTabOptions}
                  align="start"
                  fullWidth
                  triggerBadge={
                    activeTab === 'outline' ? (
                      <span
                        id="status-section-pos"
                        title={`Section ${activeIndex + 1} of ${sections.length}`}
                        className="text-[11px] font-medium tabular-nums text-text-muted dark:text-dark-on-surface-muted"
                      >
                        {sectionPosText}
                      </span>
                    ) : assetCount > 0 ? (
                      <span
                        id="pw-assets-count-label"
                        className="text-[11px] font-medium tabular-nums text-text-muted dark:text-dark-on-surface-muted"
                      >
                        {assetCount}
                      </span>
                    ) : null
                  }
                />
              </div>
            ) : (
              <div
                role="tablist"
                aria-label="Sidebar panels"
                data-responsive-mode="inline"
                className="w-full grid grid-cols-2 items-center gap-0.5 p-0.5 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted min-w-0"
              >
                <button
                  ref={outlineTabRef}
                  id="btn-rail-tab-outline"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'outline'}
                  aria-controls="pw-rail-panel-outline"
                  tabIndex={activeTab === 'outline' ? 0 : -1}
                  title={`Outline — Section ${activeIndex + 1} of ${sections.length}`}
                  onClick={() => onChangeTab('outline')}
                  onKeyDown={handleRailTabKeyDown}
                  className={`w-full min-w-0 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors duration-state-change focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] ${
                    activeTab === 'outline'
                      ? 'bg-light-surface dark:bg-dark-surface text-light-deep dark:text-dark-deep shadow-card'
                      : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span>Outline</span>
                  <span
                    id="status-section-pos"
                    className="text-[11px] font-medium tabular-nums text-text-muted dark:text-dark-on-surface-muted"
                  >
                    {sectionPosText}
                  </span>
                </button>
                <button
                  ref={assetsTabRef}
                  id="btn-rail-tab-assets"
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'assets'}
                  aria-controls="pw-rail-panel-assets"
                  tabIndex={activeTab === 'assets' ? 0 : -1}
                  title={`Figures (${assetCount} ${assetCount === 1 ? 'figure' : 'figures'})`}
                  onClick={() => onChangeTab('assets')}
                  onKeyDown={handleRailTabKeyDown}
                  className={`w-full min-w-0 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors duration-state-change focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] ${
                    activeTab === 'assets'
                      ? 'bg-light-surface dark:bg-dark-surface text-light-deep dark:text-dark-deep shadow-card'
                      : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span>Figures</span>
                  {assetCount > 0 && (
                    <span
                      id="pw-assets-count-label"
                      className="text-[11px] font-medium tabular-nums text-text-muted dark:text-dark-on-surface-muted"
                    >
                      {assetCount}
                    </span>
                  )}
                </button>
              </div>
            )
          ) : (
            <>
              <span className="px-space-2 text-label-lg text-light-deep dark:text-dark-deep truncate">
                Outline
              </span>
              <span
                id="status-section-pos"
                title={`Section ${activeIndex + 1} of ${sections.length}`}
                className="text-label-sm text-text-muted dark:text-dark-on-surface-muted tabular-nums shrink-0"
              >
                {sectionPosText}
              </span>
            </>
          )}
          {hasRailTabs && (
            <>
              <span
                ref={outlineProbeRef}
                aria-hidden="true"
                className="pointer-events-none invisible absolute left-0 top-0 -z-10 px-space-2 text-label-sm inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>Outline</span>
                <span className="text-[11px] font-medium tabular-nums">{sectionPosText}</span>
              </span>
              <span
                ref={assetsProbeRef}
                aria-hidden="true"
                className="pointer-events-none invisible absolute left-0 top-0 -z-10 px-space-2 text-label-sm inline-flex items-center gap-1.5 whitespace-nowrap"
              >
                <span>Figures</span>
                {assetCount > 0 && (
                  <span className="text-[11px] font-medium tabular-nums">{assetCount}</span>
                )}
              </span>
            </>
          )}
        </div>

        {activeTab === 'assets' && assetsPanel ? (
          <div
            id="pw-rail-panel-assets"
            role="tabpanel"
            aria-labelledby="btn-rail-tab-assets"
            className="flex-1 min-h-0 flex flex-col"
          >
            {assetsPanel}
          </div>
        ) : (
        <div
          id={onChangeTab && assetsPanel ? 'pw-rail-panel-outline' : undefined}
          role={onChangeTab && assetsPanel ? 'tabpanel' : undefined}
          aria-labelledby={onChangeTab && assetsPanel ? 'btn-rail-tab-outline' : undefined}
          className="flex-1 min-h-0 flex flex-col"
        >
        <div className="flex-1 min-h-0 overflow-y-auto p-space-3 flex flex-col gap-space-4">
          <section aria-label="Front sections">
            <p className="px-space-2 pb-space-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted">
              Front sections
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
                      className={`w-full min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm flex items-center justify-between gap-space-2 text-left transition-colors duration-state-change focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] ${
                        isActive
                          ? 'text-light-primary dark:text-dark-primary font-semibold hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                          : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                      }`}
                    >
                      <span className="flex items-center gap-space-2 min-w-0">
                        <span className="text-body-md truncate">{sec.label}</span>
                      </span>
                      {renderStatus(sec)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          <section aria-label="Chapters">
            <div className="flex items-center justify-between px-space-2 pb-space-1">
              <p className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                Chapters
              </p>
            </div>
            <ul className="flex flex-col gap-0.5" role="list">
              {chapterSections.map((sec) => {
                const isActive = sec.id === activeId;
                const isDragging = draggedId === sec.id;
                const isDragTarget = dragOverId === sec.id && draggedId !== sec.id;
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
                    className={`flex items-center gap-0.5 ${
                      isDragging ? 'opacity-50' : ''
                    } ${
                      isDragTarget
                        ? 'border-t-2 border-light-primary dark:border-dark-primary'
                        : ''
                    }`}
                  >
                    <button
                      type="button"
                      aria-current={isActive ? 'page' : undefined}
                      onClick={() => onSelectSection(sec.id)}
                      className={`flex-1 min-w-0 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm flex items-center justify-between gap-space-2 text-left transition-colors duration-state-change focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] ${
                        isActive
                          ? 'text-light-primary dark:text-dark-primary font-semibold hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                          : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                      }`}
                    >
                      <span className="flex items-center gap-space-2 min-w-0">
                        <GripDotsIcon className="w-3.5 h-3.5 text-text-muted cursor-grab shrink-0" />
                        <span className="text-body-md truncate">
                          {sec.num ? `${sec.num}. ` : ''}
                          {sec.label}
                        </span>
                      </span>
                      {renderStatus(sec)}
                    </button>

                    <button
                      type="button"
                      aria-haspopup="menu"
                      aria-expanded={chapterMenu?.id === sec.id}
                      aria-label={`Chapter ${sec.num ? `${sec.num} ` : ''}actions`}
                      title="Chapter actions"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (chapterMenu?.id === sec.id) {
                          setChapterMenu(null);
                          return;
                        }
                        const rect = e.currentTarget.getBoundingClientRect();
                        const left = Math.min(window.innerWidth - 220, Math.max(12, rect.left));
                        const openAbove = rect.bottom + 180 > window.innerHeight;
                        const top = openAbove
                          ? Math.max(12, rect.top - 180)
                          : rect.bottom + 4;
                        setChapterMenu({ id: sec.id, left, top });
                      }}
                      className="min-h-space-11 min-w-space-11 md:min-h-[30px] md:min-w-[30px] inline-flex items-center justify-center rounded-sm shrink-0 text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]"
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
              Back sections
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
                      className={`w-full min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm flex items-center justify-between gap-space-2 text-left transition-colors duration-state-change focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] ${
                        isActive
                          ? 'text-light-primary dark:text-dark-primary font-semibold hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                          : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted'
                      }`}
                    >
                      <span className="flex items-center gap-space-2 min-w-0">
                        <span className="text-body-md truncate">{sec.label}</span>
                      </span>
                      {renderStatus(sec)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <div
          ref={addMenuRef}
          className="shrink-0 p-space-3 border-t border-border-subtle dark:border-dark-surface-muted"
        >
          <div className="relative">
          {addMenuOpen && (
            <div
              role="menu"
              aria-label="Add section"
              className="absolute left-0 right-0 bottom-full mb-1 z-30 bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-popover p-1.5 flex flex-col gap-0.5"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setAddMenuOpen(false);
                  onAddSection('chapter');
                }}
                className="w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]"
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
                className="w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]"
              >
                <ListBulletIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                <span>New appendix</span>
              </button>
            </div>
          )}

          <button
            id="btn-add-section"
            type="button"
            aria-expanded={addMenuOpen}
            onClick={() => setAddMenuOpen((prev) => !prev)}
            className="w-full inline-flex items-center justify-center gap-space-2 min-h-space-11 px-space-3 bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted rounded-sm hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint hover:border-light-primary/40 dark:hover:border-dark-primary/40 active:scale-[0.98] focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change"
          >
            <PlusIcon className="w-4 h-4" />
            <span className="text-label-lg">Add section</span>
          </button>
          </div>
          <div
            id="status-timestamps"
            title={`Saved in this browser · Created: ${createdAtLabel} · Updated: ${updatedAtLabel}`}
            className="mt-space-2 px-space-1 flex items-center justify-between gap-space-2 text-label-sm text-text-muted dark:text-dark-on-surface-muted"
          >
            <span className="inline-flex items-center gap-1.5 shrink-0">
              <span className="w-1.5 h-1.5 rounded-none bg-status-success" aria-hidden="true" />
              <span>Updated</span>
            </span>
            <span id="cov-updated-at" className="tabular-nums truncate">
              {updatedAtLabel}
            </span>
          </div>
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
              className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowUpIcon className="w-4 h-4 text-text-muted" />
              <span>Move to top</span>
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
              className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint disabled:opacity-40 disabled:cursor-not-allowed"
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
              className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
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
              className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] w-full min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm flex items-center gap-space-2 text-left text-body-md text-light-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <TrashIcon className="w-4 h-4" />
              <span>Delete chapter</span>
            </button>
          </div>
        )}
        </div>
        )}
    </nav>
  );
}
