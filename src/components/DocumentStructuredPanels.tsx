import React from 'react';
import {
  BackpageSettings,
  ConfirmDialogConfig,
  ContentsSettings,
  DistributionRow,
  DocumentCover,
  RevisionRow,
} from '../types/pageworks';
import { CustomSelect } from './CustomSelect';
import { ListBulletIcon, PlusIcon, TrashIcon } from './Icons';

const TOC_DEPTH_OPTIONS = [
  { value: 'Chapters only (H1)', label: 'Chapters only' },
  {
    value: 'Chapters & H2 sections (E05 default)',
    label: 'Chapters & subsections',
  },
  { value: 'Full depth (H1–H3)', label: 'Full depth' },
];

interface DistributionListPanelProps {
  distributionRows: DistributionRow[];
  onChangeDistributionRows: (rows: DistributionRow[]) => void;
  distIncludePdf: boolean;
  onToggleDistIncludePdf: (checked: boolean) => void;
  onRequestConfirm: (config: ConfirmDialogConfig) => void;
}

export function DistributionListPanel({
  distributionRows,
  onChangeDistributionRows,
  distIncludePdf,
  onToggleDistIncludePdf,
  onRequestConfirm,
}: DistributionListPanelProps) {
  return (
      <div
        id="distribution-panel"
        className="mx-1 sm:mx-9 flex-1 min-h-0 irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md p-space-6 shadow-card flex flex-col gap-space-4"
      >
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-space-4 pb-space-3 border-b border-border-subtle dark:border-dark-surface-muted">
          <div>
            <h2 className="font-headline text-headline-sm text-light-deep dark:text-dark-deep">
              Distribution List
            </h2>
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
              Controlled recipients included in the front sections distribution table.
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
          <table className="w-full min-w-[460px] text-left border-collapse text-body-md">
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
                      className="w-full min-w-0 min-h-space-11 md:min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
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
                      className="w-full min-w-0 min-h-space-11 md:min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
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
                      className="w-full min-w-0 min-h-space-11 md:min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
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
                          confirmLabel: 'Remove recipient',
                          onConfirm: () => {
                            const next = [...distributionRows];
                            next.splice(idx, 1);
                            onChangeDistributionRows(next);
                          },
                        });
                      }}
                      className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 min-w-space-11 md:min-h-9 md:min-w-9 inline-flex items-center justify-center rounded-sm text-text-muted hover:text-status-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg transition-colors duration-state-change"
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
            className="min-h-space-11 px-space-4 bg-light-surface dark:bg-dark-surface rounded-sm border border-border-default dark:border-dark-surface-muted text-label-lg text-light-primary dark:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint hover:border-light-primary/40 dark:hover:border-dark-primary/40 active:scale-[0.98] focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change inline-flex items-center gap-space-2"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Add recipient</span>
          </button>
        </div>
      </div>
    );
}

interface ContentsSettingsPanelProps {
  contentsSettings: ContentsSettings;
  onChangeContentsSettings: (next: ContentsSettings) => void;
}

export function ContentsSettingsPanel({
  contentsSettings,
  onChangeContentsSettings,
}: ContentsSettingsPanelProps) {
  return (
      <div
        id="contents-panel"
        className="mx-1 sm:mx-9 flex-1 min-h-0 overflow-y-auto irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md p-space-6 shadow-card flex flex-col gap-space-5"
      >
        <div className="flex items-start gap-space-3">
          <ListBulletIcon className="w-6 h-6 text-light-primary dark:text-dark-primary mt-0.5" />
          <div className="flex flex-col gap-space-1">
            <h2 className="font-headline text-headline-sm text-light-deep dark:text-dark-deep">
              Table of Contents
            </h2>
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
              Compiled automatically from live A4 pagination and PDF export. Each enabled list renders as its own front section.
            </p>
          </div>
        </div>

        <div className="flex flex-col divide-y divide-border-subtle dark:divide-dark-surface-muted border-t border-border-subtle dark:border-dark-surface-muted">
          <div className="py-space-4 flex flex-col gap-space-3">
            <label className="flex items-start justify-between gap-space-4 cursor-pointer">
              <span className="flex flex-col gap-space-1">
                <span className="text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  Table of Contents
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
            <div className="flex flex-wrap items-center justify-between gap-space-4 pl-space-1">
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
                  List of Figures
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
                  List of Tables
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

interface RevisionHistoryPanelProps {
  cover: DocumentCover;
  revisionRows: RevisionRow[];
  onChangeRevisionRows: (rows: RevisionRow[]) => void;
  revIncludePdf: boolean;
  onToggleRevIncludePdf: (checked: boolean) => void;
  onRequestConfirm: (config: ConfirmDialogConfig) => void;
}

export function RevisionHistoryPanel({
  cover,
  revisionRows,
  onChangeRevisionRows,
  revIncludePdf,
  onToggleRevIncludePdf,
  onRequestConfirm,
}: RevisionHistoryPanelProps) {
  return (
      <div
        id="revisions-panel"
        className="mx-1 sm:mx-9 flex-1 min-h-0 irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md p-space-6 shadow-card flex flex-col gap-space-4"
      >
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-space-4 pb-space-3 border-b border-border-subtle dark:border-dark-surface-muted">
          <div>
            <h2 className="font-headline text-headline-sm text-light-deep dark:text-dark-deep">
              Revision History
            </h2>
            <p className="text-body-md text-text-muted dark:text-dark-on-surface-muted">
              Controlled change log printed in the back sections.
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
          <table className="w-full min-w-[580px] text-left border-collapse text-body-md">
            <thead className="sticky top-0 z-10">
              <tr className="bg-light-canvas dark:bg-dark-canvas border-b border-border-subtle dark:border-dark-surface-muted text-label-sm text-text-muted dark:text-dark-on-surface-muted">
                <th className="px-space-3 py-space-2">Version</th>
                <th className="px-space-3 py-space-2">Date</th>
                <th className="px-space-3 py-space-2">Type</th>
                <th className="px-space-3 py-space-2">Summary of changes</th>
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
                      className="w-full min-w-0 min-h-space-11 md:min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm font-code text-code-md text-light-on-surface dark:text-dark-on-surface"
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
                      className="w-full min-w-0 min-h-space-11 md:min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm font-code text-code-md text-light-on-surface dark:text-dark-on-surface"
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
                      className="w-full min-w-0 min-h-space-11 md:min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
                    />
                  </td>
                  <td className="px-space-2 py-space-2">
                    <input
                      type="text"
                      value={row.summary}
                      placeholder="Summary of changes"
                      aria-label="Summary of changes"
                      onChange={(e) => {
                        const next = [...revisionRows];
                        next[idx] = { ...next[idx], summary: e.target.value };
                        onChangeRevisionRows(next);
                      }}
                      className="w-full min-w-0 min-h-space-11 md:min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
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
                      className="w-full min-w-0 min-h-space-11 md:min-h-9 px-space-2 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface"
                    />
                  </td>
                  <td className="px-space-2 py-space-2 text-right w-10">
                    <button
                      type="button"
                      title="Remove revision"
                      aria-label="Remove revision"
                      onClick={() => {
                        onRequestConfirm({
                          title: 'Remove revision',
                          message: `Remove "${row.version || 'this revision entry'}" from the revision history?`,
                          confirmLabel: 'Remove revision',
                          onConfirm: () => {
                            const next = [...revisionRows];
                            next.splice(idx, 1);
                            onChangeRevisionRows(next);
                          },
                        });
                      }}
                      className="focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] min-h-space-11 min-w-space-11 md:min-h-9 md:min-w-9 inline-flex items-center justify-center rounded-sm text-text-muted hover:text-status-danger hover:bg-light-danger-bg dark:hover:bg-dark-danger-bg transition-colors duration-state-change"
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
              const ver = (cover['cov-version'] || '').trim();
              onChangeRevisionRows([
                { version: ver, date: today, type: 'Minor', summary: '', approver: '' },
                ...revisionRows,
              ]);
            }}
            className="min-h-space-11 px-space-4 bg-light-surface dark:bg-dark-surface rounded-sm border border-border-default dark:border-dark-surface-muted text-label-lg text-light-primary dark:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint hover:border-light-primary/40 dark:hover:border-dark-primary/40 active:scale-[0.98] focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px] transition-colors duration-state-change inline-flex items-center gap-space-2"
          >
            <PlusIcon className="w-4 h-4" />
            <span>Add revision</span>
          </button>
        </div>
      </div>
    );
}

interface BackpageSettingsPanelProps {
  backpageSettings: BackpageSettings;
  onChangeBackpageSettings: (next: BackpageSettings) => void;
}

export function BackpageSettingsPanel({
  backpageSettings,
  onChangeBackpageSettings,
}: BackpageSettingsPanelProps) {
  return (
      <div
        id="backpage-panel"
        className="mx-1 sm:mx-9 flex-1 min-h-0 overflow-y-auto irvantri-card-blue bg-light-surface dark:bg-dark-surface border border-border-subtle dark:border-dark-surface-muted rounded-md p-space-6 shadow-card flex flex-col gap-space-4"
      >
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-space-4 pb-space-3 border-b border-border-subtle dark:border-dark-surface-muted">
          <div>
            <h2 className="font-headline text-headline-sm text-light-deep dark:text-dark-deep">
              Back Page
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
              Notice
            </label>
            <input
              id="back-notice"
              type="text"
              disabled={!backpageSettings.includeInPdf}
              value={backpageSettings.notice}
              onChange={(e) =>
                onChangeBackpageSettings({ ...backpageSettings, notice: e.target.value })
              }
              className="min-h-space-11 px-space-3 bg-light-canvas dark:bg-dark-canvas border border-border-default dark:border-dark-surface-muted rounded-sm text-body-md text-light-on-surface dark:text-dark-on-surface focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary focus-visible:outline-offset-[1px]"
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
            <span
              title="Include Irvantri Standards colophon and document hash on back page"
              className="text-body-md text-light-on-surface dark:text-dark-on-surface"
            >
              Include colophon
            </span>
          </label>
        </div>
      </div>
    );
}
