import React, { useEffect, useState } from 'react';
import { ConfirmDialog } from './components/ConfirmDialog';
import { DocumentEditor } from './components/DocumentEditor';
import { PresentationEditor } from './components/PresentationEditor';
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
  loadWorkspaceLibrary,
  saveActiveFormalDraft,
  savePresentationItem,
  saveWorkspaceLibrary,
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
      {view === 'document' && activeFormalDraft ? (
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
      ) : view === 'presentation' && activePresentation ? (
        <PresentationEditor
          initialDeck={activePresentation}
          onUpdateLibraryItems={setItems}
          onBackHome={handleBackHome}
          themeMode={themeMode}
          onCycleTheme={handleCycleTheme}
          onRequestConfirm={setConfirmConfig}
        />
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
