import React, { useEffect, useRef, useState } from 'react';
import { getRenderableFigureSrc } from '../utils/diagramSvg';
import { DocumentAssetEntry, formatAssetBytes } from '../utils/figureAssets';
import { WorkspaceAssetDocUsage, WorkspaceAssetEntry } from '../utils/workspaceAssets';
import {
  AdjustmentsHorizontalIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
  CheckCircleIcon,
  CloseIcon,
  DuplicateIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
  WarningIcon,
} from './Icons';

const FOCUS_RING =
  'focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]';

interface AssetInspectDialogProps {
  entry: DocumentAssetEntry | WorkspaceAssetEntry | null;
  isProseSection?: boolean;
  currentDocId?: string;
  notice?: { kind: 'ok' | 'err'; text: string } | null;
  onClose: () => void;
  onInsert?: (entry: DocumentAssetEntry) => void;
  onCopyMarkdown: (entry: DocumentAssetEntry) => void;
  onStartRename: (entry: DocumentAssetEntry) => void;
  onTriggerReplace: (assetId: string) => void;
  onSvgAction: (assetId: string, mode: 'sanitize' | 'preset') => void;
  onDownload: (entry: DocumentAssetEntry) => void;
  onRequestDelete: (entry: DocumentAssetEntry) => void;
  onJumpToUsage?: (sectionId: string, lineIdx: number) => void;
  onOpenDocument?: (docId: string) => void;
}

function getDocUsages(
  entry: DocumentAssetEntry | WorkspaceAssetEntry
): WorkspaceAssetDocUsage[] | null {
  return 'docUsages' in entry ? entry.docUsages : null;
}

export function AssetInspectDialog({
  entry,
  isProseSection = false,
  currentDocId,
  notice,
  onClose,
  onInsert,
  onCopyMarkdown,
  onStartRename,
  onTriggerReplace,
  onSvgAction,
  onDownload,
  onRequestDelete,
  onJumpToUsage,
  onOpenDocument,
}: AssetInspectDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const suppressReturnFocusRef = useRef(false);
  const [dimensions, setDimensions] = useState<{ w: number; h: number } | null>(null);
  const isOpen = Boolean(entry);

  useEffect(() => {
    setDimensions(null);
  }, [entry?.id, entry?.dataUri]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;

    if (isOpen) {
      suppressReturnFocusRef.current = false;
      if (!returnFocusRef.current && document.activeElement instanceof HTMLElement) {
        returnFocusRef.current = document.activeElement;
      }
      if (!dlg.open) {
        dlg.showModal();
      }
      closeBtnRef.current?.focus();
      return;
    }

    if (dlg.open) {
      dlg.close();
    }
    const returnTarget = returnFocusRef.current;
    returnFocusRef.current = null;
    const shouldRestore = !suppressReturnFocusRef.current;
    suppressReturnFocusRef.current = false;
    if (shouldRestore && returnTarget && returnTarget.isConnected) {
      returnTarget.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    return () => {
      if (dialogRef.current?.open) {
        dialogRef.current.close();
      }
    };
  }, []);

  const closeTransferringFocus = () => {
    suppressReturnFocusRef.current = true;
    onClose();
  };

  const previewSrc = entry
    ? entry.format === 'svg'
      ? getRenderableFigureSrc(entry.dataUri)
      : entry.dataUri
    : '';
  const formatLabel = entry
    ? entry.format === 'jpeg'
      ? 'JPG'
      : entry.format.toUpperCase()
    : '';
  const docUsages = entry ? getDocUsages(entry) : null;
  const otherDocUsages = docUsages
    ? currentDocId
      ? docUsages.filter((d) => d.docId !== currentDocId)
      : docUsages
    : [];

  return (
    <dialog
      ref={dialogRef}
      id="pw-asset-inspect-dialog"
      aria-labelledby={entry ? 'pw-asset-inspect-title' : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-2xl max-h-[88vh] p-0 bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-lg shadow-dialog overflow-hidden backdrop:bg-light-deep/45 dark:backdrop:bg-black/65"
    >
      {entry && (
      <div className="w-full max-h-[88vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="shrink-0 px-space-5 py-space-3 border-b border-border-subtle dark:border-dark-surface-muted flex items-center justify-between gap-space-3">
          <div className="min-w-0 flex flex-col gap-space-1">
            <div className="flex items-center gap-2 min-w-0">
              <h2
                id="pw-asset-inspect-title"
                title={entry.id}
                className="font-code text-headline-sm text-light-deep dark:text-dark-deep truncate"
              >
                {entry.id}
              </h2>
              <span className="shrink-0 px-space-2 py-space-1 rounded-sm bg-light-surface-muted dark:bg-dark-surface-muted text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                {entry.isRaster ? 'Image' : 'Vector'}
              </span>
            </div>
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted tabular-nums">
              {formatLabel} · {formatAssetBytes(entry.estimatedBytes)}
              {dimensions ? ` · ${dimensions.w} × ${dimensions.h} px` : ''}
            </p>
          </div>
          <button
            ref={closeBtnRef}
            id="btn-asset-inspect-close"
            type="button"
            aria-label="Close figure preview"
            onClick={onClose}
            className={`${FOCUS_RING} min-h-space-11 min-w-space-11 md:min-h-[36px] md:min-w-[36px] inline-flex items-center justify-center rounded-sm text-text-muted dark:text-dark-on-surface-muted hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors duration-state-change`}
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Preview & Metadata Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-space-5 flex flex-col gap-space-4">
          {notice && (
            <div
              role={notice.kind === 'err' ? 'alert' : 'status'}
              className={`px-space-3 py-space-2 rounded-sm border text-body-md ${
                notice.kind === 'err'
                  ? 'bg-light-danger-bg dark:bg-dark-danger-bg border-status-danger/25 text-light-on-danger-bg dark:text-dark-on-danger-bg'
                  : 'bg-light-surface-tint dark:bg-dark-surface-tint border-light-primary/20 dark:border-dark-primary/25 text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {notice.text}
            </div>
          )}

          {/* Always-light print-faithful stage so transparent diagrams stay legible in Dark Mode */}
          <div className="w-full min-h-[220px] max-h-[380px] rounded-md bg-light-surface border border-border-subtle p-space-4 flex items-center justify-center overflow-hidden">
            {previewSrc ? (
              <img
                src={previewSrc}
                alt={entry.id}
                onLoad={(e) => {
                  const img = e.currentTarget;
                  if (img.naturalWidth > 0 && img.naturalHeight > 0) {
                    setDimensions({ w: img.naturalWidth, h: img.naturalHeight });
                  }
                }}
                className="max-w-full max-h-[340px] object-contain"
              />
            ) : (
              <div className="flex flex-col items-center gap-space-2 text-text-muted">
                <WarningIcon className="w-6 h-6 text-status-warning" />
                <span className="text-body-md">Unable to render preview for this figure.</span>
              </div>
            )}
          </div>

          {/* Normative E05 Readiness Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-space-3">
            <div className="p-space-3 rounded-md bg-light-canvas dark:bg-dark-canvas border border-border-subtle dark:border-dark-surface-muted flex flex-col gap-1">
              <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                Normative status (E05)
              </span>
              {entry.svgNeedsSanitize ? (
                <div className="flex items-start gap-space-2 text-body-md text-light-on-danger-bg dark:text-dark-on-danger-bg">
                  <WarningIcon className="w-4 h-4 text-status-danger shrink-0 mt-space-1" />
                  <span>
                    Needs SVG sanitization ({entry.svgIssueSummary || 'E05 §5.6.4'}).
                  </span>
                </div>
              ) : entry.isRaster ? (
                <div className="flex items-start gap-space-2 text-body-md text-light-on-warning-bg dark:text-dark-on-warning-bg">
                  <WarningIcon className="w-4 h-4 text-status-warning shrink-0 mt-space-1" />
                  <span>
                    Digital only — raster PNG/JPEG blocks press PDF export (E05 §5.6.2). Replace with an SVG to unblock.
                  </span>
                </div>
              ) : (
                <div className="flex items-start gap-space-2 text-body-md text-light-on-surface dark:text-dark-on-surface">
                  <CheckCircleIcon className="w-4 h-4 text-status-success shrink-0 mt-space-1" />
                  <span>Vector SVG ready for both digital and press PDF output.</span>
                </div>
              )}
            </div>

            <div className="p-space-3 rounded-md bg-light-canvas dark:bg-dark-canvas border border-border-subtle dark:border-dark-surface-muted flex flex-col gap-space-2">
              <span className="text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                {currentDocId ? 'Used in folio & workspace' : 'Used across workspace'}
              </span>
              {currentDocId && onJumpToUsage ? (
                entry.usages.length === 0 && otherDocUsages.length === 0 ? (
                  <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                    Not referenced in any folio yet.
                  </span>
                ) : (
                  <div className="flex flex-col gap-space-3 md:gap-space-2">
                    {entry.usages.length > 0 && (
                      <div className="flex flex-wrap gap-space-3 md:gap-space-2">
                        {entry.usages.map((u) => (
                          <button
                            key={u.sectionId}
                            type="button"
                            onClick={() => {
                              closeTransferringFocus();
                              onJumpToUsage(u.sectionId, u.lineIdx);
                            }}
                            title={`Jump to ${u.sectionLabel} (line ${u.lineIdx + 1})`}
                            className={`${FOCUS_RING} inline-flex items-center min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-surface-tint dark:bg-dark-surface-tint text-label-sm text-light-primary dark:text-dark-primary hover:underline tabular-nums`}
                          >
                            {u.sectionLabel}
                            {u.count > 1 ? ` ×${u.count}` : ''}
                          </button>
                        ))}
                      </div>
                    )}
                    {otherDocUsages.length > 0 && (
                      <div className="flex flex-wrap gap-space-3 md:gap-space-2">
                        {otherDocUsages.map((doc) => (
                          <button
                            key={doc.docId}
                            type="button"
                            disabled={!onOpenDocument}
                            onClick={() => {
                              if (!onOpenDocument) return;
                              closeTransferringFocus();
                              onOpenDocument(doc.docId);
                            }}
                            title={`Open ${doc.code} · ${doc.title} (${doc.status})`}
                            className={`${FOCUS_RING} inline-flex items-center gap-1 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted text-label-sm text-light-on-surface dark:text-dark-on-surface hover:border-light-primary/50 dark:hover:border-dark-primary/50 hover:text-light-primary dark:hover:text-dark-primary tabular-nums disabled:cursor-default`}
                          >
                            <span className="font-code">{doc.code}</span>
                            {doc.isApproved && (
                              <span className="text-[11px] text-status-success dark:text-dark-on-success-bg">
                                · Approved
                              </span>
                            )}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )
              ) : otherDocUsages.length === 0 ? (
                <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                  Not referenced in any folio yet.
                </span>
              ) : (
                <div className="flex flex-wrap gap-space-3 md:gap-space-2">
                  {otherDocUsages.map((doc) => (
                    <button
                      key={doc.docId}
                      type="button"
                      disabled={!onOpenDocument}
                      onClick={() => {
                        if (!onOpenDocument) return;
                        closeTransferringFocus();
                        onOpenDocument(doc.docId);
                      }}
                      title={`Open ${doc.code} · ${doc.title} (${doc.status})`}
                      className={`${FOCUS_RING} inline-flex items-center gap-space-2 min-h-space-11 md:min-h-[30px] px-space-2 rounded-sm bg-light-surface-tint dark:bg-dark-surface-tint text-label-sm text-light-primary dark:text-dark-primary hover:underline tabular-nums disabled:cursor-default`}
                    >
                      <span className="font-code">{doc.code}</span>
                      <span className="truncate max-w-[140px]">{doc.title}</span>
                      {doc.count > 1 && <span className="opacity-75">×{doc.count}</span>}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* SVG Normative Tools */}
          {entry.format === 'svg' && (
            <div className="flex flex-wrap items-center gap-space-3 md:gap-space-2">
              {entry.svgNeedsSanitize && (
                <button
                  id="btn-asset-inspect-sanitize"
                  type="button"
                  onClick={() => onSvgAction(entry.id, 'sanitize')}
                  className={`${FOCUS_RING} inline-flex items-center gap-space-2 min-h-space-11 md:min-h-[36px] px-space-3 rounded-sm bg-light-warning-bg dark:bg-dark-warning-bg text-light-on-warning-bg dark:text-dark-on-warning-bg border border-status-warning/30 text-label-lg hover:opacity-90 transition-opacity duration-state-change`}
                >
                  <WarningIcon className="w-4 h-4" />
                  <span>Sanitize SVG</span>
                </button>
              )}
              <button
                id="btn-asset-inspect-preset"
                type="button"
                onClick={() => onSvgAction(entry.id, 'preset')}
                className={`${FOCUS_RING} inline-flex items-center gap-space-2 min-h-space-11 md:min-h-[36px] px-space-3 rounded-sm bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface border border-border-default dark:border-dark-surface-muted text-label-lg hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint transition-colors duration-state-change`}
              >
                <AdjustmentsHorizontalIcon className="w-4 h-4 text-light-primary dark:text-dark-primary" />
                <span>Apply normative vector preset</span>
              </button>
            </div>
          )}
        </div>

        {/* Action Footer */}
        <div className="shrink-0 px-space-5 py-space-3 border-t border-border-subtle dark:border-dark-surface-muted flex flex-wrap items-center justify-between gap-space-3 md:gap-space-2">
          <div className="flex flex-wrap items-center gap-space-3 md:gap-space-1">
            <button
              type="button"
              onClick={() => onCopyMarkdown(entry)}
              className={`${FOCUS_RING} inline-flex items-center gap-space-2 min-h-space-11 md:min-h-[36px] px-space-2 rounded-sm text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted`}
            >
              <DuplicateIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
              <span>Copy Markdown</span>
            </button>
            <button
              type="button"
              onClick={() => {
                closeTransferringFocus();
                onStartRename(entry);
              }}
              className={`${FOCUS_RING} inline-flex items-center gap-space-2 min-h-space-11 md:min-h-[36px] px-space-2 rounded-sm text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted`}
            >
              <PencilIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
              <span>Rename</span>
            </button>
            <button
              type="button"
              onClick={() => onTriggerReplace(entry.id)}
              className={`${FOCUS_RING} inline-flex items-center gap-space-2 min-h-space-11 md:min-h-[36px] px-space-2 rounded-sm text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted`}
            >
              <ArrowPathIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
              <span>Replace figure</span>
            </button>
            <button
              type="button"
              onClick={() => onDownload(entry)}
              className={`${FOCUS_RING} inline-flex items-center gap-space-2 min-h-space-11 md:min-h-[36px] px-space-2 rounded-sm text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted`}
            >
              <ArrowDownTrayIcon className="w-4 h-4 text-text-muted dark:text-dark-on-surface-muted" />
              <span>Download figure</span>
            </button>
            <button
              type="button"
              onClick={() => {
                closeTransferringFocus();
                onRequestDelete(entry);
              }}
              className={`${FOCUS_RING} inline-flex items-center gap-space-2 min-h-space-11 md:min-h-[36px] px-space-2 rounded-sm text-label-sm text-status-danger dark:text-dark-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg`}
            >
              <TrashIcon className="w-4 h-4" />
              <span>Delete</span>
            </button>
          </div>

          {onInsert && (
            <button
              id="btn-asset-inspect-insert"
              type="button"
              disabled={!isProseSection}
              title={
                isProseSection
                  ? `Insert ${entry.id} at cursor`
                  : 'Switch to a chapter or appendix to insert'
              }
              onClick={() => {
                closeTransferringFocus();
                onInsert(entry);
              }}
              className={`${FOCUS_RING} inline-flex items-center gap-space-2 min-h-space-11 md:min-h-[36px] px-space-4 rounded-sm bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary text-label-lg hover:bg-light-primary-hover dark:hover:bg-dark-primary-hover disabled:opacity-45 disabled:cursor-not-allowed transition-colors duration-state-change`}
            >
              <PlusIcon className="w-4 h-4" />
              <span>Insert at cursor</span>
            </button>
          )}
        </div>
      </div>
      )}
    </dialog>
  );
}
