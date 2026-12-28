import React, { useLayoutEffect, useState } from 'react';
import { useSelectListbox } from '../hooks/useSelectListbox';
import { ChevronDownIcon } from './Icons';

export interface CompactSelectOption {
  value: string;
  label: string;
  triggerLabel?: string;
  icon?: React.ReactNode;
  badgeCount?: number | string;
  badgeClassName?: string;
  disabled?: boolean;
  toneClassName?: string;
}

interface CompactSelectMenuProps {
  value: string;
  options: CompactSelectOption[];
  onChange: (value: string) => void;
  ariaLabel: string;
  triggerId?: string;
  align?: 'start' | 'end';
  fullWidth?: boolean;
  triggerTitle?: string;
  triggerClassName?: string;
  hideTriggerLabel?: boolean;
  triggerBadge?: React.ReactNode;
}

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

export function CompactSelectMenu({
  value,
  options,
  onChange,
  ariaLabel,
  triggerId,
  align = 'start',
  fullWidth = false,
  triggerTitle,
  triggerClassName = '',
  hideTriggerLabel = false,
  triggerBadge,
}: CompactSelectMenuProps) {
  const [shiftX, setShiftX] = useState(0);
  const {
    open,
    activeIdx,
    setActiveIdx,
    listboxId,
    activeOptionId,
    containerRef,
    triggerRef,
    listboxRef,
    handleTriggerClick,
    handleTriggerKeyDown,
    handleContainerBlur,
    handleOptionSelect,
    handleOptionMouseDown,
    handleOptionPointerDown,
  } = useSelectListbox({
    value,
    options,
    onChange,
    triggerId,
  });

  const selectedOption = options.find((o) => o.value === value) || options[0];

  useLayoutEffect(() => {
    if (!open) {
      setShiftX(0);
      return;
    }
    const ul = listboxRef.current;
    if (!ul) return;
    const rect = ul.getBoundingClientRect();
    const pad = 8;
    let delta = 0;
    if (rect.right > window.innerWidth - pad) {
      delta = window.innerWidth - pad - rect.right;
    } else if (rect.left < pad) {
      delta = pad - rect.left;
    }
    setShiftX(Math.round(delta));
  }, [open, options.length, align, listboxRef]);

  const displayLabel = selectedOption?.triggerLabel ?? selectedOption?.label ?? '';

  return (
    <div
      ref={containerRef}
      onBlur={handleContainerBlur}
      className={`relative min-w-0 ${fullWidth ? 'flex w-full' : 'inline-flex'}`}
    >
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-controls={listboxId}
        aria-activedescendant={activeOptionId}
        title={triggerTitle || selectedOption?.label}
        onClick={handleTriggerClick}
        onKeyDown={handleTriggerKeyDown}
        className={`${FOCUS_RING} ${fullWidth ? 'w-full' : ''} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-surface dark:bg-dark-surface border border-border-default hover:border-[var(--is-focus-ring-color)] text-label-sm inline-flex items-center justify-between gap-1 shadow-card transition-colors duration-state-change whitespace-nowrap max-w-full ${
          selectedOption?.toneClassName || 'text-light-deep dark:text-dark-deep'
        } ${triggerClassName}`}
      >
        <span className="inline-flex items-center gap-space-2 min-w-0">
          {selectedOption?.icon && <span className="shrink-0">{selectedOption.icon}</span>}
          {!hideTriggerLabel && <span className="truncate">{displayLabel}</span>}
          {triggerBadge}
        </span>
        <ChevronDownIcon className="w-3.5 h-3.5 text-text-muted dark:text-dark-on-surface-muted shrink-0" />
      </button>

      {open && (
        <ul
          ref={listboxRef}
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          style={shiftX !== 0 ? { transform: `translateX(${shiftX}px)` } : undefined}
          className={`absolute top-full mt-1 z-40 ${
            fullWidth ? 'min-w-full' : 'min-w-[144px]'
          } w-max max-w-[calc(100vw-16px)] max-h-64 overflow-y-auto bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-popover p-1 scroll-py-1 flex flex-col gap-space-3 md:gap-space-1 ${
            align === 'end' ? 'right-0' : 'left-0'
          }`}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isActive = idx === activeIdx && !opt.disabled;
            return (
              <li
                key={opt.value}
                id={`${listboxId}-opt-${idx}`}
                role="option"
                aria-selected={isSelected}
                aria-disabled={opt.disabled || undefined}
                onPointerDown={handleOptionPointerDown}
                onMouseDown={handleOptionMouseDown}
                onClick={() => handleOptionSelect(opt)}
                onMouseEnter={() => {
                  if (!opt.disabled) setActiveIdx(idx);
                }}
                className={`min-h-space-11 md:min-h-[30px] px-2 py-1 rounded-sm text-body-md flex items-center justify-between gap-space-3 whitespace-nowrap transition-colors duration-state-change ${
                  opt.disabled
                    ? 'opacity-40 cursor-not-allowed text-text-muted dark:text-dark-on-surface-muted'
                    : isSelected
                      ? 'cursor-pointer bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary font-medium'
                      : isActive
                        ? 'cursor-pointer bg-light-surface-tint/60 dark:bg-dark-surface-tint/60 text-light-on-surface dark:text-dark-on-surface'
                        : 'cursor-pointer text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint'
                }`}
              >
                <span className="inline-flex items-center gap-space-2 min-w-0">
                  {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                  <span className="truncate">{opt.label}</span>
                </span>
                {opt.badgeCount !== undefined && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[18px] px-1 py-space-1 rounded-sm text-[11px] leading-[14px] font-medium tabular-nums shrink-0 ${
                      opt.badgeClassName ||
                      'bg-light-surface-muted dark:bg-dark-surface-muted text-text-muted dark:text-dark-on-surface-muted'
                    }`}
                  >
                    {opt.badgeCount}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
