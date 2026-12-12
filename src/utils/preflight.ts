import { getCoverLengthIssues, getWaiverIssues } from './coverFields';
import { buildCrossReferenceIndex } from './crossReferences';
import { isValidCalendarIsoDate } from './dateRules';
import { auditSvgFigureSrc, summarizeDiagramSvgIssues } from './diagramSvg';
import {
  DOC_BODY_TEXT_HEX,
  DOC_PAGE_BACKGROUND_HEX,
  REVIEW_WATERMARK_OPACITY,
  REVIEW_WATERMARK_TEXT_COLOR_HEX,
} from './documentFrame';
import { classifyFigureSrc, parseFigureLine, resolveFigureSrc } from './figures';
import {
  evaluateTableFit,
  ExpandedA4Page,
  parseMarkdownTableLines,
  parseTableCaptionLine,
} from './markdownTable';
import {
  DistributionRow,
  DocumentCover,
  DocumentSection,
  FigureAssetMap,
  PreflightIssue,
  PresentationDraft,
  RevisionRow,
} from '../types/pageworks';

export interface SectionCheckResult {
  section: DocumentSection;
  items: PreflightIssue[];
}

export interface GlobalPreflightIssue {
  sec: DocumentSection;
  item: PreflightIssue;
}

const SEMVER_RE = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const VALID_STATUSES = new Set([
  'Planned',
  'Draft',
  'In Review',
  'Approved',
  'Sync Required',
  'Deprecated',
]);

export { isValidCalendarIsoDate };

/** E02 §5.3.4 / B02 §5.5.1: WCAG 2.2 AA minimum contrast for normal body text. */
export const MIN_BODY_TEXT_CONTRAST_RATIO = 4.5;

/**
 * Minimal WCAG 2.2 relative-luminance contrast calculation, scoped to the review
 * watermark check below. `#RRGGBB` only (no alpha; the watermark's own opacity is
 * applied by `blendHexOverBackground` before this runs).
 */
function hexToRgb8(hex: string): [number, number, number] {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) throw new Error(`computeWatermarkBodyTextContrast: invalid hex color "${hex}"`);
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function srgb8ToLinear(c8: number): number {
  const c = c8 / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function relativeLuminance(rgb: [number, number, number]): number {
  const [r, g, b] = rgb.map(srgb8ToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG 2.2 contrast ratio (1 to 21) between two opaque `#RRGGBB` colors. */
export function contrastRatioHex(hexA: string, hexB: string): number {
  const lA = relativeLuminance(hexToRgb8(hexA));
  const lB = relativeLuminance(hexToRgb8(hexB));
  const lighter = Math.max(lA, lB);
  const darker = Math.min(lA, lB);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Alpha-composites an `#RRGGBB` foreground over an opaque `#RRGGBB` background. */
function blendHexOverBackground(foregroundHex: string, alpha: number, backgroundHex: string): string {
  const [fr, fg, fb] = hexToRgb8(foregroundHex);
  const [br, bg, bb] = hexToRgb8(backgroundHex);
  const clampedAlpha = Math.min(1, Math.max(0, alpha));
  const blend = (f: number, b: number) => Math.round(f * clampedAlpha + b * (1 - clampedAlpha));
  const toHex = (c: number) => c.toString(16).padStart(2, '0');
  return `#${toHex(blend(fr, br))}${toHex(blend(fg, bg))}${toHex(blend(fb, bb))}`;
}

export interface WatermarkContrastParams {
  /** Page paper colour the watermark and body text both sit on. */
  pageBackgroundHex: string;
  watermarkHex: string;
  /** 0 to 1 (E02 §5.3.3: 10%-15%, implementation choice 12%). */
  watermarkOpacity: number;
  bodyTextHex: string;
}

/**
 * Contrast ratio between the document's body text colour and the watermark blended
 * over the page background at its fixed opacity — the worst case where the watermark
 * sits directly behind a line of body text.
 */
export function computeWatermarkBodyTextContrast(params: WatermarkContrastParams): number {
  const blendedBackground = blendHexOverBackground(
    params.watermarkHex,
    params.watermarkOpacity,
    params.pageBackgroundHex
  );
  return contrastRatioHex(blendedBackground, params.bodyTextHex);
}

/**
 * E02 §5.3.4 (SHALL): the review watermark must not drop body text contrast below the
 * 4.5:1 WCAG 2.2 AA minimum (B02 §5.5.1). Blocks export (returns a `PreflightIssue`)
 * when it would.
 */
export function getReviewWatermarkContrastIssue(
  params: WatermarkContrastParams
): PreflightIssue | null {
  const ratio = computeWatermarkBodyTextContrast(params);
  if (ratio >= MIN_BODY_TEXT_CONTRAST_RATIO) return null;
  return {
    msg: `Review watermark at ${Math.round(params.watermarkOpacity * 100)}% opacity would drop body text contrast to ${ratio.toFixed(2)}:1, below the 4.5:1 WCAG 2.2 AA minimum. Turn off the review watermark before export.`,
    standard: 'E02 §5.3.4',
  };
}

/**
 * Drops repeats of the same check in one section (same message, rule, field and
 * line), so one broken reference written twice on a line is listed once.
 */
export function dedupeIssues(items: readonly PreflightIssue[]): PreflightIssue[] {
  const seen = new Set<string>();
  return items.filter((it) => {
    const key = [it.msg, it.standard, it.fieldId ?? '', it.lineIdx ?? ''].join('\u0000');
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function withExtraIssues<
  T extends { sectionsWithChecks: DocumentSection[]; allIssues: GlobalPreflightIssue[] },
>(result: T, bySection: Map<string, PreflightIssue[]>): T {
  if (bySection.size === 0) return result;
  const sectionsWithChecks = result.sectionsWithChecks.map((sec) => {
    const extra = bySection.get(sec.id);
    if (!extra) return sec;
    const checkItems = dedupeIssues([...(sec.checkItems || []), ...extra]);
    return { ...sec, checkItems, checks: checkItems.map((it) => it.msg) };
  });
  const allIssues: GlobalPreflightIssue[] = [];
  sectionsWithChecks.forEach((sec) => (sec.checkItems || []).forEach((item) => allIssues.push({ sec, item })));
  return { ...result, sectionsWithChecks, allIssues };
}

/** What the cover measurer found on the rendered A4 cover (E01 §5.5.5). */
export interface CoverFit {
  /** Title and subtitle are taller than their 92 mm box. */
  titlesOverflow: boolean;
  /** The metadata panel has grown up into the title block. */
  panelOverlap: boolean;
}

/**
 * E01 §5.5.5: a cover field that overflows its layout box is named with its
 * fix and blocks both exports.
 */
export function addCoverOverflowIssues<
  T extends { sectionsWithChecks: DocumentSection[]; allIssues: GlobalPreflightIssue[] },
>(result: T, fit: CoverFit | null | undefined): T {
  if (!fit) return result;
  const items: PreflightIssue[] = [];
  if (fit.titlesOverflow) {
    items.push({
      msg: 'Title and subtitle are taller than the cover title box and would be clipped. Shorten the title or the subtitle.',
      standard: 'E01 §5.5.5',
      fieldId: 'cov-title',
    });
  }
  if (fit.panelOverlap) {
    items.push({
      msg: 'Cover metadata panel overlaps the title. Shorten the Owner, Approver or Identifier value, or the title.',
      standard: 'E01 §5.5.5',
      fieldId: 'cov-owner',
    });
  }
  const coverSec = result.sectionsWithChecks.find((sec) => sec.type === 'form');
  if (!coverSec || items.length === 0) return result;
  return withExtraIssues(result, new Map([[coverSec.id, items]]));
}

/**
 * Adds a blocking check for every flowed page whose content is still taller than
 * the 170 × 225 mm body box (E01 §5.2), so nothing is clipped silently in export.
 */
export function addPageOverflowIssues<
  T extends { sectionsWithChecks: DocumentSection[]; allIssues: GlobalPreflightIssue[] },
>(result: T, pages: readonly ExpandedA4Page[]): T {
  const bySection = new Map<string, PreflightIssue[]>();
  for (const page of pages) {
    if (!page.overflow) continue;
    const items = bySection.get(page.sec.id) ?? [];
    items.push({
      msg: `Page ${page.pageNum} is taller than the 170 × 225 mm body box and would be clipped. Split or shorten the block that starts the overflow.`,
      standard: 'E01 §5.2',
      ...(page.slice.kind === 'prose' ? { lineIdx: page.slice.startLine } : {}),
    });
    bySection.set(page.sec.id, items);
  }
  return withExtraIssues(result, bySection);
}

export function runDocumentPreflight(params: {
  cover: DocumentCover;
  sections: DocumentSection[];
  distributionRows: DistributionRow[];
  revisionRows: RevisionRow[];
  distIncludePdf: boolean;
  revIncludePdf: boolean;
  assets?: FigureAssetMap;
  /** The resolved per-document review-watermark option (#185, E02 §5.3.3). */
  reviewWatermarkEnabled?: boolean;
}): {
  sectionsWithChecks: DocumentSection[];
  allIssues: GlobalPreflightIssue[];
  missingApprover: boolean;
} {
  const {
    cover,
    sections,
    distributionRows,
    revisionRows,
    distIncludePdf,
    revIncludePdf,
    assets,
    reviewWatermarkEnabled = false,
  } = params;

  const covTitle = (cover['cov-title'] || '').trim();
  const covId = (cover['cov-id'] || '').trim();
  const covVer = (cover['cov-version'] || '').trim();
  const covStatus = (cover['cov-status'] || '').trim();
  const covCategory = (cover['cov-category'] || '').trim();
  const covDate = (cover['cov-date'] || '').trim();
  const covNextReview = (cover['cov-next-review'] || '').trim();
  const covClassification = (cover['cov-classification'] || '').trim();
  const covOwner = (cover['cov-owner'] || '').trim();
  const covApprover = (cover['cov-approver'] || '').trim();
  const missingApprover = !covApprover;

  const xrefIndex = buildCrossReferenceIndex({ sections });

  const fnDefs = new Map<string, string>();
  sections.forEach((sec) => {
    if (sec.type !== 'prose') return;
    const lines = sec.body.split('\n');
    for (const line of lines) {
      const defM = /^\[\^([^\]\s]+)\]:/.exec(line);
      if (defM && !fnDefs.has(defM[1])) {
        fnDefs.set(defM[1], sec.id);
      }
    }
  });

  const hasAnyProseBody = sections.some(
    (s) => s.type === 'prose' && s.body.trim().length > 0
  );
  let globalTableCounter = 0;

  const sectionsWithChecks = sections.map((sec) => {
    const items: PreflightIssue[] = [];

    if (sec.id === 'cover') {
      if (!covTitle)
        items.push({
          msg: 'Title is required before export.',
          standard: 'E01 §5.1.3',
          fieldId: 'cov-title',
        });
      if (!covId)
        items.push({
          msg: 'Identifier is required before export.',
          standard: 'E01 §5.1.3',
          fieldId: 'cov-id',
        });
      if (!covVer || !SEMVER_RE.test(covVer) || covVer === 'v0.0.0') {
        items.push({
          msg: `Version "${covVer || '(empty)'}" must follow vMAJOR.MINOR.ERRATA (excluding v0.0.0).`,
          standard: 'E02 §5.1',
          fieldId: 'cov-version',
        });
      }
      if (!VALID_STATUSES.has(covStatus)) {
        items.push({
          msg: `Status "${covStatus || '(empty)'}" must be one of: Planned, Draft, In Review, Approved, Sync Required, Deprecated.`,
          standard: 'C02 §5.4.1',
          fieldId: 'cov-status-trigger',
        });
      } else if (
        covStatus === 'Approved' &&
        SEMVER_RE.test(covVer) &&
        covVer.startsWith('v0.')
      ) {
        items.push({
          msg: `Approved status requires a v1.0.0+ release version (current: ${covVer}).`,
          standard: 'C02 §5.4.1',
          fieldId: 'cov-version',
        });
      }
      if (!covCategory)
        items.push({
          msg: 'Category is required before export.',
          standard: 'E01 §5.1.3',
          fieldId: 'cov-category',
        });
      if (!covDate || !isValidCalendarIsoDate(covDate)) {
        items.push({
          msg: `Issue date "${covDate || '(empty)'}" must be a valid ISO 8601 date (YYYY-MM-DD).`,
          standard: 'C04 §5.2',
          fieldId: 'cov-date',
        });
      }
      if (covNextReview) {
        if (!isValidCalendarIsoDate(covNextReview)) {
          items.push({
            msg: `Next review "${covNextReview}" must be a valid ISO 8601 date (YYYY-MM-DD).`,
            standard: 'C04 §5.2',
            fieldId: 'cov-next-review',
          });
        } else if (isValidCalendarIsoDate(covDate) && covNextReview < covDate) {
          items.push({
            msg: `Next review (${covNextReview}) cannot be earlier than the issue date (${covDate}).`,
            standard: 'C04 §5.2',
            fieldId: 'cov-next-review',
          });
        }
      }
      if (!covClassification)
        items.push({
          msg: 'Classification is required before export.',
          standard: 'E01 §5.1.3',
          fieldId: 'cov-classification',
        });
      if (!covOwner)
        items.push({
          msg: 'Owner is required before export.',
          standard: 'E01 §5.1.3',
          fieldId: 'cov-owner',
        });
      if (!covApprover)
        items.push({
          msg: 'Approver is required before export.',
          standard: 'E01 §5.1.3',
          fieldId: 'cov-approver',
        });
      items.push(...getWaiverIssues(cover), ...getCoverLengthIssues(cover));
      if (reviewWatermarkEnabled) {
        const contrastIssue = getReviewWatermarkContrastIssue({
          pageBackgroundHex: DOC_PAGE_BACKGROUND_HEX,
          watermarkHex: REVIEW_WATERMARK_TEXT_COLOR_HEX,
          watermarkOpacity: REVIEW_WATERMARK_OPACITY,
          bodyTextHex: DOC_BODY_TEXT_HEX,
        });
        if (contrastIssue) items.push(contrastIssue);
      }
      if (!hasAnyProseBody)
        items.push({
          msg: 'Write the text of at least one chapter before export.',
          standard: 'E01 §5.1.3',
        });
    }

    if (sec.type === 'distribution' && distIncludePdf) {
      distributionRows.forEach((row, rIdx) => {
        if (!row.name.trim() || !row.role.trim() || !row.org.trim()) {
          items.push({
            msg: `Distribution row ${rIdx + 1} needs a name, role, and organization.`,
            standard: 'E01 §5.1.4',
          });
        }
      });
    }

    if (sec.type === 'revisions' && revIncludePdf) {
      if (revisionRows.length === 0) {
        items.push({
          msg: 'Add at least one revision history row.',
          standard: 'E01 §5.1.4 / E05 §5.8',
        });
      } else {
        const validTypes = new Set(['major', 'minor', 'errata', 'pre-release']);
        revisionRows.forEach((row, rIdx) => {
          if (
            !row.version.trim() ||
            !row.date.trim() ||
            !row.type.trim() ||
            !row.summary.trim() ||
            !row.approver.trim()
          ) {
            items.push({
              msg: `Revision history row ${rIdx + 1} needs a version, date, type, summary, and approver.`,
              standard: 'E01 §5.1.4',
            });
          } else {
            if (!SEMVER_RE.test(row.version.trim()) || row.version.trim() === 'v0.0.0') {
              items.push({
                msg: `Revision history row ${rIdx + 1} has invalid version "${row.version}".`,
                standard: 'E01 §5.1.4',
              });
            }
            if (rIdx === 0 && covVer && row.version.trim() !== covVer) {
              items.push({
                msg: `Top revision version ("${row.version}") must match document version ("${covVer}").`,
                standard: 'E01 §5.1.4',
              });
            }
            if (!isValidCalendarIsoDate(row.date.trim())) {
              items.push({
                msg: `Revision history row ${rIdx + 1} has invalid ISO 8601 date "${row.date}".`,
                standard: 'C04 §5.2',
              });
            }
            if (!validTypes.has(row.type.trim().toLowerCase())) {
              items.push({
                msg: `Revision history row ${rIdx + 1} type "${row.type}" must be Major, Minor, Errata, or Pre-Release.`,
                standard: 'E01 §5.1.4',
              });
            }
          }
        });
      }
    }

    if (sec.type === 'prose') {
      const lines = sec.body.split('\n');
      let inFence = false;
      let inTable = false;
      let tableStartLine = -1;
      let tableEndLine = -1;
      let currentTableNum = 0;
      let hasTableCaption = false;
      let isLandscapeTable = false;
      let currentTableLines: string[] = [];
      let sawHeaderSep = false;

      const finalizeTableCheck = (endIdx: number) => {
        if (!inTable) return;
        let foundSource = false;
        for (let k = endIdx + 1; k < lines.length; k++) {
          const t = lines[k].trim();
          if (!t) continue;
          if (/^(?:Source|Note)\s*:/i.test(t)) foundSource = true;
          break;
        }
        if (hasTableCaption && !foundSource) {
          items.push({
            msg: `Table ${currentTableNum} is missing a Source: line underneath.`,
            standard: 'E05 §5.4.6',
            fixType: 'insert-table-source',
            lineIdx: tableEndLine,
          });
        }
        const parsedTable = parseMarkdownTableLines(currentTableLines);
        if (parsedTable) {
          const fit = evaluateTableFit(parsedTable, {
            isLandscape: isLandscapeTable,
            hasSourceLine: foundSource,
          });
          if (!fit.fits) {
            if (fit.reason === 'portrait-width') {
              items.push({
                msg: `Table ${currentTableNum} exceeds the 170 mm portrait text block (~${Math.round(
                  fit.estimatedWidthMm
                )} mm); add {landscape} to the Table: caption or reduce columns.`,
                standard: 'E05 §5.4.8',
                lineIdx: tableStartLine,
              });
            } else {
              items.push({
                msg: `Landscape Table ${currentTableNum} exceeds the 222 mm × 170 mm rotated region (~${Math.round(
                  fit.estimatedWidthMm
                )} × ${Math.round(fit.estimatedHeightMm)} mm); split it into smaller tables.`,
                standard: 'E05 §5.4.8',
                lineIdx: tableStartLine,
              });
            }
          }
        }
        inTable = false;
        hasTableCaption = false;
        isLandscapeTable = false;
        currentTableLines = [];
        sawHeaderSep = false;
      };

      for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        const trimmed = line.trim();

        if (/^```/.test(trimmed)) {
          inFence = !inFence;
          continue;
        }
        if (inFence) continue;

        if ((sec.group === 'chapters' || sec.id.startsWith('app')) && /^#\s+\S/.test(trimmed)) {
          items.push({
            msg: 'This line starts a new chapter (# Heading). Demote to ## or split into a new section.',
            standard: 'E05 §5.2.2',
            fixType: 'demote-h1',
            lineIdx: i,
          });
        }

        if (sec.id !== 'opening' && /\[!SUMMARY\]/i.test(line)) {
          items.push({
            msg: 'Summary callout ([!SUMMARY]) must appear in Opening before the first chapter.',
            standard: 'E05 §5.8',
            lineIdx: i,
          });
        }

        const parsedCaption = parseTableCaptionLine(trimmed);
        if (parsedCaption) {
          hasTableCaption = true;
          isLandscapeTable = parsedCaption.isLandscape;
          continue;
        }

        if (/^\|.+\|/.test(trimmed)) {
          if (!inTable) {
            inTable = true;
            globalTableCounter += 1;
            currentTableNum = globalTableCounter;
            tableStartLine = i;
            currentTableLines = [];
          }
          tableEndLine = i;
          currentTableLines.push(line);
          const cells = trimmed
            .slice(1, trimmed.endsWith('|') ? -1 : undefined)
            .split('|')
            .map((c) => c.trim());
          if (!sawHeaderSep && cells.every((c) => /^:?-{2,}:?$/.test(c))) {
            sawHeaderSep = true;
          } else if (!sawHeaderSep && i === tableStartLine) {
            cells.forEach((c, colIdx) => {
              if (!c)
                items.push({
                  msg: `Table ${currentTableNum} column ${colIdx + 1} has an empty header cell.`,
                  standard: 'E05 §5.5',
                  lineIdx: i,
                });
            });
          } else if (sawHeaderSep) {
            cells.forEach((c, colIdx) => {
              if (!c)
                items.push({
                  msg: `Table ${currentTableNum} row ${i - tableStartLine - 1}, column ${colIdx + 1} is blank (use "—" if not applicable).`,
                  standard: 'E05 §5.4.5',
                  lineIdx: i,
                });
            });
          }
        } else if (inTable) {
          finalizeTableCheck(tableEndLine);
        }

        const parsedFig = parseFigureLine(line, assets);
        if (parsedFig?.tooManyImages) {
          items.push({
            msg: `Figure on line ${i + 1} contains ${parsedFig.items.length} images; at most 2 side-by-side images are permitted per figure.`,
            standard: 'E05 §5.6.3',
            lineIdx: i,
          });
        }
        for (const imgM of line.matchAll(/!\[([^\]]*)\]\(([^)]+)\)/g)) {
          const alt = imgM[1].trim();
          const src = imgM[2].trim().split(/\s+/)[0];
          const cls = classifyFigureSrc(src, assets);
          if (!alt) {
            items.push({
              msg: `Figure "${src}" is missing alternative text (alt).`,
              standard: 'E05 §5.6.1',
              lineIdx: i,
            });
          }
          if (cls.format === 'missing') {
            items.push({
              msg: `Embedded figure asset "${src}" was not found in this document; re-embed the image or fix the reference.`,
              standard: 'E05 §5.6.2',
              lineIdx: i,
            });
          } else if (cls.format === 'remote') {
            items.push({
              msg: `Remote image URL "${src}" is forbidden; embed PNG, JPEG, or SVG locally.`,
              standard: 'E05 §5.6.2',
              lineIdx: i,
            });
          } else if (cls.format === 'unsupported') {
            items.push({
              msg: `Unsupported figure format in "${alt || src}"; embed PNG, JPEG, or SVG only (GIF/WebP blocked).`,
              standard: 'E05 §5.6.2',
              lineIdx: i,
            });
          } else if (cls.format === 'malformed') {
            items.push({
              msg: `Malformed embedded image URI in "${alt || src}".`,
              standard: 'E05 §5.6.2',
              lineIdx: i,
            });
          } else if (cls.format === 'svg') {
            const resolvedSrc = resolveFigureSrc(src, assets);
            const svgAudit = resolvedSrc ? auditSvgFigureSrc(resolvedSrc) : null;
            if (svgAudit && !svgAudit.ok) {
              const summary = summarizeDiagramSvgIssues(svgAudit.issues);
              items.push({
                msg: svgAudit.svg
                  ? `Diagram SVG "${alt || 'figure'}" contains ${summary}; it is stripped in preview and blocks export until sanitized.`
                  : `Diagram SVG "${alt || 'figure'}" is not a usable SVG (${summary}); replace the file.`,
                standard: 'E05 §5.6.4',
                fixType: svgAudit.svg ? 'sanitize-svg' : undefined,
                lineIdx: i,
              });
            }
          }
        }

        for (const fnM of line.matchAll(/\[\^([^\]\s]+)\](?!:)/g)) {
          const fnId = fnM[1];
          if (!fnDefs.has(fnId)) {
            items.push({
              msg: `Missing footnote definition for [^${fnId}].`,
              standard: 'E05 §5.7.1',
              lineIdx: i,
            });
          }
        }

      }

      if (inTable) finalizeTableCheck(tableEndLine);

      for (const miss of xrefIndex.missingRefs) {
        if (miss.sectionId === sec.id) {
          items.push({
            msg: `Broken internal reference "#${miss.targetId}" — target ID does not exist.`,
            standard: 'E05 §5.7.2',
            lineIdx: miss.lineIdx,
          });
        }
      }

      for (const dup of xrefIndex.duplicates) {
        if (dup.sectionId === sec.id) {
          items.push({
            msg: `Duplicate element ID "#${dup.id}". Assign a unique {#id}.`,
            standard: 'E05 §5.7.2',
            lineIdx: dup.lineIdx,
          });
        }
      }

      for (const res of xrefIndex.reserved) {
        if (res.sectionId === sec.id) {
          items.push({
            msg: `Element ID "#${res.id}" collides with a reserved interface DOM identifier (D04 §5.3.1). Choose a different {#id}.`,
            standard: 'E05 §5.7.2',
            lineIdx: res.lineIdx,
          });
        }
      }

      for (const sM of sec.body.matchAll(/```signoff\n([\s\S]*?)```/gi)) {
        const block = sM[1];
        const hasName = /^\s*Name\s*:\s*\S+/im.test(block);
        const hasRole = /^\s*Role\s*:\s*\S+/im.test(block);
        if (!hasName || !hasRole) {
          items.push({
            msg: 'Sign-off block entry must specify both Name and Role.',
            standard: 'E05 §5.5.7',
          });
        }
      }
    }

    const unique = dedupeIssues(items);
    return {
      ...sec,
      checkItems: unique,
      checks: unique.map((it) => it.msg),
    };
  });

  const allIssues: GlobalPreflightIssue[] = [];
  sectionsWithChecks.forEach((sec) => {
    (sec.checkItems || []).forEach((item) => {
      allIssues.push({ sec, item });
    });
  });

  return { sectionsWithChecks, allIssues, missingApprover };
}

export function runPresentationPreflight(deck: PresentationDraft): Map<string, PreflightIssue[]> {
  const map = new Map<string, PreflightIssue[]>();
  deck.slides.forEach((slide) => {
    const issues: PreflightIssue[] = [];
    if (!slide.title.trim()) {
      issues.push({
        msg: `Slide ${slide.num} is missing a headline.`,
        standard: 'E04 §5.2.1',
      });
    }
    const lineCount = slide.body.split('\n').filter((l) => l.trim().length > 0).length;
    if (lineCount > 12) {
      issues.push({
        msg: `Slide ${slide.num} exceeds 12 content lines (${lineCount} lines) — risk of 16:9 overflow.`,
        standard: 'E04 §5.2.3',
      });
    }
    if (!slide.footerNote?.trim() && !deck.owner.trim()) {
      issues.push({
        msg: `Slide ${slide.num} is missing a footer attribution.`,
        standard: 'E04 §5.2.4',
      });
    }
    map.set(slide.id, issues);
  });
  return map;
}

/**
 * E04 §5.2.3: any slide whose rendered 16:9 body overflows its 960 × 540 frame
 * raises a blocking check so overflowing slides cannot be exported or split onto
 * an extra PDF page.
 */
export function addSlideOverflowIssues(
  baseMap: Map<string, PreflightIssue[]>,
  slides: readonly PresentationDraft['slides'][number][],
  overflowSlideIds: ReadonlySet<string>
): Map<string, PreflightIssue[]> {
  if (overflowSlideIds.size === 0) return baseMap;
  const next = new Map<string, PreflightIssue[]>();
  slides.forEach((slide) => {
    const existing = baseMap.get(slide.id) || [];
    if (!overflowSlideIds.has(slide.id)) {
      next.set(slide.id, existing);
      return;
    }
    next.set(
      slide.id,
      dedupeIssues([
        ...existing,
        {
          msg: `Slide ${slide.num} content overflows the 16:9 frame and would be clipped. Shorten the headline or body text.`,
          standard: 'E04 §5.2.3',
        },
      ])
    );
  });
  return next;
}

export function countWordsInText(str: string): number {
  const cleaned = String(str || '').trim();
  return cleaned ? cleaned.split(/\s+/).length : 0;
}

export function stripMarkdownSyntaxForWords(md: string): string {
  return String(md || '')
    .replace(/\{#[A-Za-z0-9_-]+\}/g, '')
    .replace(/\{landscape\}/gi, '')
    .replace(/\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION|SUMMARY)\]/gi, '')
    .replace(/^```[\w-]*$/gm, '')
    .replace(/^\[\^[^\]]+\]:/gm, '')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/^\|?[\s:|-]+\|?$/gm, '')
    .replace(/\|/g, ' ')
    .replace(/^[#>*+-]+\s+/gm, '')
    .replace(/[*_`~]/g, '');
}

export function countRealisedDocumentWords(params: {
  cover: DocumentCover;
  sections: DocumentSection[];
  distributionRows: DistributionRow[];
  revisionRows: RevisionRow[];
}): number {
  const { cover, sections, distributionRows, revisionRows } = params;
  let total = countWordsInText(
    [
      cover['cov-title'],
      cover['cov-subtitle'],
      cover['cov-id'],
      cover['cov-version'],
      cover['cov-owner'],
      cover['cov-approver'],
    ].join(' ')
  );

  sections.forEach((sec) => {
    if (sec.type === 'prose') {
      total += countWordsInText((sec.num ? `${sec.num}. ` : '') + sec.label);
      total += countWordsInText(stripMarkdownSyntaxForWords(sec.body));
    } else if (sec.type === 'distribution') {
      const distText = distributionRows.map((r) => `${r.name} ${r.role} ${r.org}`).join(' ');
      total += countWordsInText(`${sec.label} ${distText}`);
    } else if (sec.type === 'auto') {
      total += countWordsInText(`${sec.label} ${sections.map((s) => s.label).join(' ')}`);
    } else if (sec.type === 'revisions') {
      const revText = revisionRows
        .map((r) => `${r.version} ${r.date} ${r.type} ${r.summary} ${r.approver}`)
        .join(' ');
      total += countWordsInText(`${sec.label} ${revText}`);
    } else if (sec.type === 'backpage') {
      total += countWordsInText('Irvantri Standards Controlled Document End of Document');
    }
  });

  return total;
}

export function parseExportPageRange(
  raw: string,
  maxPage: number
): { valid: boolean; pages: number[]; label: string } {
  const invalid = { valid: false, pages: [] as number[], label: '' };
  const cleaned = String(raw || '')
    .trim()
    .replace(/[–—]/g, '-');
  if (!cleaned) return invalid;
  // Comma lists of pages and ranges, e.g. "1, 3, 5-7" (defect audit L10)
  const picked = new Set<number>();
  for (const part of cleaned.split(',')) {
    const t = part.trim();
    const single = /^(\d+)$/.exec(t);
    const range = /^(\d+)\s*-\s*(\d+)$/.exec(t);
    if (single) {
      const p = Number(single[1]);
      if (p < 1 || p > maxPage) return invalid;
      picked.add(p);
    } else if (range) {
      const start = Number(range[1]);
      const end = Number(range[2]);
      if (start < 1 || end < start || end > maxPage) return invalid;
      for (let p = start; p <= end; p++) picked.add(p);
    } else {
      return invalid;
    }
  }
  const pages = [...picked].sort((a, b) => a - b);
  const runs: string[] = [];
  for (let i = 0; i < pages.length; ) {
    let j = i;
    while (j + 1 < pages.length && pages[j + 1] === pages[j] + 1) j++;
    runs.push(i === j ? `${pages[i]}` : `${pages[i]}–${pages[j]}`);
    i = j + 1;
  }
  return { valid: true, pages, label: runs.join(', ') };
}
