import {
  FigureAssetMap,
  FormalDocumentDraft,
  PresentationDraft,
  WorkspaceItem,
} from '../types/pageworks';
import { sanitizeFigureAssetMap } from './figures';
import { normalizeDocumentSections } from './nomenclature';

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

export function setStorageErrorHandler(handler: StorageWriteErrorHandler | null): void {
  storageErrorHandler = handler;
}

export function getLastStorageError(): string | null {
  return lastStorageError;
}

export function clearLastStorageError(): void {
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
    return 'Browser storage is full — latest changes could not be saved locally. Export workspace as JSON or delete older folios.';
  }
  return 'Could not save to browser storage (check private browsing or storage permissions). Export workspace as JSON to avoid losing changes.';
}

function reportStorageWriteError(err: unknown): void {
  reportStorageAlert(formatStorageWriteError(err));
}

function markStorageWriteSuccess(): void {
  if (lastStorageError !== null) {
    lastStorageError = null;
    storageErrorHandler?.(null);
  }
}

function backupCorruptValue(backupKey: string, raw: string): void {
  try {
    localStorage.setItem(backupKey, raw);
  } catch {
    // best-effort backup only
  }
}

export function loadWorkspaceLibrary(): WorkspaceItem[] {
  const nowIso = new Date().toISOString();
  const items: WorkspaceItem[] = [];
  if (typeof localStorage === 'undefined') return items;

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
      backupCorruptValue(CORRUPT_LIBRARY_BACKUP_KEY, rawLib);
      reportStorageAlert(
        `Saved workspace data could not be parsed and was preserved under "${CORRUPT_LIBRARY_BACKUP_KEY}". Export or inspect localStorage before overwriting.`
      );
    }
  }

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
      const existingIdx = items.findIndex((it) => Boolean(it.id && it.id === docId));
      if (existingIdx >= 0) {
        items[existingIdx] = {
          ...items[existingIdx],
          id: items[existingIdx].id || docId,
          code,
          title,
          mode: 'Formal Document',
          status,
          createdAt: items[existingIdx].createdAt || createdAt,
          updatedAt,
          draft,
        };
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
      backupCorruptValue(CORRUPT_DRAFT_BACKUP_KEY, rawDraft);
      reportStorageAlert(
        `Saved active folio data could not be parsed and was preserved under "${CORRUPT_DRAFT_BACKUP_KEY}".`
      );
    }
  }

  return items;
}

export function saveWorkspaceLibrary(items: WorkspaceItem[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(items));
    const rawDraft = localStorage.getItem(DRAFT_KEY);
    if (rawDraft) {
      try {
        const parsedDraft = JSON.parse(rawDraft) as Partial<FormalDocumentDraft>;
        if (!parsedDraft?.docId || !items.some((it) => it.id === parsedDraft.docId)) {
          localStorage.removeItem(DRAFT_KEY);
        }
      } catch {
        backupCorruptValue(CORRUPT_DRAFT_BACKUP_KEY, rawDraft);
        localStorage.removeItem(DRAFT_KEY);
      }
    }
    markStorageWriteSuccess();
  } catch (err) {
    reportStorageWriteError(err);
  }
}

export function saveActiveFormalDraft(
  draft: FormalDocumentDraft,
  options: SaveOptions = {}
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
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    }
  } catch (err) {
    reportStorageWriteError(err);
  }

  const lib = loadWorkspaceLibrary();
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
  const { touchUpdatedAt = true } = options;
  const nextUpdatedAt = touchUpdatedAt
    ? new Date().toISOString()
    : deck.updatedAt || deck.createdAt || new Date().toISOString();
  const updated: PresentationDraft = {
    ...deck,
    updatedAt: nextUpdatedAt,
  };
  const lib = loadWorkspaceLibrary();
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
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return sanitizeFigureAssetMap(parsed) || {};
  } catch {
    backupCorruptValue(CORRUPT_ASSETS_BACKUP_KEY, raw);
    reportStorageAlert(
      `Saved workspace figures data could not be parsed and was preserved under "${CORRUPT_ASSETS_BACKUP_KEY}".`
    );
    return {};
  }
}

export function saveWorkspaceAssets(assets: FigureAssetMap): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const clean = sanitizeFigureAssetMap(assets) || {};
    if (Object.keys(clean).length === 0) {
      localStorage.removeItem(WORKSPACE_ASSETS_KEY);
    } else {
      localStorage.setItem(WORKSPACE_ASSETS_KEY, JSON.stringify(clean));
    }
    markStorageWriteSuccess();
  } catch (err) {
    reportStorageWriteError(err);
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
