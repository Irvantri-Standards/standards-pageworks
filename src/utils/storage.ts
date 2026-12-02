import {
  DocumentCover,
  DocumentSection,
  DistributionRow,
  FormalDocumentDraft,
  PresentationDraft,
  RevisionRow,
  WorkspaceItem,
} from '../types/pageworks';

export const LIBRARY_KEY = 'pageworks-workspace-library-v1';
export const DRAFT_KEY = 'pageworks-formal-doc-draft-v1';
export const PALETTE_MRU_KEY = 'pageworks-palette-mru-v1';

export type StorageWriteErrorHandler = (message: string | null) => void;

let storageErrorHandler: StorageWriteErrorHandler | null = null;
let lastStorageError: string | null = null;

export function setStorageErrorHandler(handler: StorageWriteErrorHandler | null): void {
  storageErrorHandler = handler;
}

export function getLastStorageError(): string | null {
  return lastStorageError;
}

export function clearLastStorageError(): void {
  lastStorageError = null;
  storageErrorHandler?.(null);
}

function formatStorageWriteError(err: unknown): string {
  const errName =
    typeof err === 'object' && err !== null && 'name' in err
      ? String((err as { name?: unknown }).name)
      : '';
  const errCode =
    typeof err === 'object' && err !== null && 'code' in err
      ? Number((err as { code?: unknown }).code)
      : -1;
  if (
    errName === 'QuotaExceededError' ||
    errName === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    errCode === 22 ||
    errCode === 1014
  ) {
    return 'Browser storage is full — latest changes could not be saved locally. Export a JSON backup or delete older items.';
  }
  return 'Could not save to browser storage (check private browsing or storage permissions). Export a JSON backup to avoid losing changes.';
}

function reportStorageWriteError(err: unknown): void {
  const message = formatStorageWriteError(err);
  lastStorageError = message;
  storageErrorHandler?.(message);
}

function markStorageWriteSuccess(): void {
  if (lastStorageError !== null) {
    lastStorageError = null;
    storageErrorHandler?.(null);
  }
}

export function generateUniqueCopyCode(
  baseCode: string,
  existingCodes: Iterable<string>
): string {
  const normalizedBase =
    (baseCode || 'DOC').trim().replace(/-COPY(?:-\d+)?$/i, '') || 'DOC';
  const used = new Set(
    Array.from(existingCodes, (c) => String(c || '').trim().toLowerCase()).filter(Boolean)
  );
  const firstCandidate = `${normalizedBase}-COPY`;
  if (!used.has(firstCandidate.toLowerCase())) {
    return firstCandidate;
  }
  let n = 2;
  while (used.has(`${normalizedBase}-COPY-${n}`.toLowerCase())) {
    n += 1;
  }
  return `${normalizedBase}-COPY-${n}`;
}

export function formatTimestamp(iso?: string): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

export function createDefaultFormalSections(): DocumentSection[] {
  return [
    { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
    { id: 'dist', group: 'front', label: 'Distribution list', type: 'distribution', body: '' },
    { id: 'toc', group: 'front', label: 'Contents', type: 'auto', body: '' },
    {
      id: 'opening',
      group: 'front',
      label: 'Opening',
      type: 'prose',
      body: '> [!SUMMARY]\n> This procedure defines mandatory supplier due diligence, sanctions screening, and activation sign-off.',
    },
    {
      id: 'ch1',
      group: 'chapters',
      num: '1',
      label: 'Purpose and Scope',
      type: 'prose',
      body: '**1.1.1** This procedure applies to all direct and indirect suppliers onboarded across Irvantri entities.',
    },
    {
      id: 'ch2',
      group: 'chapters',
      num: '2',
      label: 'Onboarding Workflow',
      type: 'prose',
      body: '**2.1.1** Procurement shall verify legal registration, beneficial ownership, and sanctions screening prior to issuing a vendor ID.\n\n> [!NOTE]\n> High-risk suppliers require dual sign-off from Legal and Information Security.\n\nTable: Onboarding SLA targets {#tbl-sla}\n\n| Tier | Target SLA |\n| :--- | ---: |\n| Standard vendor | 5 business days |\n| Critical tier | 12 business days |',
    },
    {
      id: 'ch3',
      group: 'chapters',
      num: '3',
      label: 'Verification and Approval',
      type: 'prose',
      body: '**3.1.1** Final vendor activation requires documented sign-off in the ERP master.',
    },
    {
      id: 'appA',
      group: 'back',
      label: 'Appendix A — Checklist',
      type: 'prose',
      body: '- [x] Certificate of incorporation verified\n- [ ] Sanctions screening attached',
    },
    { id: 'history', group: 'back', label: 'Revision history', type: 'revisions', body: '' },
    { id: 'backpage', group: 'back', label: 'Back page', type: 'backpage', body: '' },
  ];
}

export function createDefaultCover(overrides?: Partial<DocumentCover>): DocumentCover {
  return {
    'cov-title': 'Supplier Onboarding Procedure',
    'cov-subtitle': 'Due diligence, compliance verification, and vendor activation controls',
    'cov-id': 'PRC-014',
    'cov-version': 'v0.3.0',
    'cov-status': 'Draft',
    'cov-category': 'Procedure',
    'cov-date': '2026-11-30',
    'cov-next-review': '2027-11-30',
    'cov-owner': 'Elena Vance',
    'cov-approver': '',
    'cov-classification': 'Internal',
    'cov-waiver': false,
    ...overrides,
  };
}

export function createDefaultDistributionRows(): DistributionRow[] {
  return [
    { name: 'Procurement Lead', role: 'Owner', org: 'Operations' },
    { name: 'Risk & Compliance', role: 'Reviewer', org: 'Legal' },
  ];
}

export function createDefaultRevisionRows(): RevisionRow[] {
  return [
    {
      version: 'v0.3.0',
      date: '2026-11-29',
      type: 'Minor',
      summary: 'Updated high-risk SLA targets',
      approver: 'Pending',
    },
  ];
}

export function createSampleFormalDocument(nowIso = new Date().toISOString()): WorkspaceItem {
  const id = `doc-${Date.now()}`;
  const cover = createDefaultCover({
    'cov-title': 'Authoring Governance Guide',
    'cov-subtitle': 'Operational specifications for controlled formal publications and digital exports.',
    'cov-id': 'IS-STD-001',
    'cov-version': 'v1.0.0',
    'cov-status': 'Approved',
    'cov-category': 'Standard',
    'cov-date': '2026-11-30',
    'cov-next-review': '2027-11-30',
    'cov-owner': 'Hary Irfantri',
    'cov-approver': 'Hary Irfantri',
    'cov-classification': 'Internal',
    'cov-waiver': false,
  });

  const sections: DocumentSection[] = [
    { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
    { id: 'dist', group: 'front', label: 'Distribution list', type: 'distribution', body: '' },
    { id: 'toc', group: 'front', label: 'Contents', type: 'auto', body: '' },
    {
      id: 'ch1',
      group: 'chapters',
      num: '1',
      label: 'Scope and Purpose',
      type: 'prose',
      body: '**1.1.1** This standard establishes normative authoring, numbering, and PDF export governance for all Irvantri controlled publications.\n\n> [!NOTE]\n> Every exported Digital PDF must pass all E01 and E05 preflight verifications prior to release.',
    },
    {
      id: 'appA',
      group: 'back',
      label: 'Appendix A — Supporting Material',
      type: 'prose',
      body: '- [x] Cover metadata fields verified\n- [x] Revision log aligned to semantic version',
    },
    { id: 'history', group: 'back', label: 'Revision history', type: 'revisions', body: '' },
    { id: 'backpage', group: 'back', label: 'Back page', type: 'backpage', body: '' },
  ];

  const revisionRows: RevisionRow[] = [
    {
      version: 'v1.0.0',
      date: '2026-11-30',
      type: 'Major',
      summary: 'Initial approved governance baseline',
      approver: 'Hary Irfantri',
    },
  ];

  const draft: FormalDocumentDraft = {
    docId: id,
    createdAt: nowIso,
    updatedAt: nowIso,
    activeId: 'ch1',
    cover,
    sections,
    distributionRows: createDefaultDistributionRows(),
    revisionRows,
    distIncludePdf: true,
    revIncludePdf: true,
    contentsSettings: {
      includeToc: true,
      tocDepth: 'Chapters & H2 sections (E05 default)',
      includeTof: true,
      includeLot: true,
    },
    backpageSettings: {
      includeInPdf: true,
      notice: 'Controlled document — Irvantri Standards. Verify latest revision before print.',
      includeColophon: true,
    },
  };

  return {
    id,
    code: 'IS-STD-001',
    title: 'Authoring Governance Guide',
    mode: 'Formal Document',
    status: 'Approved',
    createdAt: nowIso,
    updatedAt: nowIso,
    draft,
  };
}

export function createSamplePresentation(nowIso = new Date().toISOString()): WorkspaceItem {
  const id = `deck-${Date.now()}`;
  const presentation: PresentationDraft = {
    docId: id,
    code: 'DCK-004',
    title: 'Q4 Standards Governance Briefing',
    status: 'In Review',
    owner: 'Elena Vance',
    version: 'v0.9.0',
    date: '2026-12-01',
    activeSlideId: 'slide-1',
    createdAt: nowIso,
    updatedAt: nowIso,
    slides: [
      {
        id: 'slide-1',
        num: 1,
        title: 'Q4 Standards Governance Briefing',
        layout: 'Title Cover',
        body: 'Controlled authoring compliance, Paged.js finishing adoption, and Digital PDF verification across engineering teams.',
        speakerNotes: 'Introduce Q4 compliance metrics and roadmap milestones.',
        footerNote: 'Irvantri Standards · Governance Office',
      },
      {
        id: 'slide-2',
        num: 2,
        title: 'Preflight Compliance Overview',
        layout: 'Metric Grid',
        body: '98.4% | Controlled documents passing E01 metadata\n142 | Active normative standards in circulation\n0 | Unverified external asset references\n4.2 min | Average review turnaround',
        speakerNotes: 'Highlight elimination of remote image dependencies under E05 §5.6.2.',
        footerNote: 'Irvantri Standards · Metrics',
      },
      {
        id: 'slide-3',
        num: 3,
        title: 'Q1 Rollout Milestones',
        layout: 'Process Timeline',
        body: '1. January — Mandate E05 table source attribution across procurement SOPs\n2. February — Enable 2-up spread proofing for commercial press exports\n3. March — Full Tier 3 offline-first archiving rollout',
        speakerNotes: 'Close with Q1 owner assignments and sign-off dates.',
        footerNote: 'Irvantri Standards · Roadmap',
      },
    ],
  };

  return {
    id,
    code: 'DCK-004',
    title: 'Q4 Standards Governance Briefing',
    mode: '16:9 Presentation',
    status: 'In Review',
    createdAt: nowIso,
    updatedAt: nowIso,
    presentation,
  };
}

export function buildNewPresentationDraft(
  id: string,
  code: string,
  title: string,
  nowIso: string
): PresentationDraft {
  return {
    docId: id,
    code,
    title,
    status: 'Draft',
    owner: 'Document Owner',
    version: 'v0.1.0',
    date: nowIso.slice(0, 10),
    activeSlideId: 'slide-1',
    createdAt: nowIso,
    updatedAt: nowIso,
    slides: [
      {
        id: 'slide-1',
        num: 1,
        title,
        layout: 'Title Cover',
        body: 'Add briefing subtitle or executive context.',
        speakerNotes: '',
        footerNote: 'Irvantri Standards',
      },
      {
        id: 'slide-2',
        num: 2,
        title: 'Key Takeaways',
        layout: 'Executive Summary',
        body: '- Primary objective and governance scope\n- Normative compliance status\n- Next review checkpoint',
        speakerNotes: '',
        footerNote: 'Irvantri Standards',
      },
    ],
  };
}

export function buildFormalDraftForItem(item: WorkspaceItem): FormalDocumentDraft {
  const nowIso = new Date().toISOString();
  if (item.draft) {
    return {
      ...item.draft,
      docId: item.id || item.draft.docId || `doc-${Date.now()}`,
      cover: createDefaultCover(item.draft.cover),
      sections:
        item.draft.sections && item.draft.sections.length > 0
          ? item.draft.sections
          : createDefaultFormalSections(),
      distributionRows: item.draft.distributionRows || createDefaultDistributionRows(),
      revisionRows: item.draft.revisionRows || createDefaultRevisionRows(),
      distIncludePdf: item.draft.distIncludePdf ?? true,
      revIncludePdf: item.draft.revIncludePdf ?? true,
      contentsSettings: item.draft.contentsSettings || {
        includeToc: true,
        tocDepth: 'Chapters & H2 sections (E05 default)',
        includeTof: true,
        includeLot: true,
      },
      backpageSettings: item.draft.backpageSettings || {
        includeInPdf: true,
        notice: 'Controlled document — Irvantri Standards. Verify latest revision before print.',
        includeColophon: true,
      },
    };
  }

  return {
    docId: item.id || `doc-${Date.now()}`,
    createdAt: item.createdAt || nowIso,
    updatedAt: item.updatedAt || nowIso,
    activeId: 'cover',
    cover: createDefaultCover({
      'cov-title': item.title || 'Untitled Formal Document',
      'cov-subtitle': '',
      'cov-id': item.code || 'DOC-001',
      'cov-version': 'v0.1.0',
      'cov-status': item.status || 'Draft',
      'cov-owner': 'Document Owner',
      'cov-approver': '',
    }),
    sections: createDefaultFormalSections(),
    distributionRows: createDefaultDistributionRows(),
    revisionRows: createDefaultRevisionRows(),
    distIncludePdf: true,
    revIncludePdf: true,
    contentsSettings: {
      includeToc: true,
      tocDepth: 'Chapters & H2 sections (E05 default)',
      includeTof: true,
      includeLot: true,
    },
    backpageSettings: {
      includeInPdf: true,
      notice: 'Controlled document — Irvantri Standards. Verify latest revision before print.',
      includeColophon: true,
    },
  };
}

export function loadWorkspaceLibrary(): WorkspaceItem[] {
  const nowIso = new Date().toISOString();
  const items: WorkspaceItem[] = [];
  if (typeof localStorage === 'undefined') return items;
  try {
    const rawLib = localStorage.getItem(LIBRARY_KEY);
    if (rawLib) {
      const parsed = JSON.parse(rawLib);
      if (Array.isArray(parsed)) {
        parsed.forEach((it) => {
          items.push({
            ...it,
            createdAt: it.createdAt || it.draft?.createdAt || nowIso,
            updatedAt: it.updatedAt || it.draft?.updatedAt || it.createdAt || nowIso,
          });
        });
      }
    }
  } catch {
    // ignore
  }

  try {
    const rawDraft = localStorage.getItem(DRAFT_KEY);
    if (rawDraft) {
      const draft = JSON.parse(rawDraft) as FormalDocumentDraft;
      const docId = draft?.docId || `doc-${Date.now()}`;
      const code = (draft?.cover?.['cov-id'] || 'PRC-014').trim();
      const title = (draft?.cover?.['cov-title'] || 'Supplier Onboarding Procedure').trim();
      const status = (draft?.cover?.['cov-status'] || 'Draft').trim();
      const createdAt = draft?.createdAt || nowIso;
      const updatedAt = draft?.updatedAt || nowIso;
      const existingIdx = items.findIndex((it) => Boolean(it.id && it.id === docId));
      if (existingIdx >= 0) {
        items[existingIdx] = {
          ...items[existingIdx],
          id: items[existingIdx].id || docId,
          code,
          title,
          mode: 'Formal Document',
          status,
          createdAt: items[existingIdx].createdAt || createdAt,
          updatedAt,
          draft,
        };
      } else {
        items.unshift({
          id: docId,
          code,
          title,
          mode: 'Formal Document',
          status,
          createdAt,
          updatedAt,
          draft,
        });
      }
    }
  } catch {
    // ignore
  }

  return items;
}

export function saveWorkspaceLibrary(items: WorkspaceItem[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(LIBRARY_KEY, JSON.stringify(items));
    const rawDraft = localStorage.getItem(DRAFT_KEY);
    if (rawDraft) {
      try {
        const parsedDraft = JSON.parse(rawDraft) as Partial<FormalDocumentDraft>;
        if (!parsedDraft?.docId || !items.some((it) => it.id === parsedDraft.docId)) {
          localStorage.removeItem(DRAFT_KEY);
        }
      } catch {
        localStorage.removeItem(DRAFT_KEY);
      }
    }
    markStorageWriteSuccess();
  } catch (err) {
    reportStorageWriteError(err);
  }
}

export function saveActiveFormalDraft(draft: FormalDocumentDraft): WorkspaceItem[] {
  const payload: FormalDocumentDraft = {
    ...draft,
    updatedAt: new Date().toISOString(),
  };
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(payload));
    }
  } catch (err) {
    reportStorageWriteError(err);
  }

  const lib = loadWorkspaceLibrary();
  const code = (payload.cover['cov-id'] || 'PRC-014').trim();
  const title = (payload.cover['cov-title'] || 'Untitled Document').trim();
  const status = (payload.cover['cov-status'] || 'Draft').trim();

  const idx = lib.findIndex((it) => Boolean(it.id && it.id === payload.docId));

  if (idx >= 0) {
    lib[idx] = {
      ...lib[idx],
      id: lib[idx].id || payload.docId,
      code,
      title,
      mode: 'Formal Document',
      status,
      createdAt: lib[idx].createdAt || payload.createdAt,
      updatedAt: payload.updatedAt,
      draft: payload,
    };
  } else {
    lib.unshift({
      id: payload.docId,
      code,
      title,
      mode: 'Formal Document',
      status,
      createdAt: payload.createdAt,
      updatedAt: payload.updatedAt,
      draft: payload,
    });
  }

  saveWorkspaceLibrary(lib);
  return lib;
}

export function savePresentationItem(deck: PresentationDraft): WorkspaceItem[] {
  const updated: PresentationDraft = {
    ...deck,
    updatedAt: new Date().toISOString(),
  };
  const lib = loadWorkspaceLibrary();
  const idx = lib.findIndex((it) => it.id === updated.docId);
  if (idx >= 0) {
    lib[idx] = {
      ...lib[idx],
      id: updated.docId,
      code: updated.code,
      title: updated.title,
      mode: '16:9 Presentation',
      status: updated.status,
      updatedAt: updated.updatedAt,
      presentation: updated,
    };
  } else {
    lib.unshift({
      id: updated.docId,
      code: updated.code,
      title: updated.title,
      mode: '16:9 Presentation',
      status: updated.status,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
      presentation: updated,
    });
  }
  saveWorkspaceLibrary(lib);
  return lib;
}

export interface ImportFilesResult {
  items: WorkspaceItem[];
  errors: string[];
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function isValidFormalDraftShape(val: unknown): val is FormalDocumentDraft {
  return (
    isPlainRecord(val) &&
    isPlainRecord(val.cover) &&
    Array.isArray(val.sections) &&
    val.sections.length > 0
  );
}

function isValidPresentationDraftShape(val: unknown): val is PresentationDraft {
  return (
    isPlainRecord(val) &&
    Array.isArray(val.slides) &&
    val.slides.length > 0 &&
    val.slides.every((s) => isPlainRecord(s) && typeof s.id === 'string')
  );
}

function normalizeImportedWorkspaceItem(
  raw: unknown,
  fallbackCode: string,
  fallbackTitle: string,
  nowIso: string
): WorkspaceItem | null {
  if (!isPlainRecord(raw)) return null;

  if (isValidPresentationDraftShape(raw.presentation)) {
    const deck = raw.presentation;
    const newDeckId =
      (typeof raw.id === 'string' && raw.id.trim()) ||
      (typeof deck.docId === 'string' && deck.docId.trim()) ||
      `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    return {
      id: newDeckId,
      code: (typeof raw.code === 'string' && raw.code) || deck.code || fallbackCode,
      title: (typeof raw.title === 'string' && raw.title) || deck.title || fallbackTitle,
      mode: '16:9 Presentation',
      status: (typeof raw.status === 'string' && raw.status) || deck.status || 'Draft',
      createdAt: (typeof raw.createdAt === 'string' && raw.createdAt) || deck.createdAt || nowIso,
      updatedAt: (typeof raw.updatedAt === 'string' && raw.updatedAt) || deck.updatedAt || nowIso,
      presentation: {
        ...deck,
        docId: newDeckId,
        activeSlideId: deck.activeSlideId || deck.slides[0]?.id || 'slide-1',
        createdAt: deck.createdAt || nowIso,
        updatedAt: deck.updatedAt || nowIso,
      },
    };
  }

  if (isValidFormalDraftShape(raw.draft)) {
    const docDraft = raw.draft;
    const newDocId =
      (typeof raw.id === 'string' && raw.id.trim()) ||
      (typeof docDraft.docId === 'string' && docDraft.docId.trim()) ||
      `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    return {
      id: newDocId,
      code:
        (typeof raw.code === 'string' && raw.code) ||
        docDraft.cover['cov-id'] ||
        fallbackCode,
      title:
        (typeof raw.title === 'string' && raw.title) ||
        docDraft.cover['cov-title'] ||
        fallbackTitle,
      mode: 'Formal Document',
      status:
        (typeof raw.status === 'string' && raw.status) ||
        docDraft.cover['cov-status'] ||
        'Draft',
      createdAt:
        (typeof raw.createdAt === 'string' && raw.createdAt) || docDraft.createdAt || nowIso,
      updatedAt:
        (typeof raw.updatedAt === 'string' && raw.updatedAt) || docDraft.updatedAt || nowIso,
      draft: {
        ...docDraft,
        docId: newDocId,
        distributionRows: Array.isArray(docDraft.distributionRows)
          ? docDraft.distributionRows
          : createDefaultDistributionRows(),
        revisionRows: Array.isArray(docDraft.revisionRows)
          ? docDraft.revisionRows
          : createDefaultRevisionRows(),
      },
    };
  }

  return null;
}

export async function parseImportedFilesDetailed(
  files: FileList | File[],
  existingCount: number
): Promise<ImportFilesResult> {
  const nowIso = new Date().toISOString();
  const imported: WorkspaceItem[] = [];
  const errors: string[] = [];
  let seq = existingCount + 1;

  for (const file of Array.from(files)) {
    const text = await file.text();
    const nameNoExt = file.name.replace(/\.(pageworks\.json|json|md|html|htm|txt)$/i, '');
    const fallbackCode = `IMP-${String(seq).padStart(3, '0')}`;

    if (/\.json$/i.test(file.name)) {
      let parsed: unknown;
      try {
        parsed = JSON.parse(text);
      } catch {
        errors.push(`"${file.name}" is not valid JSON.`);
        continue;
      }

      if (!isPlainRecord(parsed)) {
        errors.push(`"${file.name}" does not contain a valid Standards Pageworks JSON object.`);
        continue;
      }

      // Workspace bundle: { items: WorkspaceItem[] }
      if (Array.isArray(parsed.items)) {
        let addedFromBundle = 0;
        let skippedFromBundle = 0;
        parsed.items.forEach((rawItem) => {
          const normalized = normalizeImportedWorkspaceItem(
            rawItem,
            `IMP-${String(seq).padStart(3, '0')}`,
            nameNoExt,
            nowIso
          );
          if (normalized) {
            imported.push(normalized);
            seq += 1;
            addedFromBundle += 1;
          } else {
            skippedFromBundle += 1;
          }
        });
        if (addedFromBundle === 0) {
          errors.push(`"${file.name}" contains no valid Standards Pageworks items.`);
        } else if (skippedFromBundle > 0) {
          errors.push(
            `Skipped ${skippedFromBundle} malformed item${skippedFromBundle === 1 ? '' : 's'} in "${file.name}".`
          );
        }
        continue;
      }

      // Single wrapped WorkspaceItem
      const wrapped = normalizeImportedWorkspaceItem(parsed, fallbackCode, nameNoExt, nowIso);
      if (wrapped) {
        imported.push(wrapped);
        seq += 1;
        continue;
      }

      // Raw PresentationDraft (.pageworks.json)
      if (isValidPresentationDraftShape(parsed)) {
        const deck = parsed;
        const newDeckId =
          (typeof deck.docId === 'string' && deck.docId.trim()) ||
          `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        imported.push({
          id: newDeckId,
          code: deck.code || fallbackCode,
          title: deck.title || nameNoExt,
          mode: '16:9 Presentation',
          status: deck.status || 'Draft',
          createdAt: deck.createdAt || nowIso,
          updatedAt: deck.updatedAt || nowIso,
          presentation: {
            ...deck,
            docId: newDeckId,
            activeSlideId: deck.activeSlideId || deck.slides[0]?.id || 'slide-1',
            createdAt: deck.createdAt || nowIso,
            updatedAt: deck.updatedAt || nowIso,
          },
        });
        seq += 1;
        continue;
      }

      // Raw FormalDocumentDraft (.pageworks.json)
      if (isValidFormalDraftShape(parsed)) {
        const docDraft = parsed;
        const newDocId =
          (typeof docDraft.docId === 'string' && docDraft.docId.trim()) ||
          `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        imported.push({
          id: newDocId,
          code: docDraft.cover['cov-id'] || fallbackCode,
          title: docDraft.cover['cov-title'] || nameNoExt,
          mode: 'Formal Document',
          status: docDraft.cover['cov-status'] || 'Draft',
          createdAt: docDraft.createdAt || nowIso,
          updatedAt: docDraft.updatedAt || nowIso,
          draft: {
            ...docDraft,
            docId: newDocId,
            distributionRows: Array.isArray(docDraft.distributionRows)
              ? docDraft.distributionRows
              : createDefaultDistributionRows(),
            revisionRows: Array.isArray(docDraft.revisionRows)
              ? docDraft.revisionRows
              : createDefaultRevisionRows(),
          },
        });
        seq += 1;
        continue;
      }

      errors.push(`"${file.name}" is not a recognized Standards Pageworks JSON file.`);
      continue;
    }

    if (/\.html?$/i.test(file.name)) {
      let title = nameNoExt;
      const doc = new DOMParser().parseFromString(text, 'text/html');
      const h1 = doc.querySelector('h1, title');
      if (h1 && h1.textContent?.trim()) title = h1.textContent.trim();
      const bodyText = (doc.body?.textContent || '').trim();
      if (!bodyText) {
        errors.push(`"${file.name}" does not contain extractable HTML text.`);
        continue;
      }
      const docId = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      imported.push({
        id: docId,
        code: fallbackCode,
        title,
        mode: 'Formal Document',
        status: 'Draft',
        createdAt: nowIso,
        updatedAt: nowIso,
        draft: {
          docId,
          createdAt: nowIso,
          updatedAt: nowIso,
          activeId: 'ch1',
          cover: createDefaultCover({
            'cov-title': title,
            'cov-id': fallbackCode,
            'cov-status': 'Draft',
          }),
          sections: [
            { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
            { id: 'dist', group: 'front', label: 'Distribution list', type: 'distribution', body: '' },
            { id: 'toc', group: 'front', label: 'Contents', type: 'auto', body: '' },
            {
              id: 'ch1',
              group: 'chapters',
              num: '1',
              label: 'Imported Content',
              type: 'prose',
              body: bodyText,
            },
            { id: 'history', group: 'back', label: 'Revision history', type: 'revisions', body: '' },
            { id: 'backpage', group: 'back', label: 'Back page', type: 'backpage', body: '' },
          ],
          distributionRows: createDefaultDistributionRows(),
          revisionRows: createDefaultRevisionRows(),
        },
      });
      seq += 1;
      continue;
    }

    if (/\.md$/i.test(file.name) || /\.txt$/i.test(file.name)) {
      let title = nameNoExt;
      const m = /^#\s+(.+)$/m.exec(text);
      if (m) title = m[1].trim();
      const docId = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      imported.push({
        id: docId,
        code: fallbackCode,
        title,
        mode: 'Formal Document',
        status: 'Draft',
        createdAt: nowIso,
        updatedAt: nowIso,
        draft: {
          docId,
          createdAt: nowIso,
          updatedAt: nowIso,
          activeId: 'ch1',
          cover: createDefaultCover({
            'cov-title': title,
            'cov-id': fallbackCode,
            'cov-status': 'Draft',
          }),
          sections: [
            { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
            { id: 'dist', group: 'front', label: 'Distribution list', type: 'distribution', body: '' },
            { id: 'toc', group: 'front', label: 'Contents', type: 'auto', body: '' },
            {
              id: 'ch1',
              group: 'chapters',
              num: '1',
              label: title,
              type: 'prose',
              body: text.trim() || '**1.1.1** Imported content.',
            },
            { id: 'history', group: 'back', label: 'Revision history', type: 'revisions', body: '' },
            { id: 'backpage', group: 'back', label: 'Back page', type: 'backpage', body: '' },
          ],
          distributionRows: createDefaultDistributionRows(),
          revisionRows: createDefaultRevisionRows(),
        },
      });
      seq += 1;
      continue;
    }

    errors.push(`"${file.name}" has an unsupported file type (use .json, .md, .txt, or .html).`);
  }

  return { items: imported, errors };
}

export async function parseImportedFiles(
  files: FileList | File[],
  existingCount: number
): Promise<WorkspaceItem[]> {
  const { items } = await parseImportedFilesDetailed(files, existingCount);
  return items;
}

export function getPaletteMru(): string[] {
  try {
    const raw = localStorage.getItem(PALETTE_MRU_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordPaletteMru(id: string): void {
  try {
    const next = [id, ...getPaletteMru().filter((x) => x !== id)].slice(0, 8);
    localStorage.setItem(PALETTE_MRU_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
}
