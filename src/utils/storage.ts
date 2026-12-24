import {
  FigureAssetMap,
  FormalDocumentDraft,
  PresentationDraft,
  WorkspaceItem,
} from '../types/pageworks';
import { sanitizeFigureAssetMap } from './figures';
import { normalizeDocumentSections } from './nomenclature';
import { separateFolioIds } from './workspaceDefaults';

// `localStorage` persistence: workspace library, active Formal Document draft
// (`DRAFT_KEY` pruning), presentation saves, quota/write error reporting, and
// command palette MRU. Item factories live in `workspaceDefaults.ts` (re-exported
// below); file import parsing lives in `workspaceImport.ts` and is dynamically
// imported on file import to keep the main bundle lean.

export {
  buildFormalDraftForItem,
  buildNewPresentationDraft,
  buildNewWorkspaceItem,
  cloneWorkspaceItem,
  createDefaultCover,
  createDefaultDistributionRows,
  createDefaultFormalSections,
  createDefaultRevisionRows,
  createSampleFormalDocument,
  createSamplePresentation,
  formatTimestamp,
  generateUniqueCopyCode,
} from './workspaceDefaults';
export type { ImportFilesResult } from './workspaceImport';

export const LIBRARY_KEY = 'pageworks-workspace-library-v1';
export const DRAFT_KEY = 'pageworks-formal-doc-draft-v1';
export const WORKSPACE_ASSETS_KEY = 'pageworks-workspace-assets-v1';
export const PALETTE_MRU_KEY = 'pageworks-palette-mru-v1';
export const CORRUPT_LIBRARY_BACKUP_KEY = 'pageworks-workspace-library-corrupt-v1';
export const CORRUPT_DRAFT_BACKUP_KEY = 'pageworks-formal-doc-draft-corrupt-v1';
export const CORRUPT_ASSETS_BACKUP_KEY = 'pageworks-workspace-assets-corrupt-v1';

// Approximate conservative Chromium localStorage budget (~5M UTF-16 code units).
export const LOCAL_STORAGE_QUOTA_CHARS = 5 * 1024 * 1024;

export type StorageWriteErrorHandler = (message: string | null) => void;

export interface LocalStorageBudget {
  usedChars: number;
  quotaChars: number;
  remainingChars: number;
  percentUsed: number;
}

export interface SaveOptions {
  touchUpdatedAt?: boolean;
}

let storageErrorHandler: StorageWriteErrorHandler | null = null;
let lastStorageError: string | null = null;
// Keys whose latest save failed. A later save to another key must not clear the alert.
const failedKeys = new Set<string>();

export function setStorageErrorHandler(handler: StorageWriteErrorHandler | null): void {
  storageErrorHandler = handler;
}

export function getLastStorageError(): string | null {
  return lastStorageError;
}

/** True while the latest save of some work failed or is paused. */
export function hasUnsavedWork(): boolean {
  return (
    failedKeys.size > 0 ||
    (typeof localStorage !== 'undefined' && pendingLibraries.has(localStorage)) ||
    Array.from(unpreservedValues.keys()).some(isSavingPaused)
  );
}

export function clearLastStorageError(): void {
  failedKeys.clear();
  lastStorageError = null;
  storageErrorHandler?.(null);
}

export function reportStorageAlert(message: string): void {
  lastStorageError = message;
  storageErrorHandler?.(message);
}

export function getLocalStorageBudget(): LocalStorageBudget {
  let usedChars = 0;
  if (typeof localStorage !== 'undefined') {
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (!key) continue;
        const val = localStorage.getItem(key) || '';
        usedChars += key.length + val.length;
      }
    } catch {
      // ignore read errors when estimating quota
    }
  }
  const remainingChars = Math.max(0, LOCAL_STORAGE_QUOTA_CHARS - usedChars);
  const percentUsed = Math.min(100, Math.round((usedChars / LOCAL_STORAGE_QUOTA_CHARS) * 100));
  return {
    usedChars,
    quotaChars: LOCAL_STORAGE_QUOTA_CHARS,
    remainingChars,
    percentUsed,
  };
}

export function checkLocalStorageBudgetForChars(additionalChars: number): {
  ok: boolean;
  budget: LocalStorageBudget;
  error?: string;
} {
  const budget = getLocalStorageBudget();
  if (additionalChars <= budget.remainingChars) {
    return { ok: true, budget };
  }
  const remainMb = (budget.remainingChars / (1024 * 1024)).toFixed(2);
  const needMb = (additionalChars / (1024 * 1024)).toFixed(2);
  return {
    ok: false,
    budget,
    error: `Not enough offline browser storage to embed this figure (~${needMb} MB required across draft and workspace, ~${remainMb} MB remaining). Compress the image, export workspace as JSON, or delete older folios.`,
  };
}

function formatStorageWriteError(err: unknown): string {
  const errName =
    typeof err === 'object' && err !== null && 'name' in err
      ? String((err as { name?: unknown }).name)
      : '';
  const errCode =
    typeof err === 'object' && err !== null && 'code' in err
      ? Number((err as { code?: unknown }).code)
      : -1;
  if (
    errName === 'QuotaExceededError' ||
    errName === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    errCode === 22 ||
    errCode === 1014
  ) {
    return 'Browser storage is full — latest changes could not be saved locally. Export workspace as JSON before closing this tab. Free space and return to the workspace to retry.';
  }
  return 'Could not save to browser storage (check private browsing or storage permissions). Export workspace as JSON to avoid losing changes.';
}

function reportStorageWriteError(key: string, err: unknown): void {
  failedKeys.add(key);
  reportStorageAlert(formatStorageWriteError(err));
}

function markStorageWriteSuccess(key: string): void {
  failedKeys.delete(key);
  if (hasUnsavedWork()) return;
  if (lastStorageError !== null) {
    lastStorageError = null;
    storageErrorHandler?.(null);
  }
}

// Unreadable values that could not be backed up, by storage key. While the value is
// still in place, saves to that key are refused so the only copy is not overwritten.
const unpreservedValues = new Map<string, string>();
// Work that a store refused, kept in memory so it stays open and is saved later.
// Keep the original storage values across retries, including edits made after a conflict.
const pendingLibraries = new WeakMap<Storage, {
  items: WorkspaceItem[];
  library: string | null;
  draft: string | null;
  recoveredSnapshot?: string;
}>();
let pausedLibrary: WorkspaceItem[] | null = null;
// Also set when figures did not fit; retried after the next library save.
let unsavedAssets: FigureAssetMap | null = null;

function isSavingPaused(key: string): boolean {
  const raw = unpreservedValues.get(key);
  return raw !== undefined && localStorage.getItem(key) === raw;
}

function reportSavingPaused(label: string): void {
  reportStorageAlert(
    `${label} could not be parsed and could not be backed up. Saving is paused so it is not overwritten. Export open work as JSON before closing this tab, or delete the damaged data on the workspace page to resume saving.`
  );
}

/** Keeps an unreadable value under a backup key and returns that key, or null if it could not. */
function preserveCorruptValue(key: string, backupKey: string, raw: string): string | null {
  let slot = backupKey;
  try {
    // Never replace an earlier, different backup.
    for (let n = 2; ![null, raw].includes(localStorage.getItem(slot)); n++) {
      slot = `${backupKey}-${n}`;
    }
    try {
      localStorage.setItem(slot, raw);
    } catch {
      // No room for a second copy: move the value instead.
      localStorage.removeItem(key);
      localStorage.setItem(slot, raw);
    }
    unpreservedValues.delete(key);
    return slot;
  } catch {
    try {
      if (localStorage.getItem(key) !== raw) localStorage.setItem(key, raw);
    } catch {
      // storage is unavailable; the alert below tells the user to export
    }
    unpreservedValues.set(key, raw);
    return null;
  }
}

export interface PreservedData {
  key: string;
  label: string;
  chars: number;
}

const PRESERVED_SOURCES: [key: string, backupKey: string, label: string][] = [
  [LIBRARY_KEY, CORRUPT_LIBRARY_BACKUP_KEY, 'Folios'],
  [DRAFT_KEY, CORRUPT_DRAFT_BACKUP_KEY, 'Open folio'],
  [WORKSPACE_ASSETS_KEY, CORRUPT_ASSETS_BACKUP_KEY, 'Figures'],
];

/** Unreadable work that was kept: every backup, and any original that blocks saving. */
export function listPreservedData(): PreservedData[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const keys = Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i) || '').sort();
    return PRESERVED_SOURCES.flatMap(([key, backupKey, label]) =>
      keys
        .filter((k) =>
          k === key
            ? isSavingPaused(key)
            : k === backupKey || (k.startsWith(`${backupKey}-`) && /^\d+$/.test(k.slice(backupKey.length + 1)))
        )
        .map((k) => ({ key: k, label, chars: readPreservedData(k).length }))
    );
  } catch {
    return [];
  }
}

export function readPreservedData(key: string): string {
  return localStorage.getItem(key) || '';
}

/** Permanently removes one listed item. If it blocked saving, the waiting work is saved. */
export function deletePreservedData(key: string): void {
  if (!listPreservedData().some((item) => item.key === key)) return;
  localStorage.removeItem(key);
  if (key === LIBRARY_KEY && pausedLibrary) saveWorkspaceLibrary(pausedLibrary);
  if (key === WORKSPACE_ASSETS_KEY && unsavedAssets) saveWorkspaceAssets(unsavedAssets);
}

const LIBRARY_LABEL = 'Saved workspace data';
const DRAFT_LABEL = 'Saved active folio data';
const ASSETS_LABEL = 'Saved workspace figures data';

export function loadWorkspaceLibrary(): WorkspaceItem[] {
  const nowIso = new Date().toISOString();
  const items: WorkspaceItem[] = [];
  if (typeof localStorage === 'undefined') return items;

  const pending = pendingLibraries.get(localStorage);
  if (pending) {
    saveWorkspaceLibrary(pending.items);
    return [...pending.items];
  }

  const rawLib = (() => {
    try {
      return localStorage.getItem(LIBRARY_KEY);
    } catch {
      return null;
    }
  })();

  if (rawLib) {
    try {
      const parsed = JSON.parse(rawLib);
      if (!Array.isArray(parsed)) {
        throw new Error('Library JSON is not an array');
      }
      parsed.forEach((it) => {
        if (!it || typeof it !== 'object') return;
        const normalizedDraft =
          it.draft && Array.isArray(it.draft.sections)
            ? { ...it.draft, sections: normalizeDocumentSections(it.draft.sections) }
            : it.draft;
        items.push({
          ...it,
          ...(normalizedDraft ? { draft: normalizedDraft } : {}),
          createdAt: it.createdAt || it.draft?.createdAt || nowIso,
          updatedAt: it.updatedAt || it.draft?.updatedAt || it.createdAt || nowIso,
        });
      });
    } catch {
      const slot = preserveCorruptValue(LIBRARY_KEY, CORRUPT_LIBRARY_BACKUP_KEY, rawLib);
      if (slot) {
        reportStorageAlert(
          `${LIBRARY_LABEL} could not be parsed and was preserved under "${slot}". Download it from the workspace page.`
        );
      } else {
        reportSavingPaused(LIBRARY_LABEL);
      }
      if (pausedLibrary) items.push(...pausedLibrary);
    }
  }

  const hasDuplicateIds = new Set(items.map((item) => item.id)).size !== items.length;
  let recoveredSnapshot: string | undefined;
  const rawDraft = (() => {
    try {
      return localStorage.getItem(DRAFT_KEY);
    } catch {
      return null;
    }
  })();

  if (rawDraft) {
    try {
      const parsedDraft = JSON.parse(rawDraft) as FormalDocumentDraft;
      if (!parsedDraft || typeof parsedDraft !== 'object') {
        throw new Error('Draft JSON is not an object');
      }
      const draft: FormalDocumentDraft = Array.isArray(parsedDraft.sections)
        ? { ...parsedDraft, sections: normalizeDocumentSections(parsedDraft.sections) }
        : parsedDraft;
      const docId = draft?.docId || `doc-${Date.now()}`;
      const code = (draft?.cover?.['cov-id'] || '').trim();
      const title = (draft?.cover?.['cov-title'] || '').trim();
      const status = (draft?.cover?.['cov-status'] || 'Draft').trim();
      const createdAt = draft?.createdAt || nowIso;
      const updatedAt = draft?.updatedAt || nowIso;
      const matchingRows = items.filter((item) => item.id === docId);
      const isSnapshot = (item: WorkspaceItem) =>
        item.draft && JSON.stringify({ ...item.draft, docId }) === JSON.stringify(draft);
      if (matchingRows.length > 1) {
        // A shared ID cannot identify which row owns an unmatched snapshot.
        // Preserve the snapshot independently before pruning its redundant key.
        if (!matchingRows.some(isSnapshot)) {
          items.push({ id: docId, code, title, mode: 'Formal Document', status, createdAt, updatedAt, draft });
        }
        recoveredSnapshot = rawDraft;
      } else if (items.some((item) => item.id?.startsWith(`${docId}-restored-`) && isSnapshot(item))) {
        // A previous repair may have written the library before removing its snapshot.
        recoveredSnapshot = rawDraft;
      } else if (matchingRows.length) {
        const existingIdx = items.indexOf(matchingRows[0]);
        const existing = items[existingIdx];
        if (!existing.draft || Date.parse(draft.updatedAt) > Date.parse(existing.updatedAt)) {
          items[existingIdx] = {
            ...existing,
            code,
            title,
            mode: 'Formal Document',
            status,
            createdAt: existing.createdAt || createdAt,
            updatedAt,
            draft,
          };
        }
      } else {
        items.unshift({
          id: docId,
          code,
          title,
          mode: 'Formal Document',
          status,
          createdAt,
          updatedAt,
          draft,
        });
      }
    } catch {
      const slot = preserveCorruptValue(DRAFT_KEY, CORRUPT_DRAFT_BACKUP_KEY, rawDraft);
      if (slot) {
        reportStorageAlert(
          `${DRAFT_LABEL} could not be parsed and was preserved under "${slot}". Download it from the workspace page.`
        );
      } else {
        reportSavingPaused(DRAFT_LABEL);
      }
    }
  }

  if (!hasDuplicateIds && !recoveredSnapshot) return items;
  const separated = hasDuplicateIds ? separateFolioIds(items) : items;
  persistWorkspaceLibrary(separated, {
    library: rawLib, draft: rawDraft, recoveredSnapshot,
  });
  return separated;
}

export function saveWorkspaceLibrary(items: WorkspaceItem[]): void {
  persistWorkspaceLibrary(items);
}

function persistWorkspaceLibrary(
  items: WorkspaceItem[],
  repair?: { library: string | null; draft: string | null; recoveredSnapshot?: string }
): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (isSavingPaused(LIBRARY_KEY)) {
      pausedLibrary = items;
      reportSavingPaused(LIBRARY_LABEL);
      return;
    }
    const pending = pendingLibraries.get(localStorage);
    const library = localStorage.getItem(LIBRARY_KEY);
    const draft = localStorage.getItem(DRAFT_KEY);
    if (pending && (pending.library !== library || pending.draft !== draft)) {
      pending.items = items;
      reportStorageAlert(
        'Another tab changed this workspace. Saving is paused. Export your edits as JSON before reloading or closing this tab.'
      );
      return;
    }
    // A different tab can save while the repair is being prepared.
    if (repair && (repair.library !== library || repair.draft !== draft)) return;
    const snapshotToPrune = repair?.recoveredSnapshot ?? pending?.recoveredSnapshot;
    try {
      localStorage.setItem(LIBRARY_KEY, JSON.stringify(items));
    } catch (err) {
      pendingLibraries.set(localStorage, { items, library, draft, recoveredSnapshot: snapshotToPrune });
      throw err;
    }
    pendingLibraries.delete(localStorage);
    // The library now contains the full document even if its redundant snapshot did not fit.
    failedKeys.delete(DRAFT_KEY);
    pausedLibrary = null;
    const rawDraft = draft;
    if (rawDraft && rawDraft === snapshotToPrune) {
      localStorage.removeItem(DRAFT_KEY);
    } else if (rawDraft) {
      try {
        const parsedDraft = JSON.parse(rawDraft) as Partial<FormalDocumentDraft>;
        if (!parsedDraft?.docId || !items.some((it) => it.id === parsedDraft.docId)) {
          localStorage.removeItem(DRAFT_KEY);
        }
      } catch {
        if (preserveCorruptValue(DRAFT_KEY, CORRUPT_DRAFT_BACKUP_KEY, rawDraft)) {
          localStorage.removeItem(DRAFT_KEY);
        } else {
          reportSavingPaused(DRAFT_LABEL);
        }
      }
    }
    markStorageWriteSuccess(LIBRARY_KEY);
    if (unsavedAssets) saveWorkspaceAssets(unsavedAssets);
  } catch (err) {
    reportStorageWriteError(LIBRARY_KEY, err);
  }
}

// An edit will save the updated array immediately. Avoid retrying the old one first.
function libraryForEdit(): WorkspaceItem[] {
  const pending = typeof localStorage !== 'undefined' && pendingLibraries.get(localStorage);
  return pending ? [...pending.items] : loadWorkspaceLibrary();
}

export type EditorDraft = FormalDocumentDraft | PresentationDraft;

// Compare the actual folio, not the entire library or just its timestamp. Storage
// events can arrive after the edit. Check before writing even the draft snapshot.
export function matchesEditorBase(lib: WorkspaceItem[], base: EditorDraft): boolean {
  const row = lib.find((item) => item.id === base.docId);
  const current = 'cover' in base ? row?.draft : row?.presentation;
  return !!current && JSON.stringify(current) === JSON.stringify(base);
}

export function saveEditorChange(base: EditorDraft, edit: EditorDraft): WorkspaceItem[] | null {
  const lib = libraryForEdit();
  if (
    base.docId !== edit.docId ||
    ('cover' in base) !== ('cover' in edit) ||
    !matchesEditorBase(lib, base)
  ) return null;
  const options = { touchUpdatedAt: false };
  return 'cover' in edit
    ? writeFormalDocumentDraft(edit, options, lib)
    : writePresentationDraft(edit, options, lib);
}

export function saveActiveFormalDraft(
  draft: FormalDocumentDraft,
  options: SaveOptions = {}
): WorkspaceItem[] {
  return writeFormalDocumentDraft(draft, options, libraryForEdit());
}

function writeFormalDocumentDraft(
  draft: FormalDocumentDraft,
  options: SaveOptions,
  lib: WorkspaceItem[]
): WorkspaceItem[] {
  const { touchUpdatedAt = true } = options;
  const nextUpdatedAt = touchUpdatedAt
    ? new Date().toISOString()
    : draft.updatedAt || draft.createdAt || new Date().toISOString();
  const payload: FormalDocumentDraft = {
    ...draft,
    updatedAt: nextUpdatedAt,
  };
  try {
    if (typeof localStorage !== 'undefined' && !pendingLibraries.has(localStorage)) {
      if (isSavingPaused(DRAFT_KEY)) {
        reportSavingPaused(DRAFT_LABEL);
      } else {
        localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
        failedKeys.delete(DRAFT_KEY);
      }
    }
  } catch (err) {
    reportStorageWriteError(DRAFT_KEY, err);
  }

  const code = (payload.cover['cov-id'] || '').trim();
  const title = (payload.cover['cov-title'] || '').trim();
  const status = (payload.cover['cov-status'] || 'Draft').trim();

  const idx = lib.findIndex((it) => Boolean(it.id && it.id === payload.docId));

  if (idx >= 0) {
    lib[idx] = {
      ...lib[idx],
      id: lib[idx].id || payload.docId,
      code,
      title,
      mode: 'Formal Document',
      status,
      createdAt: lib[idx].createdAt || payload.createdAt,
      updatedAt: payload.updatedAt,
      draft: payload,
    };
  } else {
    lib.unshift({
      id: payload.docId,
      code,
      title,
      mode: 'Formal Document',
      status,
      createdAt: payload.createdAt,
      updatedAt: payload.updatedAt,
      draft: payload,
    });
  }

  saveWorkspaceLibrary(lib);
  return lib;
}

export function savePresentationItem(
  deck: PresentationDraft,
  options: SaveOptions = {}
): WorkspaceItem[] {
  return writePresentationDraft(deck, options, libraryForEdit());
}

function writePresentationDraft(
  deck: PresentationDraft,
  options: SaveOptions,
  lib: WorkspaceItem[]
): WorkspaceItem[] {
  const { touchUpdatedAt = true } = options;
  const nextUpdatedAt = touchUpdatedAt
    ? new Date().toISOString()
    : deck.updatedAt || deck.createdAt || new Date().toISOString();
  const updated: PresentationDraft = {
    ...deck,
    updatedAt: nextUpdatedAt,
  };
  const idx = lib.findIndex((it) => it.id === updated.docId);
  if (idx >= 0) {
    lib[idx] = {
      ...lib[idx],
      id: updated.docId,
      code: updated.code,
      title: updated.title,
      mode: '16:9 Presentation',
      status: updated.status,
      updatedAt: updated.updatedAt,
      presentation: updated,
    };
  } else {
    lib.unshift({
      id: updated.docId,
      code: updated.code,
      title: updated.title,
      mode: '16:9 Presentation',
      status: updated.status,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
      presentation: updated,
    });
  }
  saveWorkspaceLibrary(lib);
  return lib;
}

export function loadWorkspaceAssets(): FigureAssetMap {
  if (typeof localStorage === 'undefined') return {};
  const raw = (() => {
    try {
      return localStorage.getItem(WORKSPACE_ASSETS_KEY);
    } catch {
      return null;
    }
  })();
  if (!raw) return unsavedAssets || {};
  try {
    const parsed = JSON.parse(raw);
    return unsavedAssets || sanitizeFigureAssetMap(parsed) || {};
  } catch {
    const slot = preserveCorruptValue(WORKSPACE_ASSETS_KEY, CORRUPT_ASSETS_BACKUP_KEY, raw);
    if (slot) {
      reportStorageAlert(
        `${ASSETS_LABEL} could not be parsed and was preserved under "${slot}". Download it from the workspace page.`
      );
    } else {
      reportSavingPaused(ASSETS_LABEL);
    }
    return unsavedAssets || {};
  }
}

export function saveWorkspaceAssets(assets: FigureAssetMap): void {
  try {
    if (typeof localStorage === 'undefined') return;
    if (isSavingPaused(WORKSPACE_ASSETS_KEY)) {
      unsavedAssets = assets;
      reportSavingPaused(ASSETS_LABEL);
      return;
    }
    const clean = sanitizeFigureAssetMap(assets) || {};
    if (Object.keys(clean).length === 0) {
      localStorage.removeItem(WORKSPACE_ASSETS_KEY);
    } else {
      localStorage.setItem(WORKSPACE_ASSETS_KEY, JSON.stringify(clean));
    }
    unsavedAssets = null;
    markStorageWriteSuccess(WORKSPACE_ASSETS_KEY);
  } catch (err) {
    unsavedAssets = assets;
    reportStorageWriteError(WORKSPACE_ASSETS_KEY, err);
  }
}

export function getPaletteMru(): string[] {
  try {
    const raw = localStorage.getItem(PALETTE_MRU_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordPaletteMru(id: string): void {
  try {
    const next = [id, ...getPaletteMru().filter((x) => x !== id)].slice(0, 8);
    localStorage.setItem(PALETTE_MRU_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}
