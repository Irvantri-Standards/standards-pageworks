import React, { useId, useRef } from 'react';
import { FocusTarget, useMenuFocus } from '../hooks/useMenuFocus';
import { MenuInitialFocus } from '../utils/menuFocus';

/**
 * Shared zero-dependency WAI-ARIA ActionMenu primitive
 * (WAI-ARIA APG Menu Button Pattern; WCAG 2.2 SC 2.1.1, SC 2.4.3, SC 4.1.2).
 *
 * Enforces valid `role="menu"` child semantics via typed subcomponents:
 *   - `<ActionMenu>` (`role="menu"`)
 *   - `<ActionMenu.Group label="...">` (`role="group"` + `aria-labelledby`)
 *   - `<ActionMenu.Item>` (`role="menuitem"` with roving `tabIndex`)
 *   - `<ActionMenu.Separator />` (`role="separator"`)
 *
 * Reusable across all action popovers, including future adoption in
 * `DocumentAssetsPanel.tsx`:
 *
 * ```tsx
 * <ActionMenu
 *   id="asset-actions-menu"
 *   open={Boolean(assetMenu)}
 *   onClose={() => setAssetMenu(null)}
 *   ariaLabel="Figure actions"
 *   returnFocusTo={triggerEl}
 *   style={{ left: `${assetMenu.left}px`, top: `${assetMenu.top}px` }}
 *   className="fixed z-50 w-52 max-w-[calc(100vw-16px)]"
 * >
 *   <ActionMenu.Group label="2 selected">
 *     <ActionMenu.Item onClick={handleInsert}>Insert side-by-side (2)</ActionMenu.Item>
 *   </ActionMenu.Group>
 *   <ActionMenu.Separator />
 *   <ActionMenu.Item variant="danger" onClick={handleDelete}>Delete (2)</ActionMenu.Item>
 * </ActionMenu>
 * ```
 */

const ITEM_FOCUS_RING_DEFAULT =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

const ITEM_FOCUS_RING_DANGER =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-danger dark:focus-visible:outline-dark-danger focus-visible:outline-offset-[1px]';

export interface ActionMenuProps {
  id?: string;
  open: boolean;
  onClose: () => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  initialFocus?: MenuInitialFocus;
  returnFocusTo?: FocusTarget;
  ignoreOutsideRefs?: FocusTarget[];
  focusKey?: string | number;
  menuRef?: React.RefObject<HTMLDivElement | null>;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}

function ActionMenuRoot({
  id,
  open,
  onClose,
  ariaLabel,
  ariaLabelledBy,
  initialFocus = 'first',
  returnFocusTo,
  ignoreOutsideRefs,
  focusKey,
  menuRef: externalRef,
  className = '',
  style,
  children,
}: ActionMenuProps) {
  const internalRef = useRef<HTMLDivElement | null>(null);
  const resolvedRef = externalRef ?? internalRef;

  const { handleKeyDown, handleFocusCapture } = useMenuFocus({
    open,
    menuRef: resolvedRef,
    onClose,
    initialFocus,
    returnFocusTo,
    ignoreOutsideRefs,
    focusKey,
  });

  if (!open) return null;

  return (
    <div
      ref={resolvedRef}
      id={id}
      role="menu"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      style={style}
      onKeyDown={handleKeyDown}
      onFocusCapture={handleFocusCapture}
      className={`bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-popover p-space-1 flex flex-col gap-space-1 ${className}`}
    >
      {children}
    </div>
  );
}

export interface ActionMenuGroupProps {
  label: string;
  labelClassName?: string;
  className?: string;
  children: React.ReactNode;
}

function ActionMenuGroup({
  label,
  labelClassName = '',
  className = '',
  children,
}: ActionMenuGroupProps) {
  const labelId = useId();
  return (
    <div
      role="group"
      aria-labelledby={labelId}
      className={`flex flex-col gap-space-1 ${className}`}
    >
      <p
        id={labelId}
        role="presentation"
        className={`px-space-2 py-space-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted ${labelClassName}`}
      >
        {label}
      </p>
      {children}
    </div>
  );
}

export interface ActionMenuSeparatorProps {
  className?: string;
}

function ActionMenuSeparator({ className = '' }: ActionMenuSeparatorProps) {
  return (
    <div
      role="separator"
      className={`my-space-1 border-t border-border-subtle dark:border-dark-surface-muted ${className}`}
    />
  );
}

export interface ActionMenuItemProps
  extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'role' | 'type'> {
  variant?: 'default' | 'danger';
  children: React.ReactNode;
}

function ActionMenuItem({
  variant = 'default',
  className = '',
  disabled = false,
  tabIndex = -1,
  children,
  ...rest
}: ActionMenuItemProps) {
  const variantClasses =
    variant === 'danger'
      ? `${ITEM_FOCUS_RING_DANGER} text-light-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg`
      : `${ITEM_FOCUS_RING_DEFAULT} text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint`;

  return (
    <button
      type="button"
      role="menuitem"
      disabled={disabled}
      tabIndex={disabled ? -1 : tabIndex}
      className={`w-full min-h-space-11 md:min-h-[30px] px-space-2 py-space-1 rounded-sm flex items-center gap-space-2 text-left text-body-md transition-colors duration-state-change disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer ${variantClasses} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export const ActionMenu = Object.assign(ActionMenuRoot, {
  Group: ActionMenuGroup,
  Separator: ActionMenuSeparator,
  Item: ActionMenuItem,
});
