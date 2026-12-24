import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildFormalDraftForItem,
  buildNewPresentationDraft,
  checkLocalStorageBudgetForChars,
  CORRUPT_ASSETS_BACKUP_KEY,
  CORRUPT_DRAFT_BACKUP_KEY,
  CORRUPT_LIBRARY_BACKUP_KEY,
  createSampleFormalDocument,
  createSamplePresentation,
  deletePreservedData,
  DRAFT_KEY,
  formatTimestamp,
  generateUniqueCopyCode,
  clearLastStorageError,
  getLastStorageError,
  hasUnsavedWork,
  LIBRARY_KEY,
  listPreservedData,
  loadWorkspaceAssets,
  loadWorkspaceLibrary,
  LOCAL_STORAGE_QUOTA_CHARS,
  readPreservedData,
  setStorageErrorHandler,
  saveActiveFormalDraft,
  saveEditorChange,
  savePresentationItem,
  saveWorkspaceAssets,
  saveWorkspaceLibrary,
  WORKSPACE_ASSETS_KEY,
} from './storage';
import { parseImportedFilesDetailed, prepareRestoredFolios } from './workspaceImport';

function withMockLocalStorage(fn: () => void, quotaChars = Infinity): void {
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
      let used = key.length + String(value).length;
      store.forEach((v, k) => {
        if (k !== key) used += k.length + v.length;
      });
      if (used > quotaChars) {
        const err = new Error('Quota exceeded');
        err.name = 'QuotaExceededError';
        throw err;
      }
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

test('restore preserves unused IDs and separates collisions across files in the same batch (#364)', async () => {
  const now = '2026-12-01T10:00:00.000Z';
  const makeFolio = (id: string, title: string) => {
    const item = createSampleFormalDocument(now);
    return { ...item, id, title, draft: {
      ...item.draft!, docId: id, cover: { ...item.draft!.cover, 'cov-title': title },
    } };
  };
  const existing = makeFolio('folio', 'Existing');
  const first = makeFolio('folio', 'First backup');
  const pendingOriginal = makeFolio('folio-restored-1', 'Reserved original ID');
  const deck = createSamplePresentation(now);
  const parsed = await parseImportedFilesDetailed([
    makeMockFile('first.json', JSON.stringify({ items: [first, pendingOriginal] })),
    makeMockFile('second.json', JSON.stringify({ ...deck, id: 'folio' })),
  ], 1);

  assert.deepEqual(prepareRestoredFolios(parsed.items.slice(0, 2), []), parsed.items.slice(0, 2));
  const restored = prepareRestoredFolios(parsed.items, [existing]);
  assert.deepEqual(restored.map((item) => item.id), ['folio-restored-2', 'folio-restored-1', 'folio-restored-3']);
  assert.equal(restored[0].draft!.docId, restored[0].id);
  assert.equal(restored[0].title, 'First backup (Restored copy 2)');
  assert.equal(restored[0].draft!.cover['cov-title'], restored[0].title);
  assert.equal(restored[2].presentation!.docId, restored[2].id);
  assert.deepEqual(restored[2].presentation!.slides, deck.presentation!.slides);
  assert.deepEqual(restored[0].draft!.sections, first.draft!.sections);
  assert.equal(restored[0].createdAt, first.createdAt);
  assert.equal(existing.title, 'Existing');
  assert.equal(parsed.items[0].id, 'folio');
});

test('loading repairs duplicate library IDs before an ambiguous draft snapshot can replace either folio (#364)', () => {
  withMockLocalStorage(() => {
    const now = '2026-12-01T10:00:00.000Z';
    const item = createSampleFormalDocument(now);
    const first = { ...item, id: 'shared', title: 'First', draft: {
      ...item.draft!, docId: 'shared', cover: { ...item.draft!.cover, 'cov-title': 'First' },
    } };
    const second = { ...first, title: 'Second', draft: {
      ...first.draft, cover: { ...first.draft.cover, 'cov-title': 'Second' },
    } };
    const snapshot = { ...first.draft, updatedAt: '2026-12-01T11:00:00.000Z',
      cover: { ...first.draft.cover, 'cov-title': 'Unmatched snapshot' } };
    localStorage.setItem(LIBRARY_KEY, JSON.stringify([first, second]));
    localStorage.setItem(DRAFT_KEY, JSON.stringify(snapshot));

    const repaired = loadWorkspaceLibrary();
    assert.deepEqual(repaired.map((it) => it.title), ['First', 'Second', 'Unmatched snapshot']);
    assert.deepEqual(repaired.map((it) => it.id), ['shared', 'shared-restored-1', 'shared-restored-2']);
    assert.deepEqual(repaired.map((it) => it.draft!.docId), repaired.map((it) => it.id));
    assert.equal(localStorage.getItem(DRAFT_KEY), null);
    assert.deepEqual(loadWorkspaceLibrary(), repaired);

    const edit = { ...repaired[1].draft!, cover: { ...repaired[1].draft!.cover, 'cov-title': 'Edited second' } };
    const edited = saveActiveFormalDraft(edit);
    assert.deepEqual(edited.map((it) => it.title), ['First', 'Edited second', 'Unmatched snapshot']);
    saveWorkspaceLibrary(edited.filter((it) => it.id !== edit.docId));
    assert.deepEqual(loadWorkspaceLibrary().map((it) => it.title), ['First', 'Unmatched snapshot']);
  });
});

test('a failed duplicate-ID repair leaves original bytes and retries the same IDs (#364)', () => {
  const item = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const original = JSON.stringify([item, item]);
  const quota = original.length + LIBRARY_KEY.length + 200;
  withMockLocalStorage(() => {
    localStorage.setItem(LIBRARY_KEY, original);
    localStorage.setItem('filler', 'x'.repeat(185));
    const firstRepair = loadWorkspaceLibrary();
    assert.notEqual(firstRepair[0].id, firstRepair[1].id);
    assert.equal(localStorage.getItem(LIBRARY_KEY), original, 'a failed write preserves the old library');
    assert.equal(hasUnsavedWork(), true);

    assert.deepEqual(loadWorkspaceLibrary(), firstRepair);
    assert.equal(localStorage.getItem(LIBRARY_KEY), original);

    localStorage.removeItem('filler');
    assert.deepEqual(loadWorkspaceLibrary(), firstRepair);
    assert.deepEqual(JSON.parse(localStorage.getItem(LIBRARY_KEY)!), firstRepair);
    assert.equal(hasUnsavedWork(), false);
  }, quota);
});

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

// Unreadable data larger than half the quota cannot be copied beside itself (#354).
const LARGE_CORRUPT = `{"x":"${'x'.repeat(3 * 1024 * 1024)}`;

test('a large corrupt library, folio or figure store survives later saves (#354)', () => {
  const doc = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const cases: [string, string, () => unknown][] = [
    [LIBRARY_KEY, CORRUPT_LIBRARY_BACKUP_KEY, loadWorkspaceLibrary],
    [DRAFT_KEY, CORRUPT_DRAFT_BACKUP_KEY, loadWorkspaceLibrary],
    [WORKSPACE_ASSETS_KEY, CORRUPT_ASSETS_BACKUP_KEY, loadWorkspaceAssets],
  ];
  for (const [key, backupKey, load] of cases) {
    withMockLocalStorage(() => {
      localStorage.setItem(key, LARGE_CORRUPT);
      load();
      assert.match(getLastStorageError() || '', /was preserved under/, key);
      saveActiveFormalDraft(buildFormalDraftForItem(doc));
      saveWorkspaceAssets({});
      assert.ok(localStorage.getItem(backupKey) === LARGE_CORRUPT, `${key} must be kept`);
      assert.equal(loadWorkspaceLibrary().length, 1, 'new work is still saved');
      clearLastStorageError();
    }, LOCAL_STORAGE_QUOTA_CHARS);
  }
});

test('a save cannot discard a corrupt folio it could not back up (#354)', () => {
  withMockLocalStorage(() => {
    localStorage.setItem(DRAFT_KEY, LARGE_CORRUPT);
    saveWorkspaceLibrary([]);
    assert.ok(localStorage.getItem(CORRUPT_DRAFT_BACKUP_KEY) === LARGE_CORRUPT);
    assert.equal(localStorage.getItem(DRAFT_KEY), null);
    clearLastStorageError();
  }, LOCAL_STORAGE_QUOTA_CHARS);
});

test('saving pauses, and says so, while corrupt data cannot be backed up (#354)', () => {
  const doc = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const corrupt = '{not valid json';
  for (const key of [LIBRARY_KEY, DRAFT_KEY, WORKSPACE_ASSETS_KEY]) {
    withMockLocalStorage(() => {
      localStorage.setItem(key, corrupt);
      const store = localStorage;
      const setItem = store.setItem;
      store.setItem = (k: string, v: string) => {
        if (k.includes('corrupt')) throw new Error('backup refused');
        setItem.call(store, k, v);
      };
      loadWorkspaceAssets();
      loadWorkspaceLibrary();
      saveActiveFormalDraft(buildFormalDraftForItem(doc));
      saveWorkspaceAssets({});
      saveWorkspaceLibrary([doc]);
      assert.equal(localStorage.getItem(key), corrupt, `${key} must not be overwritten`);
      assert.match(getLastStorageError() || '', /Saving is paused/, key);

      // Once a backup fits, the next load preserves the data and saving resumes.
      store.setItem = setItem;
      loadWorkspaceAssets();
      loadWorkspaceLibrary();
      saveWorkspaceAssets({});
      saveWorkspaceLibrary([doc]);
      assert.equal(loadWorkspaceLibrary().length, 1);
      assert.equal(getLastStorageError(), null, key);
    });
  }
});

test('an earlier corrupt backup is not replaced by a different one (#354)', () => {
  withMockLocalStorage(() => {
    for (const raw of ['{first', '{second', '{second']) {
      localStorage.setItem(LIBRARY_KEY, raw);
      loadWorkspaceLibrary();
    }
    assert.equal(localStorage.getItem(CORRUPT_LIBRARY_BACKUP_KEY), '{first');
    assert.equal(localStorage.getItem(`${CORRUPT_LIBRARY_BACKUP_KEY}-2`), '{second');
    assert.match(getLastStorageError() || '', /-corrupt-v1-2"/);
    clearLastStorageError();
  });
});

test('preserved data can be listed, read unchanged and deleted without touching other work (#356)', () => {
  withMockLocalStorage(() => {
    assert.deepEqual(listPreservedData(), []);
    for (const raw of ['{first', '{second']) {
      localStorage.setItem(LIBRARY_KEY, raw);
      loadWorkspaceLibrary();
    }
    localStorage.setItem(WORKSPACE_ASSETS_KEY, '{figures');
    loadWorkspaceAssets();
    const doc = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
    saveWorkspaceLibrary([doc]);
    saveWorkspaceAssets({});

    const listed = listPreservedData();
    assert.deepEqual(
      listed.map((item) => [item.label, readPreservedData(item.key), item.chars]),
      [
        ['Folios', '{first', 6],
        ['Folios', '{second', 7],
        ['Figures', '{figures', 8],
      ]
    );
    deletePreservedData(LIBRARY_KEY);
    assert.equal(loadWorkspaceLibrary().length, 1, 'readable work is never a target');
    deletePreservedData(listed[0].key);
    assert.deepEqual(listPreservedData().map((item) => item.key), [listed[1].key, listed[2].key]);
    assert.equal(loadWorkspaceLibrary().length, 1);
    clearLastStorageError();
  });
});

test('work refused while saving is paused stays open and is saved on resume (#356)', () => {
  const first = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const deck = createSamplePresentation('2026-12-01T10:00:00.000Z');
  const figures = { 'f1.png': 'data:image/png;base64,iVBORw0KGgo=' };
  withMockLocalStorage(() => {
    localStorage.setItem(LIBRARY_KEY, '{library');
    localStorage.setItem(WORKSPACE_ASSETS_KEY, '{figures');
    const store = localStorage;
    const setItem = store.setItem;
    store.setItem = (k: string, v: string) => {
      if (k.includes('corrupt')) throw new Error('backup refused');
      setItem.call(store, k, v);
    };
    loadWorkspaceLibrary();
    loadWorkspaceAssets();
    saveWorkspaceLibrary([first, deck]);
    saveWorkspaceAssets(figures);
    savePresentationItem(deck.presentation!);
    assert.equal(loadWorkspaceLibrary().length, 2, 'both folios stay open');
    assert.deepEqual(loadWorkspaceAssets(), figures);
    assert.deepEqual(listPreservedData().map((item) => item.key), [LIBRARY_KEY, WORKSPACE_ASSETS_KEY]);

    deletePreservedData(LIBRARY_KEY);
    deletePreservedData(WORKSPACE_ASSETS_KEY);
    assert.deepEqual(listPreservedData(), []);
    assert.equal(JSON.parse(localStorage.getItem(LIBRARY_KEY)!).length, 2);
    assert.deepEqual(JSON.parse(localStorage.getItem(WORKSPACE_ASSETS_KEY)!), figures);
    clearLastStorageError();
  });
});

test('figures that do not fit stay reported, open and are saved once there is room (#359)', () => {
  const doc = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
  const figures = { 'big.png': `data:image/png;base64,${'A'.repeat(3 * 1024 * 1024)}` };
  withMockLocalStorage(() => {
    localStorage.setItem('other', 'x'.repeat(3 * 1024 * 1024));
    saveWorkspaceAssets(figures);
    saveWorkspaceLibrary([doc]);
    assert.match(getLastStorageError() || '', /Browser storage is full/);
    assert.equal(hasUnsavedWork(), true);
    assert.ok(loadWorkspaceAssets()['big.png'] === figures['big.png'], 'figures stay open');

    localStorage.removeItem('other');
    saveWorkspaceLibrary([doc]);
    assert.equal(getLastStorageError(), null);
    assert.equal(hasUnsavedWork(), false);
    assert.ok(localStorage.getItem(WORKSPACE_ASSETS_KEY)!.length > 3 * 1024 * 1024);
  }, LOCAL_STORAGE_QUOTA_CHARS);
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

test('a failed library keeps both kinds of edits and retries on return (#363)', () => {
  withMockLocalStorage(() => {
    const doc = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
    const deck = createSamplePresentation(doc.createdAt);
    saveWorkspaceLibrary([doc, deck]);
    const stored = localStorage.getItem(LIBRARY_KEY)!;
    localStorage.setItem('fill', 'x'.repeat(LOCAL_STORAGE_QUOTA_CHARS - stored.length - LIBRARY_KEY.length - 4));
    const title = 'Edited while full '.repeat(8).trim();
    saveActiveFormalDraft({ ...doc.draft!, cover: { ...doc.draft!.cover, 'cov-title': title } });
    savePresentationItem({ ...deck.presentation!, title });
    assert.deepEqual(loadWorkspaceLibrary().map(it => it.title), [title, title]);
    assert.equal(hasUnsavedWork(), true);
    localStorage.removeItem('fill');
    loadWorkspaceLibrary();
    assert.deepEqual(JSON.parse(localStorage.getItem(LIBRARY_KEY)!).map((it: {title: string}) => it.title), [title, title]);
    assert.equal(hasUnsavedWork(), false);
    assert.equal(getLastStorageError(), null);
  }, LOCAL_STORAGE_QUOTA_CHARS);
});

test('an older active draft cannot replace a newer library copy (#363)', () => {
  withMockLocalStorage(() => {
    const doc = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
    saveActiveFormalDraft(doc.draft!, { touchUpdatedAt: false });
    const updatedAt = '2026-12-02T10:00:00.000Z';
    saveWorkspaceLibrary([{ ...doc, updatedAt, title: 'New', draft: {
      ...doc.draft!, updatedAt, cover: { ...doc.draft!.cover, 'cov-title': 'New' },
    } }]);
    assert.equal(loadWorkspaceLibrary()[0].title, 'New');
  });
});

test('a retry after another tab writes preserves both stored and in-memory work (#363)', () => {
  withMockLocalStorage(() => {
    const doc = createSampleFormalDocument('2026-12-01T10:00:00.000Z');
    localStorage.setItem('fill', 'x'.repeat(LOCAL_STORAGE_QUOTA_CHARS - 4));
    saveActiveFormalDraft(doc.draft!);
    localStorage.removeItem('fill');
    const other = JSON.stringify([{ ...doc, title: 'Other tab' }]);
    localStorage.setItem(LIBRARY_KEY, other);
    const kept = loadWorkspaceLibrary()[0];
    assert.equal(kept.title, doc.title);
    saveActiveFormalDraft(kept.draft!);
    assert.equal(localStorage.getItem(LIBRARY_KEY), other);
    assert.equal(localStorage.getItem(DRAFT_KEY), null);
    assert.match(getLastStorageError() || '', /another tab/i);
    assert.equal(hasUnsavedWork(), true);
    localStorage.removeItem(LIBRARY_KEY);
    loadWorkspaceLibrary();
  }, LOCAL_STORAGE_QUOTA_CHARS);
});

test('a stale document cannot replace either saved copy even with equal timestamps (#373)', () => {
  withMockLocalStorage(() => {
    const base = createSampleFormalDocument().draft!;
    saveActiveFormalDraft(base, { touchUpdatedAt: false });
    const edit = { ...base, cover: { ...base.cover, 'cov-title': 'First tab' } };
    assert.ok(saveEditorChange(base, edit));
    const read = () => [localStorage.getItem(DRAFT_KEY), localStorage.getItem(LIBRARY_KEY)];
    const saved = read();
    assert.equal(saveEditorChange(base, { ...base, activeId: 'cover' }), null);
    assert.deepEqual(read(), saved);
    assert.ok(saveEditorChange(edit, { ...edit, activeId: 'cover' }));
  });
});

test('a newer draft snapshot blocks a stale edit before the library catches up (#373)', () => {
  withMockLocalStorage(() => {
    const item = createSampleFormalDocument('2026-01-01T00:00:00.000Z');
    saveWorkspaceLibrary([item]);
    const changed = JSON.stringify({ ...item.draft, updatedAt: '2026-02-01T00:00:00.000Z' });
    localStorage.setItem(DRAFT_KEY, changed);
    assert.equal(saveEditorChange(item.draft!, item.draft!), null);
    assert.equal(localStorage.getItem(DRAFT_KEY), changed);
    assert.equal(localStorage.getItem(LIBRARY_KEY), JSON.stringify([item]));
  });
});

test('a stale deck cannot replace or resurrect a folio and a different folio can save (#373)', () => {
  withMockLocalStorage(() => {
    const deck = createSamplePresentation().presentation!;
    const doc = createSampleFormalDocument().draft!;
    savePresentationItem(deck, { touchUpdatedAt: false });
    saveActiveFormalDraft(doc, { touchUpdatedAt: false });
    assert.ok(saveEditorChange(deck, { ...deck, title: 'First tab' }));
    assert.ok(saveEditorChange(doc, { ...doc, activeId: 'cover' }));
    const saved = localStorage.getItem(LIBRARY_KEY);
    assert.equal(saveEditorChange(deck, { ...deck, title: 'Stale' }), null);
    assert.equal(localStorage.getItem(LIBRARY_KEY), saved);
    saveWorkspaceLibrary(loadWorkspaceLibrary().filter((item) => item.id !== deck.docId));
    assert.equal(saveEditorChange(deck, deck), null);
    assert.deepEqual(loadWorkspaceLibrary().map((item) => item.id), [doc.docId]);
  });
});
