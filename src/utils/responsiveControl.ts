export type ControlPresentation = 'inline' | 'dropdown';

export interface SingleControlFitInput {
  /** Available inner width (px) of the horizontal bar container. */
  availableWidth: number;
  /** Natural rendered width (px) of the expanded segmented control. */
  controlWidth: number;
  /** Natural rendered width (px) of adjacent sibling content (e.g. count label). */
  siblingWidth: number;
  /** Minimum tidy gap (px) between the control and its sibling. */
  gapPx?: number;
  /** Current collapse state, used to apply hysteresis and avoid flicker near threshold. */
  isCurrentlyCollapsed: boolean;
  /** Extra px required to expand back from dropdown to inline. */
  hysteresisPx?: number;
}

/**
 * Decides whether a single segmented control should stay inline or collapse
 * into a compact dropdown given the available bar width and its sibling.
 */
export function resolveSingleControlMode({
  availableWidth,
  controlWidth,
  siblingWidth,
  gapPx = 12,
  isCurrentlyCollapsed,
  hysteresisPx = 6,
}: SingleControlFitInput): ControlPresentation {
  if (availableWidth <= 0 || controlWidth <= 0) {
    return isCurrentlyCollapsed ? 'dropdown' : 'inline';
  }
  const required =
    controlWidth + (siblingWidth > 0 ? siblingWidth + gapPx : 0);
  const expandThreshold = required + hysteresisPx;

  if (isCurrentlyCollapsed) {
    return availableWidth >= expandThreshold ? 'inline' : 'dropdown';
  }
  return availableWidth >= required ? 'inline' : 'dropdown';
}

export interface DualControlFitInput {
  /** Available inner width (px) of the shared horizontal toolbar. */
  availableWidth: number;
  /** Whether the primary (left) segmented control is rendered. */
  hasPrimary: boolean;
  /** Natural expanded width (px) of the primary control (e.g. All / Unused / Issues). */
  primaryExpandedWidth: number;
  /** Natural collapsed dropdown trigger width (px) of the primary control. */
  primaryCollapsedWidth: number;
  /** Natural expanded width (px) of the secondary control (e.g. List / Grid). */
  secondaryExpandedWidth: number;
  /** Minimum tidy gap (px) between primary and secondary controls. */
  gapPx?: number;
  /** Current modes, used for hysteresis to prevent resize jitter. */
  current: {
    primary: ControlPresentation;
    secondary: ControlPresentation;
  };
  /** Extra px required to expand back from dropdown to inline. */
  hysteresisPx?: number;
}

export interface DualControlModes {
  primary: ControlPresentation;
  secondary: ControlPresentation;
}

/**
 * Progressively collapses a pair of sibling segmented controls sharing one row:
 * 1. Both inline when both expanded widths + tidy gap fit cleanly.
 * 2. Primary collapses to a dropdown first while secondary stays inline if that fits.
 * 3. Secondary also collapses to a dropdown when even primary-dropdown + secondary-inline is too tight.
 */
export function resolveDualControlModes({
  availableWidth,
  hasPrimary,
  primaryExpandedWidth,
  primaryCollapsedWidth,
  secondaryExpandedWidth,
  gapPx = 12,
  current,
  hysteresisPx = 6,
}: DualControlFitInput): DualControlModes {
  if (availableWidth <= 0 || secondaryExpandedWidth <= 0) {
    return current;
  }

  if (!hasPrimary) {
    const secondary = resolveSingleControlMode({
      availableWidth,
      controlWidth: secondaryExpandedWidth,
      siblingWidth: 0,
      gapPx: 0,
      isCurrentlyCollapsed: current.secondary === 'dropdown',
      hysteresisPx,
    });
    return { primary: 'inline', secondary };
  }

  if (primaryExpandedWidth <= 0) {
    return current;
  }

  const bothInlineRequired =
    primaryExpandedWidth + secondaryExpandedWidth + gapPx;
  const bothInlineThreshold =
    current.primary === 'dropdown' || current.secondary === 'dropdown'
      ? bothInlineRequired + hysteresisPx
      : bothInlineRequired;

  if (availableWidth >= bothInlineThreshold) {
    return { primary: 'inline', secondary: 'inline' };
  }

  const collapsedPrimaryW =
    primaryCollapsedWidth > 0 ? primaryCollapsedWidth : Math.min(primaryExpandedWidth, 88);
  const secondaryInlineRequired =
    collapsedPrimaryW + secondaryExpandedWidth + gapPx;
  const secondaryInlineThreshold =
    current.secondary === 'dropdown'
      ? secondaryInlineRequired + hysteresisPx
      : secondaryInlineRequired;

  if (availableWidth >= secondaryInlineThreshold) {
    return { primary: 'dropdown', secondary: 'inline' };
  }

  return { primary: 'dropdown', secondary: 'dropdown' };
}

export interface TopBarExportVisibilityInput {
  /** Whether the editor is in compact/mobile overlay drawer mode. */
  compact: boolean;
  /** Whether the right rail is auto-hidden on desktop. */
  rightAutoHide: boolean;
}

/**
 * Option B top-bar Export visibility rule:
 * - Desktop with pinned right rail: hidden (Export tab is immediately visible in the right rail).
 * - Desktop with auto-hidden right rail or compact/mobile viewports: visible so Export and
 *   preflight issue counts stay discoverable and one click away.
 */
export function shouldShowTopBarExport({
  compact,
  rightAutoHide,
}: TopBarExportVisibilityInput): boolean {
  return compact || rightAutoHide;
}

export interface EditorChromeStateInput {
  /** Whether the viewport is below the desktop 3-pane breakpoint (< 1024 px). */
  compact: boolean;
  /** Whether the left navigation sidebar is auto-hidden on desktop. */
  leftAutoHide: boolean;
  /** Whether the right preview/export sidebar is auto-hidden on desktop. */
  rightAutoHide: boolean;
}

export interface EditorChromeState {
  /** Render the slim 48px vertical icon dock on desktop when the left rail is auto-hidden. */
  showCollapsedLeftDock: boolean;
  /** Render the compact mobile header strip only on < 1024 px viewports where rails are drawers. */
  showCompactHeader: boolean;
  /** Surface a quick Export trigger in the left chrome when the right rail is auto-hidden on desktop. */
  showQuickExportInLeftChrome: boolean;
  /** Surface a check-count badge on the right-edge expand tab when the right rail is auto-hidden on desktop. */
  showRightEdgeCheckBadge: boolean;
}

/**
 * Pure state resolver for the sidebar-first editor shell (DocumentEditor & PresentationEditor):
 * - Desktop with pinned rails: zero top bar, full-height 3-pane layout.
 * - Desktop with auto-hidden left rail: 48px vertical icon dock keeps Back, Brand, Outline/Figures,
 *   Command Palette, Theme, and Export reachable without vertical chrome.
 * - Desktop with auto-hidden right rail: surfaces Export & preflight check count in left chrome
 *   and on the right-edge expand tab.
 * - Compact (< 1024 px): rails become drawers, so a single compact strip keeps navigation & actions reachable.
 */
export function resolveEditorChromeState({
  compact,
  leftAutoHide,
  rightAutoHide,
}: EditorChromeStateInput): EditorChromeState {
  return {
    showCollapsedLeftDock: !compact && leftAutoHide,
    showCompactHeader: compact,
    showQuickExportInLeftChrome: !compact && rightAutoHide,
    showRightEdgeCheckBadge: !compact && rightAutoHide,
  };
}

