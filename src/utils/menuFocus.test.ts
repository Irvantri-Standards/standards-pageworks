import assert from 'node:assert/strict';
import test from 'node:test';
import {
  findTypeAheadIndex,
  getEdgeEnabledIndex,
  getInitialEnabledIndex,
  getNextEnabledIndex,
  isPrintableTypeAheadKey,
  MenuNavItem,
} from './menuFocus';

const CHAPTER_MENU: MenuNavItem[] = [
  { disabled: true, text: 'Move to top' },
  { disabled: false, text: 'Move to bottom' },
  { disabled: false, text: 'Duplicate chapter' },
  { disabled: true, text: 'Delete chapter' },
];

const NEW_MENU: MenuNavItem[] = [
  { disabled: false, text: 'Document A4 formal document' },
  { disabled: false, text: 'Deck 16:9 presentation slides' },
  { disabled: false, text: 'Governance guide (document)' },
  { disabled: false, text: 'Governance briefing (deck)' },
];

test('getInitialEnabledIndex skips leading and trailing disabled items', () => {
  assert.equal(getInitialEnabledIndex(CHAPTER_MENU, 'first'), 1);
  assert.equal(getInitialEnabledIndex(CHAPTER_MENU, 'last'), 2);
  assert.equal(getInitialEnabledIndex([], 'first'), -1);
  assert.equal(
    getInitialEnabledIndex(
      [
        { disabled: true, text: 'Only disabled' },
      ],
      'first'
    ),
    -1
  );
});

test('getNextEnabledIndex navigates forward and backward, skipping disabled items and wrapping', () => {
  assert.equal(getNextEnabledIndex(CHAPTER_MENU, 1, 1), 2);
  assert.equal(getNextEnabledIndex(CHAPTER_MENU, 2, 1), 1);
  assert.equal(getNextEnabledIndex(CHAPTER_MENU, 1, -1), 2);
  assert.equal(getNextEnabledIndex(CHAPTER_MENU, 2, -1), 1);
  assert.equal(getNextEnabledIndex(CHAPTER_MENU, -1, 1), 1);
  assert.equal(getNextEnabledIndex(CHAPTER_MENU, -1, -1), 2);
});

test('getEdgeEnabledIndex resolves Home and End to first and last enabled items', () => {
  assert.equal(getEdgeEnabledIndex(NEW_MENU, 'first'), 0);
  assert.equal(getEdgeEnabledIndex(NEW_MENU, 'last'), 3);
  assert.equal(getEdgeEnabledIndex(CHAPTER_MENU, 'first'), 1);
  assert.equal(getEdgeEnabledIndex(CHAPTER_MENU, 'last'), 2);
});

test('findTypeAheadIndex matches first letter case-insensitively, cycles, wraps, and skips disabled', () => {
  assert.equal(findTypeAheadIndex(NEW_MENU, 0, 'd'), 1);
  assert.equal(findTypeAheadIndex(NEW_MENU, 1, 'D'), 0);
  assert.equal(findTypeAheadIndex(NEW_MENU, 0, 'g'), 2);
  assert.equal(findTypeAheadIndex(NEW_MENU, 2, 'g'), 3);
  assert.equal(findTypeAheadIndex(NEW_MENU, 3, 'g'), 2);
  assert.equal(findTypeAheadIndex(NEW_MENU, 0, 'z'), -1);
  // Skips disabled "Move to top" (index 0) and lands on enabled "Move to bottom" (index 1)
  assert.equal(findTypeAheadIndex(CHAPTER_MENU, 2, 'm'), 1);
  // Skips disabled "Delete chapter" (index 3) and wraps to "Duplicate chapter" (index 2)
  assert.equal(findTypeAheadIndex(CHAPTER_MENU, 2, 'd'), 2);
});

test('isPrintableTypeAheadKey rejects Space, modifiers, and named keys', () => {
  assert.equal(
    isPrintableTypeAheadKey({ key: 'd', ctrlKey: false, metaKey: false, altKey: false }),
    true
  );
  assert.equal(
    isPrintableTypeAheadKey({ key: ' ', ctrlKey: false, metaKey: false, altKey: false }),
    false
  );
  assert.equal(
    isPrintableTypeAheadKey({ key: 'ArrowDown', ctrlKey: false, metaKey: false, altKey: false }),
    false
  );
  assert.equal(
    isPrintableTypeAheadKey({ key: 'd', ctrlKey: true, metaKey: false, altKey: false }),
    false
  );
  assert.equal(
    isPrintableTypeAheadKey({ key: 'd', ctrlKey: false, metaKey: true, altKey: false }),
    false
  );
});
