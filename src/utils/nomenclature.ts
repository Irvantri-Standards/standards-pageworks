import type { AuthoringMode, DocumentSection, SlideLayoutKind } from '../types/pageworks';

const SLIDE_LAYOUT_LABELS: Record<SlideLayoutKind, string> = {
  'Title Cover': 'Opening',
  'Executive Summary': 'Executive Summary',
  'Two-Column Split': 'Two-Column Split',
  'Metric Grid': 'Metric Grid',
  'Comparison Table': 'Comparison Table',
  'Process Timeline': 'Process Timeline',
  'Closing Sign-off': 'Closing Sign-off',
};

/** Returns the search shortcut as written on the given platform (GLOSSARY.md §4, Command Palette). */
export function formatSearchShortcut(platform: string): '⌘K' | 'Ctrl K' {
  return /Mac|iPhone|iPad/.test(platform) ? '⌘K' : 'Ctrl K';
}

/** Search shortcut for the current platform. */
export const SEARCH_SHORTCUT_LABEL = formatSearchShortcut(
  typeof navigator === 'undefined' ? '' : navigator.platform || navigator.userAgent
);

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

/** Maps a stored `SlideLayoutKind` enum value to its canonical UI layout name. */
export function formatSlideLayoutLabel(layout: SlideLayoutKind): string {
  return SLIDE_LAYOUT_LABELS[layout] ?? layout;
}

/** Normalizes legacy section unit labels (`Contents`/`Table of contents`, sentence-case front/back names) on load/import. */
export function normalizeDocumentSections(sections: DocumentSection[]): DocumentSection[] {
  return sections.map((sec) => {
    if (sec.type === 'auto' && (sec.label === 'Contents' || sec.label === 'Table of contents')) {
      return { ...sec, label: 'Table of Contents' };
    }
    if (sec.type === 'distribution' && sec.label === 'Distribution list') {
      return { ...sec, label: 'Distribution List' };
    }
    if (sec.type === 'revisions' && sec.label === 'Revision history') {
      return { ...sec, label: 'Revision History' };
    }
    if (sec.type === 'backpage' && sec.label === 'Back page') {
      return { ...sec, label: 'Back Page' };
    }
    return sec;
  });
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
