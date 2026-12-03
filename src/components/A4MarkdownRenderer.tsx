import React from 'react';
import {
  CrossReferenceIndex,
  extractHeadingAnchor,
  extractTrailingAnchorId,
  parseFigureCaptionLine,
  resolveCrossReference,
  SliceRenderCounters,
} from '../utils/crossReferences';
import { tokenizeInlineMarkdown } from '../utils/markdownInline';
import { getRenderableFigureSrc } from '../utils/diagramSvg';
import { parseFigureLine } from '../utils/figures';
import {
  LandscapeTableBlock,
  ParsedMarkdownTable,
  parseMarkdownTableLines,
  parseTableCaptionLine,
  TableColumnAlign,
} from '../utils/markdownTable';
// Markdown → A4 sheet node renderer shared by the live preview pane and
// `#print-export-root` (ADR-005 preview/print parity): inline Markdown,
// cross-references, figures/diagram SVGs, tables and landscape table stages.

export interface InlineRenderContext {
  xrefIndex?: CrossReferenceIndex;
  isPrintMode?: boolean;
  onSelectSection?: (sectionId: string) => void;
}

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

export function LandscapeTableStage({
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
