import { FormalDocumentDraft, PresentationDraft, WorkspaceItem } from '../types/pageworks';

// `localStorage` persistence: workspace library, active Formal Document draft
// (`DRAFT_KEY` pruning), presentation saves, quota/write error reporting, and
// command palette MRU. Item factories live in `workspaceDefaults.ts` and file
// import parsing in `workspaceImport.ts`; both are re-exported below so
// existing `../utils/storage` imports keep working.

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
export { parseImportedFiles, parseImportedFilesDetailed } from './workspaceImport';

export const LIBRARY_KEY = 'pageworks-workspace-library-v1';
export const DRAFT_KEY = 'pageworks-formal-doc-draft-v1';
export const PALETTE_MRU_KEY = 'pageworks-palette-mru-v1';

export type StorageWriteErrorHandler = (message: string | null) => void;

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
    return 'Browser storage is full — latest changes could not be saved locally. Export a JSON backup or delete older items.';
  }
  return 'Could not save to browser storage (check private browsing or storage permissions). Export a JSON backup to avoid losing changes.';
}

function reportStorageWriteError(err: unknown): void {
  const message = formatStorageWriteError(err);
  lastStorageError = message;
  storageErrorHandler?.(message);
}

function markStorageWriteSuccess(): void {
  if (lastStorageError !== null) {
    lastStorageError = null;
    storageErrorHandler?.(null);
  }
}

export function loadWorkspaceLibrary(): WorkspaceItem[] {
  const nowIso = new Date().toISOString();
  const items: WorkspaceItem[] = [];
  if (typeof localStorage === 'undefined') return items;
  try {
    const rawLib = localStorage.getItem(LIBRARY_KEY);
    if (rawLib) {
      const parsed = JSON.parse(rawLib);
      if (Array.isArray(parsed)) {
        parsed.forEach((it) => {
          items.push({
            ...it,
            createdAt: it.createdAt || it.draft?.createdAt || nowIso,
            updatedAt: it.updatedAt || it.draft?.updatedAt || it.createdAt || nowIso,
          });
        });
      }
    }
  } catch {
    // ignore
  }

  try {
    const rawDraft = localStorage.getItem(DRAFT_KEY);
    if (rawDraft) {
      const draft = JSON.parse(rawDraft) as FormalDocumentDraft;
      const docId = draft?.docId || `doc-${Date.now()}`;
      const code = (draft?.cover?.['cov-id'] || 'PRC-014').trim();
      const title = (draft?.cover?.['cov-title'] || 'Supplier Onboarding Procedure').trim();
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
    }
  } catch {
    // ignore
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
        localStorage.removeItem(DRAFT_KEY);
      }
    }
    markStorageWriteSuccess();
  } catch (err) {
    reportStorageWriteError(err);
  }
}

export function saveActiveFormalDraft(draft: FormalDocumentDraft): WorkspaceItem[] {
  const payload: FormalDocumentDraft = {
    ...draft,
    updatedAt: new Date().toISOString(),
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    }
  } catch (err) {
    reportStorageWriteError(err);
  }

  const lib = loadWorkspaceLibrary();
  const code = (payload.cover['cov-id'] || 'PRC-014').trim();
  const title = (payload.cover['cov-title'] || 'Untitled Document').trim();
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

export function savePresentationItem(deck: PresentationDraft): WorkspaceItem[] {
  const updated: PresentationDraft = {
    ...deck,
    updatedAt: new Date().toISOString(),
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
