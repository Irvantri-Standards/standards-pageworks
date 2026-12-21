// Filled Copies saved by the retired TPL-E01-03, TPL-E01-06 and TPL-E04-02
// HTML masters (E01 §5.5.12, E04 §5.4.6). Each keeps its values in one JSON
// script block. The file is untrusted input: only known keys are read, every
// value is coerced, and only raster or SVG image data URIs are kept.
import type {
  DocumentSection,
  DocumentStatus,
  SlideItem,
  SlideLayoutKind,
  WorkspaceItem,
} from '../types/pageworks';
import { normalizeDocumentSections } from './nomenclature';
import { createDefaultCover } from './workspaceDefaults';

export type LegacyFilledCopy =
  | { item: WorkspaceItem; notes: string[] }
  | { error: string };

type Values = Record<string, unknown>;
const isRecord = (v: unknown): v is Values =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const record = (v: unknown): Values => (isRecord(v) ? v : {});
const text = (v: unknown) =>
  typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '';
const list = (v: unknown) => (Array.isArray(v) ? v : []).map(text).filter(Boolean);

const STATUSES: DocumentStatus[] = ['Planned', 'Draft', 'In Review', 'Approved', 'Sync Required', 'Deprecated'];
function toStatus(value: unknown, notes: string[]): DocumentStatus {
  const found = STATUSES.find((s) => s === text(value));
  if (!found && text(value)) notes.push(`Status "${text(value)}" is unknown and was set to Draft.`);
  return found ?? 'Draft';
}

const newId = (prefix: string) =>
  `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

interface CoverInput {
  title: unknown;
  subtitle: unknown;
  category: unknown;
  identifier: unknown;
  version: unknown;
  date: unknown;
  owner: unknown;
  approver: unknown;
  status: DocumentStatus;
  waiver: boolean;
  waiverId: unknown;
  waiverExpiry: unknown;
}

function documentItem(
  input: CoverInput,
  chapters: DocumentSection[],
  code: string,
  now: string,
): WorkspaceItem {
  const docId = newId('doc');
  const cover = createDefaultCover({
    'cov-title': text(input.title),
    'cov-subtitle': text(input.subtitle),
    'cov-category': text(input.category),
    'cov-id': text(input.identifier) || code,
    'cov-version': text(input.version),
    'cov-status': input.status,
    'cov-date': text(input.date),
    'cov-next-review': '',
    'cov-owner': text(input.owner),
    'cov-approver': text(input.approver),
    'cov-waiver': input.waiver,
    ...(input.waiver
      ? { 'cov-waiver-id': text(input.waiverId), 'cov-waiver-expiry': text(input.waiverExpiry) }
      : {}),
  });
  return {
    id: docId,
    code: cover['cov-id'],
    title: cover['cov-title'],
    mode: 'Formal Document',
    status: input.status,
    createdAt: now,
    updatedAt: now,
    draft: {
      docId,
      createdAt: now,
      updatedAt: now,
      activeId: chapters[0]?.id ?? 'cover',
      cover,
      sections: normalizeDocumentSections([
        { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
        { id: 'dist', group: 'front', label: 'Distribution List', type: 'distribution', body: '' },
        { id: 'toc', group: 'front', label: 'Table of Contents', type: 'auto', body: '' },
        ...chapters,
        { id: 'history', group: 'back', label: 'Revision History', type: 'revisions', body: '' },
        { id: 'backpage', group: 'back', label: 'Back Page', type: 'backpage', body: '' },
      ]),
      distributionRows: [],
      revisionRows: [],
    },
  };
}

/** Splits the single Markdown body into chapters at level-1 headings outside code fences. */
function toChapters(body: string): DocumentSection[] {
  const chapters: { label: string; lines: string[] }[] = [];
  let current = { label: 'Introduction', lines: [] as string[] };
  let fence = '';
  for (const line of body.replace(/\r\n?/g, '\n').split('\n')) {
    const mark = /^\s*(`{3,}|~{3,})/.exec(line)?.[1] ?? '';
    if (mark && !fence) fence = mark;
    else if (mark && mark[0] === fence[0] && mark.length >= fence.length) fence = '';
    const heading = fence ? null : /^#\s+(.+?)\s*$/.exec(line);
    if (!heading) {
      current.lines.push(line);
      continue;
    }
    chapters.push(current);
    current = { label: heading[1], lines: [] };
  }
  chapters.push(current);
  return chapters
    .map((c) => ({ label: c.label, body: c.lines.join('\n').trim() }))
    .filter((c, index) => index > 0 || c.body)
    .map((c, index) => ({
      id: `ch${index + 1}`,
      group: 'chapters' as const,
      num: String(index + 1),
      label: c.label,
      type: 'prose' as const,
      body: c.body,
    }));
}

const tableCells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replace(/\\\|/g, '|'));

function fromDocumentMaster(state: Values, code: string, now: string): LegacyFilledCopy {
  const fields = record(state.fields);
  if (!('f-title' in fields) || !('f-body' in fields))
    return { error: 'it has no saved document fields' };
  const options = record(state.options);
  const notes: string[] = [];

  let body = text(fields['f-body']);
  const assets: Record<string, string> = {};
  for (const [name, image] of Object.entries(record(state.images))) {
    const data = text(record(image).data);
    if (!/^data:image\/(png|jpeg|svg\+xml)[;,]/i.test(data) || !/^[\w.-]+$/.test(name) || name.startsWith('__')) {
      notes.push(`Image "${name}" was not imported.`);
      continue;
    }
    assets[name] = data;
    const escaped = name.replace(/[.\\]/g, '\\$&');
    body = body.replace(new RegExp(`(!\\[[^\\]]*\\]\\()${escaped}(?=[\\s)])`, 'g'), `$1asset:${name}`);
  }

  const item = documentItem(
    {
      title: fields['f-title'],
      subtitle: fields['f-subtitle'],
      category: fields['f-category'],
      identifier: fields['f-identifier'],
      version: fields['f-version'],
      date: fields['f-date'],
      owner: fields['f-owner'],
      approver: fields['f-approver'],
      status: toStatus(fields['f-status'], notes),
      waiver: Boolean(text(fields['f-waiver'])),
      waiverId: fields['f-waiver'],
      waiverExpiry: fields['f-waiver-expiry'],
    },
    toChapters(body),
    code,
    now,
  );
  const draft = item.draft!;
  draft.distributionRows = text(fields['f-distribution'])
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => {
      const [name = '', role = '', ...org] = tableCells(line);
      return { name, role, org: org.join(' | ') };
    });
  draft.revisionRows = text(fields['f-history'])
    .split('\n')
    .filter((line) => line.trim().startsWith('|') && !/^[|\s:-]+$/.test(line.trim()))
    .slice(1)
    .map((line) => {
      const [version = '', date = '', type = '', summary = '', approver = ''] = tableCells(line);
      return { version, date, type, summary, approver };
    });
  if (Object.keys(assets).length) draft.assets = assets;
  draft.showReviewWatermark = options['o-watermark'] === true;
  draft.showRunningHeaderSection = options['o-section'] !== false;
  draft.contentsSettings = {
    includeToc: true,
    tocDepth: 'Chapters & H2 sections (E05 default)',
    includeTof: options['o-lof'] === true,
    includeLot: options['o-lot'] === true,
  };
  draft.backpageSettings = {
    includeInPdf: options['o-back'] !== false,
    notice: 'Controlled document — Irvantri Standards. Verify latest revision before print.',
    includeColophon: true,
  };
  if (options['o-twosided'] === true) notes.push('The two-sided layout option has no equivalent here.');
  if (text(fields['f-superseded'])) notes.push(`Superseded by: ${text(fields['f-superseded'])} (no field for it here).`);
  notes.push('Set the next review date and check the classification.');
  return { item, notes };
}

function fromCoverMaster(state: Values, code: string, now: string): LegacyFilledCopy {
  const values = record(state.values);
  if (!('title' in values)) return { error: 'it has no saved cover fields' };
  const notes: string[] = [];
  const item = documentItem(
    {
      ...(values as unknown as CoverInput),
      date: values.issueDate,
      status: toStatus(state.status, notes),
      waiver: state.waiver === true,
      waiverId: values.waiverId,
      waiverExpiry: values.waiverExpiry,
    },
    [],
    code,
    now,
  );
  item.draft!.showReviewWatermark = state.watermark === true;
  const year = text(values.year);
  if (year && !text(values.issueDate).startsWith(year))
    notes.push(`Copyright year ${year} differs from the issue date; the issue date now sets it.`);
  if (text(values.supersededBy)) notes.push(`Superseded by: ${text(values.supersededBy)} (no field for it here).`);
  notes.push('Set the next review date and check the classification.');
  return { item, notes };
}

const LAYOUTS: Record<string, SlideLayoutKind> = {
  cover: 'Title Cover',
  content: 'Executive Summary',
  section: 'Executive Summary',
  'two-col': 'Two-Column Split',
  metrics: 'Metric Grid',
  table: 'Comparison Table',
  closing: 'Closing Sign-off',
};

function fromSlideMaster(state: Values, code: string, now: string): LegacyFilledCopy {
  const meta = record(state.meta);
  const source = Array.isArray(state.slides) ? state.slides.map(record) : [];
  if (!source.length) return { error: 'it has no saved slides' };
  const unknown = source.find((s) => !Object.hasOwn(LAYOUTS, text(s.layout)));
  if (unknown) return { error: `it has an unknown slide layout "${text(unknown.layout)}"` };
  const notes: string[] = [];
  const title = text(meta.title);
  const slides: SlideItem[] = source.map((s, index) => {
    const kind = text(s.layout);
    const lines: string[] = [];
    let speakerNotes = '';
    if (kind === 'cover') lines.push(text(meta.subtitle));
    if (kind === 'content' || kind === 'section' || kind === 'closing') lines.push(text(s.lead));
    if (kind === 'content') lines.push(...list(s.bullets).map((b) => `- ${b}`));
    if (kind === 'closing') lines.push(text(s.contact));
    if (kind === 'two-col') {
      const left = [text(s.leftTitle), ...list(s.leftBullets).map((b) => `- ${b}`)];
      const right = [text(s.rightTitle), ...list(s.rightBullets).map((b) => `- ${b}`)];
      if (left.length !== right.length && left.length !== right.length + 1)
        notes.push(`Slide ${index + 1}: the two columns differ in length, so check where they break.`);
      lines.push(...left, ...right);
    }
    if (kind === 'metrics') {
      for (const metric of (Array.isArray(s.metrics) ? s.metrics : []).map(record))
        lines.push([text(metric.val), text(metric.lbl), text(metric.note)].filter(Boolean).join(' | '));
      speakerNotes = text(s.takeaway);
      if (speakerNotes) notes.push(`Slide ${index + 1}: the takeaway line is now in the speaker notes.`);
    }
    if (kind === 'table') lines.push(...text(s.tableText).split('\n'));
    return {
      id: `slide-${index + 1}`,
      num: index + 1,
      title: kind === 'cover' ? title : text(s.heading),
      layout: LAYOUTS[kind],
      body: lines.filter((line) => line.trim()).join('\n'),
      speakerNotes,
      footerNote: text(s.eyebrow),
    };
  });
  if (text(meta.category)) notes.push(`Category "${text(meta.category)}" has no field for decks.`);
  const docId = newId('deck');
  const status = toStatus(meta.status, notes);
  return {
    item: {
      id: docId,
      code,
      title,
      mode: '16:9 Presentation',
      status,
      createdAt: now,
      updatedAt: now,
      presentation: {
        docId,
        code,
        title,
        status,
        owner: text(meta.owner),
        version: text(meta.version),
        date: text(meta.date),
        activeSlideId: 'slide-1',
        slides,
        createdAt: now,
        updatedAt: now,
      },
    },
    notes,
  };
}

const STATE_BLOCK =
  /<script\b(?=[^>]*\btype="application\/json")(?=[^>]*\bid="(filled-state|saved)")[^>]*>([\s\S]*?)<\/script>/g;

/** `null` means the page is not a legacy Filled Copy and may be imported as ordinary HTML. */
export function readLegacyFilledCopy(html: string, code: string, now: string): LegacyFilledCopy | null {
  const blocks = [...html.matchAll(STATE_BLOCK)];
  if (!blocks.length) return null;
  if (blocks.length > 1) return { error: 'it holds more than one set of saved values' };
  const [, id, raw] = blocks[0];
  let state: unknown;
  try {
    state = JSON.parse(raw);
  } catch {
    return { error: 'its saved values cannot be read' };
  }
  if (!isRecord(state))
    return { error: 'it holds no saved values (a blank template, not a Filled Copy)' };
  if (id === 'filled-state') return fromDocumentMaster(state, code, now);
  if ('slides' in state && 'meta' in state) return fromSlideMaster(state, code, now);
  if ('values' in state) return fromCoverMaster(state, code, now);
  return { error: 'its saved values are not from a known template' };
}
