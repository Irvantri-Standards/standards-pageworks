import React from 'react';

export type FormControlSurface = 'canvas' | 'surface' | 'surface-dark' | 'muted';
export type FormInputDensity = 'default' | 'table' | 'none';

export interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  /** Surface background preset matching the containing panel. Defaults to `'canvas'`. */
  surface?: FormControlSurface;
  /** Height and horizontal padding preset. Use `'none'` when supplying custom sizing/icon padding. */
  density?: FormInputDensity;
  /** Use monospace code typography (`font-code text-code-md`) instead of `text-body-md`. */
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

const DENSITY_CLASSES: Record<FormInputDensity, string> = {
  default: 'min-h-space-11 px-space-3',
  table: 'min-h-space-11 md:min-h-9 px-space-2',
  none: '',
};

export const FORM_CONTROL_FOCUS_OUTLINE =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-[var(--is-focus-ring-color)] focus-visible:outline-offset-[1px]';

export const FORM_CONTROL_RESTING_BORDER =
  'border-border-default enabled:hover:border-[var(--is-focus-ring-color)] focus:border-[var(--is-focus-ring-color)]';

export const FORM_CONTROL_ERROR_BORDER = 'border-[var(--is-input-border-error)]';

export const FormInput = React.forwardRef<HTMLInputElement, FormInputProps>(function FormInput(
  {
    surface = 'canvas',
    density = 'default',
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
  const typographyClass = mono ? 'font-code text-code-md' : 'text-body-md';

  return (
    <input
      ref={ref}
      aria-invalid={ariaInvalid}
      className={`w-full min-w-0 ${DENSITY_CLASSES[density]} ${SURFACE_CLASSES[surface]} border ${borderClass} rounded-sm ${typographyClass} text-light-on-surface dark:text-dark-on-surface placeholder:text-text-muted dark:placeholder:text-dark-on-surface-muted ${FORM_CONTROL_FOCUS_OUTLINE} transition-colors duration-state-change disabled:opacity-50 disabled:cursor-not-allowed ${className}`.trim()}
      {...rest}
    />
  );
});
