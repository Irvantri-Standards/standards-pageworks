import { memo } from 'react';
import {
  BackpageSettings,
  DistributionRow,
  DocumentCover,
  DocumentSection,
  FigureAssetMap,
  RevisionRow,
} from '../types/pageworks';
import { ContentsRow, getContentsRows, getCopyrightLine, getCoverMetaFields } from '../utils/documentFrame';
import { CrossReferenceIndex, getAppendixLetter } from '../utils/crossReferences';
import {
  serializeReferencedAssets,
  serializeReferencedXrefs,
  serializeSliceCounters,
} from '../utils/flowCache';
import { ExpandedA4Page, findPageNumForLine } from '../utils/markdownTable';
import {
  InlineRenderContext,
  LandscapeTableStage,
  renderMarkdownToA4Nodes,
} from './A4MarkdownRenderer';
import { DocStatusBadge, DocStatusBanner } from './A4PageFrame';
import { ParentLockup } from './Icons';
import { coverDisplay, coverText, getWaiverDisclosure } from '../utils/coverFields';
// One A4 sheet's content (cover, distribution, contents, prose, revisions,
// back page). Used by `A4PreviewPane`, `ExportDialog` print output, and the
// Workspace preview rail.

interface A4SheetContentProps {
  sec: DocumentSection;
  sections: DocumentSection[];
  cover: DocumentCover;
  distributionRows: DistributionRow[];
  revisionRows: RevisionRow[];
  backpageSettings: BackpageSettings;
  assets?: FigureAssetMap;
  pageSlice?: ExpandedA4Page['slice'];
  pageKey?: string;
  expandedPages?: ExpandedA4Page[];
  xrefIndex?: CrossReferenceIndex;
  isPrintMode?: boolean;
  onSelectSection?: (sectionId: string) => void;
  /** Flow measurer only: tag Markdown blocks with their source lines. */
  trackLines?: boolean;
}

function areA4SheetContentPropsEqual(prev: A4SheetContentProps, next: A4SheetContentProps): boolean {
  if (
    prev.sec.type !== next.sec.type ||
    prev.isPrintMode !== next.isPrintMode ||
    prev.trackLines !== next.trackLines ||
    prev.onSelectSection !== next.onSelectSection
  ) {
    return false;
  }

  if (next.sec.type === 'prose') {
    if (
      prev.sec.group !== next.sec.group ||
      prev.sec.num !== next.sec.num ||
      prev.sec.label !== next.sec.label ||
      prev.pageKey !== next.pageKey
    ) {
      return false;
    }
    const prevSlice = prev.pageSlice;
    const nextSlice = next.pageSlice;
    if (prevSlice?.kind !== nextSlice?.kind) return false;
    if (nextSlice?.kind === 'landscape-table') {
      return prevSlice === nextSlice && prev.xrefIndex === next.xrefIndex;
    }
    const prevMd = prevSlice?.kind === 'prose' ? prevSlice.markdown : prev.sec.body;
    const nextMd = nextSlice?.kind === 'prose' ? nextSlice.markdown : next.sec.body;
    if (prevMd !== nextMd) return false;
    if (prevSlice?.kind === 'prose' && nextSlice?.kind === 'prose') {
      if (
        prevSlice.showSectionHeading !== nextSlice.showSectionHeading ||
        prevSlice.tableStartIndex !== nextSlice.tableStartIndex ||
        prevSlice.startLine !== nextSlice.startLine ||
        Boolean(prevSlice.continuesTable) !== Boolean(nextSlice.continuesTable)
      ) {
        return false;
      }
    }
    if (prev.xrefIndex !== next.xrefIndex) {
      const prevCounters = serializeSliceCounters(
        prev.pageKey ? prev.xrefIndex?.sliceCounters.get(prev.pageKey) : undefined
      );
      const nextCounters = serializeSliceCounters(
        next.pageKey ? next.xrefIndex?.sliceCounters.get(next.pageKey) : undefined
      );
      if (prevCounters !== nextCounters) return false;
      if (serializeReferencedXrefs(prevMd, prev.xrefIndex) !== serializeReferencedXrefs(nextMd, next.xrefIndex)) {
        return false;
      }
    }
    if (prev.assets !== next.assets) {
      if (serializeReferencedAssets(prevMd, prev.assets) !== serializeReferencedAssets(nextMd, next.assets)) {
        return false;
      }
    }
    return true;
  }

  if (next.sec.type === 'form') {
    return prev.cover === next.cover;
  }
  if (next.sec.type === 'distribution') {
    return prev.sec.label === next.sec.label && prev.distributionRows === next.distributionRows;
  }
  if (next.sec.type === 'revisions') {
    return prev.sec.label === next.sec.label && prev.revisionRows === next.revisionRows;
  }
  if (next.sec.type === 'backpage') {
    return prev.cover === next.cover && prev.backpageSettings === next.backpageSettings;
  }
  if (next.sec.type === 'auto') {
    return (
      prev.sec.label === next.sec.label &&
      prev.sections === next.sections &&
      prev.expandedPages === next.expandedPages
    );
  }
  return prev.sec.label === next.sec.label;
}

function A4SheetContentImpl({
  sec,
  sections,
  cover,
  distributionRows,
  revisionRows,
  backpageSettings,
  assets,
  pageSlice,
  pageKey,
  expandedPages,
  xrefIndex,
  isPrintMode = false,
  onSelectSection,
  trackLines = false,
}: A4SheetContentProps) {
  // Blank values render as the explicit empty marker, never a sample value (defect audit M3).
  const covTitle = coverDisplay(cover, 'cov-title');
  const covSubtitle = coverText(cover, 'cov-subtitle');
  const covVer = coverDisplay(cover, 'cov-version');
  const covStatus = coverText(cover, 'cov-status') || 'Draft';
  const covCategory = coverText(cover, 'cov-category');
  const covDate = coverDisplay(cover, 'cov-date');
  const covNextReview = coverDisplay(cover, 'cov-next-review');
  const covClass = coverDisplay(cover, 'cov-classification');
  const waiver = getWaiverDisclosure(cover);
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
            {waiver && <span className="pw-doc-badge pw-doc-tone-neutral pw-doc-waiver">{waiver}</span>}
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
    const bodyMd = pageSlice?.kind === 'prose' ? pageSlice.markdown : sec.body;
    const showHeading = pageSlice?.kind === 'prose' ? pageSlice.showSectionHeading : true;
    const tableStart = pageSlice?.kind === 'prose' ? pageSlice.tableStartIndex : 0;
    const sliceCounters = pageKey ? xrefIndex?.sliceCounters.get(pageKey) : undefined;
    const appendixLetter = sliceCounters?.appendixLetter ?? getAppendixLetter(sec);
    const chapterPrefix = appendixLetter || (sec.num ? sec.num.trim() : null);
    return (
      <>
        {showHeading &&
          (sec.group === 'front' ? (
            <h2 className="pw-doc-front-h">{sec.label}</h2>
          ) : (
            <h2 className="pw-doc-h1">
              {sec.num && <span className="pw-doc-hn">{sec.num.trim()}</span>}
              {sec.label}
            </h2>
          ))}
        {renderMarkdownToA4Nodes(bodyMd, tableStart, {
          xrefIndex,
          isPrintMode,
          onSelectSection,
          chapterPrefix,
          appendixLetter,
          sliceCounters,
          trackLines,
          continuesTable: pageSlice?.kind === 'prose' && pageSlice.continuesTable,
          assets,
        })}
      </>
    );
  }

  if (sec.type === 'auto') {
    // E05 §5.8.2 Contents: chapters and their H2 sections, appendices and back matter.
    const resolvePageNum = (row: ContentsRow) => {
      const fallback = sections.findIndex((x) => x.id === row.sectionId) + 1;
      if (!expandedPages) return fallback;
      return findPageNumForLine(expandedPages, row.sectionId, row.line ?? 0) ?? fallback;
    };
    const rows = getContentsRows(sections);
    return (
      <>
        <h2 className="pw-doc-front-h">{sec.label}</h2>
        <ol className="pw-doc-toc">
          {rows.map((row) => (
            <li key={row.key} className={row.level === 2 ? 'l2' : undefined}>
              <span className="n">{row.number}</span>
              <span className="t">{row.title}</span>
              <span className="pg">{resolvePageNum(row)}</span>
            </li>
          ))}
        </ol>
      </>
    );
  }

  if (sec.type === 'distribution') {
    return (
      <>
        <h2 className="pw-doc-front-h">{sec.label}</h2>
        <div className="pw-doc-tblock">
          <p className="pw-doc-caption">Distribution List</p>
          <table className="pw-doc-table">
            <thead>
              <tr>
                <th scope="col">Name</th>
                <th scope="col">Role</th>
                <th scope="col">Organization</th>
              </tr>
            </thead>
            <tbody>
              {distributionRows.length > 0 ? (
                distributionRows.map((r, rIdx) => (
                  <tr key={rIdx}>
                    <td>{r.name || '—'}</td>
                    <td>{r.role || '—'}</td>
                    <td>{r.org || '—'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3}>No recipients added.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  }

  if (sec.type === 'revisions') {
    return (
      <>
        <h2 id={isPrintMode ? 'rev' : undefined} data-anchor-id="rev" className="pw-doc-h1">
          {sec.label}
        </h2>
        <div
          id={isPrintMode ? 'tbl-history' : undefined}
          data-anchor-id="tbl-history"
          className="pw-doc-tblock"
        >
          <p className="pw-doc-caption">Revision History, newest first</p>
          <table className="pw-doc-table">
            <thead>
              <tr>
                <th scope="col">Version</th>
                <th scope="col">Date</th>
                <th scope="col">Type</th>
                <th scope="col">Summary of changes</th>
                <th scope="col">Approver</th>
              </tr>
            </thead>
            <tbody>
              {revisionRows.length > 0 ? (
                revisionRows.map((r, rIdx) => (
                  <tr key={rIdx}>
                    <td className="mono">{r.version || '—'}</td>
                    <td>{r.date || '—'}</td>
                    <td>{r.type || '—'}</td>
                    <td>{r.summary || '—'}</td>
                    <td>{r.approver || '—'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5}>No revisions recorded.</td>
                </tr>
              )}
            </tbody>
          </table>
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
      <h2 className="pw-doc-front-h">{sec.label}</h2>
      <p className="pw-doc-p">
        Controlled {sec.label.toLowerCase()} block compiled from document metadata.
      </p>
    </>
  );
}

export const A4SheetContent = memo(A4SheetContentImpl, areA4SheetContentPropsEqual);
