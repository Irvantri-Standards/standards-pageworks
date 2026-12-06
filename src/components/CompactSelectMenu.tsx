import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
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
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [shiftX, setShiftX] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);
  const generatedId = useId();
  const listboxId = `${triggerId || generatedId}-listbox`;

  const selectedOption = options.find((o) => o.value === value) || options[0];

  const findNextEnabled = (startIdx: number, step: 1 | -1): number => {
    const len = options.length;
    if (len === 0) return -1;
    for (let offset = 0; offset < len; offset += 1) {
      const idx = (startIdx + offset * step + len) % len;
      if (!options[idx]?.disabled) return idx;
    }
    return -1;
  };

  useEffect(() => {
    const idx = options.findIndex((o) => o.value === value && !o.disabled);
    if (idx >= 0) {
      setActiveIdx(idx);
    } else {
      const fallback = findNextEnabled(0, 1);
      if (fallback >= 0) setActiveIdx(fallback);
    }
  }, [value, options]);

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
  }, [open, options.length, align]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [open]);

  const handleSelect = (opt: CompactSelectOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        const cur = options.findIndex((o) => o.value === value && !o.disabled);
        setActiveIdx(cur >= 0 ? cur : Math.max(0, findNextEnabled(0, 1)));
        setOpen(true);
      } else {
        const next = findNextEnabled((activeIdx + 1) % options.length, 1);
        if (next >= 0) setActiveIdx(next);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        const cur = options.findIndex((o) => o.value === value && !o.disabled);
        setActiveIdx(cur >= 0 ? cur : Math.max(0, findNextEnabled(0, 1)));
        setOpen(true);
      } else {
        const prev = findNextEnabled((activeIdx - 1 + options.length) % options.length, -1);
        if (prev >= 0) setActiveIdx(prev);
      }
    } else if (e.key === 'Home' && open) {
      e.preventDefault();
      const first = findNextEnabled(0, 1);
      if (first >= 0) setActiveIdx(first);
    } else if (e.key === 'End' && open) {
      e.preventDefault();
      const last = findNextEnabled(options.length - 1, -1);
      if (last >= 0) setActiveIdx(last);
    } else if ((e.key === 'Enter' || e.key === ' ') && open) {
      e.preventDefault();
      const opt = options[activeIdx];
      if (opt && !opt.disabled) handleSelect(opt);
    }
  };

  const displayLabel = selectedOption?.triggerLabel ?? selectedOption?.label ?? '';

  return (
    <div
      ref={containerRef}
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
        aria-activedescendant={
          open && options[activeIdx] ? `${listboxId}-opt-${activeIdx}` : undefined
        }
        title={triggerTitle || selectedOption?.label}
        onClick={() => setOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={`${FOCUS_RING} ${fullWidth ? 'w-full' : ''} min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted hover:border-border-default text-label-sm inline-flex items-center justify-between gap-1 shadow-card transition-colors duration-state-change whitespace-nowrap max-w-full ${
          selectedOption?.toneClassName || 'text-light-deep dark:text-dark-deep'
        } ${triggerClassName}`}
      >
        <span className="inline-flex items-center gap-1.5 min-w-0">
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
          } w-max max-w-[calc(100vw-16px)] bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-popover p-1 flex flex-col gap-0.5 ${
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
                onClick={() => handleSelect(opt)}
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
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  {opt.icon && <span className="shrink-0">{opt.icon}</span>}
                  <span className="truncate">{opt.label}</span>
                </span>
                {opt.badgeCount !== undefined && (
                  <span
                    className={`inline-flex items-center justify-center min-w-[18px] px-1 py-0.5 rounded-sm text-[11px] leading-[14px] font-medium tabular-nums shrink-0 ${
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
