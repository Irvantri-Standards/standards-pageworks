import assert from 'node:assert/strict';
import test from 'node:test';
import { activateSkipLink } from './skipLink.ts';

function fakeDoc(present: boolean) {
  const calls: string[] = [];
  return {
    calls,
    doc: { getElementById: (id: string) => (present ? { focus: () => calls.push(`focus:${id}`) } : null) },
  };
}

test('moves focus to the target and cancels the hash navigation', () => {
  const { doc, calls } = fakeDoc(true);
  let prevented = 0;
  assert.equal(activateSkipLink({ preventDefault: () => { prevented += 1; } }, 'writing-surface', doc), true);
  assert.equal(prevented, 1);
  assert.deepEqual(calls, ['focus:writing-surface']);
});

test('leaves the default behaviour when the target is missing', () => {
  const { doc } = fakeDoc(false);
  let prevented = 0;
  assert.equal(activateSkipLink({ preventDefault: () => { prevented += 1; } }, 'writing-surface', doc), false);
  assert.equal(prevented, 0);
});
