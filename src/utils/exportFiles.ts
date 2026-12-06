import { EMPTY_MARK } from './coverFields';
import { expandFigureAssetsForMarkdownExport } from './figures';
import { bundleReferencedAssetsForDraft } from './workspaceAssets';
import {
  BackpageSettings,
  DistributionRow,
  DocumentCover,
  DocumentSection,
  FigureAssetMap,
  FormalDocumentDraft,
  RevisionRow,
} from '../types/pageworks';

export type PrintDocumentVariant = 'doc' | 'doc-press' | 'deck';

/**
 * Sanitizes an identifier or document title into a safe cross-platform filename stem.
 */
export function sanitizeFilenamePart(raw: string | undefined, fallback: string): string {
  const cleaned = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[-.]+|[-.]+$/g, '');
  return cleaned || fallback;
}

/**
 * Triggers a cross-browser safe file download (attaches anchor to DOM and defers URL revocation
 * so Safari, Firefox, and sandboxed iframes finish reading the Blob before cleanup).
 */
export function downloadBlobFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadJsonFile(payload: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  downloadBlobFile(blob, filename);
}

export function downloadTextFile(text: string, filename: string, mime = 'text/markdown;charset=utf-8'): void {
  const blob = new Blob([text], { type: mime });
  downloadBlobFile(blob, filename);
}

export interface PrintableSectionFlags {
  distIncludePdf?: boolean;
  revIncludePdf?: boolean;
  backpageIncludePdf?: boolean;
}

/**
 * Returns only sections enabled for PDF output, matching A4PreviewPane's exact rules.
 */
export function getPrintableSections(
  sections: DocumentSection[],
  flags: PrintableSectionFlags = {}
): DocumentSection[] {
  return sections.filter((sec) => {
    if (sec.type === 'distribution' && flags.distIncludePdf === false) return false;
    if (sec.type === 'revisions' && flags.revIncludePdf === false) return false;
    if (sec.type === 'backpage' && flags.backpageIncludePdf === false) return false;
    return true;
  });
}

/**
 * Builds a clean, portable Markdown export of a Formal Document including front-matter metadata,
 * distribution table, chapters, revision history, and back-page notice.
 */
export function buildFormalDocumentMarkdown(params: {
  cover: DocumentCover;
  sections: DocumentSection[];
  distributionRows: DistributionRow[];
  revisionRows: RevisionRow[];
  backpageSettings?: BackpageSettings;
  distIncludePdf?: boolean;
  revIncludePdf?: boolean;
  assets?: FigureAssetMap;
}): string {
  const {
    cover,
    sections,
    distributionRows,
    revisionRows,
    backpageSettings,
    distIncludePdf,
    revIncludePdf,
    assets,
  } = params;
  const title = (cover['cov-title'] || '').trim() || EMPTY_MARK;
  const subtitle = (cover['cov-subtitle'] || '').trim();
  const code = (cover['cov-id'] || '').trim() || EMPTY_MARK;
  const version = (cover['cov-version'] || '').trim() || EMPTY_MARK;
  const status = (cover['cov-status'] || 'Draft').trim();
  const owner = (cover['cov-owner'] || '').trim();
  const approver = (cover['cov-approver'] || '').trim();
  const effective = (cover['cov-date'] || '').trim();
  const review = (cover['cov-next-review'] || '').trim();
  const classification = (cover['cov-classification'] || '').trim() || EMPTY_MARK;

  const lines: string[] = [
    `# ${title}`,
    ...(subtitle ? ['', `> ${subtitle}`] : []),
    '',
    '| Field | Value |',
    '| --- | --- |',
    `| Identifier | ${code} |`,
    `| Version | ${version} |`,
    `| Status | ${status} |`,
    `| Classification | ${classification} |`,
    ...(owner ? [`| Owner | ${owner} |`] : []),
    ...(approver ? [`| Approver | ${approver} |`] : []),
    ...(effective ? [`| Issue date | ${effective} |`] : []),
    ...(review ? [`| Next review | ${review} |`] : []),
    '',
  ];

  const printable = getPrintableSections(sections, {
    distIncludePdf,
    revIncludePdf,
    backpageIncludePdf: backpageSettings?.includeInPdf,
  });

  const exportedDefinitions = new Map<string, string>();

  for (const sec of printable) {
    if (sec.type === 'prose') {
      const heading = sec.num ? `${sec.num}. ${sec.label}` : sec.label;
      const expanded = expandFigureAssetsForMarkdownExport((sec.body || '').trim(), assets);
      expanded.definitions.forEach((uri, id) => {
        if (!exportedDefinitions.has(id)) exportedDefinitions.set(id, uri);
      });
      lines.push(`## ${heading}`, '', expanded.markdown, '');
    } else if (sec.type === 'distribution' && distributionRows.length > 0) {
      lines.push(
        `## ${sec.label}`,
        '',
        '| Name | Role | Organization |',
        '| --- | --- | --- |',
        ...distributionRows.map(
          (r) => `| ${r.name || '—'} | ${r.role || '—'} | ${r.org || '—'} |`
        ),
        ''
      );
    } else if (sec.type === 'revisions' && revisionRows.length > 0) {
      lines.push(
        `## ${sec.label}`,
        '',
        '| Version | Date | Type | Summary of changes | Approver |',
        '| --- | --- | --- | --- | --- |',
        ...revisionRows.map(
          (r) =>
            `| ${r.version || '—'} | ${r.date || '—'} | ${r.type || '—'} | ${r.summary || '—'} | ${r.approver || '—'} |`
        ),
        ''
      );
    } else if (sec.type === 'backpage' && backpageSettings?.notice) {
      lines.push(`---`, '', backpageSettings.notice.trim(), '');
    }
  }

  if (exportedDefinitions.size > 0) {
    lines.push(
      '',
      ...Array.from(exportedDefinitions.entries()).map(([id, uri]) => `[${id}]: ${uri}`),
      ''
    );
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

export function buildDraftExportPayload(
  draft: FormalDocumentDraft,
  backpageSettings?: BackpageSettings,
  workspaceAssets?: FigureAssetMap
): FormalDocumentDraft {
  const bundledAssets = workspaceAssets
    ? bundleReferencedAssetsForDraft(draft, workspaceAssets)
    : draft.assets && Object.keys(draft.assets).length > 0
      ? draft.assets
      : undefined;
  const { assets: _ignored, ...rest } = draft;
  return {
    ...rest,
    backpageSettings: backpageSettings ?? draft.backpageSettings,
    ...(bundledAssets ? { assets: bundledAssets } : {}),
  };
}

const DYNAMIC_PAGE_STYLE_ID = 'pw-dynamic-page-style';
const PRINT_MODE_CLASSES = ['pw-print-doc', 'pw-print-doc-press', 'pw-print-deck'] as const;

/**
 * Returns the exact `@page` CSS rule for the requested print variant.
 */
export function getDynamicPageCss(variant: PrintDocumentVariant): string {
  if (variant === 'deck') {
    return '@page { size: 960px 540px; margin: 0; }';
  }
  if (variant === 'doc-press') {
    return '@page { size: 230mm 317mm; margin: 0; }';
  }
  return '@page { size: A4 portrait; margin: 0; }';
}

/**
 * Configures dynamic `@page` dimensions and print-mode classes on `<html>`,
 * invokes `window.print()`, and cleans up once printing completes.
 */
export function triggerScopedPrint(variant: PrintDocumentVariant, onBeforePrint?: () => void): void {
  const html = document.documentElement;
  html.classList.remove(...PRINT_MODE_CLASSES);
  html.classList.add(`pw-print-${variant}`);

  let styleEl = document.getElementById(DYNAMIC_PAGE_STYLE_ID) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = DYNAMIC_PAGE_STYLE_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = getDynamicPageCss(variant);

  const printMediaQuery =
    typeof window.matchMedia === 'function' ? window.matchMedia('print') : null;

  let cleaned = false;
  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    html.classList.remove(...PRINT_MODE_CLASSES);
    const existing = document.getElementById(DYNAMIC_PAGE_STYLE_ID);
    if (existing) existing.remove();
    window.removeEventListener('afterprint', cleanup);
    printMediaQuery?.removeEventListener?.('change', handlePrintMediaChange);
  };

  function handlePrintMediaChange(event: MediaQueryListEvent) {
    if (!event.matches) {
      cleanup();
    }
  }

  window.addEventListener('afterprint', cleanup, { once: true });
  printMediaQuery?.addEventListener?.('change', handlePrintMediaChange);

  onBeforePrint?.();

  // Wait two frames so any open <dialog> closes and print layout settles before invoking print
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      window.print();
    });
  });
}
