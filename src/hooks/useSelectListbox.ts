import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  getInitialSelectIndex,
  resolveSelectKeyAction,
  scrollActiveOptionIntoView,
  SelectListboxOption,
  shouldCloseOnContainerBlur,
} from '../utils/selectListbox';

export interface UseSelectListboxOptions<T extends SelectListboxOption> {
  value: string;
  options: readonly T[];
  onChange: (value: string) => void;
  triggerId?: string;
  disabled?: boolean;
}

/**
 * Shared state, keyboard navigation, Tab/blur dismissal, pointer-down click protection,
 * disabled-option skipping, and active-option scroll management for WAI-ARIA combobox
 * select controls (`CustomSelect` and `CompactSelectMenu`).
 */
export function useSelectListbox<T extends SelectListboxOption>({
  value,
  options,
  onChange,
  triggerId,
  disabled = false,
}: UseSelectListboxOptions<T>) {
  const [open, setOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(() => getInitialSelectIndex(options, value));
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);
  const pointerDownOnOptionRef = useRef(false);
  const clearPointerListenersRef = useRef<(() => void) | null>(null);
  const generatedId = useId();
  const listboxId = `${triggerId || generatedId}-listbox`;

  useEffect(() => {
    const nextIdx = getInitialSelectIndex(options, value);
    if (nextIdx >= 0) {
      setActiveIdx(nextIdx);
    } else {
      setActiveIdx(-1);
    }
  }, [value, options]);

  useEffect(() => {
    if (disabled && open) {
      setOpen(false);
    }
  }, [disabled, open]);

  // Dismiss on outside mousedown or Escape while open.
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

  // Scroll the active option into view whenever the listbox opens or activeIdx changes.
  useEffect(() => {
    if (!open) return;
    scrollActiveOptionIntoView(listboxRef.current, activeIdx);
  }, [open, activeIdx]);

  useEffect(() => {
    return () => {
      clearPointerListenersRef.current?.();
    };
  }, []);

  const handleOptionSelect = useCallback(
    (opt: T) => {
      clearPointerListenersRef.current?.();
      pointerDownOnOptionRef.current = false;
      if (opt.disabled) return;
      onChange(opt.value);
      setOpen(false);
      triggerRef.current?.focus();
    },
    [onChange]
  );

  const handleOptionMouseDown = useCallback((e: React.MouseEvent<HTMLLIElement>) => {
    // Keep focus on the combobox trigger during pointer clicks so onBlur
    // does not dismiss the listbox before onClick registers the selection.
    e.preventDefault();
  }, []);

  const handleOptionPointerDown = useCallback(() => {
    clearPointerListenersRef.current?.();
    pointerDownOnOptionRef.current = true;
    const clear = () => {
      pointerDownOnOptionRef.current = false;
      window.removeEventListener('pointerup', clear);
      window.removeEventListener('pointercancel', clear);
      if (clearPointerListenersRef.current === clear) {
        clearPointerListenersRef.current = null;
      }
    };
    clearPointerListenersRef.current = clear;
    window.addEventListener('pointerup', clear, { once: true });
    window.addEventListener('pointercancel', clear, { once: true });
  }, []);

  const handleTriggerClick = useCallback(() => {
    if (disabled) return;
    if (!open) {
      setActiveIdx(getInitialSelectIndex(options, value));
    }
    setOpen((prev) => !prev);
  }, [disabled, open, options, value]);

  const handleTriggerKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>) => {
      const action = resolveSelectKeyAction({
        key: e.key,
        open,
        disabled,
        options,
        value,
        activeIdx,
      });

      if (action.preventDefault) {
        e.preventDefault();
      }

      switch (action.type) {
        case 'open':
          setActiveIdx(action.activeIdx);
          setOpen(true);
          break;
        case 'move':
          setActiveIdx(action.activeIdx);
          break;
        case 'select': {
          const opt = options[action.index];
          if (opt) handleOptionSelect(opt);
          break;
        }
        case 'close-escape':
          e.stopPropagation();
          setOpen(false);
          triggerRef.current?.focus();
          break;
        case 'close-tab':
          // Close without calling preventDefault() or stealing focus so native
          // Tab / Shift+Tab focus order proceeds cleanly (WCAG SC 2.4.11, F55).
          setOpen(false);
          break;
        case 'noop':
          break;
      }
    },
    [open, disabled, options, value, activeIdx, handleOptionSelect]
  );

  const handleContainerBlur = useCallback(
    (e: React.FocusEvent<HTMLDivElement>) => {
      if (
        shouldCloseOnContainerBlur({
          open,
          container: containerRef.current,
          relatedTarget: e.relatedTarget as Node | null,
          isPointerDownOnOption: pointerDownOnOptionRef.current,
        })
      ) {
        setOpen(false);
      }
    },
    [open]
  );

  const activeOptionId =
    open && activeIdx >= 0 && options[activeIdx] && !options[activeIdx].disabled
      ? `${listboxId}-opt-${activeIdx}`
      : undefined;

  return {
    open,
    setOpen,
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
  };
}
