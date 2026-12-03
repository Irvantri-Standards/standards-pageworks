export type WorkspaceRoute =
  | { view: 'home' }
  | { view: 'document'; id: string }
  | { view: 'presentation'; id: string };

/**
 * Encodes the active workspace view into a URL hash (`#doc/<id>` or `#deck/<id>`)
 * so reloading or using browser Back/Forward preserves the open item (M12).
 */
export function encodeWorkspaceHash(route: WorkspaceRoute): string {
  if (route.view === 'document' && route.id.trim()) {
    return `#doc/${encodeURIComponent(route.id.trim())}`;
  }
  if (route.view === 'presentation' && route.id.trim()) {
    return `#deck/${encodeURIComponent(route.id.trim())}`;
  }
  return '';
}

/**
 * Parses a URL hash back into a WorkspaceRoute; malformed or unknown hashes
 * fall back cleanly to `{ view: 'home' }`.
 */
export function parseWorkspaceHash(hash: string): WorkspaceRoute {
  const cleaned = String(hash || '').trim().replace(/^#\/?/, '');
  if (!cleaned) return { view: 'home' };
  const slashIdx = cleaned.indexOf('/');
  if (slashIdx <= 0) return { view: 'home' };
  const prefix = cleaned.slice(0, slashIdx).toLowerCase();
  const rawId = cleaned.slice(slashIdx + 1);
  if (!rawId) return { view: 'home' };
  try {
    const id = decodeURIComponent(rawId).trim();
    if (!id) return { view: 'home' };
    if (prefix === 'doc') return { view: 'document', id };
    if (prefix === 'deck') return { view: 'presentation', id };
  } catch {
    return { view: 'home' };
  }
  return { view: 'home' };
}
