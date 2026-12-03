import React, { lazy, Suspense, useEffect, useState } from 'react';
import { ConfirmDialog } from './components/ConfirmDialog';
const DocumentEditor = lazy(() =>
  import('./components/DocumentEditor').then((m) => ({ default: m.DocumentEditor }))
);
const PresentationEditor = lazy(() =>
  import('./components/PresentationEditor').then((m) => ({ default: m.PresentationEditor }))
);
import { WorkspaceHome } from './components/WorkspaceHome';
import {
  ConfirmDialogConfig,
  FormalDocumentDraft,
  PresentationDraft,
  ThemeMode,
  WorkspaceItem,
} from './types/pageworks';
import {
  buildFormalDraftForItem,
  buildNewPresentationDraft,
  clearLastStorageError,
  getLastStorageError,
  loadWorkspaceLibrary,
  saveActiveFormalDraft,
  savePresentationItem,
  saveWorkspaceLibrary,
  setStorageErrorHandler,
} from './utils/storage';
import { applyThemeMode, getSavedTheme, nextThemeMode } from './utils/theme';

type ActiveView = 'home' | 'document' | 'presentation';

export default function App() {
  const [view, setView] = useState<ActiveView>('home');
  const [items, setItems] = useState<WorkspaceItem[]>(() => loadWorkspaceLibrary());
  const [activeFormalDraft, setActiveFormalDraft] = useState<FormalDocumentDraft | null>(
    null
  );
  const [activePresentation, setActivePresentation] = useState<PresentationDraft | null>(
    null
  );
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getSavedTheme());
  const [confirmConfig, setConfirmConfig] = useState<ConfirmDialogConfig | null>(null);
  const [storageError, setStorageError] = useState<string | null>(() => getLastStorageError());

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

  const handleUpdateItems = (nextItems: WorkspaceItem[]) => {
    setItems(nextItems);
    saveWorkspaceLibrary(nextItems);
  };

  const handleOpenItem = (item: WorkspaceItem) => {
    if (item.mode === '16:9 Presentation') {
      const deck: PresentationDraft =
        item.presentation ||
        buildNewPresentationDraft(
          item.id,
          item.code,
          item.title,
          item.createdAt || new Date().toISOString()
        );
      const nextLib = savePresentationItem(deck);
      setItems(nextLib);
      setActivePresentation(deck);
      setView('presentation');
      return;
    }

    const draft = buildFormalDraftForItem(item);
    const nextLib = saveActiveFormalDraft(draft);
    setItems(nextLib);
    setActiveFormalDraft(draft);
    setView('document');
  };

  const handleBackHome = () => {
    setItems(loadWorkspaceLibrary());
    setView('home');
  };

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
            className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px] text-label-lg underline shrink-0 hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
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
            onUpdateLibraryItems={setItems}
            onBackHome={handleBackHome}
            onSwitchLibraryItem={handleOpenItem}
            themeMode={themeMode}
            onCycleTheme={handleCycleTheme}
            onRequestConfirm={setConfirmConfig}
          />
        </Suspense>
      ) : view === 'presentation' && activePresentation ? (
        <Suspense
          fallback={
            <div className="flex-1 flex items-center justify-center bg-light-canvas dark:bg-dark-canvas text-body-md text-text-muted dark:text-dark-on-surface-muted">
              Loading presentation editor…
            </div>
          }
        >
          <PresentationEditor
            initialDeck={activePresentation}
            onUpdateLibraryItems={setItems}
            onBackHome={handleBackHome}
            themeMode={themeMode}
            onCycleTheme={handleCycleTheme}
            onRequestConfirm={setConfirmConfig}
          />
        </Suspense>
      ) : (
        <WorkspaceHome
          items={items}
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
