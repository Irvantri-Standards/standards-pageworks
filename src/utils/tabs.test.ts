import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveNextTabIndex } from './tabs';

test('resolveNextTabIndex navigates ArrowRight and ArrowLeft with wrap-around', () => {
  assert.equal(resolveNextTabIndex(0, 2, 'ArrowRight'), 1);
  assert.equal(resolveNextTabIndex(1, 2, 'ArrowRight'), 0);
  assert.equal(resolveNextTabIndex(0, 2, 'ArrowLeft'), 1);
  assert.equal(resolveNextTabIndex(1, 2, 'ArrowLeft'), 0);
  assert.equal(resolveNextTabIndex(1, 3, 'ArrowRight'), 2);
  assert.equal(resolveNextTabIndex(1, 3, 'ArrowLeft'), 0);
});

test('resolveNextTabIndex handles Home, End, unrelated keys, and boundary counts', () => {
  assert.equal(resolveNextTabIndex(2, 4, 'Home'), 0);
  assert.equal(resolveNextTabIndex(0, 4, 'End'), 3);
  assert.equal(resolveNextTabIndex(0, 1, 'ArrowRight'), 0);
  assert.equal(resolveNextTabIndex(0, 1, 'ArrowLeft'), 0);
  assert.equal(resolveNextTabIndex(0, 2, 'Enter'), null);
  assert.equal(resolveNextTabIndex(0, 2, 'ArrowDown'), null);
  assert.equal(resolveNextTabIndex(-1, 2, 'ArrowRight'), null);
  assert.equal(resolveNextTabIndex(0, 0, 'Home'), null);
});
