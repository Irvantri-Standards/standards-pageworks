import React, { useEffect, useRef } from 'react';
import { ConfirmDialogConfig } from '../types/pageworks';
import { CloseIcon, WarningIcon } from './Icons';

interface ConfirmDialogProps {
  config: ConfirmDialogConfig | null;
  onClose: () => void;
}

export function ConfirmDialog({ config, onClose }: ConfirmDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (config && !dlg.open) {
      dlg.showModal();
      cancelBtnRef.current?.focus();
    } else if (!config && dlg.open) {
      dlg.close();
    }
  }, [config]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-desc"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-full max-w-md rounded-lg bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted shadow-[0_16px_40px_rgba(15,23,42,0.18)] p-space-6 backdrop:bg-slate-900/45"
    >
      <header className="flex items-start justify-between gap-space-4 mb-space-4">
        <div className="flex items-start gap-space-3">
          <span className="w-10 h-10 rounded-sm bg-light-danger-bg dark:bg-dark-danger-bg text-light-danger dark:text-dark-danger inline-flex items-center justify-center shrink-0">
            <WarningIcon className="w-5 h-5" />
          </span>
          <div>
            <h2
              id="confirm-dialog-title"
              className="font-headline text-headline-md text-light-deep dark:text-dark-deep"
            >
              {config?.title || 'Confirm deletion'}
            </h2>
            <p
              id="confirm-dialog-desc"
              className="text-body-md text-text-muted dark:text-dark-on-surface-muted mt-space-1"
            >
              {config?.message || 'Are you sure you want to continue?'}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close dialog"
          className="min-h-space-11 min-w-space-11 inline-flex items-center justify-center rounded-sm hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted text-text-muted focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]"
        >
          <CloseIcon className="w-5 h-5" />
        </button>
      </header>
      <footer className="flex items-center justify-end gap-space-3 pt-space-2">
        <button
          ref={cancelBtnRef}
          type="button"
          onClick={onClose}
          className="min-h-space-11 px-space-4 rounded-sm border border-border-default dark:border-dark-surface-muted text-label-lg text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            const action = config?.onConfirm;
            onClose();
            if (action) action();
          }}
          className="min-h-space-11 px-space-5 rounded-sm bg-light-danger text-light-on-danger dark:bg-dark-danger dark:text-dark-on-danger hover:opacity-90 text-label-lg focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]"
        >
          {config?.confirmLabel || 'Delete'}
        </button>
      </footer>
    </dialog>
  );
}
