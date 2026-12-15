import React from 'react';
import { getStatusTone, StatusTone } from '../utils/statusTones';

const TONE_CLASSES: Record<StatusTone, { cls: string; dot: string }> = {
  success: {
    cls: 'bg-light-success-bg dark:bg-dark-success-bg text-light-on-success-bg dark:text-dark-on-success-bg border-status-success/20',
    dot: 'bg-status-success',
  },
  informative: {
    cls: 'bg-light-informative-bg dark:bg-dark-informative-bg text-light-on-informative-bg dark:text-dark-on-informative-bg border-status-informative/20',
    dot: 'bg-status-informative dark:bg-dark-primary',
  },
  warning: {
    cls: 'bg-light-warning-bg dark:bg-dark-warning-bg text-light-on-warning-bg dark:text-dark-on-warning-bg border-status-warning/20',
    dot: 'bg-status-warning',
  },
  danger: {
    cls: 'bg-light-danger-bg dark:bg-dark-danger-bg text-light-on-danger-bg dark:text-dark-on-danger-bg border-status-danger/20',
    dot: 'bg-status-danger dark:bg-dark-danger',
  },
};

/** UI badge colours from the same E02 §5.2.2 status map as document output (defect audit M2). */
export function getStatusToneClasses(status?: string): { cls: string; dot: string } {
  return TONE_CLASSES[getStatusTone(String(status || 'Draft'))];
}

export function StatusBadge({
  id,
  status,
  live = false,
}: {
  id?: string;
  status?: string;
  live?: boolean;
}) {
  const s = String(status || 'Draft').trim();
  const { cls, dot } = getStatusToneClasses(s);

  return (
    <span
      id={id}
      role={live ? 'status' : undefined}
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border ${cls} text-label-sm whitespace-nowrap shrink-0`}
    >
      <span className={`w-1.5 h-1.5 ${dot} rounded-none shrink-0`} aria-hidden="true" />
      <span>{s}</span>
    </span>
  );
}
