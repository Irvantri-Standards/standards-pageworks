import React from 'react';

export function getStatusToneClasses(status?: string): { cls: string; dot: string } {
  const s = String(status || 'Draft').trim();
  let cls =
    'bg-light-neutral-bg dark:bg-dark-neutral-bg text-light-on-neutral-bg dark:text-dark-on-neutral-bg border-border-subtle dark:border-dark-surface-muted';
  let dot = 'bg-status-neutral';

  if (s === 'Approved') {
    cls =
      'bg-light-success-bg dark:bg-dark-success-bg text-light-on-success-bg dark:text-dark-on-success-bg border-status-success/20';
    dot = 'bg-status-success';
  } else if (s === 'In Review') {
    cls =
      'bg-light-informative-bg dark:bg-dark-informative-bg text-light-on-informative-bg dark:text-dark-on-informative-bg border-status-informative/20';
    dot = 'bg-status-informative dark:bg-dark-primary';
  } else if (s === 'Sync Required') {
    cls =
      'bg-light-warning-bg dark:bg-dark-warning-bg text-light-on-warning-bg dark:text-dark-on-warning-bg border-status-warning/20';
    dot = 'bg-status-warning';
  } else if (s === 'Deprecated') {
    cls =
      'bg-light-danger-bg dark:bg-dark-danger-bg text-light-on-danger-bg dark:text-dark-on-danger-bg border-status-danger/20';
    dot = 'bg-status-danger dark:bg-dark-danger';
  }

  return { cls, dot };
}

export function StatusBadge({ id, status }: { id?: string; status?: string }) {
  const s = String(status || 'Draft').trim();
  const { cls, dot } = getStatusToneClasses(s);

  return (
    <span
      id={id}
      role="status"
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm border ${cls} text-label-sm whitespace-nowrap shrink-0`}
    >
      <span className={`w-1.5 h-1.5 ${dot} rounded-none shrink-0`} aria-hidden="true" />
      <span>{s}</span>
    </span>
  );
}
