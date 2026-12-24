import {
  AuthoringMode,
  DocumentCover,
  DocumentSection,
  DistributionRow,
  FormalDocumentDraft,
  PresentationDraft,
  RevisionRow,
  WorkspaceItem,
} from '../types/pageworks';
import { getUntitledFolioTitle, normalizeDocumentSections } from './nomenclature';

// Pure workspace item factories: default Formal Document sections/cover/rows,
// sample library seeds, new-draft builders, copy-code and timestamp helpers.
// No `localStorage` access lives here (see `storage.ts`).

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

/**
 * Gives colliding entries their own IDs. Reserve the whole batch first so
 * a generated ID cannot displace an original ID later in the restore.
 */
export function separateFolioIds(
  items: WorkspaceItem[],
  existingIds: Iterable<string> = [],
  nameRestoredCopies = false
): WorkspaceItem[] {
  const used = new Set(existingIds);
  const reserved = new Set([...used, ...items.map((item) => item.id)]);
  const nextSuffix = new Map<string, number>();
  return items.map((item) => {
    if (!used.has(item.id)) {
      used.add(item.id);
      return item;
    }

    let suffix = nextSuffix.get(item.id) ?? 1;
    let id: string;
    do {
      id = `${item.id}-restored-${suffix++}`;
    } while (reserved.has(id));
    nextSuffix.set(item.id, suffix);
    reserved.add(id);

    const title = nameRestoredCopies
      ? `${item.title || getUntitledFolioTitle(item.mode)} (Restored copy ${suffix - 1})`
      : item.title;
    return {
      ...item,
      id,
      title,
      ...(item.draft
        ? { draft: {
          ...item.draft,
          docId: id,
          ...(nameRestoredCopies ? { cover: { ...item.draft.cover, 'cov-title': title } } : {}),
        } }
        : {}),
      ...(item.presentation
        ? { presentation: { ...item.presentation, docId: id, title: nameRestoredCopies ? title : item.presentation.title } }
        : {}),
    };
  });
}

export function formatTimestamp(iso?: string): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '—';
  }
}

export function createDefaultFormalSections(): DocumentSection[] {
  return [
    { id: 'cover', group: 'front', label: 'Cover', type: 'form', body: '' },
    { id: 'dist', group: 'front', label: 'Distribution List', type: 'distribution', body: '' },
    { id: 'toc', group: 'front', label: 'Table of Contents', type: 'auto', body: '' },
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
    { id: 'history', group: 'back', label: 'Revision History', type: 'revisions', body: '' },
    { id: 'backpage', group: 'back', label: 'Back Page', type: 'backpage', body: '' },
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
    { id: 'dist', group: 'front', label: 'Distribution List', type: 'distribution', body: '' },
    { id: 'toc', group: 'front', label: 'Table of Contents', type: 'auto', body: '' },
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
      body: '- [x] Cover metadata fields verified\n- [x] Revision History aligned to semantic version',
    },
    { id: 'history', group: 'back', label: 'Revision History', type: 'revisions', body: '' },
    { id: 'backpage', group: 'back', label: 'Back Page', type: 'backpage', body: '' },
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
        body: 'Controlled authoring compliance, ISO 32000-1 PDF finishing, and live preflight verification across engineering teams.',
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
          ? normalizeDocumentSections(item.draft.sections)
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
      'cov-title': item.title || getUntitledFolioTitle('Formal Document'),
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

/**
 * Builds a blank `Draft` library item for `mode` (`DOC-nnn` / `DCK-nnn` code
 * from the current library size) used by Workspace Home `Create new`.
 */
export function buildNewWorkspaceItem(
  mode: AuthoringMode,
  existingCount: number,
  newId: string,
  nowIso: string
): WorkspaceItem {
  const code = `${mode === '16:9 Presentation' ? 'DCK' : 'DOC'}-${String(
    existingCount + 1
  ).padStart(3, '0')}`;
  const title = getUntitledFolioTitle(mode);

  if (mode === 'Formal Document') {
    const draft = buildFormalDraftForItem({
      id: newId,
      code,
      title,
      mode,
      status: 'Draft',
      createdAt: nowIso,
      updatedAt: nowIso,
      draft: {
        docId: newId,
        createdAt: nowIso,
        updatedAt: nowIso,
        activeId: 'cover',
        cover: createDefaultCover({
          'cov-title': title,
          'cov-subtitle': '',
          'cov-id': code,
          'cov-version': 'v0.1.0',
          'cov-status': 'Draft',
          'cov-owner': 'Document Owner',
          'cov-approver': '',
        }),
        sections: createDefaultFormalSections(),
        distributionRows: createDefaultDistributionRows(),
        revisionRows: createDefaultRevisionRows(),
      },
    });
    return {
      id: newId,
      code,
      title,
      mode,
      status: 'Draft',
      createdAt: nowIso,
      updatedAt: nowIso,
      draft,
    };
  }

  const presentation = buildNewPresentationDraft(newId, code, title, nowIso);
  return {
    id: newId,
    code,
    title,
    mode,
    status: 'Draft',
    createdAt: nowIso,
    updatedAt: nowIso,
    presentation,
  };
}

/**
 * Deep-copies a library item as a new `Draft` with id `newId`, a
 * `(Copy)` title, and a unique `-COPY[-n]` code (added to `usedCodes`),
 * keeping the embedded draft / presentation metadata in sync.
 */
export function cloneWorkspaceItem(
  item: WorkspaceItem,
  newId: string,
  nowIso: string,
  usedCodes: Set<string>
): WorkspaceItem {
  const cloned: WorkspaceItem = JSON.parse(JSON.stringify(item));
  const baseTitle = String(item.title || getUntitledFolioTitle(item.mode)).trim();
  const copyTitle = `${baseTitle} (Copy)`;
  const copyCode = generateUniqueCopyCode(item.code || 'DOC', usedCodes);
  usedCodes.add(copyCode);
  cloned.id = newId;
  cloned.code = copyCode;
  cloned.title = copyTitle;
  cloned.status = 'Draft';
  cloned.createdAt = nowIso;
  cloned.updatedAt = nowIso;
  if (cloned.draft) {
    cloned.draft.docId = newId;
    cloned.draft.createdAt = nowIso;
    cloned.draft.updatedAt = nowIso;
    if (cloned.draft.cover) {
      cloned.draft.cover['cov-id'] = copyCode;
      cloned.draft.cover['cov-title'] = copyTitle;
      cloned.draft.cover['cov-status'] = 'Draft';
    }
  }
  if (cloned.presentation) {
    cloned.presentation.docId = newId;
    cloned.presentation.code = copyCode;
    cloned.presentation.title = copyTitle;
    cloned.presentation.status = 'Draft';
    cloned.presentation.createdAt = nowIso;
    cloned.presentation.updatedAt = nowIso;
  }
  return cloned;
}
