import React from 'react';
import { DocumentCover } from '../types/pageworks';
import { CustomSelect } from './CustomSelect';

const STATUS_OPTIONS = [
  { value: 'Planned', label: 'Planned' },
  { value: 'Draft', label: 'Draft' },
  { value: 'In Review', label: 'In Review' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Sync Required', label: 'Sync Required' },
  { value: 'Deprecated', label: 'Deprecated' },
];

interface DocumentCoverPanelProps {
  cover: DocumentCover;
  onChangeCover: (next: DocumentCover) => void;
  missingApprover: boolean;
}

export function DocumentCoverPanel({
  cover,
  onChangeCover,
  missingApprover,
}: DocumentCoverPanelProps) {
  return (
      <div
        id="cover-form-panel"
        className="mx-9 flex-1 min-h-0 overflow-y-auto irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md p-space-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col gap-space-5"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-4">
          <div className="sm:col-span-2 flex flex-col gap-space-1">
            <label
              htmlFor="cov-title"
              className="text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Document title
            </label>
            <input
              id="cov-title"
              type="text"
              value={cover['cov-title']}
              onChange={(e) => onChangeCover({ ...cover, 'cov-title': e.target.value })}
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]"
            />
          </div>

          <div className="sm:col-span-2 flex flex-col gap-space-1">
            <label
              htmlFor="cov-subtitle"
              className="text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Subtitle
            </label>
            <input
              id="cov-subtitle"
              type="text"
              value={cover['cov-subtitle']}
              onChange={(e) => onChangeCover({ ...cover, 'cov-subtitle': e.target.value })}
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]"
            />
          </div>

          <div className="flex flex-col gap-space-1">
            <label
              htmlFor="cov-id"
              className="text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Code
            </label>
            <input
              id="cov-id"
              type="text"
              value={cover['cov-id']}
              onChange={(e) => onChangeCover({ ...cover, 'cov-id': e.target.value })}
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm font-code text-code-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]"
            />
          </div>

          <div className="flex flex-col gap-space-1">
            <label
              htmlFor="cov-version"
              className="text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Version
            </label>
            <input
              id="cov-version"
              type="text"
              value={cover['cov-version']}
              onChange={(e) => onChangeCover({ ...cover, 'cov-version': e.target.value })}
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm font-code text-code-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]"
            />
          </div>

          <div className="flex flex-col gap-space-1 relative">
            <span
              id="cov-status-label"
              className="text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Status
            </span>
            <CustomSelect
              triggerId="cov-status-trigger"
              ariaLabelledBy="cov-status-label"
              value={cover['cov-status']}
              options={STATUS_OPTIONS}
              onChange={(val) => onChangeCover({ ...cover, 'cov-status': val })}
              triggerClassName="bg-light-canvas dark:bg-dark-canvas"
            />
          </div>

          <div className="flex flex-col gap-space-1">
            <label
              htmlFor="cov-category"
              className="text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Category
            </label>
            <input
              id="cov-category"
              type="text"
              placeholder="Standard, Procedure, Policy…"
              value={cover['cov-category']}
              onChange={(e) => onChangeCover({ ...cover, 'cov-category': e.target.value })}
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]"
            />
          </div>

          <div className="flex flex-col gap-space-1">
            <label
              htmlFor="cov-date"
              className="text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Effective date
            </label>
            <input
              id="cov-date"
              type="text"
              placeholder="YYYY-MM-DD"
              value={cover['cov-date']}
              onChange={(e) => onChangeCover({ ...cover, 'cov-date': e.target.value })}
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm font-code text-code-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]"
            />
          </div>

          <div className="flex flex-col gap-space-1">
            <label
              htmlFor="cov-next-review"
              className="text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Next review
            </label>
            <input
              id="cov-next-review"
              type="text"
              placeholder="YYYY-MM-DD"
              value={cover['cov-next-review']}
              onChange={(e) =>
                onChangeCover({ ...cover, 'cov-next-review': e.target.value })
              }
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm font-code text-code-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]"
            />
          </div>

          <div className="flex flex-col gap-space-1">
            <label
              htmlFor="cov-owner"
              className="text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Owner
            </label>
            <input
              id="cov-owner"
              type="text"
              value={cover['cov-owner']}
              onChange={(e) => onChangeCover({ ...cover, 'cov-owner': e.target.value })}
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]"
            />
          </div>

          <div className="flex flex-col gap-space-1">
            <label
              htmlFor="cov-approver"
              className="text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Approver
            </label>
            <input
              id="cov-approver"
              type="text"
              aria-invalid={missingApprover || undefined}
              aria-describedby={missingApprover ? 'cov-approver-error' : undefined}
              placeholder="Full name of the Approver"
              value={cover['cov-approver']}
              onChange={(e) => onChangeCover({ ...cover, 'cov-approver': e.target.value })}
              className={`min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px] ${
                missingApprover
                  ? 'border-status-danger dark:border-dark-danger'
                  : 'border-border-default dark:border-dark-surface-muted'
              }`}
            />
            {missingApprover && (
              <span
                id="cov-approver-error"
                className="text-label-lg text-status-danger dark:text-dark-danger"
              >
                Approver is required before export.
              </span>
            )}
          </div>

          <div className="flex flex-col gap-space-1">
            <label
              htmlFor="cov-classification"
              className="text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Classification
            </label>
            <input
              id="cov-classification"
              type="text"
              placeholder="Internal, Confidential, Public…"
              value={cover['cov-classification']}
              onChange={(e) =>
                onChangeCover({ ...cover, 'cov-classification': e.target.value })
              }
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]"
            />
          </div>

          <div className="flex items-end pb-space-2">
            <label className="inline-flex items-center gap-space-2 min-h-space-11 cursor-pointer">
              <input
                id="cov-waiver"
                type="checkbox"
                checked={cover['cov-waiver']}
                onChange={(e) => onChangeCover({ ...cover, 'cov-waiver': e.target.checked })}
                className="rounded-sm border-border-default text-light-primary focus:ring-light-primary"
              />
              <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                A waiver applies to this document
              </span>
            </label>
          </div>
        </div>
      </div>
    );
}
