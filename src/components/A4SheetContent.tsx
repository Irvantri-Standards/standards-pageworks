import {
  BackpageSettings,
  DistributionRow,
  DocumentCover,
  DocumentSection,
  RevisionRow,
} from '../types/pageworks';
import { getCopyrightLine, getCoverMetaFields } from '../utils/documentFrame';
import { CrossReferenceIndex, getAppendixLetter } from '../utils/crossReferences';
import { ExpandedA4Page } from '../utils/markdownTable';
import {
  InlineRenderContext,
  LandscapeTableStage,
  renderMarkdownToA4Nodes,
} from './A4MarkdownRenderer';
import { DocStatusBadge, DocStatusBanner } from './A4PageFrame';
import { ParentLockup } from './Icons';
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
  const covVer = (cover['cov-version'] || 'v0.1.0').trim();
  const covStatus = (cover['cov-status'] || 'Draft').trim();
  const covCategory = (cover['cov-category'] || 'Procedure').trim();
  const covDate = (cover['cov-date'] || '—').trim();
  const covNextReview = (cover['cov-next-review'] || '—').trim();
  const covClass = (cover['cov-classification'] || 'Internal').trim();
  const covWaiver = Boolean(cover['cov-waiver']);
  const copyright = getCopyrightLine(covDate);

  if (sec.type === 'form') {
    // TPL-E01-06 cover (E01 §5.1): lockup and status badge, E02 banner, eyebrow,
    // Display title and subtitle, then the ruled 3 × 2 metadata panel at the foot.
    return (
      <div className="pw-doc-cover">
        <header className="pw-doc-chead">
          <ParentLockup className="pw-doc-cover-lockup" />
          <div className="pw-doc-chead-right">
            <DocStatusBadge status={covStatus} />
            {covWaiver && <span className="pw-doc-badge pw-doc-tone-neutral">Waiver applied</span>}
          </div>
        </header>
        <DocStatusBanner status={covStatus} version={covVer} />
        <div className="pw-doc-titles">
          <div className="pw-doc-eyebrow">{covCategory}</div>
          <h2 className="pw-doc-dtitle">{covTitle}</h2>
          {covSubtitle && <p className="pw-doc-dsub">{covSubtitle}</p>}
        </div>
        <div className="pw-doc-panel">
          <dl>
            {getCoverMetaFields(cover).map((f) => (
              <div key={f.label}>
                <dt>{f.label}</dt>
                <dd className={f.mono ? 'pw-doc-mono' : undefined}>{f.value}</dd>
              </div>
            ))}
          </dl>
          <p className="pw-doc-cfoot">{copyright}</p>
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
    // TPL-E01-06 back page (E05 §5.8.6): lockup and copyright at the foot, no frame.
    const meta = [
      covClass !== '—' ? `Classification: ${covClass}` : '',
      covNextReview !== '—' ? `Next review: ${covNextReview}` : '',
    ]
      .filter(Boolean)
      .join(' · ');
    return (
      <div className="pw-doc-back">
        <ParentLockup className="pw-doc-back-lockup" />
        {meta && <p>{meta}</p>}
        {backpageSettings.notice && <p>{backpageSettings.notice}</p>}
        <p>{copyright}</p>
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
