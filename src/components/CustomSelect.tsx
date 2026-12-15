import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { CheckIcon, ChevronDownIcon } from './Icons';

export interface SelectOption {
  value: string;
  label: string;
  sublabel?: string;
  badgeCount?: number;
  badgeClassName?: string;
}

interface CustomSelectProps {
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  triggerId?: string;
  disabled?: boolean;
  disabledTitle?: string;
  triggerClassName?: string;
  listboxClassName?: string;
  renderValue?: (option: SelectOption | undefined) => string;
  isValueHighlighted?: boolean;
  showCheckmark?: boolean;
  menuWidth?: 'match' | 'auto';
}

export function CustomSelect({
  value,
  options,
  onChange,
  ariaLabel,
  ariaLabelledBy,
  triggerId,
  disabled = false,
  disabledTitle,
  triggerClassName = '',
  listboxClassName = '',
  renderValue,
  isValueHighlighted = false,
  showCheckmark = true,
  menuWidth = 'match',
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [shiftX, setShiftX] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);
  const generatedId = useId();
  const listboxId = `${triggerId || generatedId}-listbox`;

  const selectedOption = options.find((o) => o.value === value) || options[0];
  const displayLabel = renderValue ? renderValue(selectedOption) : selectedOption?.label || '';

  useEffect(() => {
    const idx = options.findIndex((o) => o.value === value);
    if (idx >= 0) setActiveIdx(idx);
  }, [value, options]);

  useLayoutEffect(() => {
    if (!open) {
      setShiftX(0);
      return;
    }
    const ul = listboxRef.current;
    const btn = triggerRef.current;
    if (!ul || !btn) return;
    const btnRect = btn.getBoundingClientRect();
    const listW = ul.offsetWidth;
    const centeredLeft = btnRect.left + btnRect.width / 2 - listW / 2;
    const centeredRight = centeredLeft + listW;
    const pad = 8;
    let delta = 0;
    if (centeredRight > window.innerWidth - pad) {
      delta = window.innerWidth - pad - centeredRight;
    } else if (centeredLeft < pad) {
      delta = pad - centeredLeft;
    }
    setShiftX(Math.round(delta));
  }, [open, options.length]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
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

  const handleSelect = (opt: SelectOption) => {
    onChange(opt.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (!open) {
        const idx = options.findIndex((o) => o.value === value);
        setActiveIdx(idx >= 0 ? idx : 0);
        setOpen(true);
      } else {
        setActiveIdx((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        const idx = options.findIndex((o) => o.value === value);
        setActiveIdx(idx >= 0 ? idx : 0);
        setOpen(true);
      } else {
        setActiveIdx((prev) => (prev - 1 + options.length) % options.length);
      }
    } else if (e.key === 'Home' && open) {
      e.preventDefault();
      setActiveIdx(0);
    } else if (e.key === 'End' && open) {
      e.preventDefault();
      setActiveIdx(Math.max(0, options.length - 1));
    } else if ((e.key === 'Enter' || e.key === ' ') && open) {
      e.preventDefault();
      if (options[activeIdx]) handleSelect(options[activeIdx]);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        id={triggerId}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-controls={listboxId}
        aria-activedescendant={open && options[activeIdx] ? `${listboxId}-opt-${activeIdx}` : undefined}
        disabled={disabled}
        aria-disabled={disabled || undefined}
        title={disabled ? disabledTitle : undefined}
        onClick={() => {
          if (disabled) return;
          setOpen((prev) => !prev);
        }}
        onKeyDown={handleKeyDown}
        className={`w-full min-h-space-11 px-space-3 py-1.5 bg-light-surface dark:bg-dark-surface text-body-md border border-border-default enabled:hover:border-[var(--is-focus-ring-color)] rounded-sm flex items-center justify-between gap-space-2 focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-[var(--is-focus-ring-color)] focus-visible:outline-offset-[1px] transition-colors duration-state-change disabled:opacity-50 disabled:cursor-not-allowed ${
          isValueHighlighted
            ? 'text-light-primary dark:text-dark-primary'
            : 'text-light-on-surface dark:text-dark-on-surface'
        } ${triggerClassName}`}
      >
        <span className="truncate">{displayLabel}</span>
        <ChevronDownIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted shrink-0" />
      </button>

      {open && (
        <ul
          ref={listboxRef}
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          aria-labelledby={ariaLabelledBy}
          style={{ transform: `translateX(calc(-50% + ${shiftX}px))` }}
          className={`absolute left-1/2 top-full mt-1 z-40 bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-popover p-1.5 flex flex-col gap-0.5 max-h-64 overflow-y-auto ${
            menuWidth === 'auto'
              ? 'min-w-full w-max max-w-[calc(100vw-16px)]'
              : 'w-full'
          } ${listboxClassName}`}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isActive = idx === activeIdx;
            return (
              <li
                key={opt.value}
                id={`${listboxId}-opt-${idx}`}
                role="option"
                aria-selected={isSelected}
                onClick={() => handleSelect(opt)}
                onMouseMove={(e) => {
                  // Follow the pointer only when it really moves: the browser fires
                  // synthetic mouse events when the list opens under a still pointer,
                  // which would otherwise undo a keyboard highlight.
                  if (e.movementX === 0 && e.movementY === 0) return;
                  setActiveIdx(idx);
                }}
                className={`min-h-space-11 md:min-h-[30px] px-2.5 py-1 rounded-sm text-body-md cursor-pointer flex items-center justify-between gap-space-3 whitespace-nowrap transition-colors duration-state-change ${
                  isSelected
                    ? 'bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary font-medium'
                    : isActive
                      ? 'bg-light-surface-tint/60 dark:bg-dark-surface-tint/60 text-light-on-surface dark:text-dark-on-surface'
                      : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint'
                }`}
              >
                <span className="flex flex-col min-w-0">
                  <span className="truncate">{opt.label}</span>
                  {opt.sublabel && (
                    <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted truncate">
                      {opt.sublabel}
                    </span>
                  )}
                </span>
                <span className="inline-flex items-center gap-space-2 shrink-0">
                  {typeof opt.badgeCount === 'number' && (
                    <span
                      className={`inline-flex items-center justify-center min-w-[20px] px-1.5 py-0.5 rounded-sm border font-code text-[11px] leading-[14px] font-semibold tabular-nums ${
                        opt.badgeClassName ||
                        'bg-light-neutral-bg dark:bg-dark-neutral-bg text-light-on-neutral-bg dark:text-dark-on-neutral-bg border-border-subtle dark:border-dark-surface-muted'
                      }`}
                    >
                      {opt.badgeCount}
                    </span>
                  )}
                  {showCheckmark && isSelected && (
                    <CheckIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
