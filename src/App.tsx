import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { ConfirmDialog } from './components/ConfirmDialog';
const DocumentEditor = lazy(() =>
  loadOrRecover(() => import('./components/DocumentEditor')).then((m) => ({ default: m.DocumentEditor }))
);
const PresentationEditor = lazy(() =>
  loadOrRecover(() => import('./components/PresentationEditor')).then((m) => ({ default: m.PresentationEditor }))
);
import { PreservedDataNotice } from './components/PreservedDataNotice';
import { WorkspaceHome } from './components/WorkspaceHome';
import {
  AuthoringMode,
  ConfirmDialogConfig,
  FigureAssetMap,
  FormalDocumentDraft,
  PresentationDraft,
  ThemeMode,
  WorkspaceItem,
} from './types/pageworks';
import {
  buildFormalDraftForItem,
  buildNewPresentationDraft,
  clearLastStorageError,
  cloneWorkspaceItem,
  deletePreservedData,
  DRAFT_KEY,
  EditorDraft,
  saveEditorChange,
  matchesEditorBase,
  getLastStorageError,
  hasUnsavedWork,
  LIBRARY_KEY,
  listPreservedData,
  loadWorkspaceAssets,
  loadWorkspaceLibrary,
  PreservedData,
  reportStorageAlert,
  saveActiveFormalDraft,
  savePresentationItem,
  saveWorkspaceAssets,
  saveWorkspaceLibrary,
  setStorageErrorHandler,
  WORKSPACE_ASSETS_KEY,
} from './utils/storage';
import {
  buildDraftExportPayload,
  downloadJsonFile,
  sanitizeFilenamePart,
} from './utils/exportFiles';
import {
  bundleReferencedAssetsForDraft,
  mergeAssetsIntoWorkspace,
  migrateLegacyLibraryAssets,
} from './utils/workspaceAssets';
import {
  formatDeleteFolioConfirm,
  getUntitledFolioTitle,
} from './utils/nomenclature';
import { loadOrRecover } from './utils/releaseRecovery';
import { applyThemeMode, getSavedTheme, nextThemeMode } from './utils/theme';
import { encodeWorkspaceHash, parseWorkspaceHash } from './utils/urlRoute';
import { buildNewWorkspaceItem } from './utils/workspaceDefaults';

type ActiveView = 'home' | 'document' | 'presentation';

function syncUrlHash(hash: string): void {
  if (typeof window === 'undefined') return;
  if (window.location.hash === hash) return;
  if (hash) {
    window.history.pushState(null, '', hash);
  } else {
    window.history.pushState(null, '', `${window.location.pathname}${window.location.search}`);
  }
}

function loadAndMigrateWorkspace(): {
  items: WorkspaceItem[];
  workspaceAssets: FigureAssetMap;
} {
  const loadedItems = loadWorkspaceLibrary();
  const loadedAssets = loadWorkspaceAssets();
  const migrated = migrateLegacyLibraryAssets(loadedItems, loadedAssets);
  if (migrated.migratedDocs > 0) {
    saveWorkspaceAssets(migrated.workspaceAssets);
    saveWorkspaceLibrary(migrated.items);
  }
  return {
    items: migrated.items,
    workspaceAssets: migrated.workspaceAssets,
  };
}

export default function App() {
  const [initialWorkspace] = useState(() => loadAndMigrateWorkspace());
  const [items, setItems] = useState<WorkspaceItem[]>(initialWorkspace.items);
  const [workspaceAssets, setWorkspaceAssets] = useState<FigureAssetMap>(
    initialWorkspace.workspaceAssets
  );
  const [view, setView] = useState<ActiveView>('home');
  const [activeFormalDraft, setActiveFormalDraft] = useState<FormalDocumentDraft | null>(
    null
  );
  const [activePresentation, setActivePresentation] = useState<PresentationDraft | null>(
    null
  );
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getSavedTheme());
  const [confirmConfig, setConfirmConfig] = useState<ConfirmDialogConfig | null>(null);
  const [storageError, setStorageError] = useState<string | null>(() => getLastStorageError());
  const [preservedData, setPreservedData] = useState<PreservedData[]>(() => listPreservedData());

  const viewRef = useRef<ActiveView>(view);
  viewRef.current = view;
  const workspaceAssetsRef = useRef<FigureAssetMap>(workspaceAssets);
  workspaceAssetsRef.current = workspaceAssets;

  // A storage event refreshes the workspace, never the open editor's base.
  const session = useRef<{ id: number; base: EditorDraft; blocked: boolean } | null>(null);
  const [copies, setCopies] = useState<Map<number, EditorDraft>>(() => new Map());
  const [stale, setStale] = useState(false);
  const startSession = useCallback((base: EditorDraft) => {
    setStale(false);
    session.current = { id: (session.current?.id ?? 0) + 1, base, blocked: false };
  }, []);

  const handleSave = useCallback((edit: EditorDraft) => {
    const open = session.current;
    if (!open || edit.docId !== open.base.docId) return;
    const saved = open.blocked ? null : saveEditorChange(open.base, edit);
    if (saved) {
      const row = saved.find((item) => item.id === edit.docId)!;
      open.base = 'cover' in edit ? row.draft! : row.presentation!;
      setItems(saved);
      return;
    }
    open.blocked = true;
    setStale(false);
    const copy = 'cover' in edit
      ? buildDraftExportPayload(edit, edit.backpageSettings, workspaceAssetsRef.current)
      : edit;
    setCopies((prev) => new Map(prev).set(open.id, copy));
  }, []);

  useEffect(() => {
    if (!copies.size) return;
    const warn = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [copies.size]);

  const handleUpdateWorkspaceAssets = useCallback((nextAssets: FigureAssetMap) => {
    workspaceAssetsRef.current = nextAssets;
    setWorkspaceAssets(nextAssets);
    saveWorkspaceAssets(nextAssets);
  }, []);

  const handleUpdateItems = useCallback((nextItems: WorkspaceItem[]) => {
    setItems(nextItems);
    saveWorkspaceLibrary(nextItems);
  }, []);

  // Renaming or replacing a figure can rewrite references across several
  // folios. Reject an obsolete confirmation before changing either store.
  const commitFigureChange = (next: WorkspaceItem[], assets: FigureAssetMap) => {
    const open = session.current;
    const current = loadWorkspaceLibrary();
    if (
      !open || open.blocked || !matchesEditorBase(current, open.base) ||
      JSON.stringify(current) !== JSON.stringify(items) ||
      JSON.stringify(loadWorkspaceAssets()) !== JSON.stringify(workspaceAssets)
    ) {
      return false;
    }
    handleUpdateWorkspaceAssets(assets);
    if (next !== items) {
      handleUpdateItems(next);
      const updated = next.find((row) => row.id === open.base.docId)?.draft;
      if (updated) open.base = updated;
    }
    return true;
  };

  const openItemInternal = useCallback(
    (requested: WorkspaceItem, updateHash: boolean) => {
      // A rendered row may be older than the storage event queued for this tab.
      const latest = loadWorkspaceLibrary();
      const item = latest.find((row) => row.id === requested.id);
      if (!item) {
        setItems(latest);
        reportStorageAlert('This folio is no longer in the workspace.');
        return;
      }
      if (item.mode === '16:9 Presentation') {
        const deck: PresentationDraft =
          item.presentation ||
          buildNewPresentationDraft(
            item.id,
            item.code,
            item.title,
            item.createdAt || new Date().toISOString()
          );
        const nextLib = savePresentationItem(deck, { touchUpdatedAt: false });
        setItems(nextLib);
        const opened = nextLib.find((row) => row.id === item.id)!.presentation!;
        startSession(opened);
        setActivePresentation(opened);
        setActiveFormalDraft(null);
        setView('presentation');
        if (updateHash) {
          syncUrlHash(encodeWorkspaceHash({ view: 'presentation', id: item.id }));
        }
        return;
      }

      let draft = buildFormalDraftForItem(item);
      if (draft.assets && Object.keys(draft.assets).length > 0) {
        const merged = mergeAssetsIntoWorkspace(
          workspaceAssetsRef.current,
          draft.assets,
          draft.sections
        );
        handleUpdateWorkspaceAssets(merged.workspaceAssets);
        const { assets: _stripped, ...restDraft } = draft;
        draft = {
          ...restDraft,
          sections: merged.sections || restDraft.sections,
        };
      } else if (draft.assets) {
        const { assets: _empty, ...restDraft } = draft;
        draft = restDraft;
      }
      const nextLib = saveActiveFormalDraft(draft, { touchUpdatedAt: false });
      setItems(nextLib);
      // Opening a legacy backup can supply a missing timestamp. Compare
      // subsequent edits with the normalized payload written by storage.
      const opened = nextLib.find((row) => row.id === item.id)!.draft!;
      startSession(opened);
      setActiveFormalDraft(opened);
      setActivePresentation(null);
      setView('document');
      if (updateHash) {
        syncUrlHash(encodeWorkspaceHash({ view: 'document', id: item.id }));
      }
    },
    [handleUpdateWorkspaceAssets, startSession]
  );

  // Restore open item from URL hash on initial load and on browser Back/Forward (M12)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const applyRouteFromHash = () => {
      const route = parseWorkspaceHash(window.location.hash);
      if (route.view === 'home') {
        setView('home');
        setItems(loadWorkspaceLibrary());
        const reloadedAssets = loadWorkspaceAssets();
        workspaceAssetsRef.current = reloadedAssets;
        setWorkspaceAssets(reloadedAssets);
        return;
      }
      const latestItems = loadWorkspaceLibrary();
      const target = latestItems.find((it) => it.id === route.id);
      if (target) {
        openItemInternal(target, false);
      } else {
        setView('home');
        setItems(latestItems);
      }
    };

    applyRouteFromHash();
    window.addEventListener('hashchange', applyRouteFromHash);
    window.addEventListener('popstate', applyRouteFromHash);
    return () => {
      window.removeEventListener('hashchange', applyRouteFromHash);
      window.removeEventListener('popstate', applyRouteFromHash);
    };
  }, [openItemInternal]);

  // Multi-tab localStorage sync & conflict warning (M6)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleStorage = (e: StorageEvent) => {
      if (
        e.key !== LIBRARY_KEY &&
        e.key !== DRAFT_KEY &&
        e.key !== WORKSPACE_ASSETS_KEY
      ) {
        return;
      }
      const reloaded = loadWorkspaceLibrary();
      const reloadedAssets = loadWorkspaceAssets();
      setItems(reloaded);
      workspaceAssetsRef.current = reloadedAssets;
      setWorkspaceAssets(reloadedAssets);
      const open = session.current;
      if (
        viewRef.current !== 'home' && open && !open.blocked &&
        !hasUnsavedWork() && !matchesEditorBase(reloaded, open.base)
      ) {
        setStale(true);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  useEffect(() => {
    setStorageErrorHandler(setStorageError);
    return () => setStorageErrorHandler(null);
  }, []);

  useEffect(() => {
    applyThemeMode(themeMode);
  }, [themeMode]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => {
      if (themeMode === 'system') applyThemeMode('system');
    };
    mql.addEventListener('change', handleChange);
    return () => mql.removeEventListener('change', handleChange);
  }, [themeMode]);

  const handleCycleTheme = () => {
    setThemeMode((prev) => nextThemeMode(prev));
  };

  const handleOpenItem = (item: WorkspaceItem) => {
    openItemInternal(item, true);
  };

  const handleCreateFolio = useCallback(
    (mode: AuthoringMode) => {
      const newItem = buildNewWorkspaceItem(
        mode,
        items.length,
        `doc-${Date.now()}`,
        new Date().toISOString()
      );
      handleUpdateItems([newItem, ...items]);
      openItemInternal(newItem, true);
    },
    [items, handleUpdateItems, openItemInternal]
  );

  const handleBackHome = useCallback(() => {
    setItems(loadWorkspaceLibrary());
    const reloadedAssets = loadWorkspaceAssets();
    workspaceAssetsRef.current = reloadedAssets;
    setWorkspaceAssets(reloadedAssets);
    setView('home');
    syncUrlHash('');
  }, []);

  useEffect(() => {
    if (view === 'home') setPreservedData(listPreservedData());
  }, [view, items, workspaceAssets, storageError]);

  const handleDeletePreservedData = useCallback(
    (item: PreservedData) => {
      setConfirmConfig({
        title: 'Delete damaged data',
        message:
          'Delete this damaged data permanently? Download it first if you may need it. Your other work is not affected.',
        confirmLabel: 'Delete damaged data',
        onConfirm: () => {
          deletePreservedData(item.key);
          const remaining = listPreservedData();
          setPreservedData(remaining);
          if (remaining.length === 0) clearLastStorageError();
          handleBackHome();
        },
      });
    },
    [handleBackHome]
  );

  const handleDuplicateFolios = useCallback(
    (targets: WorkspaceItem[]) => {
      if (targets.length === 0) return;
      const nowIso = new Date().toISOString();
      const usedCodes = new Set(items.map((it) => it.code));
      const clones = targets.map((doc, i) =>
        cloneWorkspaceItem(doc, `doc-${Date.now()}-${i + 1}`, nowIso, usedCodes)
      );
      if (targets.length === 1) {
        const idx = items.findIndex((it) => it.id === targets[0].id);
        const next = [...items];
        if (idx >= 0) {
          next.splice(idx + 1, 0, clones[0]);
        } else {
          next.unshift(clones[0]);
        }
        handleUpdateItems(next);
        return;
      }
      handleUpdateItems([...clones, ...items]);
    },
    [items, handleUpdateItems]
  );

  const handleExportFoliosJson = useCallback(
    (targets: WorkspaceItem[]) => {
      if (targets.length === 0) return;
      if (targets.length === 1) {
        const item = targets[0];
        const payload = item.draft
          ? buildDraftExportPayload(
              item.draft,
              item.draft.backpageSettings,
              workspaceAssetsRef.current
            )
          : item.presentation || item;
        const stem = sanitizeFilenamePart(
          item.code || item.title,
          item.mode === '16:9 Presentation' ? 'deck' : 'document'
        );
        downloadJsonFile(payload, `${stem}.pageworks.json`);
        return;
      }
      const bundledAssets: FigureAssetMap = {};
      for (const target of targets) {
        if (target.draft) {
          const refMap = bundleReferencedAssetsForDraft(
            target.draft,
            workspaceAssetsRef.current
          );
          if (refMap) Object.assign(bundledAssets, refMap);
        }
      }
      const payload =
        Object.keys(bundledAssets).length > 0
          ? {
              exportedAt: new Date().toISOString(),
              items: targets,
              workspaceAssets: bundledAssets,
            }
          : { exportedAt: new Date().toISOString(), items: targets };
      downloadJsonFile(
        payload,
        `pageworks-selected-${targets.length}-${new Date().toISOString().slice(0, 10)}.json`
      );
    },
    []
  );

  const handleDeleteFolios = useCallback(
    (targets: WorkspaceItem[], onDeleted?: () => void) => {
      const count = targets.length;
      if (count === 0) return;
      const deleteIds = new Set(targets.map((d) => d.id));
      const { title, confirmLabel } = formatDeleteFolioConfirm(targets);
      const singleTitle =
        count === 1
          ? targets[0].title || getUntitledFolioTitle(targets[0].mode)
          : '';
      const activeId =
        viewRef.current === 'document'
          ? activeFormalDraft?.docId
          : viewRef.current === 'presentation'
            ? activePresentation?.docId
            : null;
      setConfirmConfig({
        title,
        message:
          count === 1
            ? `Delete "${singleTitle}" from your workspace? This cannot be undone.`
            : `Delete ${count} selected folios from your workspace? This cannot be undone.`,
        confirmLabel,
        onConfirm: () => {
          const next = items.filter((it) => !deleteIds.has(it.id));
          handleUpdateItems(next);
          onDeleted?.();
          if (activeId && deleteIds.has(activeId)) {
            if (next.length > 0) {
              openItemInternal(next[0], true);
            } else {
              handleBackHome();
            }
          }
        },
      });
    },
    [items, activeFormalDraft, activePresentation, handleUpdateItems, openItemInternal, handleBackHome]
  );

  return (
    <>
      {Array.from(copies, ([id, copy]) => {
        const title = 'cover' in copy ? copy.cover['cov-title'] : copy.title;
        return (
          <div key={id} role="alert" className="flex flex-wrap items-center gap-space-3 px-space-4 py-space-2 bg-light-danger-bg dark:bg-dark-danger-bg text-light-on-danger-bg dark:text-dark-on-danger-bg text-body-md">
            <span className="min-w-0 [overflow-wrap:anywhere]">
              Saving paused for “{title || copy.docId}”. The saved folio changed or was deleted.
              These edits are only in this tab. Download them before reloading or closing, then import the copy from the workspace.
            </span>
            <button type="button" className="inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm underline focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]"
              onClick={() => downloadJsonFile(copy, sanitizeFilenamePart(title || copy.docId, 'folio') + '-recovery.pageworks.json')}>
              Download recovery copy
            </button>
            <button type="button" className="inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm underline focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]"
              onClick={() => setConfirmConfig({
                title: 'Discard local edits?',
                message: 'This removes the recovery copy from this tab. The saved folio will stay unchanged.',
                confirmLabel: 'Discard local edits',
                onConfirm: () => {
                  if (session.current?.id === id) handleBackHome();
                  setCopies((prev) => {
                    const next = new Map(prev);
                    next.delete(id);
                    return next;
                  });
                },
              })}>
              Discard local edits
            </button>
          </div>
        );
      })}
      {(storageError || (stale && view !== 'home')) && (
        <div
          role="alert"
          className="shrink-0 px-space-4 py-space-2 bg-light-danger-bg dark:bg-dark-danger-bg text-light-on-danger-bg dark:text-dark-on-danger-bg border-b border-status-danger/25 flex items-center justify-between gap-space-4 text-body-md"
        >
          <span>{storageError || 'This folio changed in another tab. Reopen it from the workspace before editing. New edits here will need a recovery copy.'}</span>
          <button
            type="button"
            onClick={() => (storageError ? clearLastStorageError() : setStale(false))}
            className="inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] text-label-lg underline shrink-0 hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}
      {view === 'home' && (
        <PreservedDataNotice items={preservedData} onDelete={handleDeletePreservedData} />
      )}
      {view === 'document' && activeFormalDraft ? (
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center bg-light-canvas dark:bg-dark-canvas text-body-md text-text-muted dark:text-dark-on-surface-muted">
              Loading document editor…
            </div>
          }
        >
          <DocumentEditor
            initialDraft={activeFormalDraft}
            libraryItems={items}
            workspaceAssets={workspaceAssets}
            onUpdateWorkspaceAssets={handleUpdateWorkspaceAssets}
            onSave={handleSave}
            onCommitFigureChange={commitFigureChange}
            onBackHome={handleBackHome}
            onSwitchLibraryItem={handleOpenItem}
            onCreateFolio={handleCreateFolio}
            onDuplicateFolios={handleDuplicateFolios}
            onExportFoliosJson={handleExportFoliosJson}
            onDeleteFolios={handleDeleteFolios}
            themeMode={themeMode}
            onCycleTheme={handleCycleTheme}
            onRequestConfirm={setConfirmConfig}
          />
        </Suspense>
      ) : view === 'presentation' && activePresentation ? (
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center bg-light-canvas dark:bg-dark-canvas text-body-md text-text-muted dark:text-dark-on-surface-muted">
              Loading deck editor…
            </div>
          }
        >
          <PresentationEditor
            initialDeck={activePresentation}
            libraryItems={items}
            onSave={handleSave}
            onBackHome={handleBackHome}
            onSwitchLibraryItem={handleOpenItem}
            onCreateFolio={handleCreateFolio}
            onDuplicateFolios={handleDuplicateFolios}
            onExportFoliosJson={handleExportFoliosJson}
            onDeleteFolios={handleDeleteFolios}
            themeMode={themeMode}
            onCycleTheme={handleCycleTheme}
            onRequestConfirm={setConfirmConfig}
          />
        </Suspense>
      ) : (
        <WorkspaceHome
          items={items}
          workspaceAssets={workspaceAssets}
          onUpdateWorkspaceAssets={handleUpdateWorkspaceAssets}
          onUpdateItems={handleUpdateItems}
          onOpenItem={handleOpenItem}
          themeMode={themeMode}
          onCycleTheme={handleCycleTheme}
          onRequestConfirm={setConfirmConfig}
        />
      )}

      <ConfirmDialog
        config={confirmConfig}
        onClose={() => setConfirmConfig(null)}
      />
    </>
  );
}
