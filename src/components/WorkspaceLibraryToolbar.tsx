import { AuthoringMode } from '../types/pageworks';
import { LibraryStats, WorkspaceSortKey } from '../utils/workspace';
import { CustomSelect, SelectOption } from './CustomSelect';

// Card-integrated Workspace folios toolbar: folio / approved / remaining-check
// counts and selection count on the left, Format / Status / Sort dropdowns
// on the right.

const SORT_OPTIONS: { value: WorkspaceSortKey; label: string }[] = [
  { value: 'updated-desc', label: 'Recently updated' },
  { value: 'title-asc', label: 'Title A–Z' },
  { value: 'code-asc', label: 'Identifier A–Z' },
];

interface WorkspaceLibraryToolbarProps {
  itemCount: number;
  stats: LibraryStats;
  selectedCount: number;
  filterMode: 'all' | AuthoringMode;
  onChangeFilterMode: (mode: 'all' | AuthoringMode) => void;
  formatOptions: SelectOption[];
  filterStatus: string;
  onChangeFilterStatus: (status: string) => void;
  statusOptions: SelectOption[];
  sortBy: WorkspaceSortKey;
  onChangeSortBy: (sort: WorkspaceSortKey) => void;
}

export function WorkspaceLibraryToolbar({
  itemCount,
  stats,
  selectedCount,
  filterMode,
  onChangeFilterMode,
  formatOptions,
  filterStatus,
  onChangeFilterStatus,
  statusOptions,
  sortBy,
  onChangeSortBy,
}: WorkspaceLibraryToolbarProps) {
  return (
    <div className="shrink-0 px-space-4 py-space-3 bg-light-surface dark:bg-dark-surface border-b border-border-subtle dark:border-dark-surface-muted flex flex-col lg:flex-row lg:items-center justify-between gap-space-3">
      <div className="flex flex-wrap items-center gap-x-space-3 gap-y-space-1 min-w-0">
        {itemCount === 0 && (
          <h2 className="font-headline text-headline-sm text-light-deep dark:text-dark-deep">
            Workspace folios
          </h2>
        )}

        <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted flex flex-wrap items-center gap-x-space-2 gap-y-space-1 tabular-nums">
          <span>
            {stats.total} {stats.total === 1 ? 'folio' : 'folios'}
          </span>
          {itemCount > 0 && (
            <>
              <span className="inline-flex items-center gap-x-space-2 whitespace-nowrap">
                <span aria-hidden="true">·</span>
                <span>{stats.approvedCount} approved</span>
              </span>
              <span className="inline-flex items-center gap-x-space-2 whitespace-nowrap">
                <span aria-hidden="true">·</span>
                <span>
                  {stats.openCheckCount === 0
                    ? 'All checks pass'
                    : `${stats.openCheckCount} ${
                        stats.openCheckCount === 1 ? 'check' : 'checks'
                      } remaining`}
                </span>
              </span>
            </>
          )}
          {selectedCount > 0 && (
            <span className="inline-flex items-center gap-x-space-2 whitespace-nowrap">
              <span aria-hidden="true">·</span>
              <span className="text-light-primary dark:text-dark-primary font-medium">
                {selectedCount} selected
              </span>
            </span>
          )}
        </p>
      </div>

      {itemCount > 0 && (
        <div className="flex flex-wrap items-center gap-space-3 md:gap-space-2 shrink-0">
          <div className="flex-1 min-w-[148px] sm:flex-initial sm:w-44">
            <CustomSelect
              triggerId="filter-format-trigger"
              ariaLabel="Filter by format"
              value={filterMode}
              options={formatOptions}
              onChange={(v) => onChangeFilterMode(v as 'all' | AuthoringMode)}
              triggerClassName="min-h-space-11 md:min-h-[36px] py-1"
              showCheckmark={false}
              menuWidth="auto"
            />
          </div>

          <div className="flex-1 min-w-[140px] sm:flex-initial sm:w-40">
            <CustomSelect
              triggerId="filter-status-trigger"
              ariaLabel="Filter by status"
              value={filterStatus}
              options={statusOptions}
              onChange={onChangeFilterStatus}
              triggerClassName="min-h-space-11 md:min-h-[36px] py-1"
              showCheckmark={false}
              menuWidth="auto"
            />
          </div>

          <div className="flex-1 min-w-[144px] sm:flex-initial sm:w-40">
            <CustomSelect
              triggerId="sort-library-trigger"
              ariaLabel="Sort folios"
              value={sortBy}
              options={SORT_OPTIONS}
              onChange={(v) => onChangeSortBy(v as WorkspaceSortKey)}
              triggerClassName="min-h-space-11 md:min-h-[36px] py-1"
              showCheckmark={false}
              menuWidth="auto"
            />
          </div>
        </div>
      )}
    </div>
  );
}
