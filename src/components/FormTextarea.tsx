import React from 'react';
import {
  FORM_CONTROL_ERROR_BORDER,
  FORM_CONTROL_FOCUS_OUTLINE,
  FORM_CONTROL_RESTING_BORDER,
  FormControlSurface,
} from './FormInput';

export interface FormTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  /** Surface background preset matching the containing panel. Defaults to `'surface-dark'`. */
  surface?: FormControlSurface;
  /** Use monospace code typography (`font-code text-[13px] leading-6`) instead of `text-body-md`. */
  mono?: boolean;
  /** Visual error state using `--is-input-border-error`. Also inferred from `aria-invalid`. */
  invalid?: boolean;
}

const SURFACE_CLASSES: Record<FormControlSurface, string> = {
  canvas: 'bg-light-canvas dark:bg-dark-canvas',
  surface: 'bg-light-surface dark:bg-dark-canvas',
  'surface-dark': 'bg-light-canvas dark:bg-dark-surface',
  muted: 'bg-light-surface-muted dark:bg-dark-canvas focus:bg-light-surface dark:focus:bg-dark-canvas',
};

export const FormTextarea = React.forwardRef<HTMLTextAreaElement, FormTextareaProps>(
  function FormTextarea(
    {
      surface = 'surface-dark',
      mono = false,
      invalid,
      className = '',
      'aria-invalid': ariaInvalid,
      ...rest
    },
    ref
  ) {
    const isInvalid = invalid ?? (ariaInvalid === true || ariaInvalid === 'true');
    const borderClass = isInvalid ? FORM_CONTROL_ERROR_BORDER : FORM_CONTROL_RESTING_BORDER;
    const typographyClass = mono ? 'font-code text-[13px] leading-6' : 'text-body-md';

    return (
      <textarea
        ref={ref}
        aria-invalid={ariaInvalid}
        className={`w-full min-w-0 p-space-3 ${SURFACE_CLASSES[surface]} border ${borderClass} rounded-md ${typographyClass} text-light-on-surface dark:text-dark-on-surface placeholder:text-text-muted dark:placeholder:text-dark-on-surface-muted ${FORM_CONTROL_FOCUS_OUTLINE} transition-colors duration-state-change disabled:opacity-50 disabled:cursor-not-allowed ${className}`.trim()}
        {...rest}
      />
    );
  }
);
