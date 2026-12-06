import type { AuthoringMode, DocumentSection, SlideLayoutKind } from '../types/pageworks';

const SLIDE_LAYOUT_LABELS: Record<SlideLayoutKind, string> = {
  'Title Cover': 'Opening',
  'Executive Summary': 'Executive summary',
  'Two-Column Split': 'Two-column split',
  'Metric Grid': 'Metric grid',
  'Comparison Table': 'Comparison table',
  'Process Timeline': 'Process timeline',
  'Closing Sign-off': 'Closing sign-off',
};

/** Maps a stored `AuthoringMode` enum value to its canonical UI format label. */
export function formatFolioFormatLabel(mode: AuthoringMode): 'Document' | 'Deck' {
  return mode === '16:9 Presentation' ? 'Deck' : 'Document';
}

/** Maps a stored `AuthoringMode` enum value to its lowercase plural UI noun. */
export function formatFolioPluralLabel(mode: AuthoringMode): 'documents' | 'decks' {
  return mode === '16:9 Presentation' ? 'decks' : 'documents';
}

/** Returns the canonical sentence-case untitled fallback title for a folio format. */
export function getUntitledFolioTitle(mode: AuthoringMode): 'Untitled document' | 'Untitled deck' {
  return mode === '16:9 Presentation' ? 'Untitled deck' : 'Untitled document';
}

/** Maps a stored `SlideLayoutKind` enum value to its canonical sentence-case UI label. */
export function formatSlideLayoutLabel(layout: SlideLayoutKind): string {
  return SLIDE_LAYOUT_LABELS[layout] ?? layout;
}

/** Normalizes legacy `'Contents'` or `'Table of contents'` labels on auto-generated table-of-contents sections on load/import. */
export function normalizeDocumentSections(sections: DocumentSection[]): DocumentSection[] {
  return sections.map((sec) =>
    sec.type === 'auto' && (sec.label === 'Contents' || sec.label === 'Table of contents')
      ? { ...sec, label: 'Table of Contents' }
      : sec
  );
}

/** Returns canonical confirmation dialog title and confirm button label for deleting one or more folios. */
export function formatDeleteFolioConfirm(
  items: ReadonlyArray<{ mode: AuthoringMode; title?: string }>
): { title: string; confirmLabel: string } {
  if (items.length === 1) {
    const label = items[0].mode === '16:9 Presentation' ? 'Delete deck' : 'Delete document';
    return { title: label, confirmLabel: label };
  }
  const label = `Delete ${items.length} folios`;
  return { title: label, confirmLabel: label };
}
