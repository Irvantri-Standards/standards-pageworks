import { PreflightIssue } from '../types/pageworks';
import { ChevronDownIcon, ChevronRightIcon } from './Icons';

// Collapsible `Checks in this section` strip under the writing surface,
// listing the active section's preflight issues with a `Fix` action each.

interface DocumentSectionChecksProps {
  checks: PreflightIssue[];
  expanded: boolean;
  onToggleExpanded: () => void;
  onFix: (item: PreflightIssue) => void;
}

export function DocumentSectionChecks({
  checks,
  expanded,
  onToggleExpanded,
  onFix,
}: DocumentSectionChecksProps) {
  if (checks.length === 0) return null;

  return (
    <section
      id="section-checks-strip"
      aria-label="Checks in this section"
      className="shrink-0 mx-1 sm:mx-9 bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md overflow-hidden"
    >
      <button
        id="btn-toggle-checks"
        type="button"
        aria-expanded={expanded}
        title="Preflight checks in this section"
        onClick={onToggleExpanded}
        className="w-full min-h-space-11 px-space-4 py-space-3 flex items-center justify-between gap-space-3 hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change"
      >
        <span className="inline-flex items-center gap-space-2">
          <span
            id="checks-dot"
            className="w-2 h-2 rounded-full bg-status-warning shrink-0"
            aria-hidden="true"
          />
          <span
            id="checks-summary-text"
            className="text-label-lg text-light-on-surface dark:text-dark-on-surface"
          >
            {checks.length} check
            {checks.length === 1 ? '' : 's'} in this section
          </span>
        </span>
        {expanded ? (
          <ChevronDownIcon className="w-5 h-5 text-text-muted dark:text-dark-on-surface-muted" />
        ) : (
          <ChevronRightIcon className="w-5 h-5 text-text-muted dark:text-dark-on-surface-muted" />
        )}
      </button>

      {expanded && (
        <div
          id="section-checks-list"
          className="max-h-[28vh] overflow-y-auto border-t border-border-subtle dark:border-dark-surface-muted divide-y divide-border-subtle dark:divide-dark-surface-muted"
        >
          {checks.map((it, idx) => (
            <div
              key={idx}
              className="px-space-4 py-space-3 flex items-center justify-between gap-space-4 bg-light-warning-bg/50 dark:bg-dark-warning-bg/40"
            >
              <div className="flex items-center gap-space-2 min-w-0">
                {it.standard && (
                  <span className="font-code text-code-md text-light-on-warning-bg dark:text-dark-on-warning-bg shrink-0">
                    {it.standard}
                  </span>
                )}
                <span className="text-body-md text-light-on-surface dark:text-dark-on-surface">
                  {it.msg}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onFix(it)}
                className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 px-space-3 text-label-lg text-light-primary dark:text-dark-primary hover:underline shrink-0"
              >
                Fix
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
