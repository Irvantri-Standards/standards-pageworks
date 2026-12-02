import React, { useEffect, useRef, useState } from 'react';
import {
  BackpageSettings,
  ConfirmDialogConfig,
  ContentsSettings,
  DistributionRow,
  DocumentCover,
  DocumentSection,
  RevisionRow,
} from '../types/pageworks';
import { CustomSelect } from './CustomSelect';
import { PlusIcon, TrashIcon } from './Icons';

interface DocumentSectionPanelsProps {
  activeSection: DocumentSection;
  cover: DocumentCover;
  onChangeCover: (next: DocumentCover) => void;
  missingApprover: boolean;
  distributionRows: DistributionRow[];
  onChangeDistributionRows: (rows: DistributionRow[]) => void;
  distIncludePdf: boolean;
  onToggleDistIncludePdf: (checked: boolean) => void;
  revisionRows: RevisionRow[];
  onChangeRevisionRows: (rows: RevisionRow[]) => void;
  revIncludePdf: boolean;
  onToggleRevIncludePdf: (checked: boolean) => void;
  contentsSettings: ContentsSettings;
  onChangeContentsSettings: (next: ContentsSettings) => void;
  backpageSettings: BackpageSettings;
  onChangeBackpageSettings: (next: BackpageSettings) => void;
  onChangeProseBody: (body: string) => void;
  showLineNumbers: boolean;
  autoWrap: boolean;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  onRequestConfirm: (config: ConfirmDialogConfig) => void;
}

const STATUS_OPTIONS = [
  { value: 'Planned', label: 'Planned' },
  { value: 'Draft', label: 'Draft' },
  { value: 'In Review', label: 'In Review' },
  { value: 'Approved', label: 'Approved' },
  { value: 'Sync Required', label: 'Sync Required' },
  { value: 'Deprecated', label: 'Deprecated' },
];

const TOC_DEPTH_OPTIONS = [
  {
    value: 'Chapters & H2 sections (E05 default)',
    label: 'Chapters & H2 sections (E05 default)',
  },
  { value: 'Chapters only (H1)', label: 'Chapters only (H1)' },
  { value: 'Full depth (H1–H3)', label: 'Full depth (H1–H3)' },
];

const SLASH_SNIPPETS: Record<string, string> = {
  table:
    'Table: Table caption {#tbl-ref}\n\n| Column A | Column B |\n| :--- | ---: |\n| Item | Value |\n\nSource: Internal register.',
  callout: '> [!NOTE]\n> Add important guidance here.',
  clause: '**2.1.2** New requirement clause.',
  signoff: '```signoff\nName: Full name\nRole: Approver\nDate: 2026-11-29\n```',
  xref: 'See [](#tbl-sla) on page [](#tbl-sla "page").',
};

export function DocumentSectionPanels({
  activeSection,
  cover,
  onChangeCover,
  missingApprover,
  distributionRows,
  onChangeDistributionRows,
  distIncludePdf,
  onToggleDistIncludePdf,
  revisionRows,
  onChangeRevisionRows,
  revIncludePdf,
  onToggleRevIncludePdf,
  contentsSettings,
  onChangeContentsSettings,
  backpageSettings,
  onChangeBackpageSettings,
  onChangeProseBody,
  showLineNumbers,
  autoWrap,
  textareaRef,
  onRequestConfirm,
}: DocumentSectionPanelsProps) {
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashMode, setSlashMode] = useState<'gutter' | 'slash'>('gutter');
  const [slashCharIndex, setSlashCharIndex] = useState(-1);
  const [slashBtnTop, setSlashBtnTop] = useState(0);
  const [slashMenuPos, setSlashMenuPos] = useState({ top: 32, left: 0 });
  const [showSlashBtn, setShowSlashBtn] = useState(false);
  const [lineHeights, setLineHeights] = useState<number[]>([]);

  const bodyWrapRef = useRef<HTMLDivElement>(null);
  const lineNumbersRef = useRef<HTMLDivElement>(null);
  const slashMenuRef = useRef<HTMLDivElement>(null);
  const slashBtnRef = useRef<HTMLButtonElement>(null);
  const mirrorRef = useRef<HTMLDivElement | null>(null);
  const isPointerInEditorRef = useRef(false);
  const hoveredLineIdxRef = useRef(0);

  const updateLineMetrics = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (!mirrorRef.current) {
      const m = document.createElement('div');
      m.setAttribute('aria-hidden', 'true');
      m.style.cssText =
        'position:fixed;top:-9999px;left:-9999px;visibility:hidden;pointer-events:none;overflow-wrap:break-word;word-wrap:break-word;';
      document.body.appendChild(m);
      mirrorRef.current = m;
    }
    const mirror = mirrorRef.current;
    const cs = getComputedStyle(ta);
    const lh = parseFloat(cs.lineHeight) || 26;
    mirror.style.width = `${ta.clientWidth}px`;
    mirror.style.fontFamily = cs.fontFamily;
    mirror.style.fontSize = cs.fontSize;
    mirror.style.fontWeight = cs.fontWeight;
    mirror.style.lineHeight = cs.lineHeight;
    mirror.style.letterSpacing = cs.letterSpacing;
    mirror.style.whiteSpace = autoWrap ? 'pre-wrap' : 'pre';

    if (showLineNumbers) {
      const lines = ta.value.split('\n');
      const heights = lines.map((lineText) => {
        mirror.textContent = lineText.length ? lineText : ' ';
        return Math.max(lh, Math.round(mirror.getBoundingClientRect().height));
      });
      setLineHeights(heights);
    }
  };

  useEffect(() => {
    if (activeSection.type !== 'prose') return;
    updateLineMetrics();
  }, [activeSection.body, activeSection.type, showLineNumbers, autoWrap]);

  useEffect(() => {
    const ta = textareaRef.current;
    if (!ta || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => updateLineMetrics());
    ro.observe(ta);
    return () => ro.disconnect();
  }, [activeSection.type, showLineNumbers, autoWrap]);

  useEffect(() => {
    return () => {
      if (mirrorRef.current) {
        mirrorRef.current.remove();
        mirrorRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!slashOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (
        slashMenuRef.current &&
        !slashMenuRef.current.contains(e.target as Node) &&
        slashBtnRef.current &&
        !slashBtnRef.current.contains(e.target as Node)
      ) {
        setSlashOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSlashOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [slashOpen]);

  const getCursorYOffset = () => {
    const ta = textareaRef.current;
    if (!ta || !mirrorRef.current) return 0;
    const cs = getComputedStyle(ta);
    const lh = parseFloat(cs.lineHeight) || 26;
    const mirror = mirrorRef.current;
    mirror.style.width = `${ta.clientWidth}px`;
    mirror.style.whiteSpace = autoWrap ? 'pre-wrap' : 'pre';

    const beforeText = ta.value.slice(0, ta.selectionStart || 0);
    const parts = beforeText.split('\n');
    let yOffset = 0;
    for (let i = 0; i < parts.length - 1; i++) {
      mirror.textContent = parts[i].length ? parts[i] : ' ';
      yOffset += Math.max(lh, Math.round(mirror.getBoundingClientRect().height));
    }
    const curPrefix = parts[parts.length - 1];
    if (curPrefix.length) {
      mirror.textContent = curPrefix;
      const prefixH = Math.max(lh, Math.round(mirror.getBoundingClientRect().height));
      yOffset += Math.max(0, prefixH - lh);
    }
    return yOffset;
  };

  const getCursorXOffset = (charPos: number) => {
    const ta = textareaRef.current;
    if (!ta || !mirrorRef.current) return 0;
    const mirror = mirrorRef.current;
    const beforeText = ta.value.slice(0, charPos);
    const lastLine = beforeText.split('\n').pop() || '';
    mirror.textContent = lastLine;
    const probe = document.createElement('span');
    probe.textContent = '\u200b';
    mirror.appendChild(probe);
    const x = probe.offsetLeft;
    mirror.textContent = '';
    return x;
  };

  const updateActiveLineTrigger = () => {
    const ta = textareaRef.current;
    if (!ta || slashOpen) return;
    const isFocused = document.activeElement === ta;
    if (!isPointerInEditorRef.current && !isFocused) {
      setShowSlashBtn(false);
      return;
    }
    const lh = parseFloat(getComputedStyle(ta).lineHeight) || 26;
    const topPx = isPointerInEditorRef.current
      ? Math.max(0, hoveredLineIdxRef.current * lh - ta.scrollTop)
      : Math.max(0, getCursorYOffset() - ta.scrollTop);
    setSlashBtnTop(topPx);
    setSlashMenuPos((prev) => ({ ...prev, top: topPx + 32 }));
    setShowSlashBtn(true);
  };

  const insertSlashSnippet = (key: string) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const snippet = SLASH_SNIPPETS[key] || '';
    let nextValue = ta.value;
    let nextCursorPos = ta.value.length;

    if (
      slashMode === 'slash' &&
      slashCharIndex >= 0 &&
      ta.value[slashCharIndex] === '/'
    ) {
      const before = ta.value.slice(0, slashCharIndex);
      const after = ta.value.slice(slashCharIndex + 1);
      if (key === 'xref') {
        nextValue = before + snippet + after;
        nextCursorPos = before.length + snippet.length;
      } else {
        const prefix = before.length > 0 && !before.endsWith('\n') ? '\n' : '';
        const suffix = after.length > 0 && !after.startsWith('\n') ? '\n' : '';
        nextValue = before + prefix + snippet + suffix + after;
        nextCursorPos = before.length + prefix.length + snippet.length;
      }
    } else {
      const pos = ta.selectionEnd || ta.value.length;
      const before = ta.value.slice(0, pos);
      const after = ta.value.slice(pos);
      const insertText = (before && !before.endsWith('\n') ? '\n' : '') + snippet;
      nextValue = before + insertText + after;
      nextCursorPos = before.length + insertText.length;
    }

    onChangeProseBody(nextValue);
    setSlashOpen(false);
    setSlashCharIndex(-1);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(nextCursorPos, nextCursorPos);
    });
  };

  if (activeSection.type === 'form') {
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
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px]"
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
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus:border-light-primary dark:focus:border-dark-primary focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px]"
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
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm font-code text-code-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px]"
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
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm font-code text-code-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px]"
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
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px]"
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
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm font-code text-code-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px]"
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
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm font-code text-code-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px]"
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
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px]"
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
              className={`min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] ${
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
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px]"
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

  if (activeSection.type === 'distribution') {
    return (
      <div
        id="distribution-panel"
        className="mx-9 flex-1 min-h-0 irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md p-space-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col gap-space-4"
      >
        <div className="shrink-0 flex items-center justify-between gap-space-4 pb-space-3 border-b border-border-subtle dark:border-dark-surface-muted">
          <div>
            <h2 className="font-headline text-headline-sm text-light-deep dark:text-dark-deep">
              Distribution list
            </h2>
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
              Controlled recipients printed on the front-matter distribution table.
            </p>
          </div>
          <label className="inline-flex items-center gap-space-2 min-h-space-11 cursor-pointer">
            <input
              id="dist-include-pdf"
              type="checkbox"
              checked={distIncludePdf}
              onChange={(e) => onToggleDistIncludePdf(e.target.checked)}
              className="rounded-sm border-border-default text-light-primary focus:ring-light-primary"
            />
            <span className="text-label-lg text-light-deep dark:text-dark-deep">
              Include in PDF
            </span>
          </label>
        </div>

        <div className="flex-1 min-h-0 border border-border-subtle dark:border-dark-surface-muted rounded-sm overflow-auto">
          <table className="w-full text-left border-collapse text-body-md">
            <thead className="sticky top-0 z-10">
              <tr className="bg-light-canvas dark:bg-dark-canvas border-b border-border-subtle dark:border-dark-surface-muted text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                <th className="px-space-3 py-space-2">Name</th>
                <th className="px-space-3 py-space-2">Role</th>
                <th className="px-space-3 py-space-2">Organization</th>
                <th className="px-space-2 py-space-2 w-10 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle dark:divide-dark-surface-muted">
              {distributionRows.map((row, idx) => (
                <tr key={idx}>
                  <td className="px-space-2 py-space-2">
                    <input
                      type="text"
                      value={row.name}
                      placeholder="Full name"
                      aria-label="Recipient name"
                      onChange={(e) => {
                        const next = [...distributionRows];
                        next[idx] = { ...next[idx], name: e.target.value };
                        onChangeDistributionRows(next);
                      }}
                      className="w-full min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
                    />
                  </td>
                  <td className="px-space-2 py-space-2">
                    <input
                      type="text"
                      value={row.role}
                      placeholder="Role"
                      aria-label="Recipient role"
                      onChange={(e) => {
                        const next = [...distributionRows];
                        next[idx] = { ...next[idx], role: e.target.value };
                        onChangeDistributionRows(next);
                      }}
                      className="w-full min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
                    />
                  </td>
                  <td className="px-space-2 py-space-2">
                    <input
                      type="text"
                      value={row.org}
                      placeholder="Organization"
                      aria-label="Recipient organization"
                      onChange={(e) => {
                        const next = [...distributionRows];
                        next[idx] = { ...next[idx], org: e.target.value };
                        onChangeDistributionRows(next);
                      }}
                      className="w-full min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
                    />
                  </td>
                  <td className="px-space-2 py-space-2 text-right w-10">
                    <button
                      type="button"
                      title="Remove recipient"
                      aria-label="Remove recipient"
                      onClick={() => {
                        onRequestConfirm({
                          title: 'Remove recipient',
                          message: `Remove "${row.name || 'this recipient'}" from the distribution list?`,
                          confirmLabel: 'Remove',
                          onConfirm: () => {
                            const next = [...distributionRows];
                            next.splice(idx, 1);
                            onChangeDistributionRows(next);
                          },
                        });
                      }}
                      className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-sm text-text-muted hover:text-status-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg transition-colors duration-state-change"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="shrink-0">
          <button
            id="btn-add-recipient"
            type="button"
            onClick={() =>
              onChangeDistributionRows([...distributionRows, { name: '', role: '', org: '' }])
            }
            className="min-h-space-11 px-space-4 bg-light-surface dark:bg-dark-surface rounded-sm border border-border-default dark:border-dark-surface-muted text-label-lg text-light-primary dark:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint hover:border-light-primary/40 dark:hover:border-dark-primary/40 active:scale-[0.98] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change inline-flex items-center gap-space-2"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Add recipient</span>
          </button>
        </div>
      </div>
    );
  }

  if (activeSection.type === 'auto') {
    return (
      <div
        id="contents-panel"
        className="mx-9 flex-1 min-h-0 overflow-y-auto irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md p-space-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col gap-space-5"
      >
        <div className="flex items-start gap-space-3">
          <svg
            className="w-6 h-6 text-light-primary dark:text-dark-primary mt-0.5 shrink-0"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="1.5"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M8.25 6.75h12M8.25 12h12m-12 5.25h12M3.75 6.75h.007v.008H3.75V6.75Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0ZM3.75 12h.007v.008H3.75V12Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm-.375 5.25h.007v.008H3.75v-.008Zm.375 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Z"
            />
          </svg>
          <div className="flex flex-col gap-space-1">
            <h2 className="font-headline text-headline-sm text-light-deep dark:text-dark-deep">
              Auto-generated lists &amp; contents
            </h2>
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
              Compiled automatically during Paged.js pagination and PDF export. Each enabled list renders as its own front-matter section.
            </p>
          </div>
        </div>

        <div className="flex flex-col divide-y divide-border-subtle dark:divide-dark-surface-muted border-t border-border-subtle dark:border-dark-surface-muted">
          <div className="py-space-4 flex flex-col gap-space-3">
            <label className="flex items-start justify-between gap-space-4 cursor-pointer">
              <span className="flex flex-col gap-space-1">
                <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  Table of contents
                </span>
                <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                  Generated from all numbered chapters and appendices.
                </span>
              </span>
              <input
                type="checkbox"
                checked={contentsSettings.includeToc}
                onChange={(e) =>
                  onChangeContentsSettings({
                    ...contentsSettings,
                    includeToc: e.target.checked,
                  })
                }
                className="mt-1 rounded-sm border-border-default text-light-primary focus:ring-light-primary shrink-0"
              />
            </label>
            <div className="flex items-center justify-between gap-space-4 pl-space-1">
              <span
                id="toc-depth-label"
                className="text-label-sm text-text-muted dark:text-dark-on-surface-muted"
              >
                Heading depth
              </span>
              <div className="w-72 max-w-full">
                <CustomSelect
                  triggerId="toc-depth-trigger"
                  ariaLabelledBy="toc-depth-label"
                  value={contentsSettings.tocDepth}
                  options={TOC_DEPTH_OPTIONS}
                  onChange={(val) =>
                    onChangeContentsSettings({ ...contentsSettings, tocDepth: val })
                  }
                  triggerClassName="bg-light-canvas dark:bg-dark-canvas"
                />
              </div>
            </div>
          </div>

          <div className="py-space-4">
            <label className="flex items-start justify-between gap-space-4 cursor-pointer">
              <span className="flex flex-col gap-space-1">
                <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  Table of figures
                </span>
                <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                  Separate section compiled from captioned figures (
                  <code className="font-code text-code-md">{'{#fig-*}'}</code>).
                </span>
              </span>
              <input
                type="checkbox"
                checked={contentsSettings.includeTof}
                onChange={(e) =>
                  onChangeContentsSettings({
                    ...contentsSettings,
                    includeTof: e.target.checked,
                  })
                }
                className="mt-1 rounded-sm border-border-default text-light-primary focus:ring-light-primary shrink-0"
              />
            </label>
          </div>

          <div className="pt-space-4">
            <label className="flex items-start justify-between gap-space-4 cursor-pointer">
              <span className="flex flex-col gap-space-1">
                <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  List of tables
                </span>
                <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                  Separate section compiled from captioned tables (
                  <code className="font-code text-code-md">{'{#tbl-*}'}</code>).
                </span>
              </span>
              <input
                type="checkbox"
                checked={contentsSettings.includeLot}
                onChange={(e) =>
                  onChangeContentsSettings({
                    ...contentsSettings,
                    includeLot: e.target.checked,
                  })
                }
                className="mt-1 rounded-sm border-border-default text-light-primary focus:ring-light-primary shrink-0"
              />
            </label>
          </div>
        </div>
      </div>
    );
  }

  if (activeSection.type === 'revisions') {
    return (
      <div
        id="revisions-panel"
        className="mx-9 flex-1 min-h-0 irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md p-space-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col gap-space-4"
      >
        <div className="shrink-0 flex items-center justify-between gap-space-4 pb-space-3 border-b border-border-subtle dark:border-dark-surface-muted">
          <div>
            <h2 className="font-headline text-headline-sm text-light-deep dark:text-dark-deep">
              Revision history
            </h2>
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
              Controlled change log printed in the back matter.
            </p>
          </div>
          <label className="inline-flex items-center gap-space-2 min-h-space-11 cursor-pointer">
            <input
              id="rev-include-pdf"
              type="checkbox"
              checked={revIncludePdf}
              onChange={(e) => onToggleRevIncludePdf(e.target.checked)}
              className="rounded-sm border-border-default text-light-primary focus:ring-light-primary"
            />
            <span className="text-label-lg text-light-deep dark:text-dark-deep">
              Include in PDF
            </span>
          </label>
        </div>

        <div className="flex-1 min-h-0 border border-border-subtle dark:border-dark-surface-muted rounded-sm overflow-auto">
          <table className="w-full text-left border-collapse text-body-md">
            <thead className="sticky top-0 z-10">
              <tr className="bg-light-canvas dark:bg-dark-canvas border-b border-border-subtle dark:border-dark-surface-muted text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                <th className="px-space-3 py-space-2">Version</th>
                <th className="px-space-3 py-space-2">Date</th>
                <th className="px-space-3 py-space-2">Type</th>
                <th className="px-space-3 py-space-2">Summary</th>
                <th className="px-space-3 py-space-2">Approver</th>
                <th className="px-space-2 py-space-2 w-10 text-right">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle dark:divide-dark-surface-muted">
              {revisionRows.map((row, idx) => (
                <tr key={idx}>
                  <td className="px-space-2 py-space-2 w-24">
                    <input
                      type="text"
                      value={row.version}
                      placeholder="v0.1.0"
                      aria-label="Revision version"
                      onChange={(e) => {
                        const next = [...revisionRows];
                        next[idx] = { ...next[idx], version: e.target.value };
                        onChangeRevisionRows(next);
                      }}
                      className="w-full min-w-0 min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm font-code text-code-md text-light-on-surface dark:text-dark-on-surface"
                    />
                  </td>
                  <td className="px-space-2 py-space-2 w-32">
                    <input
                      type="text"
                      value={row.date}
                      placeholder="YYYY-MM-DD"
                      aria-label="Revision date"
                      onChange={(e) => {
                        const next = [...revisionRows];
                        next[idx] = { ...next[idx], date: e.target.value };
                        onChangeRevisionRows(next);
                      }}
                      className="w-full min-w-0 min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm font-code text-code-md text-light-on-surface dark:text-dark-on-surface"
                    />
                  </td>
                  <td className="px-space-2 py-space-2 w-24">
                    <input
                      type="text"
                      value={row.type}
                      placeholder="Minor"
                      aria-label="Revision type"
                      onChange={(e) => {
                        const next = [...revisionRows];
                        next[idx] = { ...next[idx], type: e.target.value };
                        onChangeRevisionRows(next);
                      }}
                      className="w-full min-w-0 min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
                    />
                  </td>
                  <td className="px-space-2 py-space-2">
                    <input
                      type="text"
                      value={row.summary}
                      placeholder="Summary of changes"
                      aria-label="Revision summary"
                      onChange={(e) => {
                        const next = [...revisionRows];
                        next[idx] = { ...next[idx], summary: e.target.value };
                        onChangeRevisionRows(next);
                      }}
                      className="w-full min-w-0 min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
                    />
                  </td>
                  <td className="px-space-2 py-space-2 w-28">
                    <input
                      type="text"
                      value={row.approver}
                      placeholder="Approver"
                      aria-label="Revision approver"
                      onChange={(e) => {
                        const next = [...revisionRows];
                        next[idx] = { ...next[idx], approver: e.target.value };
                        onChangeRevisionRows(next);
                      }}
                      className="w-full min-w-0 min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
                    />
                  </td>
                  <td className="px-space-2 py-space-2 text-right w-10">
                    <button
                      type="button"
                      title="Remove revision"
                      aria-label="Remove revision"
                      onClick={() => {
                        onRequestConfirm({
                          title: 'Remove revision entry',
                          message: `Remove "${row.version || 'this revision entry'}" from the revision history?`,
                          confirmLabel: 'Remove',
                          onConfirm: () => {
                            const next = [...revisionRows];
                            next.splice(idx, 1);
                            onChangeRevisionRows(next);
                          },
                        });
                      }}
                      className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-sm text-text-muted hover:text-status-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg transition-colors duration-state-change"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="shrink-0">
          <button
            id="btn-add-revision"
            type="button"
            onClick={() => {
              const today = new Date().toISOString().slice(0, 10);
              const ver = (cover['cov-version'] || 'v0.3.0').trim();
              onChangeRevisionRows([
                { version: ver, date: today, type: 'Minor', summary: '', approver: '' },
                ...revisionRows,
              ]);
            }}
            className="min-h-space-11 px-space-4 bg-light-surface dark:bg-dark-surface rounded-sm border border-border-default dark:border-dark-surface-muted text-label-lg text-light-primary dark:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint hover:border-light-primary/40 dark:hover:border-dark-primary/40 active:scale-[0.98] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] transition-colors duration-state-change inline-flex items-center gap-space-2"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Add revision</span>
          </button>
        </div>
      </div>
    );
  }

  if (activeSection.type === 'backpage') {
    return (
      <div
        id="backpage-panel"
        className="mx-9 flex-1 min-h-0 overflow-y-auto irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md p-space-6 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex flex-col gap-space-4"
      >
        <div className="shrink-0 flex items-center justify-between gap-space-4 pb-space-3 border-b border-border-subtle dark:border-dark-surface-muted">
          <div>
            <h2 className="font-headline text-headline-sm text-light-deep dark:text-dark-deep">
              Back page &amp; colophon
            </h2>
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
              Closing page with controlled document notice and verification hash.
            </p>
          </div>
          <label className="inline-flex items-center gap-space-2 min-h-space-11 cursor-pointer">
            <input
              id="back-include-pdf"
              type="checkbox"
              checked={backpageSettings.includeInPdf}
              onChange={(e) =>
                onChangeBackpageSettings({
                  ...backpageSettings,
                  includeInPdf: e.target.checked,
                })
              }
              className="rounded-sm border-border-default text-light-primary focus:ring-light-primary"
            />
            <span className="text-label-lg text-light-deep dark:text-dark-deep">
              Include in PDF
            </span>
          </label>
        </div>

        <div
          className={`flex flex-col gap-space-4 transition-opacity duration-state-change ${
            backpageSettings.includeInPdf ? '' : 'opacity-50 pointer-events-none'
          }`}
        >
          <div className="flex flex-col gap-space-1">
            <label
              htmlFor="back-notice"
              className="text-label-lg text-light-on-surface dark:text-dark-on-surface"
            >
              Controlled document notice
            </label>
            <input
              id="back-notice"
              type="text"
              disabled={!backpageSettings.includeInPdf}
              value={backpageSettings.notice}
              onChange={(e) =>
                onChangeBackpageSettings({ ...backpageSettings, notice: e.target.value })
              }
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px]"
            />
          </div>

          <label className="inline-flex items-center gap-space-2 min-h-space-11 cursor-pointer">
            <input
              id="back-include-colophon"
              type="checkbox"
              disabled={!backpageSettings.includeInPdf}
              checked={backpageSettings.includeColophon}
              onChange={(e) =>
                onChangeBackpageSettings({
                  ...backpageSettings,
                  includeColophon: e.target.checked,
                })
              }
              className="rounded-sm border-border-default text-light-primary focus:ring-light-primary"
            />
            <span className="text-body-md text-light-on-surface dark:text-dark-on-surface">
              Include Irvantri Standards colophon and document hash on back cover
            </span>
          </label>
        </div>
      </div>
    );
  }

  // Default: Prose Markdown Editor
  return (
    <div id="prose-editor-panel" className="relative flex-1 min-h-0 flex flex-col gap-space-4">
      <div className="relative flex-1 min-h-[220px] flex flex-col bg-transparent pt-space-1 pb-space-4">
        <div
          id="editor-body-wrap"
          ref={bodyWrapRef}
          onMouseMove={(e) => {
            if (slashOpen || !textareaRef.current) return;
            isPointerInEditorRef.current = true;
            const rect = textareaRef.current.getBoundingClientRect();
            const lh = parseFloat(getComputedStyle(textareaRef.current).lineHeight) || 26;
            const maxLines = Math.max(
              1,
              Math.ceil(textareaRef.current.scrollHeight / lh)
            );
            const rawIdx = Math.floor(
              (e.clientY - rect.top + textareaRef.current.scrollTop) / lh
            );
            hoveredLineIdxRef.current = Math.max(0, Math.min(maxLines - 1, rawIdx));
            updateActiveLineTrigger();
          }}
          onMouseLeave={() => {
            isPointerInEditorRef.current = false;
            updateActiveLineTrigger();
          }}
          className="relative flex-1 min-h-0 flex items-stretch gap-space-2"
        >
          <div className="relative w-7 shrink-0 self-stretch">
            <button
              ref={slashBtnRef}
              id="btn-slash-trigger"
              type="button"
              aria-label="Insert block at current line"
              aria-expanded={slashOpen}
              title="Insert block (/)"
              style={{ top: `${slashBtnTop}px` }}
              onClick={(e) => {
                e.stopPropagation();
                setSlashMode('gutter');
                setSlashMenuPos({ top: slashBtnTop + 32, left: 0 });
                setSlashOpen((prev) => !prev);
              }}
              className={`absolute left-0 z-20 w-7 h-7 rounded-sm bg-transparent border border-transparent text-text-muted/70 dark:text-dark-on-surface-muted/70 hover:text-light-primary dark:hover:text-dark-primary hover:bg-light-surface-muted dark:hover:bg-dark-surface-muted hover:border-border-subtle dark:hover:border-dark-surface-muted focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[3px] items-center justify-center transition-colors duration-state-change ${
                showSlashBtn || slashOpen ? 'inline-flex' : 'hidden'
              }`}
            >
              <PlusIcon className="w-4 h-4" />
            </button>
          </div>

          {showLineNumbers && (
            <div
              ref={lineNumbersRef}
              id="editor-line-numbers"
              aria-hidden="true"
              className="select-none text-right font-code text-code-md text-text-muted dark:text-dark-on-surface-muted pr-space-3 border-r border-border-subtle dark:border-dark-surface-muted shrink-0 tabular-nums overflow-hidden flex flex-col"
            >
              {activeSection.body.split('\n').map((_, idx) => (
                <div
                  key={idx}
                  style={{
                    height: `${lineHeights[idx] || 26}px`,
                    lineHeight: '26px',
                  }}
                >
                  {idx + 1}
                </div>
              ))}
            </div>
          )}

          <textarea
            ref={textareaRef}
            id="section-textarea"
            aria-label="Section Markdown content"
            placeholder="Write in Markdown, or type / to insert a table, callout, figure and more."
            wrap={autoWrap ? 'soft' : 'off'}
            value={activeSection.body}
            onChange={(e) => {
              const val = e.target.value;
              onChangeProseBody(val);
              const ta = e.target;
              const pos = ta.selectionStart || 0;
              const nativeEvt = e.nativeEvent as InputEvent;
              const justTypedSlash =
                pos > 0 &&
                val[pos - 1] === '/' &&
                (nativeEvt.data === '/' || nativeEvt.inputType === 'insertText') &&
                (pos === 1 || /[\s\n]/.test(val[pos - 2]));

              if (justTypedSlash) {
                setSlashCharIndex(pos - 1);
                const topPx = Math.max(0, getCursorYOffset() - ta.scrollTop);
                const rawLeft = ta.offsetLeft + getCursorXOffset(pos - 1) - ta.scrollLeft;
                const maxLeft = Math.max(0, (bodyWrapRef.current?.clientWidth || 640) - 320);
                setSlashBtnTop(topPx);
                setSlashMenuPos({
                  top: topPx + 32,
                  left: Math.max(0, Math.min(maxLeft, rawLeft)),
                });
                setSlashMode('slash');
                setSlashOpen(true);
              } else if (slashOpen && slashMode === 'slash') {
                setSlashOpen(false);
              }
            }}
            onFocus={updateActiveLineTrigger}
            onClick={updateActiveLineTrigger}
            onKeyUp={updateActiveLineTrigger}
            onScroll={(e) => {
              if (lineNumbersRef.current) {
                lineNumbersRef.current.scrollTop = e.currentTarget.scrollTop;
              }
              updateActiveLineTrigger();
            }}
            onBlur={() => {
              setTimeout(() => {
                if (
                  !isPointerInEditorRef.current &&
                  !slashOpen &&
                  document.activeElement !== slashBtnRef.current
                ) {
                  setShowSlashBtn(false);
                }
              }, 120);
            }}
            className={`flex-1 min-w-0 h-full overflow-y-auto bg-transparent border-0 focus:outline-none focus:ring-0 p-0 text-body-lg leading-relaxed text-light-on-surface dark:text-dark-on-surface placeholder:text-text-muted resize-none font-body ${
              autoWrap ? '' : 'whitespace-pre overflow-x-auto'
            }`}
          />

          <div
            aria-hidden="true"
            className={showLineNumbers ? 'w-14 shrink-0' : 'w-7 shrink-0'}
          />

          {slashOpen && (
            <div
              ref={slashMenuRef}
              id="slash-menu"
              role="menu"
              aria-label="Insert document block"
              style={{ top: `${slashMenuPos.top}px`, left: `${slashMenuPos.left}px` }}
              className="absolute z-30 w-80 bg-light-surface dark:bg-dark-surface border border-border-default dark:border-dark-surface-muted rounded-md shadow-[0_8px_24px_rgba(15,23,42,0.08)] p-space-2 flex flex-col gap-space-1"
            >
              <p className="px-space-2 py-space-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                Blocks
              </p>
              <button
                type="button"
                role="menuitem"
                onClick={() => insertSlashSnippet('table')}
                className="w-full min-h-space-11 px-space-3 flex items-center gap-space-3 rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
              >
                <svg
                  className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.5"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M3.375 19.5h17.25m-17.25 0a1.125 1.125 0 0 1-1.125-1.125M3.375 19.5h7.5c.621 0 1.125-.504 1.125-1.125m-9.75 0V5.625m0 12.75v-1.5c0-.621.504-1.125 1.125-1.125m18.375 2.625V5.625m0 12.75c0 .621-.504 1.125-1.125 1.125m1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125m0 3.75h-7.5A1.125 1.125 0 0 1 12 18.375m9.75-12.75c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125m19.5 0v1.5c0 .621-.504 1.125-1.125 1.125M2.25 5.625v1.5c0 .621.504 1.125 1.125 1.125m0 0h17.25m-17.25 0h7.5c.621 0 1.125.504 1.125 1.125"
                  />
                </svg>
                <span className="flex flex-col">
                  <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Table with caption
                  </span>
                  <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                    Numbered table and caption ID
                  </span>
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => insertSlashSnippet('callout')}
                className="w-full min-h-space-11 px-space-3 flex items-center gap-space-3 rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
              >
                <svg
                  className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.5"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m11.25 11.25.041-.02a.75.75 0 0 1 1.063.852l-.708 2.836a.75.75 0 0 0 1.063.853l.041-.021M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-3.75h.008v.008H12V8.25Z"
                  />
                </svg>
                <span className="flex flex-col">
                  <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Callout
                  </span>
                  <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                    Note, Tip, Important, or Warning
                  </span>
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => insertSlashSnippet('clause')}
                className="w-full min-h-space-11 px-space-3 flex items-center gap-space-3 rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
              >
                <svg
                  className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.5"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M8.242 5.992h12m-12 6.003H20.24m-12 5.999h12"
                  />
                </svg>
                <span className="flex flex-col">
                  <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Requirement clause
                  </span>
                  <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                    Numbered normative clause
                  </span>
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => insertSlashSnippet('signoff')}
                className="w-full min-h-space-11 px-space-3 flex items-center gap-space-3 rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
              >
                <svg
                  className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.5"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L6.832 19.82a4.5 4.5 0 0 1-1.897 1.13l-2.685.8.8-2.685a4.5 4.5 0 0 1 1.13-1.897L16.863 4.487Zm0 0L19.5 7.125"
                  />
                </svg>
                <span className="flex flex-col">
                  <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Sign-off block
                  </span>
                  <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                    Formal approval signature fields
                  </span>
                </span>
              </button>

              <p className="px-space-2 pt-space-2 pb-space-1 text-label-sm text-text-muted dark:text-dark-on-surface-muted border-t border-border-subtle dark:border-dark-surface-muted">
                References
              </p>
              <button
                type="button"
                role="menuitem"
                onClick={() => insertSlashSnippet('xref')}
                className="w-full min-h-space-11 px-space-3 flex items-center gap-space-3 rounded-sm text-left hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint"
              >
                <svg
                  className="w-5 h-5 text-light-primary dark:text-dark-primary shrink-0"
                  xmlns="http://www.w3.org/2000/svg"
                  fill="none"
                  viewBox="0 0 24 24"
                  strokeWidth="1.5"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244"
                  />
                </svg>
                <span className="flex flex-col">
                  <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Cross-reference
                  </span>
                  <span className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
                    Link to a table, figure, or section
                  </span>
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
