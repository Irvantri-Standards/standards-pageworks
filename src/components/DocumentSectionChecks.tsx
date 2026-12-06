import { PreflightIssue } from '../types/pageworks';
import { ChevronDownIcon, ChevronRightIcon, WarningIcon } from './Icons';

// Sleek single-row preflight notice beneath the active section title,
// with a direct `Fix` button and expandable list when multiple issues exist.

interface DocumentSectionChecksProps {
  checks: PreflightIssue[];
  expanded: boolean;
  onToggleExpanded: () => void;
  onFix: (item: PreflightIssue) => void;
}

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

export function DocumentSectionChecks({
  checks,
  expanded,
  onToggleExpanded,
  onFix,
}: DocumentSectionChecksProps) {
  if (checks.length === 0) return null;

  const primary = checks[0];
  const rest = checks.slice(1);
  const hasMore = rest.length > 0;

  return (
    <section
      id="section-checks-strip"
      aria-label="Checks in this section"
      className="shrink-0 rounded-md bg-light-warning-bg dark:bg-dark-warning-bg/50 border border-border-subtle dark:border-dark-surface-muted overflow-hidden"
    >
      <div className="px-space-3 py-space-2 flex items-center justify-between gap-space-3">
        <div className="flex items-center gap-space-2 min-w-0">
          <WarningIcon className="w-4 h-4 text-status-warning shrink-0" />
          {primary.standard && (
            <span className="font-code text-[12px] leading-[18px] text-light-on-warning-bg dark:text-dark-on-warning-bg shrink-0">
              {primary.standard}
            </span>
          )}
          <span
            id="checks-summary-text"
            title={primary.msg}
            className="text-body-md text-light-on-warning-bg dark:text-dark-on-warning-bg truncate"
          >
            {primary.msg}
          </span>
        </div>

        <div className="flex items-center gap-space-2 shrink-0">
          {hasMore && (
            <button
              id="btn-toggle-checks"
              type="button"
              aria-expanded={expanded}
              title={`Show ${rest.length} more preflight check${rest.length === 1 ? '' : 's'} in this section`}
              onClick={onToggleExpanded}
              className={`${FOCUS_RING} inline-flex items-center gap-1 min-h-8 px-space-2 rounded-sm text-label-sm text-light-on-warning-bg dark:text-dark-on-warning-bg hover:bg-light-surface/60 dark:hover:bg-dark-surface/40 transition-colors duration-state-change whitespace-nowrap tabular-nums`}
            >
              <span>+{rest.length} more</span>
              {expanded ? (
                <ChevronDownIcon className="w-3.5 h-3.5" />
              ) : (
                <ChevronRightIcon className="w-3.5 h-3.5" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => onFix(primary)}
            className={`${FOCUS_RING} shrink-0 min-h-8 px-space-3 rounded-sm bg-light-surface dark:bg-dark-surface border border-border-default dark:border-dark-surface-muted text-light-deep dark:text-dark-deep hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint text-label-sm transition-colors duration-state-change`}
          >
            Fix
          </button>
        </div>
      </div>

      {hasMore && expanded && (
        <div
          id="section-checks-list"
          className="max-h-[24vh] overflow-y-auto border-t border-border-subtle dark:border-dark-surface-muted divide-y divide-border-subtle dark:divide-dark-surface-muted"
        >
          {rest.map((it, idx) => (
            <div
              key={idx}
              className="px-space-3 py-space-2 flex items-center justify-between gap-space-3 bg-light-warning-bg/60 dark:bg-dark-warning-bg/35"
            >
              <div className="flex items-center gap-space-2 min-w-0 pl-space-6">
                {it.standard && (
                  <span className="font-code text-[12px] leading-[18px] text-light-on-warning-bg dark:text-dark-on-warning-bg shrink-0">
                    {it.standard}
                  </span>
                )}
                <span className="text-body-md text-light-on-warning-bg dark:text-dark-on-warning-bg truncate">
                  {it.msg}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onFix(it)}
                className={`${FOCUS_RING} shrink-0 min-h-8 px-space-3 rounded-sm bg-light-surface dark:bg-dark-surface border border-border-default dark:border-dark-surface-muted text-light-deep dark:text-dark-deep hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint text-label-sm transition-colors duration-state-change`}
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
