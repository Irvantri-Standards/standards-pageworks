import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFormalDraftForItem,
  buildNewPresentationDraft,
  checkLocalStorageBudgetForChars,
  CORRUPT_LIBRARY_BACKUP_KEY,
  createSampleFormalDocument,
  createSamplePresentation,
  DRAFT_KEY,
  formatTimestamp,
  generateUniqueCopyCode,
  clearLastStorageError,
  getLastStorageError,
  LIBRARY_KEY,
  loadWorkspaceLibrary,
  setStorageErrorHandler,
  saveActiveFormalDraft,
  savePresentationItem,
  saveWorkspaceLibrary,
} from './storage';
import { parseImportedFilesDetailed } from './workspaceImport';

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

function makeMockFile(name: string, content: string): File {
  return {
    name,
    text: async () => content,
  } as unknown as File;
}

test('parseImportedFilesDetailed rejects malformed JSON and unsupported files cleanly (BUG-05)', async () => {
  const result = await parseImportedFilesDetailed(
    [
      makeMockFile('broken.json', '{ not valid json'),
      makeMockFile('random.json', JSON.stringify({ hello: 'world' })),
      makeMockFile('notes.csv', 'a,b,c'),
    ],
    0
  );

  assert.equal(result.items.length, 0);
  assert.equal(result.errors.length, 3);
  assert.match(result.errors[0], /not valid JSON/i);
  assert.match(result.errors[1], /not a recognized Standards Pageworks JSON/i);
  assert.match(result.errors[2], /unsupported file type/i);
});

test('saveWorkspaceLibrary surfaces QuotaExceededError via storage error handler (BUG-05)', () => {
  const prev = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const seenErrors: (string | null)[] = [];
  setStorageErrorHandler((msg) => seenErrors.push(msg));

  Object.defineProperty(globalThis, 'localStorage', {
    value: {
      getItem: () => null,
      setItem: () => {
        const err = new Error('Quota exceeded');
        err.name = 'QuotaExceededError';
        throw err;
      },
      removeItem: () => {},
    },
    configurable: true,
    writable: true,
  });

  try {
    const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
    saveWorkspaceLibrary([sample]);
    assert.match(getLastStorageError() || '', /Browser storage is full/i);
    assert.equal(seenErrors.length, 1);
    clearLastStorageError();
    assert.equal(getLastStorageError(), null);
  } finally {
    setStorageErrorHandler(null);
    if (prev) {
      Object.defineProperty(globalThis, 'localStorage', prev);
    } else {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  }
});

test('saveActiveFormalDraft and savePresentationItem preserve updatedAt when touchUpdatedAt is false (M4)', () => {
  withMockLocalStorage(() => {
    const fixedTs = '2026-11-15T09:30:00.000Z';
    const doc = createSampleFormalDocument(fixedTs);
    const deck = createSamplePresentation(fixedTs);
    saveWorkspaceLibrary([doc, deck]);

    const draft = buildFormalDraftForItem(doc);
    const afterDocOpen = saveActiveFormalDraft(draft, { touchUpdatedAt: false });
    assert.equal(afterDocOpen.find((it) => it.id === doc.id)?.updatedAt, fixedTs);

    const afterDeckOpen = savePresentationItem(deck.presentation!, { touchUpdatedAt: false });
    assert.equal(afterDeckOpen.find((it) => it.id === deck.id)?.updatedAt, fixedTs);
  });
});

test('loadWorkspaceLibrary preserves corrupt library JSON under backup key and reports an alert (M6)', () => {
  withMockLocalStorage(() => {
    clearLastStorageError();
    const corruptRaw = '{not valid json';
    localStorage.setItem(LIBRARY_KEY, corruptRaw);

    const loaded = loadWorkspaceLibrary();
    assert.deepEqual(loaded, []);
    assert.equal(localStorage.getItem(CORRUPT_LIBRARY_BACKUP_KEY), corruptRaw);
    assert.match(getLastStorageError() || '', /could not be parsed/i);
    clearLastStorageError();
  });
});

test('checkLocalStorageBudgetForChars rejects payloads exceeding remaining browser quota (M7)', () => {
  withMockLocalStorage(() => {
    const small = checkLocalStorageBudgetForChars(1024);
    assert.equal(small.ok, true);

    const tooBig = checkLocalStorageBudgetForChars(6 * 1024 * 1024);
    assert.equal(tooBig.ok, false);
    assert.match(tooBig.error || '', /Not enough offline browser storage/i);
  });
});

test('formatTimestamp formats timestamps in ISO 8601 YYYY-MM-DD HH:mm with year (L5, C04 §5.1.1)', () => {
  const formatted = formatTimestamp('2026-12-03T17:18:00.000Z');
  assert.match(formatted, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  assert.equal(formatTimestamp(''), '—');
  assert.equal(formatTimestamp('not-a-date'), '—');
});

test('legacy saved and imported drafts normalize auto Contents section to Table of Contents while preserving Formal Document mode', async () => {
  const sample = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const legacySections = sample.draft!.sections.map((sec) =>
    sec.id === 'toc' ? { ...sec, type: 'auto' as const, label: 'Contents' } : sec
  );
  const legacyItem = {
    ...sample,
    id: 'doc-legacy-lib',
    mode: 'Formal Document' as const,
    draft: {
      ...sample.draft!,
      docId: 'doc-legacy-lib',
      sections: legacySections,
    },
  };
  const legacyActiveDraft = {
    ...sample.draft!,
    docId: 'doc-legacy-active',
    sections: legacySections,
  };

  withMockLocalStorage(() => {
    localStorage.setItem(LIBRARY_KEY, JSON.stringify([legacyItem]));
    localStorage.setItem(DRAFT_KEY, JSON.stringify(legacyActiveDraft));

    const loaded = loadWorkspaceLibrary();
    const loadedLibItem = loaded.find((it) => it.id === 'doc-legacy-lib');
    const loadedActiveItem = loaded.find((it) => it.id === 'doc-legacy-active');

    assert.equal(loadedLibItem?.mode, 'Formal Document');
    assert.equal(
      loadedLibItem?.draft?.sections.find((sec) => sec.id === 'toc')?.label,
      'Table of Contents'
    );
    assert.equal(loadedActiveItem?.mode, 'Formal Document');
    assert.equal(
      loadedActiveItem?.draft?.sections.find((sec) => sec.id === 'toc')?.label,
      'Table of Contents'
    );
  });

  const imported = await parseImportedFilesDetailed(
    [
      makeMockFile('legacy.pageworks.json', JSON.stringify(legacyActiveDraft)),
      makeMockFile('legacy-bundle.json', JSON.stringify({ items: [legacyItem] })),
    ],
    0
  );

  assert.equal(imported.errors.length, 0);
  assert.equal(imported.items.length, 2);
  for (const item of imported.items) {
    assert.equal(item.mode, 'Formal Document');
    assert.equal(
      item.draft?.sections.find((sec) => sec.id === 'toc')?.label,
      'Table of Contents'
    );
  }
});
