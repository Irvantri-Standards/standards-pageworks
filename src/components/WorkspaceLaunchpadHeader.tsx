import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ThemeMode } from '../types/pageworks';
import {
  clamp01,
  computeScrollProgress,
  easeInCubic,
  easeOutCubic,
  interpolateMorphRect,
  isRectCollapsed,
  lerp,
  MorphRect,
} from '../utils/launchpadMorph';
import { handleMenuTriggerKeyDown } from '../hooks/useMenuFocus';
import { MenuInitialFocus } from '../utils/menuFocus';
import { getThemeTooltip } from '../utils/theme';
import {
  BoltIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  DuplicateIcon,
  IrvantriLogo,
  LockClosedIcon,
  PlusIcon,
  SearchIcon,
  ThemeIcon,
  UploadIcon,
} from './Icons';
import {
  LaunchpadA4SheetArt,
  LaunchpadGridPattern,
  LaunchpadSlideArt,
} from './WorkspaceLaunchpadArt';

const BAR_HEIGHT = 56;
const BAR_EDGE_GAP = 6;
const SNAP_DELAY_MS = 180;
const SHORTCUT_LABEL =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
    ? '⌘K'
    : 'Ctrl K';

const MORPH_IDS = ['logo', 'title', 'search', 'new', 'import', 'backup', 'theme'] as const;
type MorphId = (typeof MORPH_IDS)[number];
const LABEL_MORPH_IDS: readonly MorphId[] = ['new', 'import', 'backup'];

interface MorphMeasurement {
  from: MorphRect;
  to: MorphRect | null;
  fromLabel: number;
  toLabel: number;
  fromFont: number;
  toFont: number;
}

function measureRelative(el: Element, rootRect: DOMRect): MorphRect {
  const rect = el.getBoundingClientRect();
  return {
    left: rect.left - rootRect.left,
    top: rect.top - rootRect.top,
    width: rect.width,
    height: rect.height,
  };
}

export interface WorkspaceLaunchpadHeaderProps {
  scrollRootRef: React.RefObject<HTMLElement | null>;
  hasItems: boolean;
  searchQuery: string;
  onSearchChange: (next: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  newMenuOpen: boolean;
  onToggleNewMenu: () => void;
  onOpenNewMenu?: (initialFocus: MenuInitialFocus) => void;
  newMenuRef: React.RefObject<HTMLDivElement | null>;
  newMenuTriggerRef?: React.RefObject<HTMLButtonElement | null>;
  renderNewMenu: (align: 'center' | 'left' | 'right') => React.ReactNode;
  onImport: () => void;
  onBackup: () => void;
  onCycleTheme: () => void;
  themeMode: ThemeMode;
}

export function WorkspaceLaunchpadHeader({
  scrollRootRef,
  hasItems,
  searchQuery,
  onSearchChange,
  searchInputRef,
  newMenuOpen,
  onToggleNewMenu,
  onOpenNewMenu,
  newMenuRef,
  newMenuTriggerRef,
  renderNewMenu,
  onImport,
  onBackup,
  onCycleTheme,
  themeMode,
}: WorkspaceLaunchpadHeaderProps) {
  const headerRef = useRef<HTMLElement | null>(null);
  const heroFlowRef = useRef<HTMLDivElement | null>(null);
  const barFlowRef = useRef<HTMLDivElement | null>(null);
  const morphNodesRef = useRef<Partial<Record<MorphId, HTMLElement | null>>>({});
  const measurementsRef = useRef<Partial<Record<MorphId, MorphMeasurement>>>({});
  const progressRef = useRef(0);
  const travelRef = useRef(0);
  const rafRef = useRef(0);

  const [heroHeight, setHeroHeight] = useState(0);
  const [measured, setMeasured] = useState(false);
  const [menuAlign, setMenuAlign] = useState<'center' | 'left' | 'right'>('center');

  const bindMorph = (id: MorphId) => (node: HTMLElement | null) => {
    morphNodesRef.current[id] = node;
  };

  const applyProgress = useCallback((rawProgress: number) => {
    const header = headerRef.current;
    if (!header) return;
    const p = clamp01(rawProgress);
    progressRef.current = p;
    header.style.setProperty('--p', p.toFixed(4));
    header.dataset.collapsed = p >= 1 ? 'true' : 'false';

    for (const id of MORPH_IDS) {
      const node = morphNodesRef.current[id];
      const m = measurementsRef.current[id];
      if (!node || !m) continue;

      const hasTarget = !isRectCollapsed(m.to);
      const searchFrom = measurementsRef.current.search?.from;
      const useCurvedArc =
        id === 'logo' ||
        ((id === 'new' || id === 'import') &&
          Boolean(searchFrom) &&
          Math.abs(m.from.top - (searchFrom?.top ?? 0)) > 12);

      const tx = useCurvedArc ? easeOutCubic(p) : p;
      const ty = useCurvedArc ? easeInCubic(p) : p;

      let rect = m.from;
      if (hasTarget && m.to) {
        const travel = travelRef.current;
        const shiftedTo: MorphRect = { ...m.to, top: m.to.top - travel };
        const interp = interpolateMorphRect(m.from, shiftedTo, tx, ty);
        const visibleBottom = travel + BAR_HEIGHT - p * travel;
        const clampedTop = Math.min(interp.top, visibleBottom - interp.height - BAR_EDGE_GAP);
        rect = {
          ...interp,
          top: Math.max(clampedTop, lerp(m.from.top, shiftedTo.top, p)) + p * travel,
        };
      }

      node.style.left = `${rect.left}px`;
      node.style.top = `${rect.top}px`;

      if (id === 'title') {
        node.style.fontSize = `${lerp(m.fromFont, hasTarget ? m.toFont : m.fromFont, easeOutCubic(p))}px`;
      } else {
        node.style.width = `${rect.width}px`;
        node.style.height = `${rect.height}px`;
      }

      if (id === 'search') {
        node.style.setProperty('--lp-field-font', `${lerp(m.fromFont, m.toFont, p)}px`);
      }

      if (LABEL_MORPH_IDS.includes(id)) {
        const labelW = lerp(m.fromLabel, m.toLabel, tx);
        node.style.setProperty('--lp-label-w', `${labelW}px`);
        node.style.setProperty(
          '--lp-label-o',
          `${labelW <= 0 ? 0 : m.toLabel > 0 ? 1 : clamp01(1 - p * 2)}`
        );
        node.style.setProperty(
          '--lp-label-gap',
          `${lerp(m.fromLabel > 0 ? 8 : 0, m.toLabel > 0 ? 8 : 0, tx)}px`
        );
      }

      node.style.opacity = hasTarget ? '' : `${clamp01(1 - p * 2.5)}`;
      node.style.visibility = !hasTarget && p > 0.4 ? 'hidden' : '';
    }
  }, []);

  const remeasure = useCallback(() => {
    const header = headerRef.current;
    const heroFlow = heroFlowRef.current;
    const barFlow = barFlowRef.current;
    if (!header || !heroFlow || !barFlow) return;

    const rootRect = header.getBoundingClientRect();
    const nextMap: Partial<Record<MorphId, MorphMeasurement>> = {};

    for (const id of MORPH_IDS) {
      const fromEl = heroFlow.querySelector(`[data-lp-from="${id}"]`);
      if (!fromEl) continue;
      const toEl = barFlow.querySelector(`[data-lp-to="${id}"]`);
      const fromLbl = fromEl.querySelector('[data-lp-label]');
      const toLbl = toEl?.querySelector('[data-lp-label]');
      const fromLblW = fromLbl ? Math.ceil(fromLbl.getBoundingClientRect().width) : 0;
      const toLblW = toLbl ? Math.ceil(toLbl.getBoundingClientRect().width) : 0;

      nextMap[id] = {
        from: measureRelative(fromEl, rootRect),
        to: toEl ? measureRelative(toEl, rootRect) : null,
        fromLabel: fromLblW > 0 ? fromLblW + 4 : 0,
        toLabel: toLblW > 0 ? toLblW + 4 : 0,
        fromFont: parseFloat(getComputedStyle(fromEl).fontSize) || 16,
        toFont: (toEl && parseFloat(getComputedStyle(toEl).fontSize)) || 16,
      };
    }

    measurementsRef.current = nextMap;
    travelRef.current = Math.max(0, heroFlow.offsetHeight - BAR_HEIGHT);
    setHeroHeight(heroFlow.offsetHeight);
    setMeasured(true);
    applyProgress(progressRef.current);
  }, [applyProgress]);

  useLayoutEffect(() => {
    remeasure();
    const header = headerRef.current;
    if (!header || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => remeasure());
    ro.observe(header);
    if (heroFlowRef.current) ro.observe(heroFlowRef.current);
    let cancelled = false;
    document.fonts?.ready.then(() => {
      if (!cancelled) remeasure();
    });
    return () => {
      cancelled = true;
      ro.disconnect();
    };
  }, [remeasure, hasItems]);

  useEffect(() => {
    const scrollEl = scrollRootRef.current;
    if (!scrollEl || heroHeight <= 0) return;

    const syncScroll = () => {
      rafRef.current = 0;
      applyProgress(computeScrollProgress(scrollEl.scrollTop, heroHeight, BAR_HEIGHT));
    };

    let snapTimer = 0;
    const snapToRest = () => {
      const p = progressRef.current;
      if (p <= 0 || p >= 1) return;
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      scrollEl.scrollTo({
        top: p < 0.5 ? 0 : Math.max(0, heroHeight - BAR_HEIGHT),
        behavior: reduced ? 'auto' : 'smooth',
      });
    };

    const onScroll = () => {
      if (!rafRef.current) {
        rafRef.current = requestAnimationFrame(syncScroll);
      }
      window.clearTimeout(snapTimer);
      snapTimer = window.setTimeout(snapToRest, SNAP_DELAY_MS);
    };

    syncScroll();
    scrollEl.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.clearTimeout(snapTimer);
      scrollEl.removeEventListener('scroll', onScroll);
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
    };
  }, [scrollRootRef, heroHeight, applyProgress]);

  const handleScrollToTop = () => {
    const scrollEl = scrollRootRef.current;
    if (!scrollEl) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    scrollEl.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };

  return (
    <header
      ref={headerRef}
      id="workspace-launchpad"
      aria-label="Standards Pageworks launchpad"
      data-measured={measured ? 'true' : 'false'}
      className="pw-lp @container sticky z-30 shrink-0"
      style={{ top: `${-(Math.max(heroHeight, BAR_HEIGHT) - BAR_HEIGHT)}px` }}
    >
      {/* Hero Backdrop, Grid, Accent Hairline & Wide-Screen Decorative Illustrations */}
      <div
        aria-hidden="true"
        className="pw-lp-bg absolute inset-0 overflow-hidden pointer-events-none"
      >
        <div className="pw-lp-fade-slow absolute inset-0">
          <LaunchpadGridPattern className="text-white opacity-[0.07]" />
        </div>
        <div className="pw-lp-fade-slow absolute top-0 inset-x-0 flex h-1">
          <span className="w-[24%] bg-brand-accent" />
          <span className="flex-1 bg-light-primary-hover dark:bg-dark-surface-muted" />
        </div>
        <div className="pw-lp-art absolute inset-0">
          <LaunchpadA4SheetArt className="hidden @[1180px]:block absolute -left-8 -bottom-12 w-[270px]" />
          <LaunchpadSlideArt className="hidden @[1180px]:block absolute -right-6 -bottom-8 w-[270px]" />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pw-lp-bar-edge absolute inset-x-0 bottom-0 h-px pointer-events-none"
      />

      {/* Expanded Hero Layout Measurement Skeleton (invisible mirrors for FLIP from-rects) */}
      <div ref={heroFlowRef} className="relative">
        <div className="flex items-center justify-end gap-space-1 px-space-4 sm:px-space-5 pt-space-2">
          <span
            data-lp-from="backup"
            aria-hidden="true"
            className="invisible inline-flex items-center justify-center gap-space-2 h-11 min-w-11 md:px-2.5 text-label-sm whitespace-nowrap"
          >
            <span className="w-3.5 h-3.5 shrink-0" />
            <span data-lp-label="" className="hidden md:inline">
              Export workspace as JSON
            </span>
          </span>
          <span
            data-lp-from="theme"
            aria-hidden="true"
            className="invisible inline-block w-11 h-11"
          />
        </div>

        <div className="mx-auto max-w-3xl px-space-4 sm:px-space-6 pt-space-2 pb-space-12 flex flex-col items-center text-center">
          <div className="flex items-center justify-center gap-space-2">
            <span
              data-lp-from="logo"
              aria-hidden="true"
              className="invisible inline-block w-11 h-11 -m-2 md:w-7 md:h-7 md:m-0"
            />
            <span className="pw-lp-fade pw-lp-quiet text-label-sm uppercase">
              Irvantri Standards
            </span>
          </div>

          <span
            data-lp-from="title"
            aria-hidden="true"
            className="invisible mt-space-3 font-headline font-extrabold text-[clamp(28px,8vw,48px)] leading-[1.12] tracking-[-0.03em] whitespace-nowrap"
          >
            Standards Pageworks
          </span>

          <p className="pw-lp-fade pw-lp-quiet mt-space-3 text-body-lg md:text-[16px] md:leading-[24px] max-w-[52ch] text-balance">
            Controlled documents and decks with live normative preflight checks.
          </p>

          <div className="mt-space-6 w-full flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-space-2">
            {hasItems && (
              <span
                data-lp-from="search"
                aria-hidden="true"
                className="invisible block w-full sm:w-auto sm:flex-1 min-w-0 h-space-11 text-[16px]"
              />
            )}
            <div className="flex w-full flex-col min-[360px]:w-auto min-[360px]:flex-row items-stretch min-[360px]:items-center justify-center gap-space-3 md:gap-space-2 shrink-0">
              <span
                data-lp-from="new"
                aria-hidden="true"
                className="invisible flex-none min-[360px]:flex-1 sm:flex-initial inline-flex items-center justify-center gap-space-2 h-11 px-space-4 whitespace-nowrap"
              >
                <span className="w-4 h-4 shrink-0" />
                <span data-lp-label="" className="inline-flex items-center gap-space-2 text-label-lg">
                  Create folio
                  <span className="w-4 h-4 shrink-0" />
                </span>
              </span>
              <span
                data-lp-from="import"
                aria-hidden="true"
                className="invisible flex-none min-[360px]:flex-1 sm:flex-initial inline-flex items-center justify-center gap-space-2 h-11 px-space-4 border border-transparent whitespace-nowrap"
              >
                <span className="w-4 h-4 shrink-0" />
                <span data-lp-label="" className="text-label-lg">
                  Import folio
                </span>
              </span>
            </div>
          </div>

          <ul className="pw-lp-fade pw-lp-quiet mt-space-5 flex flex-wrap items-center justify-center gap-x-space-6 gap-y-space-2 text-body-md">
            <li className="inline-flex items-center gap-1.5">
              <BoltIcon className="w-4 h-4 text-light-on-deep dark:text-dark-primary" />
              Works offline
            </li>
            <li className="inline-flex items-center gap-1.5">
              <CheckCircleIcon className="w-4 h-4 text-light-on-deep dark:text-dark-primary" />
              Live normative checks
            </li>
            <li className="inline-flex items-center gap-1.5">
              <LockClosedIcon className="w-4 h-4 text-light-on-deep dark:text-dark-primary" />
              Stored only in this browser
            </li>
          </ul>
        </div>
      </div>

      {/* Collapsed 56px Bar Measurement Skeleton (3-column grid for FLIP to-rects) */}
      <div
        ref={barFlowRef}
        aria-hidden="true"
        className="invisible pointer-events-none absolute inset-x-0 bottom-0 grid grid-cols-[minmax(max-content,1fr)_minmax(0,36rem)_minmax(max-content,1fr)] items-center gap-space-3 px-space-4 sm:px-space-5"
        style={{ height: `${BAR_HEIGHT}px` }}
      >
        <span className="justify-self-start flex items-center gap-space-2">
          <span data-lp-to="logo" className="inline-block w-11 h-11 -ml-2 md:w-6 md:h-6 md:ml-0" />
          <span
            data-lp-to="title"
            className="hidden md:inline font-headline font-extrabold text-[17px] leading-[1.12] tracking-[-0.03em] whitespace-nowrap"
          >
            Pageworks
          </span>
        </span>

        {hasItems ? (
          <span data-lp-to="search" className="w-full h-space-11 text-[14px]" />
        ) : (
          <span />
        )}

        <span className="justify-self-end flex items-center gap-space-2">
          <span data-lp-to="new" className="inline-block w-11 h-11" />
          <span data-lp-to="import" className="hidden min-[480px]:inline-block w-11 h-11" />
          <span data-lp-to="backup" className="hidden sm:inline-block w-11 h-11" />
          <span data-lp-to="theme" className="inline-block w-11 h-11" />
        </span>
      </div>

      {/* Interactive Morphing Controls Layer */}
      <div className="pw-lp-morphs pointer-events-none absolute inset-0 z-10">
        <button
          ref={bindMorph('logo')}
          type="button"
          onClick={handleScrollToTop}
          aria-label="Irvantri Standards, back to top"
          title="Back to top"
          className="pw-lp-morph pw-lp-logo pointer-events-auto rounded-sm"
        >
          <span className="pw-lp-logo-inverse absolute inset-0 flex items-center justify-center">
            <IrvantriLogo variant="inverse" className="w-7 h-7 md:w-full md:h-full" />
          </span>
          <span className="pw-lp-logo-color absolute inset-0 flex items-center justify-center">
            <IrvantriLogo variant="color" className="w-6 h-6 md:w-full md:h-full" />
          </span>
        </button>

        <h1
          ref={bindMorph('title')}
          className="pw-lp-morph pw-lp-ink pointer-events-auto font-headline font-extrabold leading-[1.12] tracking-[-0.03em] whitespace-nowrap m-0"
        >
          <span className="pw-lp-title-prefix">Standards </span>Pageworks
        </h1>

        {hasItems && (
          <div
            ref={bindMorph('search')}
            className="pw-lp-morph pw-lp-field pointer-events-auto flex items-center"
          >
            <SearchIcon className="pw-lp-field-icon w-5 h-5 absolute left-2.5 sm:left-3 pointer-events-none hidden min-[480px]:block" />
            {/* Include the field's one-pixel top and bottom borders in the input target. */}
            <input
              ref={searchInputRef}
              id="library-search"
              type="search"
              aria-label="Search folios"
              aria-keyshortcuts="Control+K Meta+K"
              placeholder="Search folios"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full h-[calc(100%+2px)] pl-space-3 min-[480px]:pl-9 sm:pl-10 pr-space-2 sm:pr-16 bg-transparent border-0 rounded-[inherit] text-light-on-surface dark:text-dark-on-surface placeholder:text-text-muted"
            />
            <kbd
              aria-hidden="true"
              className="hidden sm:inline-flex absolute right-3 px-1.5 border border-border-subtle dark:border-dark-surface-muted rounded-sm font-code text-code-md text-text-muted dark:text-dark-on-surface-muted pointer-events-none"
            >
              {SHORTCUT_LABEL}
            </kbd>
          </div>
        )}

        <div
          ref={(el) => {
            morphNodesRef.current.new = el;
            (newMenuRef as React.MutableRefObject<HTMLDivElement | null>).current = el;
          }}
          className="pw-lp-morph pointer-events-auto"
        >
          <button
            ref={newMenuTriggerRef}
            id="btn-new-document-top"
            type="button"
            data-primary-action="true"
            aria-haspopup="menu"
            aria-expanded={newMenuOpen}
            aria-controls={newMenuOpen ? 'new-document-popover' : undefined}
            aria-label="Create folio"
            title="Create folio"
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const halfMenu = 160;
              const center = rect.left + rect.width / 2;
              if (center + halfMenu > window.innerWidth - 8) {
                setMenuAlign('right');
              } else if (center - halfMenu < 8) {
                setMenuAlign('left');
              } else {
                setMenuAlign('center');
              }
              onToggleNewMenu();
            }}
            onKeyDown={(e) => {
              handleMenuTriggerKeyDown(e, newMenuOpen, (initialFocus) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const halfMenu = 160;
                const center = rect.left + rect.width / 2;
                if (center + halfMenu > window.innerWidth - 8) {
                  setMenuAlign('right');
                } else if (center - halfMenu < 8) {
                  setMenuAlign('left');
                } else {
                  setMenuAlign('center');
                }
                if (onOpenNewMenu) {
                  onOpenNewMenu(initialFocus);
                } else {
                  onToggleNewMenu();
                }
              });
            }}
            className="pw-lp-btn pw-lp-new w-full h-full"
          >
            <PlusIcon className="w-4 h-4" />
            <span className="pw-lp-label text-label-lg">
              <span className="inline-flex items-center gap-space-2">
                Create folio
                <ChevronDownIcon
                  className={`w-4 h-4 transition-transform duration-state-change ${
                    newMenuOpen ? 'rotate-180' : ''
                  }`}
                />
              </span>
            </span>
          </button>
          {newMenuOpen && renderNewMenu(menuAlign)}
        </div>

        <button
          ref={bindMorph('import')}
          id="btn-import-file"
          type="button"
          onClick={onImport}
          aria-label="Import folio"
          title="Import folio"
          className="pw-lp-morph pw-lp-btn pw-lp-outline pointer-events-auto"
        >
          <UploadIcon className="w-4 h-4" />
          <span className="pw-lp-label text-label-lg">Import folio</span>
        </button>

        <button
          ref={bindMorph('backup')}
          id="btn-backup-json"
          type="button"
          onClick={onBackup}
          aria-label="Export workspace as JSON"
          title="Export workspace as JSON"
          className="pw-lp-morph pw-lp-btn pw-lp-quiet-btn pointer-events-auto text-label-sm"
        >
          <DuplicateIcon className="w-3.5 h-3.5" />
          <span className="pw-lp-label">Export workspace as JSON</span>
        </button>

        <button
          ref={bindMorph('theme')}
          id="btn-theme-toggle"
          type="button"
          onClick={onCycleTheme}
          aria-label="Switch interface theme"
          title={getThemeTooltip(themeMode)}
          className="pw-lp-morph pw-lp-btn pw-lp-quiet-btn pointer-events-auto"
        >
          <ThemeIcon mode={themeMode} />
        </button>
      </div>
    </header>
  );
}
