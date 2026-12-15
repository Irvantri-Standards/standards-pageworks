import React, {
  createContext,
  useCallback,
  useContext,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { resolveNextTabIndex } from '../utils/tabs';

interface TabsContextValue {
  baseId: string;
  activeValue: string;
  onValueChange: (value: string) => void;
  tabIds: Record<string, string>;
  mountedPanels: Record<string, string>;
  registerTabId: (value: string, id: string) => void;
  registerMountedPanel: (value: string, id: string) => () => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

function useTabsContext(componentName: string): TabsContextValue {
  const ctx = useContext(TabsContext);
  if (!ctx) {
    throw new Error(`${componentName} must be rendered within <Tabs>.`);
  }
  return ctx;
}

export interface TabsProps {
  value: string;
  onValueChange: (nextValue: string) => void;
  children: React.ReactNode;
}

export function Tabs({ value, onValueChange, children }: TabsProps) {
  const baseId = useId();
  const [tabIds, setTabIds] = useState<Record<string, string>>({});
  const [mountedPanels, setMountedPanels] = useState<Record<string, string>>({});

  const registerTabId = useCallback((tabValue: string, id: string) => {
    setTabIds((prev) => (prev[tabValue] === id ? prev : { ...prev, [tabValue]: id }));
  }, []);

  const registerMountedPanel = useCallback((tabValue: string, id: string) => {
    setMountedPanels((prev) => (prev[tabValue] === id ? prev : { ...prev, [tabValue]: id }));
    return () => {
      setMountedPanels((prev) => {
        if (prev[tabValue] !== id) return prev;
        const next = { ...prev };
        delete next[tabValue];
        return next;
      });
    };
  }, []);

  const contextValue = useMemo<TabsContextValue>(
    () => ({
      baseId,
      activeValue: value,
      onValueChange,
      tabIds,
      mountedPanels,
      registerTabId,
      registerMountedPanel,
    }),
    [baseId, value, onValueChange, tabIds, mountedPanels, registerTabId, registerMountedPanel]
  );

  return <TabsContext.Provider value={contextValue}>{children}</TabsContext.Provider>;
}

export interface TabListProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
}

export function TabList({ onKeyDown, children, ...rest }: TabListProps) {
  const { onValueChange } = useTabsContext('TabList');
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented) return;

    const listEl = listRef.current;
    if (!listEl) return;

    const currentTab = (e.target as HTMLElement | null)?.closest<HTMLButtonElement>('[role="tab"]');
    if (!currentTab || !listEl.contains(currentTab)) return;

    const tabs = Array.from(
      listEl.querySelectorAll<HTMLButtonElement>('[role="tab"]:not([disabled])')
    );
    const currentIndex = tabs.indexOf(currentTab);
    const nextIndex = resolveNextTabIndex(currentIndex, tabs.length, e.key);
    if (nextIndex === null) return;

    e.preventDefault();
    const targetTab = tabs[nextIndex];
    const targetValue = targetTab?.getAttribute('data-tab-value');
    if (targetValue !== null && targetValue !== undefined) {
      onValueChange(targetValue);
    }
    targetTab?.focus();
  };

  return (
    <div ref={listRef} role="tablist" onKeyDown={handleKeyDown} {...rest}>
      {children}
    </div>
  );
}

export interface TabProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'role'> {
  value: string;
}

export function Tab({
  value,
  id,
  onClick,
  children,
  'aria-controls': ariaControlsProp,
  ...rest
}: TabProps) {
  const { baseId, activeValue, onValueChange, mountedPanels, registerTabId } =
    useTabsContext('Tab');
  const isSelected = activeValue === value;
  const resolvedId = id ?? `${baseId}-tab-${value}`;
  const resolvedControls = ariaControlsProp ?? mountedPanels[value];

  useLayoutEffect(() => {
    registerTabId(value, resolvedId);
  }, [registerTabId, value, resolvedId]);

  return (
    <button
      id={resolvedId}
      type="button"
      role="tab"
      data-tab-value={value}
      aria-selected={isSelected}
      aria-controls={resolvedControls}
      tabIndex={isSelected ? 0 : -1}
      onClick={(e) => {
        onClick?.(e);
        if (!e.defaultPrevented && !isSelected) {
          onValueChange(value);
        }
      }}
      {...rest}
    >
      {children}
    </button>
  );
}

export interface TabPanelProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'role'> {
  value: string;
  keepMounted?: boolean;
}

export function TabPanel({
  value,
  id,
  keepMounted = false,
  hidden,
  'aria-labelledby': ariaLabelledByProp,
  children,
  ...rest
}: TabPanelProps) {
  const { baseId, activeValue, tabIds, registerMountedPanel } = useTabsContext('TabPanel');
  const isActive = activeValue === value;
  const shouldRender = isActive || keepMounted;
  const resolvedId = id ?? `${baseId}-panel-${value}`;
  const resolvedLabelledBy = ariaLabelledByProp ?? tabIds[value] ?? `${baseId}-tab-${value}`;

  useLayoutEffect(() => {
    if (!shouldRender) return;
    return registerMountedPanel(value, resolvedId);
  }, [shouldRender, registerMountedPanel, value, resolvedId]);

  if (!shouldRender) {
    return null;
  }

  return (
    <div
      id={resolvedId}
      role="tabpanel"
      aria-labelledby={resolvedLabelledBy}
      hidden={hidden ?? !isActive}
      {...rest}
    >
      {children}
    </div>
  );
}
