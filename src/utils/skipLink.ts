/**
 * Skip-link activation (issue #230). A plain `href="#id"` link changes the location hash, which
 * leaves the app's `#doc/...` route, and does not move focus to a non-focusable target. This
 * handler keeps the route and moves focus to the target, which must carry `tabIndex={-1}`.
 */
export interface SkipEvent {
  preventDefault(): void;
}

export interface SkipDocument {
  getElementById(id: string): { focus(options?: { preventScroll?: boolean }): void; scrollIntoView?(): void } | null;
}

/** Returns true when focus was moved; false leaves the browser default in place. */
export function activateSkipLink(event: SkipEvent, targetId: string, doc: SkipDocument = document): boolean {
  const target = doc.getElementById(targetId);
  if (!target) return false;
  event.preventDefault();
  target.focus();
  return true;
}
