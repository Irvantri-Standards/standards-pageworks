import React from 'react';
import { FocusTarget } from '../hooks/useMenuFocus';
import { AuthoringMode } from '../types/pageworks';
import { MenuInitialFocus } from '../utils/menuFocus';
import { ActionMenu } from './ActionMenu';
import { DocumentIcon, PresentationIcon } from './Icons';

// `Create new` popover rendered by `WorkspaceLaunchpadHeader` (hero and
// sticky bar placements): new Document / Deck and the starter samples.

interface WorkspaceNewMenuProps {
  align: 'center' | 'left' | 'right';
  initialFocus?: MenuInitialFocus;
  returnFocusTo?: FocusTarget;
  ignoreOutsideRefs?: FocusTarget[];
  onClose: () => void;
  onCreateNew: (mode: AuthoringMode) => void;
  onLoadSample: (mode: AuthoringMode) => void;
}

export function WorkspaceNewMenu({
  align,
  initialFocus = 'first',
  returnFocusTo,
  ignoreOutsideRefs,
  onClose,
  onCreateNew,
  onLoadSample,
}: WorkspaceNewMenuProps) {
  return (
    <ActionMenu
      id="new-document-popover"
      open={true}
      onClose={onClose}
      ariaLabel="Create new"
      initialFocus={initialFocus}
      returnFocusTo={returnFocusTo}
      ignoreOutsideRefs={ignoreOutsideRefs}
      className={`absolute ${
        align === 'right'
          ? 'right-0'
          : align === 'left'
            ? 'left-0'
            : 'left-1/2 -translate-x-1/2'
      } top-full mt-1 w-80 max-w-[calc(100vw-16px)] z-40 text-left`}
    >
      <ActionMenu.Group label="Create new">
        <ActionMenu.Item
          onClick={() => {
            onClose();
            onCreateNew('Formal Document');
          }}
          className="md:min-h-space-11 py-space-2 gap-space-3"
        >
          <DocumentIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
          <span className="flex flex-col min-w-0">
            <span className="text-label-lg leading-tight truncate">
              Document
            </span>
            <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted leading-snug">
              A4 formal document with cover, sections, and print export
            </span>
          </span>
        </ActionMenu.Item>

        <ActionMenu.Item
          onClick={() => {
            onClose();
            onCreateNew('16:9 Presentation');
          }}
          className="md:min-h-space-11 py-space-2 gap-space-3"
        >
          <PresentationIcon className="w-5 h-5 text-light-primary dark:text-dark-primary" />
          <span className="flex flex-col min-w-0">
            <span className="text-label-lg leading-tight truncate">
              Deck
            </span>
            <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted leading-snug">
              16:9 presentation slides with notes and export
            </span>
          </span>
        </ActionMenu.Item>
      </ActionMenu.Group>

      <ActionMenu.Separator />

      <ActionMenu.Group label="Load starter sample">
        <ActionMenu.Item
          onClick={() => {
            onClose();
            onLoadSample('Formal Document');
          }}
          className="text-label-sm text-light-primary dark:text-dark-primary whitespace-nowrap"
        >
          Governance guide (document)
        </ActionMenu.Item>
        <ActionMenu.Item
          onClick={() => {
            onClose();
            onLoadSample('16:9 Presentation');
          }}
          className="text-label-sm text-light-primary dark:text-dark-primary whitespace-nowrap"
        >
          Governance briefing (deck)
        </ActionMenu.Item>
      </ActionMenu.Group>
    </ActionMenu>
  );
}
