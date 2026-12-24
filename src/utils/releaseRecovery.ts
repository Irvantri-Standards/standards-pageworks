import { hasUnsavedWork, reportStorageAlert } from './storage';

declare global {
  interface Window {
    /** Defined in `public/boot-recovery.js`. */
    pageworksRecover?: () => boolean;
  }
}

/**
 * Loads an editor or panel. After a release, an open tab can ask for a file that is gone:
 * the page then reloads into the new version, unless that would lose unsaved work.
 */
export function loadOrRecover<T>(load: () => Promise<T>): Promise<T> {
  return load().catch(() => {
    if (hasUnsavedWork()) {
      reportStorageAlert(
        'Pageworks could not load this view, and some work is not saved. Go back, export the workspace as JSON, then reload.'
      );
    } else if (!window.pageworksRecover?.()) {
      reportStorageAlert('Pageworks could not load this view. Check your connection, go back, then reload.');
    }
    // Stay on the loading message: failing here would close the whole app.
    return new Promise<T>(() => {});
  });
}
