import { AuthoringMode } from '../types/pageworks';
import { DocumentIcon, PresentationIcon } from './Icons';

// `Create new` popover rendered by `WorkspaceLaunchpadHeader` (hero and
// sticky bar placements): new Formal Document / 16:9 Presentation and the
// starter samples.

interface WorkspaceNewMenuProps {
  align: 'center' | 'left' | 'right';
  onClose: () => void;
  onCreateNew: (mode: AuthoringMode) => void;
  onLoadSample: (mode: AuthoringMode) => void;
}

export function WorkspaceNewMenu({ align, onClose, onCreateNew, onLoadSample }: WorkspaceNewMenuProps) {
  return (
    <div
      id="new-document-popover"
      role="menu"
      aria-label="Create new"
      className={`absolute ${
        align === 'right'
          ? 'right-0'
          : align === 'left'
            ? 'left-0'
            : 'left-1/2 -translate-x-1/2'
      } top-full mt-1 w-64 bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md shadow-[0_10px_28px_rgba(15,23,42,0.12)] p-1.5 z-40 flex flex-col gap-0.5 text-left`}
    >
      <p className="px-space-2 pt-space-1 pb-space-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted">
        Create new
      </p>
      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onClose();
          onCreateNew('Formal Document');
        }}
        className="w-full min-h-space-11 px-space-2 py-space-2 rounded-sm flex items-center gap-space-3 text-left text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px] transition-colors duration-state-change"
      >
        <DocumentIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
        <span className="flex flex-col min-w-0">
          <span className="text-label-lg leading-tight truncate">
            Formal Document
          </span>
          <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted truncate">
            A4 · E01 / E05
          </span>
        </span>
      </button>

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onClose();
          onCreateNew('16:9 Presentation');
        }}
        className="w-full min-h-space-11 px-space-2 py-space-2 rounded-sm flex items-center gap-space-3 text-left text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px] transition-colors duration-state-change"
      >
        <PresentationIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
        <span className="flex flex-col min-w-0">
          <span className="text-label-lg leading-tight truncate">
            16:9 Presentation
          </span>
          <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted truncate">
            Widescreen · E04 §5.2
          </span>
        </span>
      </button>

      <div className="my-1 border-t border-border-subtle dark:border-dark-surface-muted" />
      <p className="px-space-2 pt-0.5 pb-0.5 text-label-sm text-text-muted dark:text-dark-on-surface-muted">
        Load starter sample
      </p>
      <div className="grid grid-cols-2 gap-space-1 px-space-1 pb-0.5">
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onLoadSample('Formal Document');
          }}
          className="min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm text-label-sm text-light-primary dark:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px] transition-colors duration-state-change text-center whitespace-nowrap"
        >
          A4 Guide
        </button>
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onClose();
            onLoadSample('16:9 Presentation');
          }}
          className="min-h-space-11 md:min-h-[30px] px-space-2 py-1 rounded-sm text-label-sm text-light-primary dark:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px] transition-colors duration-state-change text-center whitespace-nowrap"
        >
          16:9 Deck
        </button>
      </div>
    </div>
  );
}
