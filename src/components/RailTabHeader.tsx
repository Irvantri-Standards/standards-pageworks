import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  ControlPresentation,
  resolveSingleControlMode,
} from '../utils/responsiveControl';
import { CompactSelectMenu, CompactSelectOption } from './CompactSelectMenu';

export interface RailTabSpec {
  id: string;
  buttonId: string;
  panelId: string;
  label: string;
  badge?: string | number;
  badgeId?: string;
  badgeTone?: 'neutral' | 'warning';
  title?: string;
}

interface RailTabHeaderProps {
  tabs: [RailTabSpec, RailTabSpec];
  activeTab: string;
  onChangeTab: (tabId: string) => void;
  ariaLabel: string;
  dropdownTriggerId: string;
  dropdownAlign?: 'start' | 'end';
  widthHint?: number;
  compact?: boolean;
}

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

function getBadgeClasses(tone: 'neutral' | 'warning' = 'neutral'): string {
  if (tone === 'warning') {
    return 'inline-flex items-center justify-center min-w-[18px] px-1.5 rounded-sm bg-light-warning-bg dark:bg-dark-warning-bg text-light-on-warning-bg dark:text-dark-on-warning-bg text-[11px] leading-[16px] font-semibold tabular-nums shrink-0';
  }
  return 'text-[11px] font-medium tabular-nums text-text-muted dark:text-dark-on-surface-muted shrink-0';
}

export function RailTabHeader({
  tabs,
  activeTab,
  onChangeTab,
  ariaLabel,
  dropdownTriggerId,
  dropdownAlign = 'start',
  widthHint,
  compact = false,
}: RailTabHeaderProps) {
  const [tabsMode, setTabsMode] = useState<ControlPresentation>('inline');
  const headerRef = useRef<HTMLDivElement>(null);
  const firstTabRef = useRef<HTMLButtonElement>(null);
  const secondTabRef = useRef<HTMLButtonElement>(null);
  const firstProbeRef = useRef<HTMLSpanElement>(null);
  const secondProbeRef = useRef<HTMLSpanElement>(null);

  const [firstTab, secondTab] = tabs;

  useLayoutEffect(() => {
    const headerEl = headerRef.current;
    const probeA = firstProbeRef.current;
    const probeB = secondProbeRef.current;
    if (!headerEl || !probeA || !probeB) return;

    const measure = () => {
      const style = getComputedStyle(headerEl);
      const innerWidth =
        headerEl.clientWidth -
        (parseFloat(style.paddingLeft) || 0) -
        (parseFloat(style.paddingRight) || 0);
      const maxTabWidth = Math.max(
        Math.ceil(probeA.getBoundingClientRect().width),
        Math.ceil(probeB.getBoundingClientRect().width)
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
    ro.observe(probeA);
    ro.observe(probeB);
    return () => ro.disconnect();
  }, [
    firstTab.label,
    firstTab.badge,
    secondTab.label,
    secondTab.badge,
    activeTab,
    widthHint,
    compact,
  ]);

  const dropdownOptions = useMemo<CompactSelectOption[]>(
    () =>
      tabs.map((tab) => ({
        value: tab.id,
        label: tab.label,
        badgeCount: tab.badge,
        badgeClassName:
          tab.badgeTone === 'warning'
            ? 'bg-light-warning-bg dark:bg-dark-warning-bg text-light-on-warning-bg dark:text-dark-on-warning-bg font-semibold'
            : undefined,
      })),
    [tabs]
  );

  const activeSpec = activeTab === secondTab.id ? secondTab : firstTab;

  const handleTabKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    let next: string | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      next = activeTab === firstTab.id ? secondTab.id : firstTab.id;
    } else if (e.key === 'Home') {
      next = firstTab.id;
    } else if (e.key === 'End') {
      next = secondTab.id;
    }
    if (!next) return;
    e.preventDefault();
    onChangeTab(next);
    requestAnimationFrame(() => {
      (next === firstTab.id ? firstTabRef : secondTabRef).current?.focus();
    });
  };

  return (
    <div
      ref={headerRef}
      className="relative shrink-0 min-h-[44px] px-space-3 py-1.5 bg-light-surface dark:bg-dark-surface border-b border-border-subtle dark:border-dark-surface-muted flex items-center justify-between gap-space-2"
    >
      {tabsMode === 'dropdown' ? (
        <div data-responsive-mode="dropdown" className="flex w-full min-w-0">
          <CompactSelectMenu
            triggerId={dropdownTriggerId}
            ariaLabel={ariaLabel}
            value={activeTab}
            onChange={onChangeTab}
            options={dropdownOptions}
            align={dropdownAlign}
            fullWidth
            triggerBadge={
              activeSpec.badge !== undefined ? (
                <span
                  id={activeSpec.badgeId}
                  title={activeSpec.title}
                  className={getBadgeClasses(activeSpec.badgeTone)}
                >
                  {activeSpec.badge}
                </span>
              ) : null
            }
          />
        </div>
      ) : (
        <div
          role="tablist"
          aria-label={ariaLabel}
          data-responsive-mode="inline"
          className="w-full grid grid-cols-2 items-center gap-0.5 p-0.5 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted min-w-0"
        >
          {tabs.map((tab, idx) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={idx === 0 ? firstTabRef : secondTabRef}
                id={tab.buttonId}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-controls={tab.panelId}
                tabIndex={isActive ? 0 : -1}
                title={tab.title || tab.label}
                onClick={() => onChangeTab(tab.id)}
                onKeyDown={handleTabKeyDown}
                className={`w-full min-w-0 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm text-label-sm inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors duration-state-change ${FOCUS_RING} ${
                  isActive
                    ? 'bg-light-surface dark:bg-dark-surface text-light-deep dark:text-dark-deep shadow-card'
                    : 'text-text-muted dark:text-dark-on-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface'
                }`}
              >
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    id={tab.badgeId}
                    className={getBadgeClasses(tab.badgeTone)}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Off-flow measurement probes for exact inline-vs-dropdown threshold */}
      <div
        aria-hidden="true"
        className="pointer-events-none invisible fixed -top-[9999px] left-0 flex items-center gap-2 whitespace-nowrap"
      >
        <span
          ref={firstProbeRef}
          className="px-space-2 text-label-sm inline-flex items-center gap-1.5"
        >
          <span>{firstTab.label}</span>
          {firstTab.badge !== undefined && (
            <span className={getBadgeClasses(firstTab.badgeTone)}>
              {firstTab.badge}
            </span>
          )}
        </span>
        <span
          ref={secondProbeRef}
          className="px-space-2 text-label-sm inline-flex items-center gap-1.5"
        >
          <span>{secondTab.label}</span>
          {secondTab.badge !== undefined && (
            <span className={getBadgeClasses(secondTab.badgeTone)}>
              {secondTab.badge}
            </span>
          )}
        </span>
      </div>
    </div>
  );
}
