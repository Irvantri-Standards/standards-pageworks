import type { CSSProperties, ReactNode } from 'react';
import { ParentLockup } from './Icons';
import { getStatusBannerText, getStatusTone, PageRole } from '../utils/documentFrame';

// One A4 page of a formal document at true size (210 × 297 mm), shared by the
// live preview, the Workspace preview rail and the print export so all three
// use the same geometry (TPL-E01-06 master parity, E01 §5.1–§5.2).
//
// - cover: 4 mm Deep Navy / Signal Red left spine, no running header or footer
// - main:  2 mm 24/76 edge strip, lockup running header with status badge and
//          E02 banner, title | version footer with "Page X of Y"
// - back:  no frame decorations (E01 §5.5.11)

export interface A4PageFrameProps {
  role: PageRole;
  status: string;
  version: string;
  title: string;
  sectionName?: string | null;
  /** E02 §5.3.3 review watermark text (the document status); `null`/absent renders none. */
  watermarkText?: string | null;
  pageNum: number;
  totalPages: number;
  children: ReactNode;
  /**
   * Page-foot footnote footer (`E05 §5.7.1`, issue #184): already-rendered
   * `renderFootnoteFooterNodes(...)` output, wrapped by the caller in a
   * `.pw-doc-fnarea` node, or `null`/absent for a page with nothing to show. Rendered
   * below `.pw-doc-body`, inside the page's own footer region, never inside the
   * measured `170 × 225 mm` prose column.
   */
  footnoteFooter?: ReactNode;
  className?: string;
  style?: CSSProperties;
  ariaLabel?: string;
}

export function DocStatusBadge({ status }: { status: string }) {
  return (
    <span className={`pw-doc-badge pw-doc-tone-${getStatusTone(status)}`}>
      <i aria-hidden="true" />
      {status}
    </span>
  );
}

export function DocStatusBanner({
  status,
  version,
  compact = false,
}: {
  status: string;
  version: string;
  compact?: boolean;
}) {
  const text = getStatusBannerText(status, version);
  if (!text) return null;
  const st = status.trim() || 'Draft';
  const rest = text.slice(`${st} — ${version.trim()}`.length);
  return (
    <div className={`pw-doc-banner pw-doc-tone-${getStatusTone(status)}${compact ? ' pw-doc-banner--hdr' : ''}`}>
      {st} — <code>{version.trim()}</code>
      {rest}
    </div>
  );
}

export function A4PageFrame({
  role,
  status,
  version,
  title,
  sectionName,
  watermarkText,
  pageNum,
  totalPages,
  children,
  footnoteFooter,
  className = '',
  style,
  ariaLabel,
}: A4PageFrameProps) {
  const st = status.trim() || 'Draft';
  const hasBanner = getStatusBannerText(st, version) !== null;
  return (
    <article
      aria-label={ariaLabel}
      style={style}
      className={`a4-sheet pw-doc-page pw-doc-page--${role} ${className}`}
    >
      <div className="pw-press-marks" aria-hidden="true">
        <span className="pw-cm pw-cm-tl-h" />
        <span className="pw-cm pw-cm-tl-v" />
        <span className="pw-cm pw-cm-tr-h" />
        <span className="pw-cm pw-cm-tr-v" />
        <span className="pw-cm pw-cm-bl-h" />
        <span className="pw-cm pw-cm-bl-v" />
        <span className="pw-cm pw-cm-br-h" />
        <span className="pw-cm pw-cm-br-v" />
      </div>
      <div className="pw-doc-trim">
        {role === 'cover' && (
          <div className="pw-doc-spine" aria-hidden="true">
            <span className="pw-deep" />
            <span className="pw-accent" />
          </div>
        )}
        {role === 'main' && (
          <div className="pw-doc-edge" aria-hidden="true">
            <span className="pw-accent" />
            <span className="pw-deep" />
          </div>
        )}
        {role === 'main' && (
          <header className="pw-doc-hdr">
            <ParentLockup className="pw-doc-hdr-lockup" />
            <div className={`pw-doc-hdr-right${hasBanner ? ' has-banner' : ''}`}>
              <DocStatusBadge status={st} />
              <DocStatusBanner status={st} version={version} compact />
              {sectionName && <span className="pw-doc-secname">{sectionName}</span>}
            </div>
          </header>
        )}
        {role === 'main' && watermarkText && (
          <div className="pw-doc-watermark" aria-hidden="true">
            <span className="pw-doc-watermark-text">{watermarkText}</span>
          </div>
        )}
        <div className="pw-doc-body">{children}</div>
        {role === 'main' && footnoteFooter}
        {role === 'main' && (
          <footer className="pw-doc-ftr">
            <span className="pw-doc-ftr-left">
              {title}
              <span className="pw-doc-ftr-sep" aria-hidden="true">
                |
              </span>
              <code>{version}</code>
            </span>
            <span className="pw-doc-ftr-page">
              Page {pageNum} of {totalPages}
            </span>
          </footer>
        )}
      </div>
    </article>
  );
}
