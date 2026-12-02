import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFormalDraftForItem,
  buildNewPresentationDraft,
  createSampleFormalDocument,
  createSamplePresentation,
  DRAFT_KEY,
  generateUniqueCopyCode,
  loadWorkspaceLibrary,
  saveActiveFormalDraft,
  savePresentationItem,
  saveWorkspaceLibrary,
} from './storage';

function withMockLocalStorage(fn: () => void): void {
  const store = new Map<string, string>();
  const mockStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };

  const prev = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
  try {
    fn();
  } finally {
    if (prev) {
      Object.defineProperty(globalThis, 'localStorage', prev);
    } else {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  }
}

test('generateUniqueCopyCode produces non-colliding copy codes', () => {
  assert.equal(generateUniqueCopyCode('PRC-014', ['PRC-014']), 'PRC-014-COPY');
  assert.equal(
    generateUniqueCopyCode('PRC-014', ['PRC-014', 'PRC-014-COPY']),
    'PRC-014-COPY-2'
  );
  assert.equal(
    generateUniqueCopyCode('PRC-014-COPY', ['prc-014', 'prc-014-copy', 'PRC-014-COPY-2']),
    'PRC-014-COPY-3'
  );
});

test('saveActiveFormalDraft matches strictly by docId and does not overwrite same-code items', () => {
  withMockLocalStorage(() => {
    const original = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
    original.id = 'doc-original';
    original.draft!.docId = 'doc-original';
    saveActiveFormalDraft(original.draft!);

    const copyDraft = buildFormalDraftForItem({
      ...original,
      id: 'doc-copy',
      title: 'Authoring Governance Guide (Copy)',
      draft: {
        ...JSON.parse(JSON.stringify(original.draft!)),
        docId: 'doc-copy',
      },
    });
    copyDraft.cover['cov-title'] = 'Authoring Governance Guide (Copy)';
    // Intentionally keep the same cov-id code to verify identity is strictly by docId
    copyDraft.cover['cov-id'] = original.code;

    const lib = saveActiveFormalDraft(copyDraft);
    assert.equal(lib.length, 2);
    assert.equal(lib.find((it) => it.id === 'doc-original')?.title, 'Authoring Governance Guide');
    assert.equal(
      lib.find((it) => it.id === 'doc-copy')?.title,
      'Authoring Governance Guide (Copy)'
    );
  });
});

test('savePresentationItem matches strictly by docId and does not overwrite same-code decks', () => {
  withMockLocalStorage(() => {
    const original = createSamplePresentation('2026-12-01T10:00:00.000Z');
    original.id = 'deck-original';
    original.presentation!.docId = 'deck-original';
    savePresentationItem(original.presentation!);

    const copyDeck = buildNewPresentationDraft(
      'deck-copy',
      original.code,
      'Q4 Standards Governance Briefing (Copy)',
      '2026-12-01T11:00:00.000Z'
    );
    const lib = savePresentationItem(copyDeck);
    assert.equal(lib.length, 2);
    assert.equal(
      lib.find((it) => it.id === 'deck-original')?.title,
      'Q4 Standards Governance Briefing'
    );
    assert.equal(
      lib.find((it) => it.id === 'deck-copy')?.title,
      'Q4 Standards Governance Briefing (Copy)'
    );
  });
});

test('saveWorkspaceLibrary clears DRAFT_KEY when the active Formal Document is deleted', () => {
  withMockLocalStorage(() => {
    const docA = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
    docA.id = 'doc-a';
    docA.draft!.docId = 'doc-a';

    const docB = createSampleFormalDocument('2026-12-01T11:00:00.000Z');
    docB.id = 'doc-b';
    docB.code = 'IS-STD-002';
    docB.draft!.docId = 'doc-b';
    docB.draft!.cover['cov-id'] = 'IS-STD-002';

    saveActiveFormalDraft(docA.draft!);
    saveActiveFormalDraft(docB.draft!);
    assert.ok(localStorage.getItem(DRAFT_KEY));

    // Delete docB (the active draft in DRAFT_KEY)
    saveWorkspaceLibrary([docA]);
    assert.equal(localStorage.getItem(DRAFT_KEY), null);

    // Reloading library must not resurrect docB
    const reloaded = loadWorkspaceLibrary();
    assert.equal(reloaded.length, 1);
    assert.equal(reloaded[0].id, 'doc-a');
  });
});
