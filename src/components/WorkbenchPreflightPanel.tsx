import React from 'react';
import { PreflightIssue } from '../types/pageworks';
import { CheckCircleIcon } from './Icons';

export interface PreflightCheckGroup {
  id: string;
  label: string;
  isCurrent: boolean;
  items: {
    issue: PreflightIssue;
    onFix: () => void;
    actionLabel?: string;
  }[];
}

interface WorkbenchPreflightPanelProps {
  kind: 'document' | 'deck';
  totalChecks: number;
  groups: PreflightCheckGroup[];
  readyNote: string;
  onOpenExport: () => void;
}

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

export function WorkbenchPreflightPanel({
  kind,
  totalChecks,
  groups,
  readyNote,
  onOpenExport,
}: WorkbenchPreflightPanelProps) {
  const unitNoun = kind === 'document' ? 'section' : 'slide';
  const currentGroup = groups.find((g) => g.isCurrent && g.items.length > 0);
  const otherGroups = groups.filter((g) => !g.isCurrent && g.items.length > 0);
  const affectedCount = groups.filter((g) => g.items.length > 0).length;

  const renderGroupCard = (group: PreflightCheckGroup) => (
    <section
      key={group.id}
      aria-label={group.label}
      className={`p-space-3 bg-light-surface dark:bg-dark-canvas border rounded-md shadow-card flex flex-col gap-space-2 ${
        group.isCurrent
          ? 'border-light-primary/40 dark:border-dark-primary/40'
          : 'border-border-subtle dark:border-dark-surface-muted'
      }`}
    >
      <div className="flex items-center justify-between gap-space-2 min-w-0">
        <span className="text-label-lg text-light-deep dark:text-dark-deep truncate">
          {group.label}
        </span>
        <span className="px-1.5 py-0.5 rounded-sm bg-light-warning-bg dark:bg-dark-warning-bg text-light-on-warning-bg dark:text-dark-on-warning-bg text-[11px] font-semibold tabular-nums shrink-0">
          {group.items.length}
        </span>
      </div>

      <div className="flex flex-col divide-y divide-border-subtle dark:divide-dark-surface-muted">
        {group.items.map((entry, idx) => (
          <div
            key={`${group.id}-${idx}`}
            className="py-space-2 first:pt-0 last:pb-0 flex items-start justify-between gap-space-2"
          >
            <div className="flex flex-col gap-0.5 min-w-0">
              {entry.issue.standard && (
                <span className="font-code text-[11px] leading-[15px] font-semibold text-status-warning">
                  {entry.issue.standard}
                </span>
              )}
              <span className="text-[12px] leading-[17px] text-light-on-surface dark:text-dark-on-surface break-words">
                {entry.issue.msg}
              </span>
            </div>
            <button
              type="button"
              onClick={entry.onFix}
              className={`${FOCUS_RING} shrink-0 min-h-space-11 md:min-h-[28px] px-space-2 rounded-sm bg-light-canvas dark:bg-dark-surface border border-border-default dark:border-dark-surface-muted text-label-sm text-light-primary dark:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint transition-colors duration-state-change cursor-pointer`}
            >
              {entry.actionLabel || 'Fix'}
            </button>
          </div>
        ))}
      </div>
    </section>
  );

  return (
    <div
      id={kind === 'document' ? 'pw-doc-preflight-panel' : 'pw-deck-preflight-panel'}
      role="tabpanel"
      aria-labelledby={kind === 'document' ? 'btn-pages-tab-preflight' : 'btn-deck-tab-preflight'}
      className="flex-1 min-h-0 overflow-y-auto px-space-4 pt-space-2 pb-space-4 flex flex-col gap-space-3"
    >
      {totalChecks === 0 ? (
        <div
          id="preflight-status-box"
          role="status"
          className="p-space-3 bg-light-surface dark:bg-dark-canvas rounded-md border border-border-subtle dark:border-dark-surface-muted shadow-card flex flex-col gap-space-3"
        >
          <div className="flex items-start gap-space-2 min-w-0">
            <CheckCircleIcon className="w-4 h-4 text-status-success shrink-0 mt-0.5" />
            <div className="flex flex-col gap-0.5 min-w-0">
              <p className="text-label-lg text-light-deep dark:text-dark-deep">
                Ready for PDF export
              </p>
              <p className="text-[12px] leading-[17px] text-text-muted dark:text-dark-on-surface-muted">
                {readyNote}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenExport}
            className={`${FOCUS_RING} w-full min-h-space-11 md:min-h-[36px] px-space-3 rounded-sm bg-light-canvas dark:bg-dark-surface border border-border-default dark:border-dark-surface-muted text-label-lg text-light-deep dark:text-dark-deep hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint transition-colors duration-state-change cursor-pointer`}
          >
            Open Export
          </button>
        </div>
      ) : (
        <>
          <p
            id="preflight-status-box"
            role="status"
            className="text-[12px] leading-[17px] text-text-muted dark:text-dark-on-surface-muted"
          >
            {affectedCount} {unitNoun}
            {affectedCount === 1 ? ' needs' : 's need'} attention before PDF export.
          </p>

          {currentGroup && (
            <div className="flex flex-col gap-space-1.5">
              <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                Current {unitNoun}
              </span>
              {renderGroupCard(currentGroup)}
            </div>
          )}

          {otherGroups.length > 0 && (
            <div className="flex flex-col gap-space-2">
              <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                {currentGroup
                  ? `Other ${unitNoun}s`
                  : `All ${unitNoun}s`}
              </span>
              {otherGroups.map(renderGroupCard)}
            </div>
          )}
        </>
      )}
    </div>
  );
}
