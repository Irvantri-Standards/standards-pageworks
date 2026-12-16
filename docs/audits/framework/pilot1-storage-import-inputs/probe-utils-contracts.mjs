/**
 * Draft execution probe for PAGEWORKS-PILOT1-200 Batch 18 pinned fixture row
 * (`INV:tests/fixtures/sample-workspace.pageworks.json/pinned-input`) and
 * Batch 20 non-browser `INV:src/utils/*` rows (40 rows).
 *
 * Usage:
 *   node --import tsx probe-utils-contracts.mjs <subjectRoot> <repoRoot> <outJson>
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const [subjectRoot, repoRoot, outJson] = process.argv.slice(2);
if (!subjectRoot || !repoRoot || !outJson) {
  console.error('Usage: node --import tsx probe-utils-contracts.mjs <subjectRoot> <repoRoot> <outJson>');
  process.exit(2);
}

function createMemoryStorage(quotaFault = null) {
  const store = new Map();
  const api = {
    get length() {
      return store.size;
    },
    key(i) {
      return Array.from(store.keys())[i] ?? null;
    },
    getItem(k) {
      return store.has(k) ? store.get(k) : null;
    },
    setItem(k, v) {
      if (quotaFault && quotaFault.failOnlyKey === k) {
        const err = new Error(quotaFault.message);
        err.name = quotaFault.name;
        throw err;
      }
      store.set(k, String(v));
    },
    removeItem(k) {
      store.delete(k);
    },
    clear() {
      store.clear();
    },
    _dump() {
      return Object.fromEntries(store.entries());
    },
  };
  return api;
}

function makeFakeFile(name, content) {
  return {
    name,
    async text() {
      return content;
    },
  };
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

const storage = await import(pathToFileURL(path.join(subjectRoot, 'src/utils/storage.ts')).href);
const workspaceImport = await import(pathToFileURL(path.join(subjectRoot, 'src/utils/workspaceImport.ts')).href);
const workspaceDefaults = await import(pathToFileURL(path.join(subjectRoot, 'src/utils/workspaceDefaults.ts')).href);

const fixturesDir = path.join(repoRoot, 'docs/audits/framework/pilot1-storage-import-inputs/fixtures');
const inputs = JSON.parse(fs.readFileSync(path.join(fixturesDir, 'storage-inputs.json'), 'utf8'));
const roundtripPath = path.join(
  subjectRoot,
  'docs/audits/framework/pilot1-reconciliation/workspace-roundtrip.pageworks.json'
);
const roundtripRaw = fs.readFileSync(roundtripPath, 'utf8');

const results = {
  probe: 'probe-utils-contracts.mjs',
  nodeVersion: process.version,
  platform: `${process.platform}-${process.arch}`,
  subjectRoot,
  executedAt: new Date().toISOString(),
  checks: {},
};

// --- Batch 18 runtime fixture row: tests/fixtures/sample-workspace.pageworks.json ---
{
  const sampleFixturePath = path.join(subjectRoot, 'tests/fixtures/sample-workspace.pageworks.json');
  const sampleBytes = fs.readFileSync(sampleFixturePath);
  const sampleSha = crypto.createHash('sha256').update(sampleBytes).digest('hex');
  const res = await workspaceImport.parseImportedFilesDetailed([
    makeFakeFile('sample-workspace.pageworks.json', sampleBytes.toString('utf8')),
  ]);
  results.checks['INV:tests/fixtures/sample-workspace.pageworks.json/pinned-input'] = {
    sha256: sampleSha,
    bytes: sampleBytes.length,
    acceptedFolios: res.items.length,
    errors: res.errors,
    pass: res.items.length === 0 && res.errors.length === 1 && /not a recognized Standards Pageworks JSON file/i.test(res.errors[0]),
  };
}

// --- Batch 20: storage.ts behavioral (6) ---
// 1. doc-identity
{
  globalThis.localStorage = createMemoryStorage();
  storage.saveWorkspaceLibrary(structuredClone(inputs.sameCodeDocuments));
  const edited = structuredClone(inputs.sameCodeDocuments[0].draft);
  edited.cover['cov-title'] = inputs.editMarker;
  const updated = storage.saveActiveFormalDraft(edited, { touchUpdatedAt: false });
  const target = updated.find((i) => i.id === 'pilot1-roundtrip-document');
  const sibling = updated.find((i) => i.id === 'pilot1-roundtrip-document-sibling');
  results.checks['INV:src/utils/storage.ts/doc-identity'] = {
    count: updated.length,
    targetTitle: target?.title,
    siblingTitle: sibling?.title,
    pass:
      updated.length === 2 &&
      target?.title === inputs.editMarker &&
      sibling?.title === 'Pilot 1 round-trip Document sibling',
  };
}

// 2. deck-identity
{
  globalThis.localStorage = createMemoryStorage();
  storage.saveWorkspaceLibrary(structuredClone(inputs.sameCodeDecks));
  const editedDeck = structuredClone(inputs.sameCodeDecks[0].presentation);
  editedDeck.title = inputs.editMarker;
  const updated = storage.savePresentationItem(editedDeck, { touchUpdatedAt: false });
  const target = updated.find((i) => i.id === 'pilot1-roundtrip-deck');
  const sibling = updated.find((i) => i.id === 'pilot1-roundtrip-deck-sibling');
  results.checks['INV:src/utils/storage.ts/deck-identity'] = {
    count: updated.length,
    targetTitle: target?.title,
    siblingTitle: sibling?.title,
    pass:
      updated.length === 2 &&
      target?.title === inputs.editMarker &&
      sibling?.title === 'Pilot 1 round-trip Deck sibling',
  };
}

// 3. prune
{
  globalThis.localStorage = createMemoryStorage();
  storage.saveWorkspaceLibrary(structuredClone(inputs.sameCodeDocuments));
  storage.saveActiveFormalDraft(structuredClone(inputs.sameCodeDocuments[0].draft));
  const hadDraftBefore = globalThis.localStorage.getItem(storage.DRAFT_KEY) !== null;
  storage.saveWorkspaceLibrary([structuredClone(inputs.sameCodeDocuments[1])]);
  const hasDraftAfter = globalThis.localStorage.getItem(storage.DRAFT_KEY) !== null;
  results.checks['INV:src/utils/storage.ts/prune'] = {
    hadDraftBefore,
    hasDraftAfter,
    pass: hadDraftBefore === true && hasDraftAfter === false,
  };
}

// 4. corrupt
{
  globalThis.localStorage = createMemoryStorage();
  const alerts = [];
  storage.setStorageErrorHandler((msg) => { if (msg) alerts.push(msg); });
  globalThis.localStorage.setItem(storage.LIBRARY_KEY, inputs.corruptJson);
  const loaded = storage.loadWorkspaceLibrary();
  const backup = globalThis.localStorage.getItem(storage.CORRUPT_LIBRARY_BACKUP_KEY);
  storage.setStorageErrorHandler(null);
  results.checks['INV:src/utils/storage.ts/corrupt'] = {
    loadedCount: loaded.length,
    backupPreserved: backup === inputs.corruptJson,
    alertCount: alerts.length,
    alertMessage: alerts[0] ?? null,
    pass: loaded.length === 0 && backup === inputs.corruptJson && alerts.length >= 1,
  };
}

// 5. quota
{
  const initialLib = structuredClone(inputs.sameCodeDocuments);
  const mem = createMemoryStorage(null);
  globalThis.localStorage = mem;
  storage.saveWorkspaceLibrary(initialLib);
  const beforeRaw = mem.getItem(storage.LIBRARY_KEY);
  // Swap to quota-failing storage seeded with existing bytes
  const faultMem = createMemoryStorage(inputs.quotaFault);
  faultMem.setItem(storage.DRAFT_KEY, 'preserved');
  // Seed library bypassing fault via direct map write is unavailable; test error handler + budget guard
  globalThis.localStorage = faultMem;
  const alerts = [];
  storage.setStorageErrorHandler((msg) => { if (msg) alerts.push(msg); });
  storage.saveWorkspaceLibrary(initialLib);
  const budgetRejected = storage.checkLocalStorageBudgetForChars(inputs.budget.rejectedAdditionalChars);
  storage.setStorageErrorHandler(null);
  results.checks['INV:src/utils/storage.ts/quota'] = {
    alertMessage: alerts[0] ?? null,
    budgetOkForOversize: budgetRejected.ok,
    budgetError: budgetRejected.error ?? null,
    libraryWrittenOnFault: faultMem.getItem(storage.LIBRARY_KEY) !== null,
    pass:
      alerts.length >= 1 &&
      /quota|storage|full|space/i.test(alerts[0]) &&
      budgetRejected.ok === false &&
      faultMem.getItem(storage.LIBRARY_KEY) === null &&
      beforeRaw !== null,
  };
}

// 6. migration
{
  globalThis.localStorage = createMemoryStorage();
  globalThis.localStorage.setItem(storage.LIBRARY_KEY, JSON.stringify(inputs.legacyLibrary));
  const loaded = storage.loadWorkspaceLibrary();
  const tocSec = loaded[0]?.draft?.sections?.find((s) => s.id === 'toc');
  results.checks['INV:src/utils/storage.ts/migration'] = {
    docId: loaded[0]?.id,
    mode: loaded[0]?.mode,
    normalizedTocLabel: tocSec?.label,
    pass:
      loaded.length === 1 &&
      loaded[0].id === 'pilot1-roundtrip-document' &&
      loaded[0].mode === 'Formal Document' &&
      tocSec?.label === 'Table of Contents',
  };
}

// --- Batch 20: workspaceImport.ts non-HTML (7) ---
// 7. wrapped
{
  const res = await workspaceImport.parseImportedFilesDetailed([
    makeFakeFile('workspace-roundtrip.pageworks.json', roundtripRaw),
  ]);
  const modes = res.items.map((i) => i.mode).sort();
  results.checks['INV:src/utils/workspaceImport.ts/wrapped'] = {
    itemCount: res.items.length,
    modes,
    errors: res.errors,
    pass:
      res.errors.length === 0 &&
      res.items.length === 2 &&
      modes.includes('Formal Document') &&
      modes.includes('16:9 Presentation'),
  };
}

// 8. raw-doc
{
  const rawDoc = fs.readFileSync(path.join(fixturesDir, 'raw-document.pageworks.json'), 'utf8');
  const res = await workspaceImport.parseImportedFilesDetailed([makeFakeFile('raw-document.pageworks.json', rawDoc)]);
  results.checks['INV:src/utils/workspaceImport.ts/raw-doc'] = {
    itemCount: res.items.length,
    mode: res.items[0]?.mode,
    title: res.items[0]?.title,
    errors: res.errors,
    pass: res.errors.length === 0 && res.items.length === 1 && res.items[0]?.mode === 'Formal Document',
  };
}

// 9. raw-deck
{
  const rawDeck = fs.readFileSync(path.join(fixturesDir, 'raw-deck.pageworks.json'), 'utf8');
  const res = await workspaceImport.parseImportedFilesDetailed([makeFakeFile('raw-deck.pageworks.json', rawDeck)]);
  results.checks['INV:src/utils/workspaceImport.ts/raw-deck'] = {
    itemCount: res.items.length,
    mode: res.items[0]?.mode,
    slideCount: res.items[0]?.presentation?.slides?.length ?? 0,
    errors: res.errors,
    pass:
      res.errors.length === 0 &&
      res.items.length === 1 &&
      res.items[0]?.mode === '16:9 Presentation' &&
      (res.items[0]?.presentation?.slides?.length ?? 0) > 0,
  };
}

// 10. wrapped-item
{
  const wrappedItem = fs.readFileSync(path.join(fixturesDir, 'wrapped-document.pageworks.json'), 'utf8');
  const res = await workspaceImport.parseImportedFilesDetailed([
    makeFakeFile('wrapped-document.pageworks.json', wrappedItem),
  ]);
  results.checks['INV:src/utils/workspaceImport.ts/wrapped-item'] = {
    itemCount: res.items.length,
    mode: res.items[0]?.mode,
    title: res.items[0]?.title,
    errors: res.errors,
    pass: res.errors.length === 0 && res.items.length === 1 && res.items[0]?.mode === 'Formal Document',
  };
}

// 11. markdown
{
  const md = fs.readFileSync(path.join(fixturesDir, 'synthetic-folio.md'), 'utf8');
  const res = await workspaceImport.parseImportedFilesDetailed([makeFakeFile('synthetic-folio.md', md)]);
  const bodyAll = (res.items[0]?.draft?.sections ?? []).map((s) => s.body).join('\n');
  results.checks['INV:src/utils/workspaceImport.ts/markdown'] = {
    itemCount: res.items.length,
    mode: res.items[0]?.mode,
    title: res.items[0]?.title,
    hasBodyMarker: bodyAll.includes('Isolated Pilot 1 Markdown body marker.'),
    errors: res.errors,
    pass:
      res.errors.length === 0 &&
      res.items.length === 1 &&
      res.items[0]?.mode === 'Formal Document' &&
      res.items[0]?.title === 'Synthetic Markdown folio' &&
      bodyAll.includes('Isolated Pilot 1 Markdown body marker.'),
  };
}

// 12. text
{
  const txt = fs.readFileSync(path.join(fixturesDir, 'synthetic-folio.txt'), 'utf8');
  const res = await workspaceImport.parseImportedFilesDetailed([makeFakeFile('synthetic-folio.txt', txt)]);
  const bodyAll = (res.items[0]?.draft?.sections ?? []).map((s) => s.body).join('\n');
  results.checks['INV:src/utils/workspaceImport.ts/text'] = {
    itemCount: res.items.length,
    mode: res.items[0]?.mode,
    hasText: bodyAll.includes('Second line for the imported body.'),
    errors: res.errors,
    pass:
      res.errors.length === 0 &&
      res.items.length === 1 &&
      res.items[0]?.mode === 'Formal Document' &&
      bodyAll.includes('Second line for the imported body.'),
  };
}

// 13. mixed
{
  const md = fs.readFileSync(path.join(fixturesDir, 'synthetic-folio.md'), 'utf8');
  const malformed = fs.readFileSync(path.join(fixturesDir, 'malformed.pageworks.json'), 'utf8');
  const unsupported = fs.readFileSync(path.join(fixturesDir, 'unsupported.csv'), 'utf8');
  const res = await workspaceImport.parseImportedFilesDetailed([
    makeFakeFile('synthetic-folio.md', md),
    makeFakeFile('malformed.pageworks.json', malformed),
    makeFakeFile('unsupported.csv', unsupported),
  ]);
  results.checks['INV:src/utils/workspaceImport.ts/mixed'] = {
    itemCount: res.items.length,
    errorCount: res.errors.length,
    errors: res.errors,
    pass: res.items.length === 1 && res.errors.length === 2,
  };
}

// --- Batch 20: storage.ts contracts (8) ---
// 14. contract-workspace-assets-key
{
  globalThis.localStorage = createMemoryStorage();
  storage.saveWorkspaceAssets(inputs.assetMap);
  const keys = Object.keys(globalThis.localStorage._dump());
  results.checks['INV:src/utils/storage.ts/contract-workspace-assets-key'] = {
    exportedKey: storage.WORKSPACE_ASSETS_KEY,
    storedKeys: keys,
    pass:
      storage.WORKSPACE_ASSETS_KEY === inputs.keys.assets &&
      keys.length === 1 &&
      keys[0] === storage.WORKSPACE_ASSETS_KEY,
  };
}

// 15. contract-corrupt-draft-backup-key
{
  globalThis.localStorage = createMemoryStorage();
  globalThis.localStorage.setItem(storage.DRAFT_KEY, inputs.corruptJson);
  storage.loadWorkspaceLibrary();
  const backup = globalThis.localStorage.getItem(storage.CORRUPT_DRAFT_BACKUP_KEY);
  results.checks['INV:src/utils/storage.ts/contract-corrupt-draft-backup-key'] = {
    exportedKey: storage.CORRUPT_DRAFT_BACKUP_KEY,
    backupMatches: backup === inputs.corruptJson,
    pass: storage.CORRUPT_DRAFT_BACKUP_KEY === 'pageworks-formal-doc-draft-corrupt-v1' && backup === inputs.corruptJson,
  };
}

// 16. contract-corrupt-assets-backup-key
{
  globalThis.localStorage = createMemoryStorage();
  globalThis.localStorage.setItem(storage.WORKSPACE_ASSETS_KEY, inputs.corruptJson);
  const loaded = storage.loadWorkspaceAssets();
  const backup = globalThis.localStorage.getItem(storage.CORRUPT_ASSETS_BACKUP_KEY);
  results.checks['INV:src/utils/storage.ts/contract-corrupt-assets-backup-key'] = {
    exportedKey: storage.CORRUPT_ASSETS_BACKUP_KEY,
    loadedKeys: Object.keys(loaded).length,
    backupMatches: backup === inputs.corruptJson,
    pass:
      storage.CORRUPT_ASSETS_BACKUP_KEY === 'pageworks-workspace-assets-corrupt-v1' &&
      Object.keys(loaded).length === 0 &&
      backup === inputs.corruptJson,
  };
}

// 17. contract-local-storage-quota-chars
{
  globalThis.localStorage = createMemoryStorage();
  const okSmall = storage.checkLocalStorageBudgetForChars(inputs.budget.acceptedAdditionalChars);
  const badLarge = storage.checkLocalStorageBudgetForChars(inputs.budget.rejectedAdditionalChars);
  results.checks['INV:src/utils/storage.ts/contract-local-storage-quota-chars'] = {
    quotaChars: storage.LOCAL_STORAGE_QUOTA_CHARS,
    okSmall: okSmall.ok,
    badLarge: badLarge.ok,
    badMessage: badLarge.error ?? null,
    pass:
      storage.LOCAL_STORAGE_QUOTA_CHARS === inputs.budget.cutoffChars &&
      okSmall.ok === true &&
      badLarge.ok === false &&
      Boolean(badLarge.error),
  };
}

// 18. contract-reportstoragealert
{
  const received = [];
  storage.setStorageErrorHandler((m) => { if (m) received.push(m); });
  storage.reportStorageAlert(inputs.alertMessage);
  const last = storage.getLastStorageError();
  storage.clearLastStorageError();
  storage.setStorageErrorHandler(null);
  results.checks['INV:src/utils/storage.ts/contract-reportstoragealert'] = {
    received,
    last,
    pass: received.length === 1 && received[0] === inputs.alertMessage && last === inputs.alertMessage,
  };
}

// 19. contract-getlocalstoragebudget
{
  globalThis.localStorage = createMemoryStorage();
  for (const [k, v] of Object.entries(inputs.budget.seed)) {
    globalThis.localStorage.setItem(k, v);
  }
  const expectedUsed = Object.entries(inputs.budget.seed).reduce((acc, [k, v]) => acc + k.length + v.length, 0);
  const budget = storage.getLocalStorageBudget();
  results.checks['INV:src/utils/storage.ts/contract-getlocalstoragebudget'] = {
    expectedUsed,
    usedChars: budget.usedChars,
    quotaChars: budget.quotaChars,
    remainingChars: budget.remainingChars,
    pass:
      budget.usedChars === expectedUsed &&
      budget.quotaChars === storage.LOCAL_STORAGE_QUOTA_CHARS &&
      budget.remainingChars === Math.max(0, storage.LOCAL_STORAGE_QUOTA_CHARS - expectedUsed) &&
      budget.remainingChars >= 0,
  };
}

// 20. contract-loadworkspaceassets
{
  globalThis.localStorage = createMemoryStorage();
  storage.saveWorkspaceAssets(inputs.assetMap);
  const valid = storage.loadWorkspaceAssets();
  globalThis.localStorage.setItem(storage.WORKSPACE_ASSETS_KEY, inputs.corruptJson);
  const alerts = [];
  storage.setStorageErrorHandler((m) => { if (m) alerts.push(m); });
  const fallback = storage.loadWorkspaceAssets();
  storage.setStorageErrorHandler(null);
  results.checks['INV:src/utils/storage.ts/contract-loadworkspaceassets'] = {
    validCount: Object.keys(valid).length,
    fallbackCount: Object.keys(fallback).length,
    alertCount: alerts.length,
    pass: Object.keys(valid).length === 2 && Object.keys(fallback).length === 0 && alerts.length >= 1,
  };
}

// 21. contract-saveworkspaceassets
{
  const okMem = createMemoryStorage();
  globalThis.localStorage = okMem;
  storage.saveWorkspaceAssets(inputs.assetMap);
  const savedOk = JSON.parse(okMem.getItem(storage.WORKSPACE_ASSETS_KEY) ?? '{}');
  const faultMem = createMemoryStorage({
    name: 'QuotaExceededError',
    message: 'Synthetic assets quota',
    failOnlyKey: storage.WORKSPACE_ASSETS_KEY,
  });
  globalThis.localStorage = faultMem;
  const alerts = [];
  storage.setStorageErrorHandler((m) => { if (m) alerts.push(m); });
  storage.saveWorkspaceAssets(inputs.assetMap);
  storage.setStorageErrorHandler(null);
  results.checks['INV:src/utils/storage.ts/contract-saveworkspaceassets'] = {
    savedAssetCount: Object.keys(savedOk).length,
    faultAlertCount: alerts.length,
    pass: Object.keys(savedOk).length === 2 && alerts.length >= 1,
  };
}

// --- Batch 20: workspaceDefaults.ts contracts (10) ---
// 22. contract-generateuniquecopycode
{
  const copy1 = workspaceDefaults.generateUniqueCopyCode('DOC-001', inputs.copyCodes);
  const copy2 = workspaceDefaults.generateUniqueCopyCode('DOC-001', [...inputs.copyCodes, copy1]);
  results.checks['INV:src/utils/workspaceDefaults.ts/contract-generateuniquecopycode'] = {
    copy1,
    copy2,
    pass:
      !inputs.copyCodes.includes(copy1) &&
      copy1 !== copy2 &&
      !inputs.copyCodes.includes(copy2),
  };
}

// 23. contract-formattimestamp
{
  const formatted = workspaceDefaults.formatTimestamp(inputs.fixedTime);
  const absent = workspaceDefaults.formatTimestamp(undefined);
  results.checks['INV:src/utils/workspaceDefaults.ts/contract-formattimestamp'] = {
    formatted,
    absent,
    pass: /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(formatted) && typeof absent === 'string' && absent.length > 0,
  };
}

// 24. contract-createdefaultformalsections
{
  const secs = workspaceDefaults.createDefaultFormalSections();
  const ids = secs.map((s) => s.id);
  const groups = new Set(secs.map((s) => s.group));
  results.checks['INV:src/utils/workspaceDefaults.ts/contract-createdefaultformalsections'] = {
    count: secs.length,
    uniqueIds: new Set(ids).size === ids.length,
    groups: Array.from(groups).sort(),
    pass: secs.length >= 5 && new Set(ids).size === ids.length && groups.has('front') && groups.has('chapters') && groups.has('back'),
  };
}

// 25. contract-createdefaultcover
{
  const cov = workspaceDefaults.createDefaultCover(inputs.coverOverrides);
  results.checks['INV:src/utils/workspaceDefaults.ts/contract-createdefaultcover'] = {
    title: cov['cov-title'],
    id: cov['cov-id'],
    status: cov['cov-status'],
    pass:
      cov['cov-title'] === inputs.coverOverrides['cov-title'] &&
      cov['cov-id'] === inputs.coverOverrides['cov-id'] &&
      cov['cov-status'] === inputs.coverOverrides['cov-status'],
  };
}

// 26. contract-createdefaultdistributionrows
{
  const r1 = workspaceDefaults.createDefaultDistributionRows();
  const r2 = workspaceDefaults.createDefaultDistributionRows();
  r1[0].name = 'Mutated';
  results.checks['INV:src/utils/workspaceDefaults.ts/contract-createdefaultdistributionrows'] = {
    count: r2.length,
    isolated: r2[0].name !== 'Mutated',
    pass: r2.length >= 1 && r2[0].name !== 'Mutated',
  };
}

// 27. contract-createdefaultrevisionrows
{
  const r1 = workspaceDefaults.createDefaultRevisionRows();
  const r2 = workspaceDefaults.createDefaultRevisionRows();
  r1[0].summary = 'Mutated';
  results.checks['INV:src/utils/workspaceDefaults.ts/contract-createdefaultrevisionrows'] = {
    count: r2.length,
    isolated: r2[0].summary !== 'Mutated',
    pass: r2.length >= 1 && r2[0].summary !== 'Mutated',
  };
}

// 28. contract-createsampleformaldocument
{
  const sample = workspaceDefaults.createSampleFormalDocument(inputs.fixedTime);
  results.checks['INV:src/utils/workspaceDefaults.ts/contract-createsampleformaldocument'] = {
    id: sample.id,
    mode: sample.mode,
    sectionCount: sample.draft?.sections?.length ?? 0,
    pass:
      sample.mode === 'Formal Document' &&
      Boolean(sample.id) &&
      (sample.draft?.sections?.length ?? 0) >= 5,
  };
}

// 29. contract-createsamplepresentation
{
  const sample = workspaceDefaults.createSamplePresentation(inputs.fixedTime);
  results.checks['INV:src/utils/workspaceDefaults.ts/contract-createsamplepresentation'] = {
    id: sample.id,
    mode: sample.mode,
    slideCount: sample.presentation?.slides?.length ?? 0,
    layouts: (sample.presentation?.slides ?? []).map((s) => s.layout),
    pass:
      sample.mode === '16:9 Presentation' &&
      Boolean(sample.id) &&
      (sample.presentation?.slides?.length ?? 0) >= 2,
  };
}

// 30. contract-buildnewpresentationdraft
{
  const deck = workspaceDefaults.buildNewPresentationDraft(
    inputs.newDeck.id,
    inputs.newDeck.code,
    inputs.newDeck.title,
    inputs.fixedTime
  );
  results.checks['INV:src/utils/workspaceDefaults.ts/contract-buildnewpresentationdraft'] = {
    docId: deck.docId,
    code: deck.code,
    title: deck.title,
    slideCount: deck.slides.length,
    pass:
      deck.docId === inputs.newDeck.id &&
      deck.code === inputs.newDeck.code &&
      deck.title === inputs.newDeck.title &&
      deck.slides.length >= 1,
  };
}

// 31. contract-buildformaldraftforitem
{
  const existingItem = structuredClone(inputs.sameCodeDocuments[0]);
  const preserved = workspaceDefaults.buildFormalDraftForItem(existingItem);
  const freshItem = {
    id: 'pilot1-fresh-doc',
    code: 'DOC-999',
    title: 'Fresh Synthetic Doc',
    mode: 'Formal Document',
    status: 'Draft',
    createdAt: inputs.fixedTime,
    updatedAt: inputs.fixedTime,
  };
  const initialized = workspaceDefaults.buildFormalDraftForItem(freshItem);
  results.checks['INV:src/utils/workspaceDefaults.ts/contract-buildformaldraftforitem'] = {
    preservedDocId: preserved.docId,
    initializedDocId: initialized.docId,
    initializedSectionCount: initialized.sections.length,
    pass:
      preserved.docId === existingItem.id &&
      initialized.docId === freshItem.id &&
      initialized.sections.length >= 5,
  };
}

// --- Batch 20: storage.ts re-exports (6) ---
const reExports = [
  ['INV:src/utils/storage.ts/re-export-buildnewworkspaceitem', 'buildNewWorkspaceItem'],
  ['INV:src/utils/storage.ts/re-export-cloneworkspaceitem', 'cloneWorkspaceItem'],
  ['INV:src/utils/storage.ts/re-export-createdefaultcover', 'createDefaultCover'],
  ['INV:src/utils/storage.ts/re-export-createdefaultdistributionrows', 'createDefaultDistributionRows'],
  ['INV:src/utils/storage.ts/re-export-createdefaultformalsections', 'createDefaultFormalSections'],
  ['INV:src/utils/storage.ts/re-export-createdefaultrevisionrows', 'createDefaultRevisionRows'],
];
for (const [rid, fnName] of reExports) {
  const sameRef = storage[fnName] === workspaceDefaults[fnName];
  results.checks[rid] = {
    symbol: fnName,
    typeofStorage: typeof storage[fnName],
    sameReferenceAsWorkspaceDefaults: sameRef,
    pass: typeof storage[fnName] === 'function' && sameRef,
  };
}

// --- Batch 20: storage.ts dormant palette MRU (3) ---
// 38. dormant-palette-mru-key
{
  globalThis.localStorage = createMemoryStorage();
  storage.recordPaletteMru('cmd-01');
  const keys = Object.keys(globalThis.localStorage._dump());
  results.checks['INV:src/utils/storage.ts/dormant-palette-mru-key'] = {
    exportedKey: storage.PALETTE_MRU_KEY,
    storedKeys: keys,
    pass: storage.PALETTE_MRU_KEY === inputs.keys.mru && keys.length === 1 && keys[0] === storage.PALETTE_MRU_KEY,
  };
}

// 39. dormant-getpalettemru
{
  globalThis.localStorage = createMemoryStorage();
  globalThis.localStorage.setItem(storage.PALETTE_MRU_KEY, JSON.stringify(inputs.mruInputs.valid));
  const valid = storage.getPaletteMru();
  globalThis.localStorage.setItem(storage.PALETTE_MRU_KEY, inputs.mruInputs.invalid);
  const bad = storage.getPaletteMru();
  results.checks['INV:src/utils/storage.ts/dormant-getpalettemru'] = {
    valid,
    bad,
    pass: JSON.stringify(valid) === JSON.stringify(inputs.mruInputs.valid) && Array.isArray(bad) && bad.length === 0,
  };
}

// 40. dormant-recordpalettemru
{
  globalThis.localStorage = createMemoryStorage();
  for (const id of inputs.mruInputs.record) {
    storage.recordPaletteMru(id);
  }
  const mru = storage.getPaletteMru();
  const unique = new Set(mru).size === mru.length;
  results.checks['INV:src/utils/storage.ts/dormant-recordpalettemru'] = {
    mru,
    length: mru.length,
    mostRecent: mru[0],
    unique,
    pass: mru[0] === 'cmd-04' && unique && mru.length <= 8 && mru.length >= 5,
  };
}

const total = Object.keys(results.checks).length;
const passed = Object.values(results.checks).filter((c) => c.pass).length;
results.summary = { total, passed, failed: total - passed };
fs.writeFileSync(outJson, JSON.stringify(results, null, 2) + '\n', 'utf8');
console.log(`probe-utils-contracts: ${passed}/${total} passed -> ${outJson}`);
if (passed !== total) {
  for (const [k, v] of Object.entries(results.checks)) {
    if (!v.pass) console.error('FAIL:', k, v);
  }
  process.exit(1);
}
