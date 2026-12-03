import React, { useState } from 'react';
import { DocumentCover, PreflightIssue } from '../types/pageworks';
import { COVER_FIELDS, CoverTextKey } from '../utils/coverFields';
import { CustomSelect } from './CustomSelect';

const STATUS_OPTIONS = [
  { value: 'Planned', label: 'Planned' },
  { value: 'Draft', label: 'Draft' },
  { value: 'In Review', label: 'In Review' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Sync Required', label: 'Sync Required' },
  { value: 'Deprecated', label: 'Deprecated' },
];

/** Overflow and length checks are shown at once (E01 §5.5.5); the rest after the field is left. */
const ALWAYS_SHOWN_STANDARDS = new Set(['E01 §5.5.4', 'E01 §5.5.5']);

const INPUT_BASE =
  'min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border rounded-sm text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

interface DocumentCoverPanelProps {
  cover: DocumentCover;
  onChangeCover: (next: DocumentCover) => void;
  missingApprover: boolean;
  /** Cover checks from preflight; those with a `fieldId` are shown under their field. */
  issues?: PreflightIssue[];
}

export function DocumentCoverPanel({
  cover,
  onChangeCover,
  missingApprover,
  issues = [],
}: DocumentCoverPanelProps) {
  const [touched, setTouched] = useState<ReadonlySet<string>>(() => new Set());

  const fieldErrors = (key: string): string[] =>
    issues
      .filter(
        (it) =>
          it.fieldId === key &&
          (touched.has(key) ||
            ALWAYS_SHOWN_STANDARDS.has(it.standard ?? '') ||
            (key === 'cov-approver' && missingApprover))
      )
      .map((it) => it.msg);

  const textField = (key: CoverTextKey, wide = false) => {
    const spec = COVER_FIELDS[key];
    const errors = fieldErrors(key);
    const value = String(cover[key] ?? '');
    const errorId = `${key}-error`;
    return (
      <div className={`${wide ? 'sm:col-span-2 ' : ''}flex flex-col gap-space-1`}>
        <label htmlFor={key} className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
          {spec.label}
        </label>
        <input
          id={key}
          type="text"
          value={value}
          maxLength={spec.maxLength}
          placeholder={spec.placeholder}
          aria-invalid={errors.length > 0 || undefined}
          aria-describedby={errors.length > 0 ? errorId : undefined}
          onChange={(e) => onChangeCover({ ...cover, [key]: e.target.value })}
          onBlur={() => setTouched((prev) => (prev.has(key) ? prev : new Set(prev).add(key)))}
          className={`${INPUT_BASE} ${spec.mono ? 'font-code text-code-md' : 'text-body-md'} ${
            errors.length > 0
              ? 'border-status-danger dark:border-dark-danger'
              : 'border-border-default dark:border-dark-surface-muted'
          }`}
        />
        {errors.length > 0 && (
          <span id={errorId} className="text-label-lg text-status-danger dark:text-dark-danger">
            {errors.join(' ')}
          </span>
        )}
      </div>
    );
  };

  return (
    <div
      id="cover-form-panel"
      className="mx-9 flex-1 min-h-0 overflow-y-auto irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md p-space-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col gap-space-5"
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-4">
        {textField('cov-title', true)}
        {textField('cov-subtitle', true)}
        {textField('cov-id')}
        {textField('cov-version')}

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

        {textField('cov-category')}
        {textField('cov-date')}
        {textField('cov-next-review')}
        {textField('cov-owner')}
        {textField('cov-approver')}
        {textField('cov-classification')}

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
              An A04 waiver applies to this document
            </span>
          </label>
        </div>

        {cover['cov-waiver'] && (
          <>
            {textField('cov-waiver-id')}
            {textField('cov-waiver-expiry')}
          </>
        )}
      </div>
    </div>
  );
}
