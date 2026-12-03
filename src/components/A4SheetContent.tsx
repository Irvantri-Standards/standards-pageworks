import {
  BackpageSettings,
  DistributionRow,
  DocumentCover,
  DocumentSection,
  RevisionRow,
} from '../types/pageworks';
import { CrossReferenceIndex, getAppendixLetter } from '../utils/crossReferences';
import { ExpandedA4Page } from '../utils/markdownTable';
import {
  InlineRenderContext,
  LandscapeTableStage,
  renderMarkdownToA4Nodes,
} from './A4MarkdownRenderer';
// One A4 sheet's content (cover, distribution, contents, prose, revisions,
// back page). Used by `A4PreviewPane`, `ExportDialog` print output, and the
// Workspace preview rail.

export function A4SheetContent({
  sec,
  sections,
  cover,
  distributionRows,
  revisionRows,
  backpageSettings,
  pageSlice,
  pageKey,
  expandedPages,
  xrefIndex,
  isPrintMode = false,
  onSelectSection,
}: {
  sec: DocumentSection;
  sections: DocumentSection[];
  cover: DocumentCover;
  distributionRows: DistributionRow[];
  revisionRows: RevisionRow[];
  backpageSettings: BackpageSettings;
  pageSlice?: ExpandedA4Page['slice'];
  pageKey?: string;
  expandedPages?: ExpandedA4Page[];
  xrefIndex?: CrossReferenceIndex;
  isPrintMode?: boolean;
  onSelectSection?: (sectionId: string) => void;
}) {
  const covTitle = (cover['cov-title'] || 'Untitled Document').trim();
  const covSubtitle = (cover['cov-subtitle'] || '').trim();
  const covId = (cover['cov-id'] || 'DOC-000').trim();
  const covVer = (cover['cov-version'] || 'v0.1.0').trim();
  const covStatus = (cover['cov-status'] || 'Draft').trim();
  const covCategory = (cover['cov-category'] || 'Procedure').trim();
  const covDate = (cover['cov-date'] || '—').trim();
  const covNextReview = (cover['cov-next-review'] || '—').trim();
  const covOwner = (cover['cov-owner'] || '—').trim();
  const covApprover = (cover['cov-approver'] || 'Pending Approver').trim();
  const covClass = (cover['cov-classification'] || 'Internal').trim();
  const covWaiver = Boolean(cover['cov-waiver']);

  if (sec.type === 'form') {
    const statusTone =
      covStatus === 'Approved'
        ? 'bg-light-informative-bg text-light-on-informative-bg'
        : covStatus === 'Deprecated'
          ? 'bg-light-danger-bg text-light-on-danger-bg'
          : 'bg-light-surface-tint text-light-primary';

    return (
      <div className="flex-1 flex flex-col justify-between gap-space-4">
        <div className="flex flex-col gap-space-4">
          <div className="flex items-center justify-between gap-space-2">
            <span
              className={`inline-flex items-center px-space-3 py-space-1 rounded-sm ${statusTone} text-label-sm`}
            >
              {covStatus}
            </span>
            {covWaiver && (
              <span className="inline-flex items-center px-space-3 py-space-1 rounded-sm bg-light-surface-muted text-light-deep text-label-sm">
                Waiver Applied
              </span>
            )}
          </div>
          <div className="border-t-2 border-brand-accent pt-space-4 flex flex-col gap-space-2">
            <span className="font-code text-code-md text-light-primary uppercase tracking-wider">
              {covCategory}
            </span>
            <h2 className="font-headline text-headline-lg text-light-deep text-balance">
              {covTitle}
            </h2>
            {covSubtitle && <p className="text-body-md text-text-muted">{covSubtitle}</p>}
          </div>
        </div>

        <div className="flex flex-col gap-space-3">
          <div className="p-space-4 bg-light-surface-muted border border-border-subtle rounded-sm grid grid-cols-2 gap-x-space-4 gap-y-space-3 text-body-md">
            <div>
              <span className="text-label-sm text-text-muted block uppercase">Identifier</span>
              <span className="font-code text-code-md text-light-deep">{covId}</span>
            </div>
            <div>
              <span className="text-label-sm text-text-muted block uppercase">Version</span>
              <span className="font-code text-code-md text-light-deep">{covVer}</span>
            </div>
            <div>
              <span className="text-label-sm text-text-muted block uppercase">Status</span>
              <span>{covStatus}</span>
            </div>
            <div>
              <span className="text-label-sm text-text-muted block uppercase">
                Effective Date
              </span>
              <span className="font-code text-code-md">{covDate}</span>
            </div>
            <div>
              <span className="text-label-sm text-text-muted block uppercase">Owner</span>
              <span>{covOwner}</span>
            </div>
            <div>
              <span className="text-label-sm text-text-muted block uppercase">Approver</span>
              <span>{covApprover}</span>
            </div>
            <div>
              <span className="text-label-sm text-text-muted block uppercase">
                Classification
              </span>
              <span>{covClass}</span>
            </div>
            <div>
              <span className="text-label-sm text-text-muted block uppercase">
                Next Review
              </span>
              <span className="font-code text-code-md">{covNextReview}</span>
            </div>
          </div>
          <p className="text-label-sm text-text-muted">
            © 2026 Irvantri Standards Pte. Ltd. All rights reserved.
          </p>
        </div>
      </div>
    );
  }

  if (sec.type === 'prose') {
    const inlineCtx: InlineRenderContext = {
      xrefIndex,
      isPrintMode,
      onSelectSection,
    };
    if (pageSlice?.kind === 'landscape-table') {
      return <LandscapeTableStage landscape={pageSlice.landscape} inlineCtx={inlineCtx} />;
    }
    const heading = sec.num ? `${sec.num}. ${sec.label}` : sec.label;
    const bodyMd = pageSlice?.kind === 'prose' ? pageSlice.markdown : sec.body;
    const showHeading = pageSlice?.kind === 'prose' ? pageSlice.showSectionHeading : true;
    const tableStart = pageSlice?.kind === 'prose' ? pageSlice.tableStartIndex : 0;
    const sliceCounters = pageKey ? xrefIndex?.sliceCounters.get(pageKey) : undefined;
    const appendixLetter = sliceCounters?.appendixLetter ?? getAppendixLetter(sec);
    const chapterPrefix = appendixLetter || (sec.num ? sec.num.trim() : null);
    return (
      <>
        {showHeading && (
          <h2 className="font-headline text-headline-lg text-light-deep text-balance">
            {heading}
          </h2>
        )}
        {renderMarkdownToA4Nodes(bodyMd, tableStart, {
          xrefIndex,
          isPrintMode,
          onSelectSection,
          chapterPrefix,
          appendixLetter,
          sliceCounters,
        })}
      </>
    );
  }

  if (sec.type === 'auto') {
    const tocItems = sections.filter((s) => s.group === 'chapters' || s.id === 'appA');
    const resolvePageNum = (targetId: string, fallback: number) => {
      if (!expandedPages) return fallback;
      const found = expandedPages.find((p) => p.sec.id === targetId);
      return found ? found.pageNum : fallback;
    };
    return (
      <>
        <h2 className="font-headline text-headline-lg text-light-deep">{sec.label}</h2>
        <div className="flex flex-col gap-space-2 text-body-md text-light-on-surface">
          {tocItems.map((s) => (
            <div
              key={s.id}
              className="flex items-center justify-between border-b border-border-subtle pb-1"
            >
              <span>{s.num ? `${s.num}. ${s.label}` : s.label}</span>
              <span className="font-code text-code-md text-text-muted tabular-nums">
                p. {resolvePageNum(s.id, sections.indexOf(s) + 1)}
              </span>
            </div>
          ))}
        </div>
      </>
    );
  }

  if (sec.type === 'distribution') {
    return (
      <>
        <h2 className="font-headline text-headline-lg text-light-deep">{sec.label}</h2>
        <div className="border border-border-subtle rounded-sm overflow-hidden">
          <div className="grid grid-cols-3 text-label-sm text-light-deep bg-light-surface-muted px-space-3 py-space-2">
            <span>Recipient</span>
            <span>Role</span>
            <span>Department</span>
          </div>
          {distributionRows.length > 0 ? (
            distributionRows.map((r, rIdx) => (
              <div
                key={rIdx}
                className="grid grid-cols-3 text-body-md px-space-3 py-space-2 border-t border-border-subtle"
              >
                <span>{r.name || '—'}</span>
                <span>{r.role || '—'}</span>
                <span>{r.org || '—'}</span>
              </div>
            ))
          ) : (
            <p className="text-body-md text-text-muted px-space-3 py-space-2 border-t border-border-subtle">
              No recipients added.
            </p>
          )}
        </div>
      </>
    );
  }

  if (sec.type === 'revisions') {
    return (
      <>
        <h2
          id={isPrintMode ? 'rev' : undefined}
          data-anchor-id="rev"
          className="font-headline text-headline-lg text-light-deep"
        >
          {sec.label}
        </h2>
        <div
          id={isPrintMode ? 'tbl-history' : undefined}
          data-anchor-id="tbl-history"
          className="border border-border-subtle rounded-sm overflow-hidden"
        >
          <div className="grid grid-cols-4 text-label-sm text-light-deep bg-light-surface-muted px-space-3 py-space-2">
            <span>Version</span>
            <span>Date</span>
            <span>Summary</span>
            <span>Approver</span>
          </div>
          {revisionRows.length > 0 ? (
            revisionRows.map((r, rIdx) => (
              <div
                key={rIdx}
                className="grid grid-cols-4 text-body-md px-space-3 py-space-2 border-t border-border-subtle gap-space-2"
              >
                <span className="font-code text-code-md">{r.version || '—'}</span>
                <span className="font-code text-code-md">{r.date || '—'}</span>
                <span>{r.summary || '—'}</span>
                <span>{r.approver || '—'}</span>
              </div>
            ))
          ) : (
            <p className="text-body-md text-text-muted px-space-3 py-space-2 border-t border-border-subtle">
              No revisions recorded.
            </p>
          )}
        </div>
      </>
    );
  }

  if (sec.type === 'backpage') {
    return (
      <div className="flex-1 flex flex-col justify-end gap-space-4 pb-space-6">
        <div className="border-t border-border-subtle pt-space-4 flex flex-col gap-space-1">
          <span className="text-label-lg text-light-deep">Irvantri Standards</span>
          <span className="font-code text-code-md text-text-muted">
            {covId} · {covVer} · {covClass}
          </span>
          {backpageSettings.notice && (
            <p className="text-body-md text-text-muted mt-space-1">{backpageSettings.notice}</p>
          )}
          <p className="text-body-md text-text-muted mt-space-2">
            © 2026 Irvantri Standards Pte. Ltd. All rights reserved.
          </p>
        </div>
      </div>
    );
  }

  return (
    <>
      <h2 className="font-headline text-headline-lg text-light-deep">{sec.label}</h2>
      <p className="text-body-md text-text-muted">
        Controlled {sec.label.toLowerCase()} block compiled from document metadata.
      </p>
    </>
  );
}
