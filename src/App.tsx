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

  const handleUpdateWorkspaceAssets = useCallback((nextAssets: FigureAssetMap) => {
    workspaceAssetsRef.current = nextAssets;
    setWorkspaceAssets(nextAssets);
    saveWorkspaceAssets(nextAssets);
  }, []);

  const handleUpdateItems = useCallback((nextItems: WorkspaceItem[]) => {
    setItems(nextItems);
    saveWorkspaceLibrary(nextItems);
  }, []);

  const openItemInternal = useCallback(
    (item: WorkspaceItem, updateHash: boolean) => {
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
        setActivePresentation(deck);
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
      setActiveFormalDraft(draft);
      setActivePresentation(null);
      setView('document');
      if (updateHash) {
        syncUrlHash(encodeWorkspaceHash({ view: 'document', id: item.id }));
      }
    },
    [handleUpdateWorkspaceAssets]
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
      if (viewRef.current !== 'home' && !hasUnsavedWork()) {
        reportStorageAlert(
          'Your workspace was updated in another browser tab. Return to workspace or reload before saving to avoid overwriting those changes.'
        );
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
      {storageError && (
        <div
          role="alert"
          className="shrink-0 px-space-4 py-space-2 bg-light-danger-bg dark:bg-dark-danger-bg text-light-on-danger-bg dark:text-dark-on-danger-bg border-b border-status-danger/25 flex items-center justify-between gap-space-4 text-body-md"
        >
          <span>{storageError}</span>
          <button
            type="button"
            onClick={() => clearLastStorageError()}
            className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] text-label-lg underline shrink-0 hover:opacity-80"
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
            onUpdateLibraryItems={setItems}
            onPersistLibraryItems={handleUpdateItems}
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
            onUpdateLibraryItems={setItems}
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
