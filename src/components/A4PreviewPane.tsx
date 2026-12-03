import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BackpageSettings,
  DistributionRow,
  DocumentCover,
  DocumentSection,
  RevisionRow,
} from '../types/pageworks';
import {
  buildCrossReferenceIndex,
  CrossReferenceIndex,
  extractHeadingAnchor,
  extractTrailingAnchorId,
  getAppendixLetter,
  parseFigureCaptionLine,
  resolveCrossReference,
  SliceRenderCounters,
} from '../utils/crossReferences';
import { tokenizeInlineMarkdown } from '../utils/markdownInline';
import { getRenderableFigureSrc } from '../utils/diagramSvg';
import { parseFigureLine } from '../utils/figures';
import {
  ExpandedA4Page,
  expandSectionsToA4Pages,
  LandscapeTableBlock,
  ParsedMarkdownTable,
  parseMarkdownTableLines,
  parseTableCaptionLine,
  TableColumnAlign,
} from '../utils/markdownTable';
import { CustomSelect } from './CustomSelect';
import { ChevronLeftIcon, ChevronRightIcon, EyeSlashIcon } from './Icons';

export type PreviewMode = 'single' | 'scroll' | 'spread';

interface InlineRenderContext {
  xrefIndex?: CrossReferenceIndex;
  isPrintMode?: boolean;
  onSelectSection?: (sectionId: string) => void;
}

interface A4PreviewPaneProps {
  sections: DocumentSection[];
  activeId: string;
  onSelectSection: (id: string) => void;
  cover: DocumentCover;
  distributionRows: DistributionRow[];
  revisionRows: RevisionRow[];
  distIncludePdf: boolean;
  revIncludePdf: boolean;
  backpageSettings: BackpageSettings;
  previewMode: PreviewMode;
  onChangePreviewMode: (mode: PreviewMode) => void;
  previewZoom: number;
  onChangePreviewZoom: (zoom: number) => void;
  widthPx: number;
  autoHide: boolean;
  onToggleAutoHide: () => void;
}

const PREVIEW_MODE_OPTIONS = [
  { value: 'single', label: 'Single page', sublabel: 'Active section only' },
  { value: 'scroll', label: 'Scroll all', sublabel: 'Continuous document' },
  { value: 'spread', label: '2-up Spread', sublabel: 'Facing A4 pages' },
];

const ZOOM_OPTIONS = [
  { value: '0.5', label: '50%' },
  { value: '0.75', label: '75%' },
  { value: '1', label: 'Fit' },
  { value: '1.25', label: '125%' },
  { value: '1.5', label: '150%' },
];

function renderInlineMarkdown(text: string, ctx?: InlineRenderContext): React.ReactNode[] {
  return tokenizeInlineMarkdown(text).map((tok, idx) => {
    if (tok.kind === 'strong') {
      return <strong key={`b-${idx}`}>{tok.text}</strong>;
    }
    if (tok.kind === 'em') {
      return <em key={`em-${idx}`}>{tok.text}</em>;
    }
    if (tok.kind === 'code') {
      return (
        <code
          key={`cd-${idx}`}
          className="px-1 py-0.5 rounded-sm bg-light-surface-muted font-code text-code-md text-light-deep"
        >
          {tok.text}
        </code>
      );
    }
    if (tok.kind === 'xref') {
      const resolved = resolveCrossReference(tok, ctx?.xrefIndex);
      if (!resolved.resolved) {
        return (
          <span
            key={`xr-${idx}`}
            title={`Broken internal reference "#${tok.targetId}" (E05 §5.7.2)`}
            className="text-status-danger underline decoration-wavy font-code text-code-md"
          >
            {resolved.text}
          </span>
        );
      }
      if (ctx?.isPrintMode) {
        return (
          <a
            key={`xr-${idx}`}
            href={`#${tok.targetId}`}
            className="text-light-primary underline"
          >
            {resolved.text}
          </a>
        );
      }
      if (ctx?.onSelectSection && resolved.target) {
        const target = resolved.target;
        return (
          <button
            key={`xr-${idx}`}
            type="button"
            title={`${target.label} (p. ${target.pageNum})`}
            onClick={(e) => {
              e.stopPropagation();
              ctx.onSelectSection?.(target.sectionId);
            }}
            className="inline p-0 m-0 border-0 bg-transparent text-light-primary underline cursor-pointer rounded-xs focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 focus-visible:outline-offset-[1px]"
          >
            {resolved.text}
          </button>
        );
      }
      return (
        <span key={`xr-${idx}`} className="text-light-primary underline">
          {resolved.text}
        </span>
      );
    }
    if (tok.kind === 'footnote') {
      return (
        <sup key={`fn-${idx}`} className="font-code text-label-sm text-light-primary">
          [{tok.id}]
        </sup>
      );
    }
    return <React.Fragment key={`t-${idx}`}>{tok.text}</React.Fragment>;
  });
}

function renderParsedTableBlock(opts: {
  key?: string;
  table: ParsedMarkdownTable;
  caption: string;
  tableNum: number;
  tableLabel?: string;
  anchorId?: string | null;
  sourceLine: string;
  compact?: boolean;
  inlineCtx?: InlineRenderContext;
}) {
  const {
    key,
    table,
    caption,
    tableNum,
    tableLabel,
    anchorId,
    sourceLine,
    compact = false,
    inlineCtx,
  } = opts;
  const resolvedTableLabel = tableLabel || `Table ${tableNum}`;
  const alignClass = (align: TableColumnAlign) =>
    align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';
  const cellPad = compact ? 'px-space-2 py-1' : 'px-space-4 py-space-2';
  const headText = compact
    ? 'text-[10px] leading-[14px] uppercase tracking-[0.06em] text-text-muted font-bold'
    : 'text-label-lg text-light-deep font-semibold';
  const bodyText = compact ? 'text-[11px] leading-[15px]' : 'text-body-md';

  return (
    <div
      key={key}
      id={inlineCtx?.isPrintMode && anchorId ? anchorId : undefined}
      data-anchor-id={anchorId || undefined}
      className="flex flex-col gap-space-1 mt-space-1 w-full"
    >
      {caption && (
        <p className="text-label-sm text-text-muted">
          <strong className="font-bold text-light-on-surface">{resolvedTableLabel}.</strong>{' '}
          {caption}
        </p>
      )}
      <div className="border border-border-subtle rounded-sm overflow-hidden">
        <table className={`w-full border-collapse ${bodyText}`}>
          <thead>
            <tr className="bg-light-surface-muted border-b border-border-default">
              {table.headers.map((header, cIdx) => (
                <th
                  key={cIdx}
                  scope="col"
                  className={`${cellPad} ${headText} ${alignClass(table.alignments[cIdx])}`}
                >
                  {renderInlineMarkdown(header, inlineCtx)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((row, rIdx) => {
              const isTotalsRow =
                rIdx === table.rows.length - 1 && /^total\b/i.test((row[0] || '').trim());
              return (
                <tr
                  key={rIdx}
                  className={
                    isTotalsRow
                      ? 'border-t border-border-default font-bold'
                      : 'border-t border-border-subtle'
                  }
                >
                  {row.map((cell, cIdx) => {
                    const align = table.alignments[cIdx];
                    return (
                      <td
                        key={cIdx}
                        className={`${cellPad} text-light-on-surface align-top ${alignClass(
                          align
                        )} ${align === 'right' ? 'font-code tabular-nums' : ''}`}
                      >
                        {renderInlineMarkdown(cell, inlineCtx)}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {sourceLine && <p className="text-label-sm text-text-muted">{sourceLine}</p>}
    </div>
  );
}

function LandscapeTableStage({
  landscape,
  inlineCtx,
}: {
  landscape: LandscapeTableBlock;
  inlineCtx?: InlineRenderContext;
}) {
  const indexedTarget = landscape.id ? inlineCtx?.xrefIndex?.anchors.get(landscape.id) : undefined;
  const tableLabel = indexedTarget?.label || `Table ${landscape.tableNum}`;
  return (
    <div className="pw-landscape-table-stage" data-landscape-table-stage="true">
      <div
        className="pw-landscape-table-frame"
        data-landscape-table="true"
        aria-label={`Landscape ${tableLabel}: ${landscape.caption}`}
      >
        {renderParsedTableBlock({
          table: landscape.table,
          caption: landscape.caption,
          tableNum: landscape.tableNum,
          tableLabel,
          anchorId: landscape.id,
          sourceLine: landscape.sourceLine,
          compact: true,
          inlineCtx,
        })}
      </div>
    </div>
  );
}

export function renderMarkdownToA4Nodes(
  md: string,
  tableStartIndex = 0,
  options?: {
    xrefIndex?: CrossReferenceIndex;
    isPrintMode?: boolean;
    onSelectSection?: (sectionId: string) => void;
    chapterPrefix?: string | null;
    appendixLetter?: string | null;
    sliceCounters?: SliceRenderCounters;
  }
): React.ReactNode[] {
  const lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
  const nodes: React.ReactNode[] = [];
  const inlineCtx: InlineRenderContext = {
    xrefIndex: options?.xrefIndex,
    isPrintMode: options?.isPrintMode,
    onSelectSection: options?.onSelectSection,
  };
  const appendixLetter = options?.sliceCounters?.appendixLetter ?? options?.appendixLetter ?? null;
  const chapterPrefix = options?.chapterPrefix ?? appendixLetter ?? null;
  let i = 0;
  let blockKey = 0;
  let tableCounter = options?.sliceCounters?.tableStartIndex ?? tableStartIndex;
  let figureCounter = options?.sliceCounters?.figureStartIndex ?? 0;
  let h2Counter = options?.sliceCounters?.h2Start ?? 0;
  let h3Counter = options?.sliceCounters?.h3Start ?? 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }

    if (/^```signoff/i.test(trimmed)) {
      i += 1;
      const fields: string[] = [];
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        if (lines[i].trim()) fields.push(lines[i].trim());
        i += 1;
      }
      i += 1;
      nodes.push(
        <div
          key={`blk-${blockKey++}`}
          className="p-space-4 bg-light-surface-muted border border-border-subtle rounded-sm flex flex-col gap-space-1"
        >
          <p className="text-label-lg text-light-deep">Approval sign-off</p>
          {fields.map((f, fIdx) => (
            <p key={fIdx} className="text-body-md text-text-muted">
              {f}
            </p>
          ))}
        </div>
      );
      continue;
    }

    if (/^```/.test(trimmed)) {
      i += 1;
      const codeLines: string[] = [];
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      nodes.push(
        <pre
          key={`blk-${blockKey++}`}
          className="p-space-3 bg-light-surface-muted rounded-sm font-code text-code-md overflow-hidden whitespace-pre-wrap"
        >
          {codeLines.join('\n')}
        </pre>
      );
      continue;
    }

    if (/^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|SUMMARY)\]/i.test(trimmed)) {
      const kindMatch = trimmed.match(/\[!([A-Z]+)\]/i);
      const kind = kindMatch ? kindMatch[1] : 'NOTE';
      const label =
        kind.toUpperCase() === 'SUMMARY'
          ? 'Executive Summary'
          : kind.charAt(0).toUpperCase() + kind.slice(1).toLowerCase();
      i += 1;
      const bodyParts: string[] = [];
      while (i < lines.length && /^>/.test(lines[i].trim())) {
        bodyParts.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      nodes.push(
        <div
          key={`blk-${blockKey++}`}
          className="p-space-4 bg-light-informative-bg border border-light-primary/25 rounded-sm"
        >
          <p className="text-label-lg text-light-on-informative-bg">{label}</p>
          <p className="text-body-md text-light-on-surface mt-space-1">
            {renderInlineMarkdown(bodyParts.join(' '), inlineCtx)}
          </p>
        </div>
      );
      continue;
    }

    const parsedCap = parseTableCaptionLine(trimmed);
    if (parsedCap || /^\|.+\|/.test(trimmed)) {
      const caption = parsedCap ? parsedCap.caption : '';
      const tableAnchorId = parsedCap ? parsedCap.id : null;
      if (parsedCap) {
        i += 1;
        while (i < lines.length && !lines[i].trim()) i += 1;
      }
      const rawTableLines: string[] = [];
      while (i < lines.length && /^\|.+\|/.test(lines[i].trim())) {
        rawTableLines.push(lines[i]);
        i += 1;
      }
      let sourceLine = '';
      let look = i;
      while (look < lines.length && !lines[look].trim()) look += 1;
      if (look < lines.length && /^(?:Source|Note)\s*:/i.test(lines[look].trim())) {
        sourceLine = lines[look].trim();
        i = look + 1;
      }
      const parsedTable = parseMarkdownTableLines(rawTableLines);
      if (parsedTable) {
        tableCounter += 1;
        const tableLabel = appendixLetter ? `Table ${appendixLetter}${tableCounter}` : `Table ${tableCounter}`;
        nodes.push(
          renderParsedTableBlock({
            key: `blk-${blockKey++}`,
            table: parsedTable,
            caption,
            tableNum: tableCounter,
            tableLabel,
            anchorId: tableAnchorId,
            sourceLine,
            inlineCtx,
          })
        );
      }
      continue;
    }

    const hM = /^(#{1,4})\s+(.+)$/.exec(trimmed);
    if (hM) {
      const level = hM[1].length;
      const { title, id: headingAnchorId } = extractHeadingAnchor(hM[2]);
      let numberPrefix = '';
      if (level === 2 && chapterPrefix) {
        h2Counter += 1;
        h3Counter = 0;
        numberPrefix = `${chapterPrefix}.${h2Counter}`;
      } else if (level === 3 && chapterPrefix) {
        if (h2Counter === 0) h2Counter = 1;
        h3Counter += 1;
        numberPrefix = `${chapterPrefix}.${h2Counter}.${h3Counter}`;
      }
      const headingClass =
        level === 2
          ? 'font-headline text-headline-sm text-light-deep mt-space-2'
          : level === 3
            ? 'font-headline text-label-lg font-bold text-light-on-surface mt-space-2'
            : 'text-body-lg font-bold text-light-on-surface mt-space-1';
      nodes.push(
        <h3
          key={`blk-${blockKey++}`}
          id={inlineCtx.isPrintMode && headingAnchorId ? headingAnchorId : undefined}
          data-anchor-id={headingAnchorId || undefined}
          className={headingClass}
        >
          {numberPrefix && (
            <span className="text-light-primary mr-space-2 tabular-nums">{numberPrefix}</span>
          )}
          {renderInlineMarkdown(title, inlineCtx)}
        </h3>
      );
      i += 1;
      continue;
    }

    const figBlock = parseFigureLine(trimmed);
    if (figBlock) {
      figureCounter += 1;
      const figLabel = appendixLetter ? `Figure ${appendixLetter}${figureCounter}` : `Figure ${figureCounter}`;
      const nextTrimmed = (lines[i + 1] || '').trim();
      const figCap = parseFigureCaptionLine(nextTrimmed);
      const figAnchorId = figCap?.id || extractTrailingAnchorId(trimmed);
      const explicitCaption = figCap ? figCap.caption : figBlock.items[0]?.title;
      const captionText =
        explicitCaption ||
        (figBlock.items.length === 2
          ? `${figBlock.items[0]?.alt || 'Left'} and ${figBlock.items[1]?.alt || 'Right'}`
          : figBlock.items[0]?.alt || '');
      // E05 §5.6.4: embedded SVGs render only in their stripped (safe) form in preview and print.
      const singleFigureSrc =
        figBlock.items.length === 1 && figBlock.items[0].isAllowed
          ? getRenderableFigureSrc(figBlock.items[0].src)
          : null;

      nodes.push(
        <figure
          key={`blk-${blockKey++}`}
          id={inlineCtx.isPrintMode && figAnchorId ? figAnchorId : undefined}
          data-anchor-id={figAnchorId || undefined}
          className="flex flex-col items-center gap-space-2 my-space-2 w-full break-inside-avoid"
        >
          {figBlock.tooManyImages ? (
            <div className="w-full p-space-3 bg-light-warning-bg border border-status-warning/25 rounded-sm text-body-md text-light-on-warning-bg">
              Figure blocked (E05 §5.6.3): at most 2 images allowed per figure.
            </div>
          ) : figBlock.items.length === 2 ? (
            <div className="grid grid-cols-2 gap-space-4 w-full items-start">
              {figBlock.items.map((item, idx) => {
                const renderSrc = item.isAllowed ? getRenderableFigureSrc(item.src) : null;
                return (
                <div key={idx} className="flex flex-col items-center gap-space-1 min-w-0">
                  {renderSrc ? (
                    <img
                      src={renderSrc}
                      alt={item.alt || `Embedded figure (${idx === 0 ? 'a' : 'b'})`}
                      className="max-h-56 max-w-full object-contain rounded-sm border border-border-subtle bg-light-surface-muted"
                    />
                  ) : (
                    <div className="w-full p-space-2 bg-light-warning-bg border border-status-warning/25 rounded-sm text-body-md text-light-on-warning-bg">
                      Figure blocked ({item.isAllowed ? 'E05 §5.6.4' : 'E05 §5.6.2'}): {item.alt || item.src}
                    </div>
                  )}
                  <span className="text-label-sm text-text-muted text-center">
                    ({idx === 0 ? 'a' : 'b'}) {item.alt || 'Untitled'}
                  </span>
                </div>
                );
              })}
            </div>
          ) : singleFigureSrc ? (
            <img
              src={singleFigureSrc}
              alt={figBlock.items[0].alt || 'Embedded figure'}
              className="max-h-64 max-w-full object-contain rounded-sm border border-border-subtle bg-light-surface-muted"
            />
          ) : (
            <div className="w-full p-space-3 bg-light-warning-bg border border-status-warning/25 rounded-sm text-body-md text-light-on-warning-bg">
              Figure blocked ({figBlock.items[0]?.isAllowed ? 'E05 §5.6.4' : 'E05 §5.6.2'}):{' '}
              {figBlock.items[0]?.alt || figBlock.items[0]?.src}
            </div>
          )}
          {captionText && (
            <figcaption className="text-label-sm text-text-muted text-center">
              <strong className="font-bold text-light-on-surface">{figLabel}.</strong>{' '}
              {captionText}
            </figcaption>
          )}
        </figure>
      );
      i += figCap ? 2 : 1;
      continue;
    }

    const chkM = /^-\s+\[([ xX])\]\s+(.+)$/.exec(trimmed);
    if (chkM) {
      const checked = chkM[1].toLowerCase() === 'x';
      nodes.push(
        <p
          key={`blk-${blockKey++}`}
          className="text-body-md text-light-on-surface flex items-center gap-space-2"
        >
          <span>{checked ? '☑' : '☐'}</span>
          <span>{renderInlineMarkdown(chkM[2], inlineCtx)}</span>
        </p>
      );
      i += 1;
      continue;
    }

    if (/^[-*]\s+\S/.test(trimmed)) {
      const items: string[] = [];
      while (
        i < lines.length &&
        /^[-*]\s+\S/.test(lines[i].trim()) &&
        !/^-\s+\[([ xX])\]\s+/.test(lines[i].trim())
      ) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      nodes.push(
        <ul
          key={`blk-${blockKey++}`}
          className="list-disc pl-space-5 flex flex-col gap-space-1 text-body-lg text-light-on-surface"
        >
          {items.map((itemText, idx) => (
            <li key={idx}>{renderInlineMarkdown(itemText, inlineCtx)}</li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+[.)]\s+\S/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+[.)]\s+\S/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+[.)]\s+/, ''));
        i += 1;
      }
      nodes.push(
        <ol
          key={`blk-${blockKey++}`}
          className="list-decimal pl-space-5 flex flex-col gap-space-1 text-body-lg text-light-on-surface"
        >
          {items.map((itemText, idx) => (
            <li key={idx}>{renderInlineMarkdown(itemText, inlineCtx)}</li>
          ))}
        </ol>
      );
      continue;
    }

    const trailingAnchorId = extractTrailingAnchorId(trimmed);
    nodes.push(
      <p
        key={`blk-${blockKey++}`}
        id={inlineCtx.isPrintMode && trailingAnchorId ? trailingAnchorId : undefined}
        data-anchor-id={trailingAnchorId || undefined}
        className="text-body-lg text-light-on-surface text-balance"
      >
        {renderInlineMarkdown(trimmed, inlineCtx)}
      </p>
    );
    i += 1;
  }

  return nodes;
}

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

export function A4PreviewPane({
  sections,
  activeId,
  onSelectSection,
  cover,
  distributionRows,
  revisionRows,
  distIncludePdf,
  revIncludePdf,
  backpageSettings,
  previewMode,
  onChangePreviewMode,
  previewZoom,
  onChangePreviewZoom,
  widthPx,
  autoHide,
  onToggleAutoHide,
}: A4PreviewPaneProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewportWidth, setViewportWidth] = useState(320);
  const [hoverOpen, setHoverOpen] = useState(false);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => setViewportWidth(el.clientWidth || 320);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [widthPx, autoHide]);

  const isSectionIncluded = (sec: DocumentSection) => {
    if (sec.type === 'distribution') return distIncludePdf;
    if (sec.type === 'revisions') return revIncludePdf;
    if (sec.type === 'backpage') return backpageSettings.includeInPdf;
    return true;
  };

  const printableSections = useMemo(
    () => sections.filter(isSectionIncluded),
    [sections, distIncludePdf, revIncludePdf, backpageSettings.includeInPdf]
  );

  const expandedPages = useMemo(
    () => expandSectionsToA4Pages(printableSections),
    [printableSections]
  );

  const xrefIndex = useMemo(
    () => buildCrossReferenceIndex({ sections: printableSections, expandedPages }),
    [printableSections, expandedPages]
  );

  const activeSecIndex = Math.max(
    0,
    sections.findIndex((s) => s.id === activeId)
  );
  const activeSec = sections[activeSecIndex];
  const activeExpandedPages = useMemo(
    () => expandedPages.filter((p) => p.sec.id === activeId),
    [expandedPages, activeId]
  );
  const totalPrintablePages = expandedPages.length;
  const pagePosLabel =
    activeExpandedPages.length > 1
      ? `${activeExpandedPages[0].pageNum}–${activeExpandedPages[activeExpandedPages.length - 1].pageNum}/${totalPrintablePages}`
      : activeExpandedPages.length === 1
        ? `${activeExpandedPages[0].pageNum}/${totalPrintablePages}`
        : `—/${totalPrintablePages}`;

  const availableW = Math.max(180, viewportWidth - 32);
  const cols = previewMode === 'spread' ? 2 : 1;
  const gap = previewMode === 'spread' ? 12 : 0;
  const targetPageW = (availableW - gap) / cols;
  const effectiveZoom = previewMode === 'spread' ? 1 : previewZoom;
  const scale = (targetPageW / 595) * effectiveZoom;
  const scaledW = Math.round(595 * scale);
  const scaledH = Math.round(842 * scale);

  const covId = (cover['cov-id'] || 'PRC-014').trim();
  const covVer = (cover['cov-version'] || 'v0.3.0').trim();
  const covStatus = (cover['cov-status'] || 'Draft').trim();
  const metaText = `${covId} · ${covVer}`;
  const footerStatusText =
    covStatus === 'Draft' ? 'Draft — Not for distribution' : `${covStatus} — Controlled Document`;

  const renderStage = (
    page: ExpandedA4Page,
    totalCount: number,
    interactive: boolean
  ) => {
    const { sec, pageNum, pageKey, slice } = page;
    const isActive = sec.id === activeId;
    return (
      <div
        key={pageKey}
        data-preview-sec={sec.id}
        data-preview-page={pageNum}
        role={interactive ? 'button' : undefined}
        tabIndex={interactive ? 0 : undefined}
        onClick={interactive ? () => onSelectSection(sec.id) : undefined}
        onKeyDown={
          interactive
            ? (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectSection(sec.id);
                }
              }
            : undefined
        }
        style={{ width: `${scaledW}px`, height: `${scaledH}px` }}
        className={`a4-stage relative shrink-0 overflow-hidden shadow-[0_8px_24px_rgba(15,23,42,0.10)] rounded-sm ${
          interactive ? 'cursor-pointer' : ''
        } ${interactive && isActive ? 'ring-2 ring-light-primary dark:ring-dark-primary' : ''}`}
      >
        <article
          aria-label={`A4 page ${pageNum} preview`}
          style={{ transform: `scale(${scale})` }}
          className="a4-sheet bg-light-surface text-light-on-surface border border-border-default p-space-12 flex flex-col gap-space-6"
        >
          <div className="flex items-center justify-between gap-space-4 pb-space-3 border-b border-border-subtle">
            <div className="flex items-center gap-space-2 shrink-0">
              <span className="w-2.5 h-2.5 rounded-none bg-brand-accent shrink-0" aria-hidden="true" />
              <span className="text-label-lg text-light-deep whitespace-nowrap">Irvantri Standards</span>
            </div>
            <span
              title={metaText}
              className="font-code text-code-md text-text-muted tabular-nums min-w-0 truncate text-right"
            >
              {metaText}
            </span>
          </div>
          <div className="flex-1 flex flex-col gap-space-4 overflow-hidden min-h-0">
            <A4SheetContent
              sec={sec}
              sections={sections}
              cover={cover}
              distributionRows={distributionRows}
              revisionRows={revisionRows}
              backpageSettings={backpageSettings}
              pageSlice={slice}
              pageKey={pageKey}
              expandedPages={expandedPages}
              xrefIndex={xrefIndex}
              isPrintMode={false}
              onSelectSection={onSelectSection}
            />
          </div>
          <div className="pt-space-3 border-t border-border-subtle flex items-center justify-between text-text-muted">
            <span className="text-label-sm">{footerStatusText}</span>
            <span className="font-code text-code-md tabular-nums">
              Page {pageNum} of {totalCount}
            </span>
          </div>
        </article>
      </div>
    );
  };

  return (
    <>
      {autoHide && (
        <>
          <div
            aria-hidden="true"
            onMouseEnter={() => setHoverOpen(true)}
            className="absolute inset-y-0 right-0 w-4 z-20"
          />
          {!hoverOpen && (
            <button
              type="button"
              onClick={() => {
                setHoverOpen(false);
                onToggleAutoHide();
              }}
              aria-label="Show page preview panel"
              title="Pin page preview panel"
              className="absolute right-0 top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center w-5 h-10 rounded-l-md bg-light-surface dark:bg-dark-surface border border-r-0 border-border-subtle dark:border-dark-surface-muted text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint shadow-[0_2px_6px_rgba(15,23,42,0.08)] transition-colors duration-state-change focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px]"
            >
              <ChevronLeftIcon className="w-3.5 h-3.5" />
            </button>
          )}
        </>
      )}

      <aside
        id="pages-rail"
        aria-label="Live A4 page preview"
        onMouseLeave={() => {
          if (autoHide) setHoverOpen(false);
        }}
        style={{ width: `${widthPx}px` }}
        className={`chrome-rail shrink-0 bg-light-surface-muted dark:bg-dark-surface border-l border-border-subtle dark:border-dark-surface-muted flex flex-col min-h-0 transition-transform duration-surface-enter ease-surface-enter ${
          autoHide
            ? `absolute inset-y-0 right-0 z-30 shadow-[-12px_0_32px_rgba(15,23,42,0.14)] ${
                hoverOpen ? 'translate-x-0' : 'translate-x-full'
              }`
            : 'relative'
        }`}
      >
        <button
          id="btn-toggle-pages"
          type="button"
          onClick={() => {
            setHoverOpen(false);
            onToggleAutoHide();
          }}
          aria-label="Auto-hide page preview panel"
          aria-pressed={autoHide}
          title={autoHide ? 'Pin page preview panel' : 'Auto-hide page preview panel'}
          className={`absolute right-full top-1/2 -translate-y-1/2 z-20 inline-flex items-center justify-center w-5 h-10 rounded-l-md border border-r-0 border-border-subtle dark:border-dark-surface-muted shadow-[0_2px_6px_rgba(15,23,42,0.08)] focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary/50 dark:focus-visible:outline-dark-primary/55 focus-visible:outline-offset-[1px] transition-colors duration-state-change ${
            autoHide
              ? 'bg-light-surface-tint dark:bg-dark-surface-tint text-light-primary dark:text-dark-primary'
              : 'bg-light-surface dark:bg-dark-surface text-light-on-surface-muted dark:text-dark-on-surface-muted hover:text-light-primary dark:hover:text-dark-primary hover:bg-light-surface-tint dark:hover:bg-dark-surface-tint'
          }`}
        >
          {autoHide ? (
            <ChevronLeftIcon className="w-3.5 h-3.5" />
          ) : (
            <ChevronRightIcon className="w-3.5 h-3.5" />
          )}
        </button>

        <div className="shrink-0 min-h-[44px] px-space-3 py-1.5 bg-light-surface dark:bg-dark-surface border-b border-border-subtle dark:border-dark-surface-muted flex items-center justify-between gap-space-2">
          <span
            id="status-page-pos"
            title={
              activeExpandedPages.length > 0
                ? `Page ${pagePosLabel.split('/')[0]} of ${totalPrintablePages}`
                : `Excluded from PDF (${totalPrintablePages} printable pages)`
            }
            className="pl-space-2 font-code text-code-md text-text-muted dark:text-dark-on-surface-muted tabular-nums shrink-0"
          >
            {pagePosLabel}
          </span>
          <span className="pr-space-2 text-label-lg text-light-deep dark:text-dark-deep whitespace-nowrap">
            Page Preview
          </span>
        </div>

        <div className="shrink-0 chrome-subbar px-space-3 py-space-2 bg-light-surface dark:bg-dark-surface border-b border-border-subtle dark:border-dark-surface-muted flex items-center gap-space-2">
          <div className="flex-1 min-w-0">
            <CustomSelect
              triggerId="preview-mode-trigger"
              ariaLabel="Preview view mode"
              value={previewMode}
              options={PREVIEW_MODE_OPTIONS}
              onChange={(v) => onChangePreviewMode(v as PreviewMode)}
              triggerClassName="bg-light-canvas dark:bg-dark-canvas"
            />
          </div>

          <div className="flex-1 min-w-0">
            <CustomSelect
              triggerId="preview-zoom-trigger"
              ariaLabel="Preview zoom"
              value={String(effectiveZoom)}
              options={ZOOM_OPTIONS}
              disabled={previewMode === 'spread'}
              disabledTitle="Zoom is locked to Fit in 2-up Spread"
              onChange={(v) => onChangePreviewZoom(Number(v) || 1)}
              isValueHighlighted={effectiveZoom !== 1}
              triggerClassName="bg-light-canvas dark:bg-dark-canvas font-code tabular-nums"
              listboxClassName="font-code tabular-nums"
            />
          </div>
        </div>

        <div
          id="preview-viewport"
          ref={viewportRef}
          className="flex-1 min-h-0 overflow-auto p-space-4 flex flex-col items-center gap-space-4"
        >
          <div
            className={
              previewMode === 'spread'
                ? 'grid grid-cols-2 items-start gap-space-3'
                : 'flex flex-col items-center gap-space-4'
            }
          >
            {previewMode === 'scroll' || previewMode === 'spread' ? (
              expandedPages.map((page) =>
                renderStage(page, totalPrintablePages, true)
              )
            ) : activeSec && !isSectionIncluded(activeSec) ? (
              <div className="w-full max-w-[320px] p-space-6 bg-light-surface border border-border-subtle rounded-md text-center flex flex-col items-center gap-space-2 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
                <EyeSlashIcon className="w-6 h-6 text-text-muted" />
                <p className="text-label-lg text-light-deep">
                  {activeSec.label} excluded from PDF
                </p>
                <p className="text-body-md text-text-muted">
                  Enable “Include in PDF” in the editor panel to print this section.
                </p>
              </div>
            ) : activeExpandedPages.length > 0 ? (
              activeExpandedPages.map((page) =>
                renderStage(page, totalPrintablePages, false)
              )
            ) : null}
          </div>
        </div>
      </aside>
    </>
  );
}
