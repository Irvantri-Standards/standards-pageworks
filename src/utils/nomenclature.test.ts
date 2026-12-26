import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatDeleteFolioConfirm,
  formatFolioFormatLabel,
  formatFolioPluralLabel,
  formatSearchShortcut,
  formatSlideLayoutLabel,
  getUntitledFolioTitle,
  normalizeDocumentSections,
} from './nomenclature';
import type { DocumentSection, SlideLayoutKind } from '../types/pageworks';

test('formatFolioFormatLabel maps stored AuthoringMode values to Document and Deck', () => {
  assert.equal(formatFolioFormatLabel('Formal Document'), 'Document');
  assert.equal(formatFolioFormatLabel('16:9 Presentation'), 'Deck');
});

test('formatSearchShortcut names the key of the current platform', () => {
  for (const platform of ['MacIntel', 'iPhone', 'iPad']) {
    assert.equal(formatSearchShortcut(platform), '⌘K');
  }
  for (const platform of ['Win32', 'Linux x86_64', '']) {
    assert.equal(formatSearchShortcut(platform), 'Ctrl K');
  }
});

test('formatFolioPluralLabel maps stored AuthoringMode values to lowercase plural labels', () => {
  assert.equal(formatFolioPluralLabel('Formal Document'), 'documents');
  assert.equal(formatFolioPluralLabel('16:9 Presentation'), 'decks');
});

test('getUntitledFolioTitle returns canonical sentence-case fallback titles', () => {
  assert.equal(getUntitledFolioTitle('Formal Document'), 'Untitled document');
  assert.equal(getUntitledFolioTitle('16:9 Presentation'), 'Untitled deck');
});

test('formatSlideLayoutLabel maps all 7 SlideLayoutKind values to canonical UI layout names', () => {
  const expected: Record<SlideLayoutKind, string> = {
    'Title Cover': 'Opening',
    'Executive Summary': 'Executive Summary',
    'Two-Column Split': 'Two-Column Split',
    'Metric Grid': 'Metric Grid',
    'Comparison Table': 'Comparison Table',
    'Process Timeline': 'Process Timeline',
    'Closing Sign-off': 'Closing Sign-off',
  };
  for (const [kind, label] of Object.entries(expected) as Array<[SlideLayoutKind, string]>) {
    assert.equal(formatSlideLayoutLabel(kind), label);
  }
});

test('formatSlideLayoutLabel formats .slide-sheet headers with Opening and Title Case layout names', () => {
  assert.equal(`DCK-004 · ${formatSlideLayoutLabel('Title Cover')}`, 'DCK-004 · Opening');
  assert.equal(`DCK-004 · ${formatSlideLayoutLabel('Closing Sign-off')}`, 'DCK-004 · Closing Sign-off');
  assert.equal(formatSlideLayoutLabel('Custom Layout' as SlideLayoutKind), 'Custom Layout');
});

test('normalizeDocumentSections maps legacy auto and sentence-case structural section labels to Title Case without touching prose sections', () => {
  const sections: DocumentSection[] = [
    { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
    { id: 'dist', group: 'front', label: 'Distribution list', type: 'distribution', body: '' },
    { id: 'toc', group: 'front', label: 'Contents', type: 'auto', body: '' },
    { id: 'toc-lower', group: 'front', label: 'Table of contents', type: 'auto', body: '' },
    { id: 'ch-1', group: 'chapters', num: '1', label: 'Contents', type: 'prose', body: 'Kept prose label.' },
    { id: 'history', group: 'back', label: 'Revision history', type: 'revisions', body: '' },
    { id: 'backpage', group: 'back', label: 'Back page', type: 'backpage', body: '' },
  ];
  const normalized = normalizeDocumentSections(sections);
  assert.equal(normalized[0].label, 'Cover');
  assert.equal(normalized[1].label, 'Distribution List');
  assert.equal(normalized[2].label, 'Table of Contents');
  assert.equal(normalized[3].label, 'Table of Contents');
  assert.equal(normalized[4].label, 'Contents');
  assert.equal(normalized[5].label, 'Revision History');
  assert.equal(normalized[6].label, 'Back Page');
  assert.notEqual(normalized, sections);
  assert.equal(sections[2].label, 'Contents');
});

test('formatDeleteFolioConfirm returns exact folio type for single items and folios for multi-item deletion', () => {
  assert.deepEqual(formatDeleteFolioConfirm([{ mode: 'Formal Document', title: 'Policy' }]), {
    title: 'Delete document',
    confirmLabel: 'Delete document',
  });
  assert.deepEqual(formatDeleteFolioConfirm([{ mode: '16:9 Presentation', title: 'Q4 Review' }]), {
    title: 'Delete deck',
    confirmLabel: 'Delete deck',
  });
  assert.deepEqual(
    formatDeleteFolioConfirm([
      { mode: 'Formal Document', title: 'Policy' },
      { mode: '16:9 Presentation', title: 'Q4 Review' },
    ]),
    {
      title: 'Delete 2 folios',
      confirmLabel: 'Delete 2 folios',
    }
  );
});
