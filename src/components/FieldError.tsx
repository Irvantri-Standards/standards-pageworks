import React from 'react';

export interface FieldErrorProps {
  id: string;
  /** Validation message to display and announce. Empty or null keeps the live container mounted silently. */
  message?: string | null;
  /** Semantic element tag to render. Defaults to `'span'`. */
  as?: 'span' | 'p' | 'div';
  /** Typography and color classes applied when an error message is visible. */
  className?: string;
}

const DEFAULT_ERROR_CLASS = 'text-label-lg text-status-danger dark:text-dark-danger';

/**
 * Persistent polite live region for inline field validation errors (WCAG 2.2 SC 4.1.3 / ARIA19).
 * Stays mounted in the DOM so screen readers reliably announce text transitions without focus moves.
 */
export function FieldError({
  id,
  message,
  as: Tag = 'span',
  className = DEFAULT_ERROR_CLASS,
}: FieldErrorProps) {
  const text = typeof message === 'string' ? message.trim() : '';
  const hasMessage = text.length > 0;

  return (
    <Tag
      id={id}
      aria-live="polite"
      aria-atomic="true"
      className={hasMessage ? className : 'sr-only'}
    >
      {hasMessage ? text : null}
    </Tag>
  );
}
