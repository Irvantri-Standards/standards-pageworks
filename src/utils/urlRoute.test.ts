import assert from 'node:assert/strict';
import test from 'node:test';
import { encodeWorkspaceHash, parseWorkspaceHash } from './urlRoute';

test('encodeWorkspaceHash and parseWorkspaceHash round-trip document and deck routes (M12)', () => {
  const docHash = encodeWorkspaceHash({ view: 'document', id: 'doc-123' });
  assert.equal(docHash, '#doc/doc-123');
  assert.deepEqual(parseWorkspaceHash(docHash), { view: 'document', id: 'doc-123' });

  const deckHash = encodeWorkspaceHash({ view: 'presentation', id: 'deck/with spaces' });
  assert.equal(deckHash, '#deck/deck%2Fwith%20spaces');
  assert.deepEqual(parseWorkspaceHash(deckHash), {
    view: 'presentation',
    id: 'deck/with spaces',
  });

  assert.equal(encodeWorkspaceHash({ view: 'home' }), '');
  assert.deepEqual(parseWorkspaceHash(''), { view: 'home' });
});

test('parseWorkspaceHash falls back to home on unknown or malformed hashes', () => {
  assert.deepEqual(parseWorkspaceHash('#unknown/123'), { view: 'home' });
  assert.deepEqual(parseWorkspaceHash('#doc/'), { view: 'home' });
  assert.deepEqual(parseWorkspaceHash('#doc/%E0%A4%A'), { view: 'home' });
});
