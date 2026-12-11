import React from 'react';
import {
  CrossReferenceIndex,
  extractHeadingAnchor,
  extractTrailingAnchorId,
  parseFigureCaptionLine,
  resolveCrossReference,
  SliceRenderCounters,
} from '../utils/crossReferences';
import { FigureAssetMap } from '../types/pageworks';
import { tokenizeInlineMarkdown } from '../utils/markdownInline';
import { getRenderableFigureSrc } from '../utils/diagramSvg';
import { parseFigureLine, resolveFigureSrc } from '../utils/figures';
import {
  LandscapeTableBlock,
  mapTableSourceLines,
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

export function renderInlineMarkdown(text: string, ctx?: InlineRenderContext): React.ReactNode[] {
  return tokenizeInlineMarkdown(text).map((tok, idx) => {
    if (tok.kind === 'strong') {
      return <strong key={`b-${idx}`}>{tok.text}</strong>;
    }
    if (tok.kind === 'em') {
      return <em key={`em-${idx}`}>{tok.text}</em>;
    }
    if (tok.kind === 'code') {
      return (
        <code key={`cd-${idx}`} className="pw-doc-code">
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
            className="pw-doc-xref"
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
            className="inline p-0 m-0 border-0 bg-transparent text-light-primary underline cursor-pointer rounded-xs focus-visible:outline focus-visible:outline-[2px] focus-visible:outline-light-primary focus-visible:outline-offset-[1px]"
          >
            {resolved.text}
          </button>
        );
      }
      return (
        <span key={`xr-${idx}`} className="pw-doc-xref">
          {resolved.text}
        </span>
      );
    }
    if (tok.kind === 'footnote') {
      return (
        <span key={`fn-${idx}`} className="pw-doc-fnref">
          {tok.id}
        </span>
      );
    }
    return <React.Fragment key={`t-${idx}`}>{tok.text}</React.Fragment>;
  });
}

/**
 * Renders the page-foot footnote footer (`E05 §5.7.1`, issue #184): one `<p
 * class="pw-doc-fn">` per id, in the given order (reference order, per
 * `ExpandedA4Page.footnoteIds`), using the author's own `[^id]` label unchanged —
 * no per-page renumbering (`E05 §5.7.2`). An id with no resolvable definition is
 * skipped (already flagged separately as a missing-definition check). Shared by the
 * live preview, the print export and the flow measurer's own height probes, so all
 * three measure and render the identical markup.
 */
export function renderFootnoteFooterNodes(
  ids: readonly string[],
  defsById: ReadonlyMap<string, string>,
  inlineCtx?: InlineRenderContext
): React.ReactNode[] {
  return ids
    .filter((id) => defsById.has(id))
    .map((id) => (
      <p key={`fn-${id}`} className="pw-doc-fn">
        <span className="m">{id}.</span> {renderInlineMarkdown(defsById.get(id) as string, inlineCtx)}
      </p>
    ));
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
  /** Continues a table from the previous page: header only, no caption. */
  continued?: boolean;
  /** Source lines for the flow measurer (`trackLines`). */
  lines?: { block: number; header: number; delimiter: number; rows: number[]; source: number | null };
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
    continued = false,
    lines,
  } = opts;
  const resolvedTableLabel = tableLabel || `Table ${tableNum}`;
  const alignClass = (align: TableColumnAlign) =>
    align === 'right' ? 'num' : align === 'center' ? 'ctr' : undefined;

  return (
    <div
      key={key}
      id={inlineCtx?.isPrintMode && anchorId ? anchorId : undefined}
      data-anchor-id={anchorId || undefined}
      data-pw-line={lines?.block}
      data-pw-unit={lines ? 'table' : undefined}
      data-pw-head={lines ? `${lines.header},${lines.delimiter}` : undefined}
      className={`pw-doc-tblock${sourceLine ? ' has-source' : ''}${compact ? ' compact' : ''}${continued ? ' cont' : ''}`}
    >
      {caption && !continued && (
        <p className="pw-doc-caption">
          <b>{resolvedTableLabel}.</b> {caption}
        </p>
      )}
      <table className="pw-doc-table">
        <thead>
          <tr>
            {table.headers.map((header, cIdx) => (
              <th key={cIdx} scope="col" className={alignClass(table.alignments[cIdx])}>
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
              <tr key={rIdx} className={isTotalsRow ? 'total' : undefined} data-pw-line={lines?.rows[rIdx]}>
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className={alignClass(table.alignments[cIdx])}>
                    {renderInlineMarkdown(cell, inlineCtx)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      {sourceLine && (
        <p className="pw-doc-tsource" data-pw-line={lines?.source ?? undefined}>
          {sourceLine}
        </p>
      )}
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

/** True when a trimmed line opens a non-paragraph block, which ends a running paragraph. */
function startsBlock(t: string): boolean {
  return (
    /^```/.test(t) ||
    /^>/.test(t) ||
    /^\|.+\|/.test(t) ||
    parseTableCaptionLine(t) !== null ||
    /^#{1,6}\s+/.test(t) ||
    parseFigureLine(t) !== null ||
    /^[-*]\s+\S/.test(t) ||
    /^\d+[.)]\s+\S/.test(t) ||
    /^\*\*\d+(?:\.\d+)+\*\*\s+/.test(t) ||
    /^(?:Source|Note)\s*:/i.test(t) ||
    /^\[\^[^\]]+\]:/.test(t) ||
    /^\\pagebreak$/.test(t)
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
    /** Tag blocks, list items and table rows with `data-pw-line` for the flow measurer. */
    trackLines?: boolean;
    /** The first table continues one from the previous page (no caption, no new number). */
    continuesTable?: boolean;
    /** Embedded figure data URIs referenced by `asset:<id>` Markdown links. */
    assets?: FigureAssetMap;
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
  let continuePending = Boolean(options?.continuesTable);
  const trackLines = Boolean(options?.trackLines);
  let blockStart = 0;
  // Flow measurer hooks: the block's first source line and how it may break.
  const track = (unit?: 'keep' | 'list' | 'break') =>
    trackLines ? { 'data-pw-line': blockStart, 'data-pw-unit': unit } : {};
  const itemLine = (line: number) => (trackLines ? { 'data-pw-line': line } : {});

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    if (!trimmed) {
      i += 1;
      continue;
    }
    blockStart = i;

    if (/^\\pagebreak$/.test(trimmed)) {
      // Forced page break: the flow measurer starts a new page after it; renders nothing.
      nodes.push(<div key={`blk-${blockKey++}`} className="pw-doc-pagebreak" aria-hidden="true" {...track('break')} />);
      i += 1;
      continue;
    }

    if (/^```signoff/i.test(trimmed)) {
      // E05 §5.5.8 sign-off: one card per blank-line-separated group of "Key: Value" lines.
      i += 1;
      const groups: string[][] = [[]];
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        const ln = lines[i].trim();
        if (ln) groups[groups.length - 1].push(ln);
        else if (groups[groups.length - 1].length) groups.push([]);
        i += 1;
      }
      i += 1;
      const cards = groups.filter((g) => g.length);
      nodes.push(
        <div key={`blk-${blockKey++}`} className="pw-doc-signoff" {...track()}>
          {cards.map((fields, cIdx) => (
            <div key={cIdx} className="pw-doc-sig">
              <dl>
                {fields.map((f, fIdx) => {
                  const m = /^([^:]{1,24}):\s*(.*)$/.exec(f);
                  return (
                    <React.Fragment key={fIdx}>
                      <dt>{m ? m[1] : ''}</dt>
                      <dd>{m ? m[2] : f}</dd>
                    </React.Fragment>
                  );
                })}
              </dl>
              <div className="line">Signature</div>
            </div>
          ))}
        </div>
      );
      continue;
    }

    if (/^```/.test(trimmed)) {
      // E05 §5.5.1 code block: optional language label and {lines} numbering.
      const info = trimmed.slice(3).trim();
      const numbered = /\{lines\}/i.test(info);
      const lang = info.replace(/\{lines\}/i, '').trim();
      i += 1;
      const codeLines: string[] = [];
      while (i < lines.length && !/^```/.test(lines[i].trim())) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      nodes.push(
        <pre key={`blk-${blockKey++}`} className={`pw-doc-pre${numbered ? ' ln' : ''}`} {...track()}>
          {lang && <span className="lang">{lang}</span>}
          {numbered
            ? codeLines.map((ln, lIdx) => (
                <span key={lIdx} className="l">
                  <span className="n">{lIdx + 1}</span>
                  {ln || ' '}
                </span>
              ))
            : codeLines.join('\n')}
        </pre>
      );
      continue;
    }

    if (/^>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION|SUMMARY)\]/i.test(trimmed)) {
      const kindMatch = trimmed.match(/\[!([A-Z]+)\]/i);
      const kind = (kindMatch ? kindMatch[1] : 'NOTE').toLowerCase();
      const label = kind === 'summary' ? 'Summary' : kind;
      const firstLineRest = trimmed.replace(/^>\s*\[![A-Z]+\]\s*/i, '');
      i += 1;
      const bodyParts: string[] = firstLineRest ? [firstLineRest] : [];
      while (i < lines.length && /^>/.test(lines[i].trim())) {
        bodyParts.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      nodes.push(
        <div
          key={`blk-${blockKey++}`}
          className={kind === 'summary' ? 'pw-doc-summary' : `pw-doc-callout ${kind}`}
          {...track()}
        >
          <span className="ct">{label}</span>
          <p>{renderInlineMarkdown(bodyParts.join(' '), inlineCtx)}</p>
        </div>
      );
      continue;
    }

    if (/^>/.test(trimmed)) {
      // E05 §5.5.2 quotation; a closing "— Source" line becomes the attribution.
      const quoteLines: string[] = [];
      while (i < lines.length && /^>/.test(lines[i].trim())) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      const paras = quoteLines
        .join('\n')
        .split(/\n\s*\n/)
        .map((para) => para.replace(/\n/g, ' ').trim())
        .filter(Boolean);
      nodes.push(
        <blockquote key={`blk-${blockKey++}`} className="pw-doc-quote" {...track()}>
          {paras.map((para, pIdx) =>
            /^(—|--)\s*/.test(para) ? (
              <p key={pIdx} className="attrib">
                — {para.replace(/^(—|--)\s*/, '')}
              </p>
            ) : (
              <p key={pIdx}>{renderInlineMarkdown(para, inlineCtx)}</p>
            )
          )}
        </blockquote>
      );
      continue;
    }

    if (/^\[\^([^\]\s]+)\]:/.test(trimmed)) {
      // E05 §5.7.1 footnote definition: moved out of the flowing body entirely (issue
      // #184) — it prints in the page-foot footer of whichever page its `[^id]`
      // reference lands on (`renderFootnoteFooterNodes`), never at this source line.
      i += 1;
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
      const tableStart = i;
      while (i < lines.length && /^\|.+\|/.test(lines[i].trim())) {
        rawTableLines.push(lines[i]);
        i += 1;
      }
      let sourceLine = '';
      let sourceAt: number | null = null;
      let look = i;
      while (look < lines.length && !lines[look].trim()) look += 1;
      if (look < lines.length && /^(?:Source|Note)\s*:/i.test(lines[look].trim())) {
        sourceLine = lines[look].trim();
        sourceAt = look;
        i = look + 1;
      }
      const parsedTable = parseMarkdownTableLines(rawTableLines);
      if (parsedTable) {
        const continued = continuePending && !parsedCap;
        continuePending = false;
        if (!continued) tableCounter += 1;
        const tableLabel = appendixLetter ? `Table ${appendixLetter}${tableCounter}` : `Table ${tableCounter}`;
        const lineMap = trackLines ? mapTableSourceLines(rawTableLines) : null;
        nodes.push(
          renderParsedTableBlock({
            key: `blk-${blockKey++}`,
            table: parsedTable,
            caption,
            tableNum: tableCounter,
            tableLabel,
            anchorId: continued ? null : tableAnchorId,
            sourceLine,
            inlineCtx,
            continued,
            lines: lineMap
              ? {
                  block: blockStart,
                  header: tableStart + lineMap.header,
                  delimiter: tableStart + lineMap.delimiter,
                  rows: lineMap.rows.map((r) => tableStart + r),
                  source: sourceAt,
                }
              : undefined,
          })
        );
        if (trackLines && !lineMap) {
          // Unsplittable table: measure it as one block.
          const last = nodes.pop() as React.ReactElement;
          nodes.push(React.cloneElement(last, { 'data-pw-line': blockStart } as React.HTMLAttributes<HTMLElement>));
        }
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
        level <= 2 ? 'pw-doc-h2' : level === 3 ? 'pw-doc-h3' : 'pw-doc-h4';
      const HeadingTag = level <= 2 ? 'h3' : level === 3 ? 'h4' : 'h5';
      nodes.push(
        <HeadingTag
          key={`blk-${blockKey++}`}
          id={inlineCtx.isPrintMode && headingAnchorId ? headingAnchorId : undefined}
          data-anchor-id={headingAnchorId || undefined}
          className={headingClass}
          {...track('keep')}
        >
          {numberPrefix && <span className="pw-doc-hn">{numberPrefix}</span>}
          {renderInlineMarkdown(title, inlineCtx)}
        </HeadingTag>
      );
      i += 1;
      continue;
    }

    const figBlock = parseFigureLine(trimmed, options?.assets);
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
      const resolveRenderable = (item: (typeof figBlock.items)[number]) => {
        if (!item.isAllowed) return null;
        const resolved = resolveFigureSrc(item.src, options?.assets);
        return resolved ? getRenderableFigureSrc(resolved) : null;
      };
      const singleFigureSrc =
        figBlock.items.length === 1 ? resolveRenderable(figBlock.items[0]) : null;

      nodes.push(
        <figure
          key={`blk-${blockKey++}`}
          id={inlineCtx.isPrintMode && figAnchorId ? figAnchorId : undefined}
          data-anchor-id={figAnchorId || undefined}
          className="pw-doc-figure"
          {...track()}
        >
          {figBlock.tooManyImages ? (
            <div className="pw-doc-blocked">
              Figure blocked (E05 §5.6.3): at most 2 images allowed per figure.
            </div>
          ) : figBlock.items.length === 2 ? (
            <div className="imgs">
              {figBlock.items.map((item, idx) => {
                const renderSrc = resolveRenderable(item);
                return (
                  <div key={idx}>
                    {renderSrc ? (
                      <img src={renderSrc} alt={item.alt || `Embedded figure (${idx === 0 ? 'a' : 'b'})`} />
                    ) : (
                      <div className="pw-doc-blocked">
                        {item.format === 'missing'
                          ? `Figure asset not found (E05 §5.6.2): ${item.src}`
                          : `Figure blocked (${item.isAllowed ? 'E05 §5.6.4' : 'E05 §5.6.2'}): ${item.alt || item.src}`}
                      </div>
                    )}
                    <div className="sub">
                      ({idx === 0 ? 'a' : 'b'}) {item.alt || 'Untitled'}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : singleFigureSrc ? (
            <img src={singleFigureSrc} alt={figBlock.items[0].alt || 'Embedded figure'} />
          ) : (
            <div className="pw-doc-blocked">
              {figBlock.items[0]?.format === 'missing'
                ? `Figure asset not found (E05 §5.6.2): ${figBlock.items[0].src}`
                : `Figure blocked (${figBlock.items[0]?.isAllowed ? 'E05 §5.6.4' : 'E05 §5.6.2'}): ${
                    figBlock.items[0]?.alt || figBlock.items[0]?.src
                  }`}
            </div>
          )}
          {captionText && (
            <figcaption>
              <b>{figLabel}.</b> {captionText}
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
        <p key={`blk-${blockKey++}`} className="pw-doc-task" {...track()}>
          <span
            className={`pw-doc-box${checked ? ' on' : ''}`}
            role="img"
            aria-label={checked ? 'Done' : 'Not done'}
          />
          {renderInlineMarkdown(chkM[2], inlineCtx)}
        </p>
      );
      i += 1;
      continue;
    }

    if (/^[-*]\s+\S/.test(trimmed)) {
      const items: Array<{ text: string; line: number }> = [];
      while (
        i < lines.length &&
        /^[-*]\s+\S/.test(lines[i].trim()) &&
        !/^-\s+\[([ xX])\]\s+/.test(lines[i].trim())
      ) {
        items.push({ text: lines[i].trim().replace(/^[-*]\s+/, ''), line: i });
        i += 1;
      }
      nodes.push(
        <ul key={`blk-${blockKey++}`} className="pw-doc-ul" {...track('list')}>
          {items.map((item, idx) => (
            <li key={idx} {...itemLine(item.line)}>
              {renderInlineMarkdown(item.text, inlineCtx)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    if (/^\d+[.)]\s+\S/.test(trimmed)) {
      // CommonMark: the first item's number sets the start, so a list continued on a new page keeps counting.
      const startNum = parseInt(trimmed, 10);
      const items: Array<{ text: string; line: number }> = [];
      while (i < lines.length && /^\d+[.)]\s+\S/.test(lines[i].trim())) {
        items.push({ text: lines[i].trim().replace(/^\d+[.)]\s+/, ''), line: i });
        i += 1;
      }
      nodes.push(
        <ol
          key={`blk-${blockKey++}`}
          className="pw-doc-ol"
          start={startNum !== 1 ? startNum : undefined}
          {...track('list')}
        >
          {items.map((item, idx) => (
            <li key={idx} {...itemLine(item.line)}>
              {renderInlineMarkdown(item.text, inlineCtx)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // A paragraph runs until a blank line or the start of another block (CommonMark).
    const paraLines = [trimmed];
    i += 1;
    while (i < lines.length && lines[i].trim() && !startsBlock(lines[i].trim())) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    const paraText = paraLines.join(' ');
    const trailingAnchorId = extractTrailingAnchorId(paraText);
    // E05 §5.5.6 requirement clause: "**5.1.1** Text" keeps a hanging number.
    const clauseM = /^\*\*(\d+(?:\.\d+)+)\*\*\s+(.+)$/.exec(paraText);
    if (clauseM) {
      nodes.push(
        <p
          key={`blk-${blockKey++}`}
          id={inlineCtx.isPrintMode && trailingAnchorId ? trailingAnchorId : undefined}
          data-anchor-id={trailingAnchorId || undefined}
          className="pw-doc-clause"
          {...track()}
        >
          <span className="cn">{clauseM[1]}</span>
          {renderInlineMarkdown(clauseM[2], inlineCtx)}
        </p>
      );
      continue;
    }

    // A plain paragraph is the only unit the flow measurer may split mid-block
    // (`orphans`/`widows: 2`, issue #183): tag it with its exclusive end line and its
    // own joined source text, so `A4FlowMeasurer` can map a rendered line break back
    // to a place in this text to slice it, without re-deriving it from `lines`.
    nodes.push(
      <p
        key={`blk-${blockKey++}`}
        id={inlineCtx.isPrintMode && trailingAnchorId ? trailingAnchorId : undefined}
        data-anchor-id={trailingAnchorId || undefined}
        className="pw-doc-p"
        {...(trackLines
          ? {
              'data-pw-line': blockStart,
              'data-pw-unit': 'para',
              'data-pw-line-end': i,
              'data-pw-raw': paraText,
            }
          : {})}
      >
        {renderInlineMarkdown(paraText, inlineCtx)}
      </p>
    );
  }

  return nodes;
}
