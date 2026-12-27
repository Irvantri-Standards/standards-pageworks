# 0.2.0-pilot Plan facts and approval boundary

Candidate contract under #176; independent acceptance is outstanding. Complete a real Plan using the exact schema and [view contract](view-spec.md), then obtain actual individual scope/role/override/exclusion approval. This template and all illustrative zero digests/UNASSIGNED identities are draft-only and cannot freeze. No inspection execution authorized. Historical planning schedule below is preserved, including all individual exclusion rationales; its historical pins/counts do not replace current subject reconciliation or approve scope.

One Plan contains exactly one marked JSON block. This illustrative portable block validates against v2PlanFacts; replace it completely with actual freeze facts, including inline fixture pins and all selected scope rows. Do not add another block. Plan facts contain no planRef/self-digest. The Ledger freeze projection equals these facts minus factsVersion plus exact immutable planRef; full Plan bytes are approved externally. Schema/catalog are framework assets, not extra run artifacts.

<!-- inspection-plan-facts:0.2.0-pilot -->
```json
{
  "factsVersion": "0.2.0-pilot",
  "runId": "EXAMPLE-ONLY-PUBLICATION",
  "scopeRevision": 1,
  "activity": "Inspection",
  "subjectProfile": "Non-Repository Deliverable",
  "scopeMode": "targeted",
  "catalogFormatVersion": "0.2.0-pilot",
  "schemaRef": {
    "kind": "artifact",
    "namespace": "synthetic-example",
    "revision": "illustrative-only",
    "objectId": "candidate-schema",
    "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
    "label": "Illustrative unresolved identity; never execution evidence"
  },
  "definitionRef": {
    "kind": "artifact",
    "namespace": "synthetic-example",
    "revision": "illustrative-only",
    "objectId": "catalog",
    "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
    "label": "Illustrative unresolved identity; never execution evidence"
  },
  "pins": {
    "subjectRef": {
      "kind": "artifact",
      "namespace": "synthetic-example",
      "revision": "illustrative-only",
      "objectId": "subject",
      "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
      "label": "Illustrative unresolved identity; never execution evidence"
    },
    "criteriaRefs": [
      {
        "kind": "artifact",
        "namespace": "synthetic-example",
        "revision": "illustrative-only",
        "objectId": "criterion",
        "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
        "label": "Illustrative unresolved identity; never execution evidence"
      }
    ]
  },
  "roles": {
    "inspector": {
      "principalId": "UNASSIGNED",
      "authorityRef": {
        "kind": "artifact",
        "namespace": "synthetic-example",
        "revision": "illustrative-only",
        "objectId": "authority",
        "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
        "label": "Illustrative unresolved identity; never execution evidence"
      },
      "capabilityRefs": [
        {
          "kind": "artifact",
          "namespace": "synthetic-example",
          "revision": "illustrative-only",
          "objectId": "capability",
          "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
          "label": "Illustrative unresolved identity; never execution evidence"
        }
      ]
    },
    "reviewer": {
      "principalId": "UNASSIGNED",
      "authorityRef": {
        "kind": "artifact",
        "namespace": "synthetic-example",
        "revision": "illustrative-only",
        "objectId": "authority",
        "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
        "label": "Illustrative unresolved identity; never execution evidence"
      },
      "capabilityRefs": [
        {
          "kind": "artifact",
          "namespace": "synthetic-example",
          "revision": "illustrative-only",
          "objectId": "capability",
          "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
          "label": "Illustrative unresolved identity; never execution evidence"
        }
      ]
    },
    "approver": {
      "principalId": "UNASSIGNED",
      "authorityRef": {
        "kind": "artifact",
        "namespace": "synthetic-example",
        "revision": "illustrative-only",
        "objectId": "authority",
        "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
        "label": "Illustrative unresolved identity; never execution evidence"
      },
      "capabilityRefs": [
        {
          "kind": "artifact",
          "namespace": "synthetic-example",
          "revision": "illustrative-only",
          "objectId": "capability",
          "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
          "label": "Illustrative unresolved identity; never execution evidence"
        }
      ]
    }
  },
  "policy": {
    "policyRefs": [
      {
        "kind": "artifact",
        "namespace": "synthetic-example",
        "revision": "illustrative-only",
        "objectId": "adr-0026",
        "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
        "label": "Illustrative unresolved identity; never execution evidence"
      }
    ],
    "assessmentTime": "2026-12-09T00:00:00Z",
    "methods": [
      "Illustrative; choose and approve before freeze"
    ],
    "allowedContextDigests": [
      "0000000000000000000000000000000000000000000000000000000000000000"
    ],
    "evidenceRequirements": "Resolve actual sanitized bytes and relevant trace before execution.",
    "accessRequirements": "Independent reviewer retrieval unverified.",
    "retentionRequirements": "ADR 0026 E7; no backend adopted.",
    "sanitizationRequirements": "Synthetic only; no private locators.",
    "qualifiedGapPolicy": "ADR 0026 E3; no gap acceptance in this example.",
    "samplingLimitations": "Planning illustration; no approved scope."
  },
  "inventory": [
    {
      "id": "example:publication.pdf",
      "subject": "Illustrative publication PDF",
      "reference": {
        "kind": "artifact",
        "namespace": "synthetic-example",
        "revision": "illustrative-only",
        "objectId": "inventory-0",
        "sha256": "0000000000000000000000000000000000000000000000000000000000000000",
        "label": "Illustrative unresolved identity; never execution evidence"
      },
      "group": "publication-example",
      "protection": {
        "protected": false,
        "finalized": false,
        "changeRisk": "unassessed"
      },
      "scope": "in",
      "rationale": "Illustrative portable shape only.",
      "rowIds": [
        "PUB-EXAMPLE-PAGE:a"
      ]
    }
  ],
  "exclusions": [],
  "fixturePins": [],
  "rows": [
    {
      "id": "PUB-EXAMPLE-PAGE:a",
      "definition": {
        "id": "PUB-EXAMPLE-PAGE",
        "group": "publication-example",
        "inventory": [
          "example:publication.pdf"
        ],
        "subject": "Illustrative publication PDF page",
        "state": "Digital edition, page 1",
        "criterion": {
          "source": "E01",
          "version": "v2.7.1",
          "ref": "3d81f13b4d2ac60dfa33bbda03c21d05d6a3ea5b",
          "clause": "5.4.1",
          "kind": "normative",
          "expectation": "A4 digital trim dimensions, measure actual page."
        },
        "method": "PDF box measurement",
        "fixtureIds": [
          "example-publication"
        ],
        "contextKind": "publication",
        "criticality": "normal",
        "trace": {
          "findingIds": [],
          "checkIds": []
        },
        "lifecycle": "active",
        "mandatory": false,
        "requiresBuild": false
      },
      "overrides": [],
      "context": {
        "artifact": "example-publication.pdf",
        "edition": "Digital",
        "pageOrSlide": "1",
        "format": "PDF",
        "measurementTool": "TBD"
      },
      "applicability": {
        "status": "applicable",
        "rationale": "Illustrative candidate only; not approved applicability."
      },
      "fixtureVariant": {
        "id": "illustrative",
        "fixtureIds": [
          "example-publication"
        ]
      }
    }
  ]
}
```
<!-- /inspection-plan-facts -->

Before freeze: replace all synthetic refs and resolve exact schema/catalog/subject/Approved criteria/build/fixture bytes; reconcile current inventory and each excluded/reference-only item; select fixed applicability and effective mandatory/build flags; record method/allowed-context digests, sampling, E3 qualified-gap conditions and E6/E7 evidence/access/retention/sanitization requirements. Name actual Inspector, independent Reviewer and Owner Approver with separately verified capability and authority. Include fixture creation, variant and cleanup instructions in this Plan, never a separate authoritative fixture register. Policy/ADR approval does not approve this run. Review narrative/facts consistency on exact bytes.

Freeze without self-reference: compute freeze-v1, obtain decision bound to Plan bytes/scope and individually covered IDs, write initial frozen Ledger without frozenRef/attempts, then capture its external immutable exact-byte identity. Working execution ledgers bind that baseline. Scope changes increment scopeRevision and preserve prior baseline/execution snapshots with reviewed re-execution trace. Finalized result corrections independently increment revision and bind immediate registered prior finalized head.

The Report remains TPL-G03-01 with all ten sections. Include exactly one analogous inspection-report-facts:0.2.0-pilot block conforming to v2ReportFacts. It cites scopeDigest/resultContentDigest, never candidate/final ledger digests. Resolve finding/closure/waiver/Accepted Risk/protected authorization evidence before report binding; compare G03 recommendations using approved assessmentTime, not the clock. Independent review and Owner approval bind the same candidate-v1 digest. See view-spec for exact projections, trust inputs, diagnostics and fail-closed modes.

## Preserved planning schedule (historical 0.1.0-pilot basis)

# Run plan template — non-normative pilot

Complete before freeze; placeholders are not assertions. Keep inline fixtures, not a fourth register.

| Field | Value to freeze |
| --- | --- |
| Run ID / revision / plan digest | stable ID, revision, exact immutable reference |
| Activity | Inspection (judgment-bearing G03); deterministic CI steps remain Verification evidence |
| Subject Profile | Repository-Backed / Authoring Repository / Non-Repository Deliverable; select one |
| Scope mode and trigger | targeted / comprehensive; periodic or event-driven, reason and date |
| Subject source pin | exact commit/version and inventory digest; compare base planning pin and historical branch inventory observation, then account for actual current subject paths; approve proposed exclusions |
| Build and deployed URL | repository-backed UI and every requiresBuild row: actual manifest SHA, branch, builtAt, timestamp, URL; mismatch Blocked, no substituted planning pin; static/no-build applicability explicit and reviewed |
| Criteria | Approved version/commit + exact clause; local criteria pinned; proposed pilot criteria explicitly agreed. ADR 0025 resolves the G01 version discrepancy on main: G01 v2.1.0 at Design `3d81f13b4d2ac60dfa33bbda03c21d05d6a3ea5b`; current Pageworks governance at `3ceb4ba3391fc8a498c305738962a6823b21d855`. Distinguish historical subject-local references from the actual selected source and refresh them at scope freeze. |
| Roles | named Inspector, Inspection Reviewer (self-re-review by default, G03 5.7.6; Owner or independent agent per G03 5.7.3), Owner Approver; no agent Approver |
| Methods / tools | versions, OS, browser(s), actual supported-browser policy, PDF tools, actual test commands, CI run IDs |
| Scope in/out | exact inventory IDs, routes/elements, states, criteria, dimensions; exclusions and rationale; high-risk approval reference |
| Assurance thresholds | apply ADR 0026 E3; approve actual mandatory and high-criticality applicability, specific permitted nonmandatory normal/low gaps and evidence sufficiency; record Approver reference |
| Evidence policy | access/retention/integrity/sanitization/cleanup; approved backend or documented temporary synthetic-only handling; no external upload authorized |
| Finalization | reviewer decision, Approver decision, ledger digest and report reference; record revision/correction policy |

## Proportionality and kickoff

Targeted: every impacted item × reachable state × independently judged criterion, plus risk-relevant regressions and host differences. Comprehensive: every in-scope file/symbol and rendered element/state, with explicit coverage or justified exclusion. Shared primitive identity reused; create separate host rows where placement, clipping, labels, focus, theme or state differs. Do not multiply irrelevant dimensions. Split at 359/360, 479/480, 1023/1024; 1440×900, 1024×768, 768×1024, 390×844, 320×640; 200% native text scaling where available, proxy explicitly distinct. Light/Irvantri/Dark/System→light/System→dark; keyboard, pointer, touch when applicable; high-risk intersections small menus, dark keyboard focus, long print content. Split by browser if behavior differs. Record every untested supported browser as Blocked with retry condition unless expressly excluded in approved scope. 7 layouts, 6 statuses, Digital A4 / Press A4 / deck; exact live type and preflight IDs re-enumerated. Static modules map each exported symbol/invariant and unit test to runtime counterpart where relevant. Source and rendered discovery are prerequisites, not measured results. Determine actual supported browser versions; no invented support policy.

Capability dry run: clone/build with pinned Node/Bun and isolated profile, show DOM bounds/ancestor clips, native search CDP, actual Tab, synthetic storage cleanup, PDF generation and box/metadata/text inspection, actual CI step output and source/build parity. Verify npm run check, node scripts/e2e/verify-pageworks.mjs, npm run sync:tokens -- --check. If cannot execute, route/split per G01 §5.2.3. PREVIEW means editing preview, not browser proof. Do not send data to production; read-only deployment plus isolated local synthetic storage; destructive tests in local preview only. No R2 or protected remediation under inspection issue.

## Inline fixture catalog (definitions, not frozen data)

- **empty:** Fresh isolated browser profile; no real library, empty Folios and Figures; capture storage keys before/after. Freeze exact bytes/record IDs, SHA-256 or immutable ref, creation/reproduction steps, expected end state, cleanup procedure, dependencies and access before use.
- **populated:** Six synthetic short folios (document/deck), enough scroll for full collapse; select one/many, same data per comparison. Use #166 Markdown import or exact reviewed synthetic JSON; verify count and state. Freeze exact bytes/record IDs, SHA-256 or immutable ref, creation/reproduction steps, expected end state, cleanup procedure, dependencies and access before use.
- **long-metadata:** Synthetic long/non-ASCII identifiers, titles, status and filenames; no real people or document data. Freeze exact bytes/record IDs, SHA-256 or immutable ref, creation/reproduction steps, expected end state, cleanup procedure, dependencies and access before use.
- **figures:** Known safe sample-diagram.svg, duplicate/missing/broken references, replace/delete and unsupported content; use harmless synthetic cases only. Freeze exact bytes/record IDs, SHA-256 or immutable ref, creation/reproduction steps, expected end state, cleanup procedure, dependencies and access before use.
- **document:** Multi-page A4 synthetic document, cover/distribution/TOC/revisions/backpage, headings, list/table/figure/cross-ref, forced breaks and continuations; create six status variants. Freeze exact bytes/record IDs, SHA-256 or immutable ref, creation/reproduction steps, expected end state, cleanup procedure, dependencies and access before use.
- **deck:** Seven named layouts, sparse/dense/long/overflow variants, distinct slide IDs, notes/footer and status variants. Freeze exact bytes/record IDs, SHA-256 or immutable ref, creation/reproduction steps, expected end state, cleanup procedure, dependencies and access before use.
- **invalid:** Deliberately invalid synthetic fields, blank table cells, missing refs, overflows, invalid ranges; paired valid fixture per rule. Freeze exact bytes/record IDs, SHA-256 or immutable ref, creation/reproduction steps, expected end state, cleanup procedure, dependencies and access before use.
- **storage:** Temporary isolated profile: clean/legacy/corruption/quota, active draft and ID matching, reload/reconnect, restore/remove afterward. Freeze exact bytes/record IDs, SHA-256 or immutable ref, creation/reproduction steps, expected end state, cleanup procedure, dependencies and access before use.
- **imports:** Synthetic supported JSON bundle/raw draft/Markdown/txt/HTML and malformed/mixed cases; sample-workspace.pageworks.json and sample-formal-doc.md pinned after review. Freeze exact bytes/record IDs, SHA-256 or immutable ref, creation/reproduction steps, expected end state, cleanup procedure, dependencies and access before use.
- **pdf:** Actual synthetic Digital/Approved Press/deck export from pinned build, valid and malformed test input; measure resulting PDF, no real output data. Freeze exact bytes/record IDs, SHA-256 or immutable ref, creation/reproduction steps, expected end state, cleanup procedure, dependencies and access before use.

## Approved pilot assurance policy (ADR 0026 E3; non-normative)

Sufficient: 100% of applicable cases executed (Pass or Fail), with adequate retrievable evidence, reviewed applicability/exclusions, verified subject/build/fixture provenance, independent review and valid finalization approval. Qualified: all applicable mandatory and high-criticality cases executed with sufficient evidence and verified integrity/authorization prerequisites; only specific nonmandatory normal/low gaps with impact, owner/retry, representativeness rationale, delimited claims and explicit Owner acceptance. Insufficient: any mandatory/high-criticality applicable gap, unresolved scope/identity, missing required evidence, unmet role/review/approval or unaccepted/material remaining gap. No finalization if schema, integrity or authorization gates fail. Fail is an executed outcome, not by itself insufficient assurance. Apply G03 §5.11.4 independently: Blocked for unresolved Blocking/Critical/new unwaived SHALL or overdue unwaived Major; Proceed with conditions for eligible remaining findings/waivers/risks; Proceed only when all findings are closed or none exist. Pass rate is not an assurance or release threshold.

## Report and evaluation

Use existing TPL-G03-01 YAML + ten numbered sections, including protected areas, remediation plan, automation gaps, closure log and review date; ledger and plan links supplement, never replace. Baseline findings remain tracked (F02 Closed, 21 Open); no closure without independent criterion + measurement. Retain standing T1–T6 and gaps, no new ratchet for freshly fixed Blocking/Critical. Record preparation/discovery/fixture/validation/execution/review/retrieval/correction person-minutes, rows added/retired/split, schema exceptions, duplicated fields, evidence bytes/retrieval success and elapsed time, platform blockers, false positives/negative controls and review effort. Compare targeted vs comprehensive cost and PUB-05 portability in Design #107. No new normative threshold, template code or backend decision.


## Freeze enforcement (FR-167-04)

Freeze actual nonempty fixture pins (a source-only/static run pins its real inspection input corpus rather than inventing UI fixtures), active definitions, named roles, approved scope, plan/definition digests and approval ref. Repository-backed UI and all build-dependent rows require actual manifest SHA and URL; actual execution must match these pins. A blocked prerequisite does not constitute criterion execution. Pass/Fail requires reproducible evidence with a SHA-256 digest or immutable full Git commit SHA and accessible sanitized/restricted reference; unverified or unavailable references are limitations, not sufficient evidence. Preserve the three artifacts and separate G03 decision.

## Stage 2 source index

These are candidates from the pinned source tree. The JSON catalog records which cases already have a proposed criterion and state. For unresolved rows, use linked declarations and hosts to confirm the exact reachable variant and add its fixture transition, locator, applicable clause and expected result. Import sites may be type-only or conditional. A declaration, JSX literal or reference does not establish runtime reachability. Generated JSX, label text, computed IDs, callback-created controls and portals require follow-up inspection.

### Components and application shell

The host column lists immediate source references. A shared child may have several higher-level hosts. The locator column lists explicit source literals for discovery. Components with no direct runtime import need a reachability decision using the full import graph and lazy entry points.

| Source module | Exported runtime symbols | Immediate references | Locator candidates |
| --- | --- | --- | --- |
| [src/App.tsx](../../../src/App.tsx) | [App](../../../src/App.tsx#L84) | main | Inspect JSX, branch tags, role, text and prop bindings |
| [src/components/A4FlowMeasurer.tsx](../../../src/components/A4FlowMeasurer.tsx) | [A4FlowMeasurer](../../../src/components/A4FlowMeasurer.tsx#L85) | DocumentEditor | Inspect JSX, branch tags, role, text and prop bindings |
| [src/components/A4MarkdownRenderer.tsx](../../../src/components/A4MarkdownRenderer.tsx) | [LandscapeTableStage](../../../src/components/A4MarkdownRenderer.tsx#L187), [renderMarkdownToA4Nodes](../../../src/components/A4MarkdownRenderer.tsx#L236) | A4SheetContent | Inspect JSX, branch tags, role, text and prop bindings |
| [src/components/A4PageFrame.tsx](../../../src/components/A4PageFrame.tsx) | [DocStatusBadge](../../../src/components/A4PageFrame.tsx#L28), [DocStatusBanner](../../../src/components/A4PageFrame.tsx#L37), [A4PageFrame](../../../src/components/A4PageFrame.tsx#L58) | A4PreviewPane, WorkspacePreviewRail, A4SheetContent, DocumentExportPanel | Inspect JSX, branch tags, role, text and prop bindings |
| [src/components/A4PreviewPane.tsx](../../../src/components/A4PreviewPane.tsx) | [A4PreviewPane](../../../src/components/A4PreviewPane.tsx#L55) | DocumentEditor | `id="pw-pages-panel-preview"`, `aria-label="Previous page"`, `id="status-page-pos"`, `aria-label="Next page"`, `aria-label="Preview view mode"`, `id="btn-preview-zoom-toggle"`, `id="preview-viewport"`, `aria-label="Page preview"` |
| [src/components/A4SheetContent.tsx](../../../src/components/A4SheetContent.tsx) | [A4SheetContent](../../../src/components/A4SheetContent.tsx#L24) | A4PreviewPane, WorkspacePreviewRail, A4FlowMeasurer, DocumentExportPanel | `id="rev"`, `id="tbl-history"` |
| [src/components/AssetInspectDialog.tsx](../../../src/components/AssetInspectDialog.tsx) | [AssetInspectDialog](../../../src/components/AssetInspectDialog.tsx#L44) | DocumentAssetsPanel, WorkspaceAssetsView | `id="pw-asset-inspect-dialog"`, `id="pw-asset-inspect-title"`, `id="btn-asset-inspect-close"`, `aria-label="Close figure preview"`, `id="btn-asset-inspect-sanitize"`, `id="btn-asset-inspect-preset"`, `id="btn-asset-inspect-insert"` |
| [src/components/AssetPickerPopover.tsx](../../../src/components/AssetPickerPopover.tsx) | [AssetPickerPopover](../../../src/components/AssetPickerPopover.tsx#L52) | DocumentSectionPanels | `id="pw-asset-picker-popover"`, `aria-label="Insert figure"`, `id="btn-asset-picker-back"`, `id="btn-asset-picker-upload"`, `aria-label="Filter figures by type"`, `id="chk-asset-picker-vector-preset"`, `aria-label="Figure view mode"`, `id="btn-asset-picker-view-list"`, `aria-label="List view"`, `id="btn-asset-picker-view-grid"`, `aria-label="Grid view"`, `aria-label="Filter uploaded figures"`, `placeholder="Filter figures…"`, `aria-label="Uploaded figures"`, `id="btn-asset-picker-insert-selected"` |
| [CommandPaletteDialog.tsx](https://github.com/Irvantri-Standards/standards-pageworks/blob/5b480307a92b41aaab3f6d2b85f5a4ec97b58a5a/src/components/CommandPaletteDialog.tsx) | [CommandPaletteDialog](https://github.com/Irvantri-Standards/standards-pageworks/blob/5b480307a92b41aaab3f6d2b85f5a4ec97b58a5a/src/components/CommandPaletteDialog.tsx#L47) | No direct import identified | `id="command-dialog"`, `aria-label="Command Palette"`, `id="command-search"`, `placeholder="Type a section, action, check, or folio…"`, `id="btn-close-command"`, `aria-label="Close Command Palette"`, `id="command-results"`, `aria-label="Command Palette results"` |
| [src/components/CompactSelectMenu.tsx](../../../src/components/CompactSelectMenu.tsx) | [CompactSelectMenu](../../../src/components/CompactSelectMenu.tsx#L32) | DocumentAssetsPanel, DocumentExportPanel | Inspect JSX, branch tags, role, text and prop bindings |
| [src/components/ConfirmDialog.tsx](../../../src/components/ConfirmDialog.tsx) | [ConfirmDialog](../../../src/components/ConfirmDialog.tsx#L10) | App | `id="confirm-dialog-title"`, `id="confirm-dialog-desc"`, `aria-label="Close dialog"` |
| [src/components/CustomSelect.tsx](../../../src/components/CustomSelect.tsx) | [CustomSelect](../../../src/components/CustomSelect.tsx#L29) | DocumentCoverPanel, WorkspaceHome, DocumentStructuredPanels, WorkspaceLibraryToolbar, DocumentExportPanel, PresentationEditor | Inspect JSX, branch tags, role, text and prop bindings |
| [src/components/DocumentAssetsPanel.tsx](../../../src/components/DocumentAssetsPanel.tsx) | [DocumentAssetsPanel](../../../src/components/DocumentAssetsPanel.tsx#L104) | DocumentEditor | `id="pw-assets-panel"`, `id="input-assets-upload"`, `id="input-assets-replace"`, `aria-label="Filter figures by status"`, `id="btn-assets-filter-all"`, `id="btn-assets-filter-unused"`, `id="btn-assets-filter-issues"`, `aria-label="Figure view mode"`, `id="btn-assets-view-list"`, `aria-label="List view"`, `id="btn-assets-view-grid"`, `aria-label="Grid view"`, `id="input-assets-search"`, `aria-label="Search uploaded figures"`, `placeholder="Search figures…"`, `aria-label="Clear figure search"`, `aria-label="Dismiss message"`, `id="btn-assets-insert-selected"`, `id="btn-assets-delete-selected"`, `id="btn-assets-reset-filters"`, `aria-label="Uploaded figures"`, `aria-label="New figure name"`, `id="btn-assets-upload"`, `id="btn-assets-clean-unused"`, `id="pw-assets-storage-meter"` |
| [src/components/DocumentCoverPanel.tsx](../../../src/components/DocumentCoverPanel.tsx) | [DocumentCoverPanel](../../../src/components/DocumentCoverPanel.tsx#L29) | DocumentSectionPanels | `id="cover-form-panel"`, `id="cov-status-label"`, `id="cov-waiver"` |
| [src/components/DocumentEditor.tsx](../../../src/components/DocumentEditor.tsx) | [DocumentEditor](../../../src/components/DocumentEditor.tsx#L109) | App | `id="writing-surface"`, `id="section-group-label"`, `id="section-title-input"`, `aria-label="Section title"` |
| [src/components/DocumentEditorOptions.tsx](../../../src/components/DocumentEditorOptions.tsx) | [DocumentEditorOptions](../../../src/components/DocumentEditorOptions.tsx#L21) | DocumentEditor | `id="btn-editor-options"`, `aria-label="Editor options"`, `id="editor-options-popover"`, `aria-label="Editor options and word count"`, `id="toggle-paper-width"`, `id="toggle-line-numbers"`, `id="toggle-auto-wrap"`, `id="section-word-count"`, `id="status-word-count"` |
| [src/components/DocumentExportPanel.tsx](../../../src/components/DocumentExportPanel.tsx) | [DocumentExportPanel](../../../src/components/DocumentExportPanel.tsx#L71), [DocumentPrintRoot](../../../src/components/DocumentExportPanel.tsx#L803) | DocumentEditor | `id="pw-doc-export-panel"`, `id="input-finish-pdf"`, `id="export-checks-box"`, `id="export-scope-badge"`, `aria-label="Export scope"`, `id="export-scope-section-wrap"`, `id="export-section-label"`, `id="export-scope-pages-wrap"`, `htmlFor="export-page-range"`, `id="export-pages-hint"`, `id="export-page-range"`, `placeholder="e.g. 6, 6–7 or 1, 3"`, `id="export-pages-error"`, `id="digital-pdf-card"`, `id="digital-pdf-desc"`, `id="btn-print-digital-pdf"`, `id="btn-finish-pdf"`, `id="btn-press-preview"`, `id="btn-print-press-pdf"`, `id="press-preview-panel"`, `id="btn-export-doc-json"`, `id="btn-export-doc-md"`, `id="print-export-root"` |
| [src/components/DocumentOutlineRail.tsx](../../../src/components/DocumentOutlineRail.tsx) | [DocumentOutlineRail](../../../src/components/DocumentOutlineRail.tsx#L32) | DocumentEditor | `aria-label="Front sections"`, `aria-label="Chapters"`, `aria-label="Back sections"`, `id="btn-add-section"`, `aria-label="Add section"`, `id="status-timestamps"`, `id="cov-updated-at"`, `aria-label="Chapter actions"` |
| [DocumentSectionChecks.tsx](https://github.com/Irvantri-Standards/standards-pageworks/blob/5b480307a92b41aaab3f6d2b85f5a4ec97b58a5a/src/components/DocumentSectionChecks.tsx) | [DocumentSectionChecks](https://github.com/Irvantri-Standards/standards-pageworks/blob/5b480307a92b41aaab3f6d2b85f5a4ec97b58a5a/src/components/DocumentSectionChecks.tsx#L17) | No direct import identified | `id="section-checks-strip"`, `aria-label="Checks in this section"`, `id="checks-summary-text"`, `id="btn-toggle-checks"`, `id="section-checks-list"` |
| [src/components/DocumentSectionPanels.tsx](../../../src/components/DocumentSectionPanels.tsx) | [DocumentSectionPanels](../../../src/components/DocumentSectionPanels.tsx#L102) | DocumentEditor | `id="prose-editor-panel"`, `id="figure-file-input"`, `aria-label="Insert document blocks"`, `id="editor-body-wrap"`, `id="btn-slash-trigger"`, `aria-label="Insert block at current line"`, `id="editor-line-numbers"`, `id="section-textarea"`, `aria-label="Section Markdown content"`, `id="slash-menu"`, `aria-label="Cross-reference target"` |
| [src/components/DocumentStructuredPanels.tsx](../../../src/components/DocumentStructuredPanels.tsx) | [DistributionListPanel](../../../src/components/DocumentStructuredPanels.tsx#L30), [ContentsSettingsPanel](../../../src/components/DocumentStructuredPanels.tsx#L172), [RevisionHistoryPanel](../../../src/components/DocumentStructuredPanels.tsx#L301), [BackpageSettingsPanel](../../../src/components/DocumentStructuredPanels.tsx#L479) | DocumentSectionPanels | `id="distribution-panel"`, `id="dist-include-pdf"`, `placeholder="Full name"`, `aria-label="Recipient name"`, `placeholder="Role"`, `aria-label="Recipient role"`, `placeholder="Organization"`, `aria-label="Recipient organization"`, `aria-label="Remove recipient"`, `id="btn-add-recipient"`, `id="contents-panel"`, `id="toc-depth-label"`, `id="revisions-panel"`, `id="rev-include-pdf"`, `placeholder="v0.1.0"`, `aria-label="Revision version"`, `placeholder="YYYY-MM-DD"`, `aria-label="Revision date"`, `placeholder="Minor"`, `aria-label="Revision type"`, `placeholder="Summary of changes"`, `aria-label="Summary of changes"`, `placeholder="Approver"`, `aria-label="Revision approver"`, `aria-label="Remove revision"`, `id="btn-add-revision"`, `id="backpage-panel"`, `id="back-include-pdf"`, `htmlFor="back-notice"`, `id="back-notice"`, `id="back-include-colophon"` |
| [src/components/EditorSidebarChrome.tsx](../../../src/components/EditorSidebarChrome.tsx) | [EditorCompactHeader](../../../src/components/EditorSidebarChrome.tsx#L26) | PresentationEditor, DocumentEditor | `id="btn-compact-left-drawer"`, `id="btn-compact-back"`, `aria-label="Back to workspace"`, `id="btn-compact-identity"`, `id="btn-compact-preview"`, `aria-label="Preview panel"`, `id="btn-compact-export"` |
| [src/components/Icons.tsx](../../../src/components/Icons.tsx) | [IrvantriLogo](../../../src/components/Icons.tsx#L4), [ThemeIcon](../../../src/components/Icons.tsx#L96), [CheckIcon](../../../src/components/Icons.tsx#L125), [ChevronDownIcon](../../../src/components/Icons.tsx#L133), [ChevronLeftIcon](../../../src/components/Icons.tsx#L141), [ChevronRightIcon](../../../src/components/Icons.tsx#L149), [SearchIcon](../../../src/components/Icons.tsx#L157), [CloseIcon](../../../src/components/Icons.tsx#L165), [PlusIcon](../../../src/components/Icons.tsx#L173), [MinusIcon](../../../src/components/Icons.tsx#L181), [TrashIcon](../../../src/components/Icons.tsx#L189), [DuplicateIcon](../../../src/components/Icons.tsx#L197), [DocumentIcon](../../../src/components/Icons.tsx#L205), [PresentationIcon](../../../src/components/Icons.tsx#L213), [UploadIcon](../../../src/components/Icons.tsx#L221), [WarningIcon](../../../src/components/Icons.tsx#L229), [CheckCircleIcon](../../../src/components/Icons.tsx#L237), [ArrowRightIcon](../../../src/components/Icons.tsx#L245), [ArrowLeftIcon](../../../src/components/Icons.tsx#L253), [GripDotsIcon](../../../src/components/Icons.tsx#L261), [EllipsisVerticalIcon](../../../src/components/Icons.tsx#L269), [EyeIcon](../../../src/components/Icons.tsx#L277), [EyeSlashIcon](../../../src/components/Icons.tsx#L286), [AdjustmentsHorizontalIcon](../../../src/components/Icons.tsx#L294), [ListBulletIcon](../../../src/components/Icons.tsx#L302), [Squares2X2Icon](../../../src/components/Icons.tsx#L310), [ArrowUpIcon](../../../src/components/Icons.tsx#L318), [ArrowDownIcon](../../../src/components/Icons.tsx#L326), [TableCellsIcon](../../../src/components/Icons.tsx#L334), [InformationCircleIcon](../../../src/components/Icons.tsx#L342), [NumberedListIcon](../../../src/components/Icons.tsx#L350), [PencilIcon](../../../src/components/Icons.tsx#L358), [LinkIcon](../../../src/components/Icons.tsx#L366), [BoltIcon](../../../src/components/Icons.tsx#L374), [LockClosedIcon](../../../src/components/Icons.tsx#L382), [PhotoIcon](../../../src/components/Icons.tsx#L390), [ArrowDownTrayIcon](../../../src/components/Icons.tsx#L398), [ArrowPathIcon](../../../src/components/Icons.tsx#L406), [FolderIcon](../../../src/components/Icons.tsx#L414), [ViewColumnsIcon](../../../src/components/Icons.tsx#L422), [ShieldCheckIcon](../../../src/components/Icons.tsx#L430), [ParentLockup](../../../src/components/Icons.tsx#L444) | DocumentAssetsPanel, DocumentSectionPanels, DocumentOutlineRail, CompactSelectMenu, WorkspaceAssetsView, AssetPickerPopover, WorkspaceLibraryTable, CustomSelect, WorkspaceContextMenu, A4PreviewPane, WorkspaceHome, PreviewZoomBar, SlideSheetFrame, DocumentEditorOptions, WorkspaceLaunchpadHeader, DocumentSectionChecks, EditorSidebarChrome, WorkbenchRightSidebar, DocumentStructuredPanels, WorkbenchPreflightPanel, WorkspacePreviewRail, A4PageFrame, ConfirmDialog, A4SheetContent, DocumentExportPanel, CommandPaletteDialog, PresentationEditor, WorkbenchSidebar, PresentationOutlineRail, WorkspaceNewMenu, AssetInspectDialog, PresentationExportPanel | Inspect JSX, branch tags, role, text and prop bindings |
| [src/components/PresentationEditor.tsx](../../../src/components/PresentationEditor.tsx) | [PresentationEditor](../../../src/components/PresentationEditor.tsx#L117) | App | `id="writing-surface"`, `aria-label="Deck metadata"`, `htmlFor="deck-meta-title"`, `id="deck-meta-title"`, `htmlFor="deck-meta-code"`, `id="deck-meta-code"`, `htmlFor="deck-meta-owner"`, `id="deck-meta-owner"`, `htmlFor="deck-meta-version"`, `id="deck-meta-version"`, `htmlFor="deck-meta-date"`, `id="deck-meta-date"`, `aria-label="Headline"`, `htmlFor="slide-footer-note"`, `id="slide-footer-note"`, `placeholder="Irvantri Standards · Owner"`, `htmlFor="slide-body-input"`, `id="slide-body-input"`, `htmlFor="slide-speaker-notes"`, `id="slide-speaker-notes"`, `placeholder="Optional speaker notes…"`, `id="pw-deck-panel-preview"`, `aria-label="Previous slide"`, `id="status-slide-pos"`, `aria-label="Next slide"`, `aria-label="Preview view mode"`, `id="btn-deck-preview-zoom-toggle"`, `id="deck-preview-viewport"`, `aria-label="Slide preview"` |
| [src/components/PresentationExportPanel.tsx](../../../src/components/PresentationExportPanel.tsx) | [PresentationExportPanel](../../../src/components/PresentationExportPanel.tsx#L23), [PresentationPrintRoot](../../../src/components/PresentationExportPanel.tsx#L273) | PresentationEditor | `id="pw-deck-export-panel"`, `id="input-finish-deck-pdf"`, `id="deck-export-checks-box"`, `id="btn-print-deck-pdf"`, `id="btn-finish-deck-pdf"`, `id="btn-export-deck-json"`, `id="print-export-root"` |
| [src/components/PresentationOutlineRail.tsx](../../../src/components/PresentationOutlineRail.tsx) | [PresentationOutlineRail](../../../src/components/PresentationOutlineRail.tsx#L36) | PresentationEditor | `id="btn-add-slide"`, `aria-label="Slide actions"` |
| [src/components/PreviewZoomBar.tsx](../../../src/components/PreviewZoomBar.tsx) | [PreviewZoomBar](../../../src/components/PreviewZoomBar.tsx#L23) | A4PreviewPane, PresentationEditor | `aria-label="Zoom out preview"`, `aria-label="Preview zoom"`, `aria-label="Zoom in preview"` |
| [src/components/SlideSheetBody.tsx](../../../src/components/SlideSheetBody.tsx) | [SlideSheetBody](../../../src/components/SlideSheetBody.tsx#L5) | SlideSheetFrame | Inspect JSX, branch tags, role, text and prop bindings |
| [src/components/SlideSheetFrame.tsx](../../../src/components/SlideSheetFrame.tsx) | [SlideSheetFrame](../../../src/components/SlideSheetFrame.tsx#L23) | PresentationEditor, PresentationExportPanel | Inspect JSX, branch tags, role, text and prop bindings |
| [src/components/StatusBadge.tsx](../../../src/components/StatusBadge.tsx) | [getStatusToneClasses](../../../src/components/StatusBadge.tsx#L24), [StatusBadge](../../../src/components/StatusBadge.tsx#L28) | WorkspaceLibraryTable, WorkspaceHome, EditorSidebarChrome, WorkbenchRightSidebar, WorkspacePreviewRail, WorkbenchSidebar | Inspect JSX, branch tags, role, text and prop bindings |
| [src/components/WorkbenchPreflightPanel.tsx](../../../src/components/WorkbenchPreflightPanel.tsx) | [WorkbenchPreflightPanel](../../../src/components/WorkbenchPreflightPanel.tsx#L27) | PresentationEditor, DocumentEditor | `id="preflight-status-box"` |
| [src/components/WorkbenchRightSidebar.tsx](../../../src/components/WorkbenchRightSidebar.tsx) | [WorkbenchRightSidebar](../../../src/components/WorkbenchRightSidebar.tsx#L48) | PresentationEditor, DocumentEditor | `id="right-workbench-rail"`, `aria-label="Preflight and export navigation"`, `id="right-sidebar"`, `aria-label="Preview, preflight, and export sidebar"`, `aria-label="Resize right sidebar"`, `id="right-panel-header"`, `id="right-panel-actions"`, `aria-label="Close right sidebar"`, `id="right-panel-title"`, `id="right-panel-footer"`, `id="btn-right-folio-status"` |
| [src/components/WorkbenchSidebar.tsx](../../../src/components/WorkbenchSidebar.tsx) | [WorkbenchSidebar](../../../src/components/WorkbenchSidebar.tsx#L136) | PresentationEditor, DocumentEditor | `aria-label="Search workspace (⌘K)"`, `aria-label="Folio manager"`, `aria-label="Figure manager"`, `id="left-sidebar"`, `id="workbench-rail"`, `id="btn-brand-logo"`, `aria-label="Open search (double-click to pin)"`, `aria-label="Workbench navigation"`, `id="btn-theme-toggle"`, `aria-label="Switch interface theme"`, `id="rail-drawer"`, `aria-label="Sidebar workspace"`, `aria-label="Resize sidebar panel"`, `id="brand-header"`, `id="btn-brand-home"`, `aria-label="Pageworks — back to workspace"`, `id="brand-wordmark"`, `id="brand-actions"`, `aria-label="Close sidebar"`, `id="brand-pin"`, `id="omnisearch-input"`, `aria-label="Search workspace"`, `aria-label="Clear search"`, `id="omnisearch-empty"`, `id="btn-folios-open-selected"`, `id="btn-folios-duplicate-selected"`, `id="btn-folios-delete-selected"`, `aria-label="Workspace folios"`, `id="btn-create-folio-sidebar"`, `aria-label="Create folio"`, `id="pw-rail-panel-assets"` |
| [src/components/WorkspaceAssetsView.tsx](../../../src/components/WorkspaceAssetsView.tsx) | [WorkspaceAssetsView](../../../src/components/WorkspaceAssetsView.tsx#L96) | WorkspaceHome | `aria-label="New figure name"`, `id="workspace-assets-manager"`, `id="workspace-assets-upload-input"`, `id="workspace-assets-replace-input"`, `aria-label="Filter workspace figures"`, `aria-label="Figure view mode"`, `id="btn-home-assets-view-list"`, `aria-label="List view"`, `id="btn-home-assets-view-grid"`, `aria-label="Grid view"`, `id="btn-home-assets-clean-unused"`, `id="btn-workspace-assets-upload"`, `id="btn-home-assets-delete-selected"`, `aria-label="Workspace figures grid"` |
| [src/components/WorkspaceContextMenu.tsx](../../../src/components/WorkspaceContextMenu.tsx) | [WorkspaceContextMenu](../../../src/components/WorkspaceContextMenu.tsx#L23) | WorkspaceHome, WorkbenchSidebar | `id="workspace-row-context-menu"` |
| [src/components/WorkspaceHome.tsx](../../../src/components/WorkspaceHome.tsx) | [WorkspaceHome](../../../src/components/WorkspaceHome.tsx#L111) | App | `id="workspace-file-input"`, `id="main-workspace"`, `id="workspace-library"`, `aria-label="Workspace views"`, `id="btn-home-tab-documents"`, `id="btn-home-tab-assets"`, `id="btn-toggle-workspace-preview"`, `aria-label="Open preview panel"` |
| [src/components/WorkspaceLaunchpadArt.tsx](../../../src/components/WorkspaceLaunchpadArt.tsx) | [LaunchpadGridPattern](../../../src/components/WorkspaceLaunchpadArt.tsx#L3), [LaunchpadA4SheetArt](../../../src/components/WorkspaceLaunchpadArt.tsx#L25), [LaunchpadSlideArt](../../../src/components/WorkspaceLaunchpadArt.tsx#L120) | WorkspaceLaunchpadHeader | Inspect JSX, branch tags, role, text and prop bindings |
| [src/components/WorkspaceLaunchpadHeader.tsx](../../../src/components/WorkspaceLaunchpadHeader.tsx) | [WorkspaceLaunchpadHeader](../../../src/components/WorkspaceLaunchpadHeader.tsx#L79) | WorkspaceHome | `id="workspace-launchpad"`, `aria-label="Standards Pageworks launchpad"`, `aria-label="Irvantri Standards, back to top"`, `id="library-search"`, `aria-label="Search folios"`, `placeholder="Search folios"`, `id="btn-new-document-top"`, `aria-label="Create folio"`, `id="btn-import-file"`, `aria-label="Import folio"`, `id="btn-backup-json"`, `aria-label="Export workspace as JSON"`, `id="btn-theme-toggle"`, `aria-label="Switch interface theme"` |
| [src/components/WorkspaceLibraryTable.tsx](../../../src/components/WorkspaceLibraryTable.tsx) | [WorkspaceLibraryTable](../../../src/components/WorkspaceLibraryTable.tsx#L43) | useWorkspaceMarquee, WorkspaceHome | `id="workspace-library-surface"`, `id="workspace-marquee-box"` |
| [src/components/WorkspaceLibraryToolbar.tsx](../../../src/components/WorkspaceLibraryToolbar.tsx) | [WorkspaceLibraryToolbar](../../../src/components/WorkspaceLibraryToolbar.tsx#L29) | WorkspaceHome | Inspect JSX, branch tags, role, text and prop bindings |
| [src/components/WorkspaceNewMenu.tsx](../../../src/components/WorkspaceNewMenu.tsx) | [WorkspaceNewMenu](../../../src/components/WorkspaceNewMenu.tsx#L14) | WorkspaceHome | `id="new-document-popover"`, `aria-label="Create new"` |
| [src/components/WorkspacePreviewRail.tsx](../../../src/components/WorkspacePreviewRail.tsx) | [WorkspacePreviewRail](../../../src/components/WorkspacePreviewRail.tsx#L46) | WorkspaceHome | `id="workspace-inspector-rail"`, `aria-label="Preview panel"`, `id="btn-close-inspector"`, `aria-label="Close preview panel"`, `id="btn-bulk-delete-selected"`, `aria-label="Deck opening slide preview"` |
| [src/main.tsx](../../../src/main.tsx) | — | Root entry | Inspect JSX, branch tags, role, text and prop bindings |

### Utilities, hooks and domain types

Executable and compile-time declarations are both listed. A type-only export contributes to compile-time and consuming-state checks. A re-export shares its owner’s behavior unless bundle loading or import compatibility changes the outcome. Test filenames denote candidates for evidence and still require an assertion-to-case mapping.

| Source module | Runtime exports and re-exports | Compile-time exports | Immediate references and test anchor |
| --- | --- | --- | --- |
| [src/hooks/useCompactViewport.ts](../../../src/hooks/useCompactViewport.ts) | [useCompactViewport](../../../src/hooks/useCompactViewport.ts#L9) | — | PresentationEditor, DocumentEditor |
| [src/hooks/useDocumentAssets.ts](../../../src/hooks/useDocumentAssets.ts) | [useDocumentAssets](../../../src/hooks/useDocumentAssets.ts#L83) | [AssetActionResult](../../../src/hooks/useDocumentAssets.ts#L38), [UseDocumentAssetsParams](../../../src/hooks/useDocumentAssets.ts#L46) | DocumentEditor |
| [src/hooks/useWorkspaceMarquee.ts](../../../src/hooks/useWorkspaceMarquee.ts) | [useWorkspaceMarquee](../../../src/hooks/useWorkspaceMarquee.ts#L33) | [UseWorkspaceMarqueeOptions](../../../src/hooks/useWorkspaceMarquee.ts#L14), [UseWorkspaceMarqueeResult](../../../src/hooks/useWorkspaceMarquee.ts#L21) | WorkspaceHome |
| [src/types/pageworks.ts](../../../src/types/pageworks.ts) | — | [ThemeMode](../../../src/types/pageworks.ts#L1), [AuthoringMode](../../../src/types/pageworks.ts#L3), [DocumentStatus](../../../src/types/pageworks.ts#L5), [SectionGroup](../../../src/types/pageworks.ts#L13), [SectionType](../../../src/types/pageworks.ts#L15), [PreflightIssue](../../../src/types/pageworks.ts#L23), [DocumentSection](../../../src/types/pageworks.ts#L31), [DocumentCover](../../../src/types/pageworks.ts#L42), [DistributionRow](../../../src/types/pageworks.ts#L61), [RevisionRow](../../../src/types/pageworks.ts#L67), [ContentsSettings](../../../src/types/pageworks.ts#L75), [BackpageSettings](../../../src/types/pageworks.ts#L82), [FigureAssetMap](../../../src/types/pageworks.ts#L89), [FormalDocumentDraft](../../../src/types/pageworks.ts#L91), [SlideLayoutKind](../../../src/types/pageworks.ts#L107), [SlideItem](../../../src/types/pageworks.ts#L116), [PresentationDraft](../../../src/types/pageworks.ts#L126), [WorkspaceItem](../../../src/types/pageworks.ts#L140), [ConfirmDialogConfig](../../../src/types/pageworks.ts#L152) | App, figureAssets, workspaceDefaults, documentFrame, documentSections, coverFields, crossReferences, theme, workspaceImport, markdownTable, workspaceAssets, storage, figures, snippets, nomenclature, preflight, exportScope, exportFiles, workspace, useDocumentAssets, DocumentSectionPanels, DocumentOutlineRail, DocumentCoverPanel, WorkspaceAssetsView, WorkspaceLibraryTable, WorkspaceContextMenu, A4PreviewPane, A4MarkdownRenderer, WorkspaceHome, SlideSheetFrame, WorkspaceLaunchpadHeader, DocumentSectionChecks, WorkbenchRightSidebar, DocumentStructuredPanels, SlideSheetBody, WorkbenchPreflightPanel, WorkspaceLibraryToolbar, WorkspacePreviewRail, Icons, A4FlowMeasurer, ConfirmDialog, A4SheetContent, DocumentExportPanel, CommandPaletteDialog, PresentationEditor, WorkbenchSidebar, PresentationOutlineRail, WorkspaceNewMenu, DocumentEditor, PresentationExportPanel |
| [src/utils/assetView.ts](../../../src/utils/assetView.ts) | [ASSETS_VIEW_KEY](../../../src/utils/assetView.ts#L8), [ASSET_DRAG_MIME](../../../src/utils/assetView.ts#L11), [getSavedAssetViewMode](../../../src/utils/assetView.ts#L18), [saveAssetViewMode](../../../src/utils/assetView.ts#L28), [hasAssetWarning](../../../src/utils/assetView.ts#L37), [countAssetIssues](../../../src/utils/assetView.ts#L47), [filterAssetEntries](../../../src/utils/assetView.ts#L58), [nextAssetFocusIndex](../../../src/utils/assetView.ts#L92), [applyAssetSelection](../../../src/utils/assetView.ts#L112) | [AssetViewMode](../../../src/utils/assetView.ts#L13), [AssetFilterTab](../../../src/utils/assetView.ts#L15) | DocumentAssetsPanel, DocumentSectionPanels, WorkspaceAssetsView, AssetPickerPopover, DocumentEditor; [src/utils/assetView.test.ts](../../../src/utils/assetView.test.ts) |
| [src/utils/coverFields.ts](../../../src/utils/coverFields.ts) | [EMPTY_MARK](../../../src/utils/coverFields.ts#L10), [COVER_FIELDS](../../../src/utils/coverFields.ts#L26), [coverText](../../../src/utils/coverFields.ts#L82), [coverDisplay](../../../src/utils/coverFields.ts#L87), [getCoverLengthIssues](../../../src/utils/coverFields.ts#L101), [WAIVER_ID_RE](../../../src/utils/coverFields.ts#L116), [getWaiverIssues](../../../src/utils/coverFields.ts#L122), [getWaiverDisclosure](../../../src/utils/coverFields.ts#L152) | [CoverTextKey](../../../src/utils/coverFields.ts#L12), [CoverFieldSpec](../../../src/utils/coverFields.ts#L14), [CoverIssue](../../../src/utils/coverFields.ts#L94) | preflight, exportFiles, workspace, DocumentCoverPanel, A4PreviewPane, A4SheetContent, DocumentExportPanel, DocumentEditor; [src/utils/coverFields.test.ts](../../../src/utils/coverFields.test.ts) |
| [src/utils/crossReferences.ts](../../../src/utils/crossReferences.ts) | [isReservedDomId](../../../src/utils/crossReferences.ts#L115), [getAppendixLetter](../../../src/utils/crossReferences.ts#L125), [extractHeadingAnchor](../../../src/utils/crossReferences.ts#L136), [parseFigureCaptionLine](../../../src/utils/crossReferences.ts#L149), [extractTrailingAnchorId](../../../src/utils/crossReferences.ts#L168), [buildCrossReferenceIndex](../../../src/utils/crossReferences.ts#L181), [resolveCrossReference](../../../src/utils/crossReferences.ts#L537) | [CrossReferenceKind](../../../src/utils/crossReferences.ts#L10), [CrossReferenceTarget](../../../src/utils/crossReferences.ts#L12), [AnchorConflict](../../../src/utils/crossReferences.ts#L26), [MissingCrossRef](../../../src/utils/crossReferences.ts#L32), [SliceRenderCounters](../../../src/utils/crossReferences.ts#L38), [CrossReferenceIndex](../../../src/utils/crossReferences.ts#L46), [ResolvedCrossRef](../../../src/utils/crossReferences.ts#L55) | documentFrame, snippets, preflight, A4PreviewPane, A4MarkdownRenderer, A4FlowMeasurer, A4SheetContent, DocumentExportPanel, DocumentEditor; [src/utils/crossReferences.test.ts](../../../src/utils/crossReferences.test.ts) |
| [src/utils/dateRules.ts](../../../src/utils/dateRules.ts) | [isValidCalendarIsoDate](../../../src/utils/dateRules.ts#L6) | — | coverFields, preflight |
| [src/utils/diagramSvg.ts](../../../src/utils/diagramSvg.ts) | [DIAGRAM_PALETTE_HEX](../../../src/utils/diagramSvg.ts#L23), [DIAGRAM_PRESET](../../../src/utils/diagramSvg.ts#L55), [summarizeDiagramSvgIssues](../../../src/utils/diagramSvg.ts#L115), [isDiagramPaletteColor](../../../src/utils/diagramSvg.ts#L154), [sanitizeDiagramSvg](../../../src/utils/diagramSvg.ts#L635), [isSvgDataUri](../../../src/utils/diagramSvg.ts#L646), [decodeSvgDataUri](../../../src/utils/diagramSvg.ts#L650), [encodeSvgDataUri](../../../src/utils/diagramSvg.ts#L669), [auditSvgFigureSrc](../../../src/utils/diagramSvg.ts#L684), [getRenderableFigureSrc](../../../src/utils/diagramSvg.ts#L704), [sanitizeSvgFiguresInLine](../../../src/utils/diagramSvg.ts#L712), [applyDiagramPreset](../../../src/utils/diagramSvg.ts#L824) | [DiagramSvgIssueKind](../../../src/utils/diagramSvg.ts#L77), [DiagramSvgIssue](../../../src/utils/diagramSvg.ts#L89), [DiagramSvgSanitizeResult](../../../src/utils/diagramSvg.ts#L94) | figureAssets, documentSections, workspaceAssets, preflight, useDocumentAssets, DocumentAssetsPanel, DocumentSectionPanels, WorkspaceAssetsView, AssetPickerPopover, A4MarkdownRenderer, AssetInspectDialog; [src/utils/diagramSvg.test.ts](../../../src/utils/diagramSvg.test.ts) |
| [src/utils/documentFrame.ts](../../../src/utils/documentFrame.ts) | [PX_PER_MM](../../../src/utils/documentFrame.ts#L9), [A4_WIDTH_MM](../../../src/utils/documentFrame.ts#L11), [A4_HEIGHT_MM](../../../src/utils/documentFrame.ts#L12), [A4_WIDTH_PX](../../../src/utils/documentFrame.ts#L13), [A4_HEIGHT_PX](../../../src/utils/documentFrame.ts#L14), [MAIN_PAGE_MARGINS_MM](../../../src/utils/documentFrame.ts#L17), [MAIN_BODY_WIDTH_MM](../../../src/utils/documentFrame.ts#L18), [MAIN_BODY_HEIGHT_MM](../../../src/utils/documentFrame.ts#L20), [getPageRole](../../../src/utils/documentFrame.ts#L26), [getStatusTone](../../../src/utils/documentFrame.ts#L32), [STATUS_TONES](../../../src/utils/documentFrame.ts#L32), [getStatusBannerText](../../../src/utils/documentFrame.ts#L39), [getCopyrightLine](../../../src/utils/documentFrame.ts#L47), [getRunningSectionName](../../../src/utils/documentFrame.ts#L55), [getCoverMetaFields](../../../src/utils/documentFrame.ts#L69), [getContentsRows](../../../src/utils/documentFrame.ts#L97) | [PageRole](../../../src/utils/documentFrame.ts#L23), [StatusTone](../../../src/utils/documentFrame.ts#L33), [CoverMetaField](../../../src/utils/documentFrame.ts#L62), [ContentsRow](../../../src/utils/documentFrame.ts#L81) | A4PreviewPane, SlideSheetFrame, WorkspacePreviewRail, A4FlowMeasurer, A4PageFrame, A4SheetContent, DocumentExportPanel; [src/utils/documentFrame.test.ts](../../../src/utils/documentFrame.test.ts) |
| [src/utils/documentSections.ts](../../../src/utils/documentSections.ts) | [renumberChapters](../../../src/utils/documentSections.ts#L13), [getChapterIndices](../../../src/utils/documentSections.ts#L25), [moveSection](../../../src/utils/documentSections.ts#L30), [reorderSections](../../../src/utils/documentSections.ts#L45), [duplicateChapterAt](../../../src/utils/documentSections.ts#L57), [removeSection](../../../src/utils/documentSections.ts#L80), [insertNewChapter](../../../src/utils/documentSections.ts#L98), [nextAppendixLetter](../../../src/utils/documentSections.ts#L115), [insertAppendix](../../../src/utils/documentSections.ts#L121), [isBodyLineFix](../../../src/utils/documentSections.ts#L140), [applyBodyLineFix](../../../src/utils/documentSections.ts#L155), [applyDraftLineFix](../../../src/utils/documentSections.ts#L178) | [ChapterAction](../../../src/utils/documentSections.ts#L10) | DocumentEditor; [src/utils/documentSections.test.ts](../../../src/utils/documentSections.test.ts) |
| [src/utils/exportFiles.ts](../../../src/utils/exportFiles.ts) | [sanitizeFilenamePart](../../../src/utils/exportFiles.ts#L19), [downloadBlobFile](../../../src/utils/exportFiles.ts#L33), [downloadJsonFile](../../../src/utils/exportFiles.ts#L46), [downloadTextFile](../../../src/utils/exportFiles.ts#L53), [getPrintableSections](../../../src/utils/exportFiles.ts#L67), [buildFormalDocumentMarkdown](../../../src/utils/exportFiles.ts#L83), [buildDraftExportPayload](../../../src/utils/exportFiles.ts#L186), [getDynamicPageCss](../../../src/utils/exportFiles.ts#L210), [triggerScopedPrint](../../../src/utils/exportFiles.ts#L224) | [PrintDocumentVariant](../../../src/utils/exportFiles.ts#L14), [PrintableSectionFlags](../../../src/utils/exportFiles.ts#L58) | App, DocumentAssetsPanel, WorkspaceAssetsView, WorkspaceHome, DocumentExportPanel, DocumentEditor, PresentationExportPanel; [src/utils/exportFiles.test.ts](../../../src/utils/exportFiles.test.ts) |
| [src/utils/exportScope.ts](../../../src/utils/exportScope.ts) | [computeDocumentExportScope](../../../src/utils/exportScope.ts#L34) | [ExportScopeMode](../../../src/utils/exportScope.ts#L5), [DocumentExportScopeInput](../../../src/utils/exportScope.ts#L7), [DocumentExportScopeResult](../../../src/utils/exportScope.ts#L17) | DocumentExportPanel, DocumentEditor; [src/utils/exportScope.test.ts](../../../src/utils/exportScope.test.ts) |
| [src/utils/figureAssets.ts](../../../src/utils/figureAssets.ts) | [estimateDataUriDecodedBytes](../../../src/utils/figureAssets.ts#L51), [formatAssetBytes](../../../src/utils/figureAssets.ts#L71), [getAssetStemAndExt](../../../src/utils/figureAssets.ts#L103), [indexDocumentAssets](../../../src/utils/figureAssets.ts#L115), [normalizeRenamedAssetId](../../../src/utils/figureAssets.ts#L222), [rewriteAssetRefInSections](../../../src/utils/figureAssets.ts#L258), [renameDocumentAsset](../../../src/utils/figureAssets.ts#L298), [replaceDocumentAsset](../../../src/utils/figureAssets.ts#L335), [deleteDocumentAsset](../../../src/utils/figureAssets.ts#L393), [removeUnusedDocumentAssets](../../../src/utils/figureAssets.ts#L409), [filterFigureEntries](../../../src/utils/figureAssets.ts#L435), [prepareVectorPresetAssetUpdates](../../../src/utils/figureAssets.ts#L474), [buildInsertAssetMarkdown](../../../src/utils/figureAssets.ts#L527), [insertMarkdownBlockAtPosition](../../../src/utils/figureAssets.ts#L543), [dataUriToBlob](../../../src/utils/figureAssets.ts#L562) | [AssetUsageRef](../../../src/utils/figureAssets.ts#L19), [DocumentAssetEntry](../../../src/utils/figureAssets.ts#L26), [DocumentAssetIndex](../../../src/utils/figureAssets.ts#L40), [FigureKindFilter](../../../src/utils/figureAssets.ts#L432), [FigureApprovalUsageInfo](../../../src/utils/figureAssets.ts#L448), [FigureAssetEntryWithApproval](../../../src/utils/figureAssets.ts#L453), [VectorPresetPreparationResult](../../../src/utils/figureAssets.ts#L458) | workspaceAssets, assetView, useDocumentAssets, DocumentAssetsPanel, DocumentSectionPanels, WorkspaceAssetsView, AssetPickerPopover, AssetInspectDialog; [src/utils/figureAssets.test.ts](../../../src/utils/figureAssets.test.ts) |
| [src/utils/figures.ts](../../../src/utils/figures.ts) | [ALLOWED_FIGURE_MIME_TYPES](../../../src/utils/figures.ts#L3), [ALLOWED_FIGURE_EXTENSIONS](../../../src/utils/figures.ts#L9), [FIGURE_ASSET_PREFIX](../../../src/utils/figures.ts#L11), [MAX_FIGURE_FILE_BYTES](../../../src/utils/figures.ts#L13), [MAX_FIGURE_IMAGES](../../../src/utils/figures.ts#L14), [MAX_FIGURE_WIDTH_MM](../../../src/utils/figures.ts#L15), [RASTER_PRINT_PPI](../../../src/utils/figures.ts#L16), [estimateBase64DataUriChars](../../../src/utils/figures.ts#L18), [isFigureAssetRef](../../../src/utils/figures.ts#L49), [getFigureAssetId](../../../src/utils/figures.ts#L53), [resolveFigureSrc](../../../src/utils/figures.ts#L64), [sanitizeFigureAssetMap](../../../src/utils/figures.ts#L74), [registerFigureAsset](../../../src/utils/figures.ts#L123), [validateFigureFile](../../../src/utils/figures.ts#L164), [deriveAltFromFilename](../../../src/utils/figures.ts#L195), [buildFigureMarkdown](../../../src/utils/figures.ts#L205), [classifyFigureSrc](../../../src/utils/figures.ts#L225), [isRasterFigureSrc](../../../src/utils/figures.ts#L279), [parseFigureLine](../../../src/utils/figures.ts#L288), [computeRasterDisplayWidthMm](../../../src/utils/figures.ts#L319), [findRasterFiguresInSections](../../../src/utils/figures.ts#L332), [extractInlineFiguresFromMarkdown](../../../src/utils/figures.ts#L368), [extractInlineFiguresFromDraft](../../../src/utils/figures.ts#L480), [expandFigureAssetsForMarkdownExport](../../../src/utils/figures.ts#L517), [collectReferencedFigureAssetIds](../../../src/utils/figures.ts#L559), [pruneUnusedFigureAssets](../../../src/utils/figures.ts#L584) | [FigureFileValidation](../../../src/utils/figures.ts#L23), [ParsedFigureItem](../../../src/utils/figures.ts#L28), [ParsedFigureLine](../../../src/utils/figures.ts#L37), [RasterFigureRef](../../../src/utils/figures.ts#L42) | figureAssets, documentSections, crossReferences, workspaceImport, workspaceAssets, storage, preflight, exportFiles, useDocumentAssets, DocumentSectionPanels, WorkspaceAssetsView, AssetPickerPopover, A4MarkdownRenderer, WorkspaceHome, DocumentExportPanel, DocumentEditor; [src/utils/figures.test.ts](../../../src/utils/figures.test.ts) |
| [src/utils/flowLayout.ts](../../../src/utils/flowLayout.ts) | [FLOW_TOLERANCE_MM](../../../src/utils/flowLayout.ts#L49), [layoutFlow](../../../src/utils/flowLayout.ts#L51) | [FlowTableRow](../../../src/utils/flowLayout.ts#L11), [FlowUnit](../../../src/utils/flowLayout.ts#L20), [FlowBreak](../../../src/utils/flowLayout.ts#L35), [FlowLayoutResult](../../../src/utils/flowLayout.ts#L42) | markdownTable, A4FlowMeasurer; [src/utils/flowLayout.test.ts](../../../src/utils/flowLayout.test.ts) |
| [src/utils/launchpadMorph.ts](../../../src/utils/launchpadMorph.ts) | [clamp01](../../../src/utils/launchpadMorph.ts#L8), [lerp](../../../src/utils/launchpadMorph.ts#L13), [computeScrollProgress](../../../src/utils/launchpadMorph.ts#L17), [isRectCollapsed](../../../src/utils/launchpadMorph.ts#L27), [easeOutCubic](../../../src/utils/launchpadMorph.ts#L31), [easeInCubic](../../../src/utils/launchpadMorph.ts#L36), [interpolateMorphRect](../../../src/utils/launchpadMorph.ts#L41) | [MorphRect](../../../src/utils/launchpadMorph.ts#L1) | WorkspaceLaunchpadHeader; [src/utils/launchpadMorph.test.ts](../../../src/utils/launchpadMorph.test.ts) |
| [src/utils/markdownInline.ts](../../../src/utils/markdownInline.ts) | [tokenizeInlineMarkdown](../../../src/utils/markdownInline.ts#L27), [parseStandaloneImageLine](../../../src/utils/markdownInline.ts#L70), [parseSlideComparisonTable](../../../src/utils/markdownInline.ts#L93) | [InlineMarkdownToken](../../../src/utils/markdownInline.ts#L1), [ParsedImageLine](../../../src/utils/markdownInline.ts#L9), [ParsedSlideComparisonTable](../../../src/utils/markdownInline.ts#L15) | A4MarkdownRenderer, SlideSheetBody; [src/utils/markdownInline.test.ts](../../../src/utils/markdownInline.test.ts) |
| [src/utils/markdownTable.ts](../../../src/utils/markdownTable.ts) | [getFlowKey](../../../src/utils/markdownTable.ts#L73), [PORTRAIT_TABLE_MAX_WIDTH_MM](../../../src/utils/markdownTable.ts#L75), [LANDSCAPE_TABLE_MAX_WIDTH_MM](../../../src/utils/markdownTable.ts#L76), [LANDSCAPE_TABLE_MAX_HEIGHT_MM](../../../src/utils/markdownTable.ts#L77), [parseTableCaptionLine](../../../src/utils/markdownTable.ts#L125), [parseMarkdownTableLines](../../../src/utils/markdownTable.ts#L147), [mapTableSourceLines](../../../src/utils/markdownTable.ts#L194), [evaluateTableFit](../../../src/utils/markdownTable.ts#L207), [splitProseForLandscapeTables](../../../src/utils/markdownTable.ts#L306), [splitProseSliceAtBreaks](../../../src/utils/markdownTable.ts#L441), [expandSectionsToA4Pages](../../../src/utils/markdownTable.ts#L480), [findPageNumForLine](../../../src/utils/markdownTable.ts#L533) | [TableColumnAlign](../../../src/utils/markdownTable.ts#L4), [ParsedMarkdownTable](../../../src/utils/markdownTable.ts#L6), [ParsedTableCaption](../../../src/utils/markdownTable.ts#L12), [TableFitResult](../../../src/utils/markdownTable.ts#L18), [LandscapeTableBlock](../../../src/utils/markdownTable.ts#L27), [ProsePageSlice](../../../src/utils/markdownTable.ts#L35), [ExpandedA4Page](../../../src/utils/markdownTable.ts#L51), [SliceFlow](../../../src/utils/markdownTable.ts#L65), [DocumentFlow](../../../src/utils/markdownTable.ts#L71) | crossReferences, preflight, exportScope, A4PreviewPane, A4MarkdownRenderer, A4FlowMeasurer, A4SheetContent, DocumentExportPanel, DocumentEditor; [src/utils/markdownTable.test.ts](../../../src/utils/markdownTable.test.ts) |
| [src/utils/nomenclature.ts](../../../src/utils/nomenclature.ts) | [formatFolioFormatLabel](../../../src/utils/nomenclature.ts#L14), [formatFolioPluralLabel](../../../src/utils/nomenclature.ts#L19), [getUntitledFolioTitle](../../../src/utils/nomenclature.ts#L24), [formatSlideLayoutLabel](../../../src/utils/nomenclature.ts#L29), [normalizeDocumentSections](../../../src/utils/nomenclature.ts#L34), [formatDeleteFolioConfirm](../../../src/utils/nomenclature.ts#L53) | — | App, workspaceDefaults, workspaceImport, storage, WorkspaceLibraryTable, WorkspaceContextMenu, WorkspaceHome, SlideSheetFrame, WorkspacePreviewRail, CommandPaletteDialog, PresentationEditor, WorkbenchSidebar, DocumentEditor, PresentationExportPanel; [src/utils/nomenclature.test.ts](../../../src/utils/nomenclature.test.ts) |
| [src/utils/pdfFinish.ts](../../../src/utils/pdfFinish.ts) | [PRESS_SHEET_WIDTH_PT](../../../src/utils/pdfFinish.ts#L10), [PRESS_SHEET_HEIGHT_PT](../../../src/utils/pdfFinish.ts#L11), [finishPdfBytes](../../../src/utils/pdfFinish.ts#L35) | [PdfBookmarkEntry](../../../src/utils/pdfFinish.ts#L3), [PdfFinishMetadata](../../../src/utils/pdfFinish.ts#L19) | DocumentExportPanel, PresentationExportPanel; [src/utils/pdfFinish.test.ts](../../../src/utils/pdfFinish.test.ts) |
| [src/utils/popoverPosition.ts](../../../src/utils/popoverPosition.ts) | [computeAnchoredPopoverPosition](../../../src/utils/popoverPosition.ts#L35), [extractActiveSlashQuery](../../../src/utils/popoverPosition.ts#L104), [filterSlashMenuItems](../../../src/utils/popoverPosition.ts#L131) | [AnchorRectLike](../../../src/utils/popoverPosition.ts#L1), [AnchoredPopoverOptions](../../../src/utils/popoverPosition.ts#L10), [AnchoredPopoverPosition](../../../src/utils/popoverPosition.ts#L23), [ActiveSlashQuery](../../../src/utils/popoverPosition.ts#L95) | DocumentAssetsPanel, DocumentSectionPanels; [src/utils/popoverPosition.test.ts](../../../src/utils/popoverPosition.test.ts) |
| [src/utils/preflight.ts](../../../src/utils/preflight.ts) | [isValidCalendarIsoDate](../../../src/utils/preflight.ts#L42), [dedupeIssues](../../../src/utils/preflight.ts#L48), [addCoverOverflowIssues](../../../src/utils/preflight.ts#L85), [addPageOverflowIssues](../../../src/utils/preflight.ts#L113), [runDocumentPreflight](../../../src/utils/preflight.ts#L130), [runPresentationPreflight](../../../src/utils/preflight.ts#L603), [addSlideOverflowIssues](../../../src/utils/preflight.ts#L636), [countWordsInText](../../../src/utils/preflight.ts#L663), [stripMarkdownSyntaxForWords](../../../src/utils/preflight.ts#L668), [countRealisedDocumentWords](../../../src/utils/preflight.ts#L683), [parseExportPageRange](../../../src/utils/preflight.ts#L723) | [SectionCheckResult](../../../src/utils/preflight.ts#L22), [GlobalPreflightIssue](../../../src/utils/preflight.ts#L27), [CoverFit](../../../src/utils/preflight.ts#L74) | exportScope, workspace, A4FlowMeasurer, PresentationEditor, DocumentEditor; [src/utils/preflight.test.ts](../../../src/utils/preflight.test.ts) |
| [src/utils/previewZoom.ts](../../../src/utils/previewZoom.ts) | [PREVIEW_ZOOM_MIN](../../../src/utils/previewZoom.ts#L1), [PREVIEW_ZOOM_MAX](../../../src/utils/previewZoom.ts#L2), [PREVIEW_ZOOM_DEFAULT](../../../src/utils/previewZoom.ts#L3), [PREVIEW_ZOOM_SLIDER_STEP](../../../src/utils/previewZoom.ts#L4), [PREVIEW_ZOOM_STOPS](../../../src/utils/previewZoom.ts#L5), [clampPreviewZoom](../../../src/utils/previewZoom.ts#L7), [isSpreadZoom](../../../src/utils/previewZoom.ts#L17), [stepPreviewZoom](../../../src/utils/previewZoom.ts#L21), [formatPreviewZoomLabel](../../../src/utils/previewZoom.ts#L35), [computePreviewStageLayout](../../../src/utils/previewZoom.ts#L67) | [PreviewViewMode](../../../src/utils/previewZoom.ts#L42), [PreviewStageLayoutInput](../../../src/utils/previewZoom.ts#L44), [PreviewStageLayout](../../../src/utils/previewZoom.ts#L55) | A4PreviewPane, PreviewZoomBar, PresentationEditor; [src/utils/previewZoom.test.ts](../../../src/utils/previewZoom.test.ts) |
| [src/utils/responsiveControl.ts](../../../src/utils/responsiveControl.ts) | [resolveSingleControlMode](../../../src/utils/responsiveControl.ts#L22), [resolveDualControlModes](../../../src/utils/responsiveControl.ts#L76), [shouldShowTopBarExport](../../../src/utils/responsiveControl.ts#L146), [resolveEditorChromeState](../../../src/utils/responsiveControl.ts#L182) | [ControlPresentation](../../../src/utils/responsiveControl.ts#L1), [SingleControlFitInput](../../../src/utils/responsiveControl.ts#L3), [DualControlFitInput](../../../src/utils/responsiveControl.ts#L43), [DualControlModes](../../../src/utils/responsiveControl.ts#L65), [TopBarExportVisibilityInput](../../../src/utils/responsiveControl.ts#L133), [EditorChromeStateInput](../../../src/utils/responsiveControl.ts#L153), [EditorChromeState](../../../src/utils/responsiveControl.ts#L162) | DocumentAssetsPanel, DocumentExportPanel; [src/utils/responsiveControl.test.ts](../../../src/utils/responsiveControl.test.ts) |
| [src/utils/snippets.ts](../../../src/utils/snippets.ts) | [getNextClauseNumber](../../../src/utils/snippets.ts#L9), [buildClauseSnippet](../../../src/utils/snippets.ts#L21), [buildSignoffSnippet](../../../src/utils/snippets.ts#L26), [buildXrefSnippet](../../../src/utils/snippets.ts#L30), [listXrefTargets](../../../src/utils/snippets.ts#L41) | [XrefTargetOption](../../../src/utils/snippets.ts#L34) | DocumentSectionPanels, DocumentEditor; [src/utils/snippets.test.ts](../../../src/utils/snippets.test.ts) |
| [src/utils/statusTones.ts](../../../src/utils/statusTones.ts) | [STATUS_TONES](../../../src/utils/statusTones.ts#L8), [getStatusTone](../../../src/utils/statusTones.ts#L17) | [StatusTone](../../../src/utils/statusTones.ts#L5) | documentFrame, StatusBadge |
| [src/utils/storage.ts](../../../src/utils/storage.ts) | [buildFormalDraftForItem](../../../src/utils/storage.ts#L16), [buildNewPresentationDraft](../../../src/utils/storage.ts#L16), [buildNewWorkspaceItem](../../../src/utils/storage.ts#L16), [cloneWorkspaceItem](../../../src/utils/storage.ts#L16), [createDefaultCover](../../../src/utils/storage.ts#L16), [createDefaultDistributionRows](../../../src/utils/storage.ts#L16), [createDefaultFormalSections](../../../src/utils/storage.ts#L16), [createDefaultRevisionRows](../../../src/utils/storage.ts#L16), [createSampleFormalDocument](../../../src/utils/storage.ts#L16), [createSamplePresentation](../../../src/utils/storage.ts#L16), [formatTimestamp](../../../src/utils/storage.ts#L16), [generateUniqueCopyCode](../../../src/utils/storage.ts#L16), [LIBRARY_KEY](../../../src/utils/storage.ts#L32), [DRAFT_KEY](../../../src/utils/storage.ts#L33), [WORKSPACE_ASSETS_KEY](../../../src/utils/storage.ts#L34), [PALETTE_MRU_KEY](../../../src/utils/storage.ts#L35), [CORRUPT_LIBRARY_BACKUP_KEY](../../../src/utils/storage.ts#L36), [CORRUPT_DRAFT_BACKUP_KEY](../../../src/utils/storage.ts#L37), [CORRUPT_ASSETS_BACKUP_KEY](../../../src/utils/storage.ts#L38), [LOCAL_STORAGE_QUOTA_CHARS](../../../src/utils/storage.ts#L41), [setStorageErrorHandler](../../../src/utils/storage.ts#L59), [getLastStorageError](../../../src/utils/storage.ts#L63), [clearLastStorageError](../../../src/utils/storage.ts#L67), [reportStorageAlert](../../../src/utils/storage.ts#L72), [getLocalStorageBudget](../../../src/utils/storage.ts#L77), [checkLocalStorageBudgetForChars](../../../src/utils/storage.ts#L101), [loadWorkspaceLibrary](../../../src/utils/storage.ts#L158), [saveWorkspaceLibrary](../../../src/utils/storage.ts#L257), [saveActiveFormalDraft](../../../src/utils/storage.ts#L279), [savePresentationItem](../../../src/utils/storage.ts#L335), [loadWorkspaceAssets](../../../src/utils/storage.ts#L376), [saveWorkspaceAssets](../../../src/utils/storage.ts#L398), [getPaletteMru](../../../src/utils/storage.ts#L413), [recordPaletteMru](../../../src/utils/storage.ts#L423) | [ImportFilesResult](../../../src/utils/storage.ts#L30), [StorageWriteErrorHandler](../../../src/utils/storage.ts#L43), [LocalStorageBudget](../../../src/utils/storage.ts#L45), [SaveOptions](../../../src/utils/storage.ts#L52) | App, useDocumentAssets, DocumentAssetsPanel, DocumentSectionPanels, WorkspaceAssetsView, WorkspaceLibraryTable, WorkspaceHome, WorkspacePreviewRail, CommandPaletteDialog, PresentationEditor, DocumentEditor; [src/utils/storage.test.ts](../../../src/utils/storage.test.ts) |
| [src/utils/theme.ts](../../../src/utils/theme.ts) | [THEME_KEY](../../../src/utils/theme.ts#L3), [THEME_MODES](../../../src/utils/theme.ts#L4), [getSavedTheme](../../../src/utils/theme.ts#L6), [applyThemeMode](../../../src/utils/theme.ts#L18), [getThemeTooltip](../../../src/utils/theme.ts#L39), [nextThemeMode](../../../src/utils/theme.ts#L52) | — | App, WorkspaceLaunchpadHeader; [src/utils/theme.test.ts](../../../src/utils/theme.test.ts) |
| [src/utils/urlRoute.ts](../../../src/utils/urlRoute.ts) | [encodeWorkspaceHash](../../../src/utils/urlRoute.ts#L10), [parseWorkspaceHash](../../../src/utils/urlRoute.ts#L24) | [WorkspaceRoute](../../../src/utils/urlRoute.ts#L1) | App; [src/utils/urlRoute.test.ts](../../../src/utils/urlRoute.test.ts) |
| [src/utils/workbenchRightSidebar.ts](../../../src/utils/workbenchRightSidebar.ts) | [INITIAL_RIGHT_SIDEBAR_STATE](../../../src/utils/workbenchRightSidebar.ts#L8), [toggleRightSidebarPanel](../../../src/utils/workbenchRightSidebar.ts#L13), [toggleRightSidebarPin](../../../src/utils/workbenchRightSidebar.ts#L23), [openRightSidebarPanel](../../../src/utils/workbenchRightSidebar.ts#L35), [pinRightSidebarPanel](../../../src/utils/workbenchRightSidebar.ts#L42), [dismissFloatingRightSidebar](../../../src/utils/workbenchRightSidebar.ts#L49), [isRightDrawerFloating](../../../src/utils/workbenchRightSidebar.ts#L58) | [WorkbenchRightPanel](../../../src/utils/workbenchRightSidebar.ts#L1), [WorkbenchRightSidebarState](../../../src/utils/workbenchRightSidebar.ts#L3) | WorkbenchRightSidebar, PresentationEditor, DocumentEditor; [src/utils/workbenchRightSidebar.test.ts](../../../src/utils/workbenchRightSidebar.test.ts) |
| [src/utils/workbenchSidebar.ts](../../../src/utils/workbenchSidebar.ts) | [INITIAL_WORKBENCH_SIDEBAR_STATE](../../../src/utils/workbenchSidebar.ts#L26), [toggleSidebarPanel](../../../src/utils/workbenchSidebar.ts#L31), [toggleSidebarPin](../../../src/utils/workbenchSidebar.ts#L41), [openOmnisearchPanel](../../../src/utils/workbenchSidebar.ts#L51), [shouldAutoFocusOmnisearch](../../../src/utils/workbenchSidebar.ts#L57), [pinSidebarPanel](../../../src/utils/workbenchSidebar.ts#L68), [dismissFloatingSidebar](../../../src/utils/workbenchSidebar.ts#L75), [isDrawerFloating](../../../src/utils/workbenchSidebar.ts#L84), [filterOmnisearchEntries](../../../src/utils/workbenchSidebar.ts#L92) | [WorkbenchSidebarPanel](../../../src/utils/workbenchSidebar.ts#L1), [WorkbenchSidebarState](../../../src/utils/workbenchSidebar.ts#L8), [OmnisearchEntry](../../../src/utils/workbenchSidebar.ts#L13) | PresentationEditor, WorkbenchSidebar, DocumentEditor; [src/utils/workbenchSidebar.test.ts](../../../src/utils/workbenchSidebar.test.ts) |
| [src/utils/workspace.ts](../../../src/utils/workspace.ts) | [getWorkspaceItemSummary](../../../src/utils/workspace.ts#L16), [filterAndSortWorkspaceItems](../../../src/utils/workspace.ts#L63), [computeLibraryStats](../../../src/utils/workspace.ts#L114) | [WorkspaceSortKey](../../../src/utils/workspace.ts#L6), [WorkspaceItemSummary](../../../src/utils/workspace.ts#L8), [LibraryStats](../../../src/utils/workspace.ts#L112) | WorkspaceLibraryTable, WorkspaceHome, WorkspaceLibraryToolbar, WorkspacePreviewRail; [src/utils/workspace.test.ts](../../../src/utils/workspace.test.ts) |
| [src/utils/workspaceAssets.ts](../../../src/utils/workspaceAssets.ts) | [resolveEffectiveAssets](../../../src/utils/workspaceAssets.ts#L105), [mergeAssetsIntoWorkspace](../../../src/utils/workspaceAssets.ts#L122), [migrateLegacyLibraryAssets](../../../src/utils/workspaceAssets.ts#L194), [indexWorkspaceAssets](../../../src/utils/workspaceAssets.ts#L244), [renameWorkspaceAsset](../../../src/utils/workspaceAssets.ts#L392), [replaceWorkspaceAsset](../../../src/utils/workspaceAssets.ts#L480), [deleteWorkspaceAssets](../../../src/utils/workspaceAssets.ts#L577), [removeUnusedWorkspaceAssets](../../../src/utils/workspaceAssets.ts#L593), [bundleReferencedAssetsForDraft](../../../src/utils/workspaceAssets.ts#L625), [filterWorkspaceAssets](../../../src/utils/workspaceAssets.ts#L643) | [WorkspaceAssetDocUsage](../../../src/utils/workspaceAssets.ts#L25), [WorkspaceAssetEntry](../../../src/utils/workspaceAssets.ts#L35), [WorkspaceAssetIndex](../../../src/utils/workspaceAssets.ts#L42), [WorkspaceAssetFilter](../../../src/utils/workspaceAssets.ts#L48) | App, exportFiles, workspace, useDocumentAssets, DocumentAssetsPanel, WorkspaceAssetsView, WorkspaceHome, WorkspacePreviewRail, AssetInspectDialog, DocumentEditor; [src/utils/workspaceAssets.test.ts](../../../src/utils/workspaceAssets.test.ts) |
| [src/utils/workspaceDefaults.ts](../../../src/utils/workspaceDefaults.ts) | [generateUniqueCopyCode](../../../src/utils/workspaceDefaults.ts#L17), [formatTimestamp](../../../src/utils/workspaceDefaults.ts#L37), [createDefaultFormalSections](../../../src/utils/workspaceDefaults.ts#L49), [createDefaultCover](../../../src/utils/workspaceDefaults.ts#L97), [createDefaultDistributionRows](../../../src/utils/workspaceDefaults.ts#L115), [createDefaultRevisionRows](../../../src/utils/workspaceDefaults.ts#L122), [createSampleFormalDocument](../../../src/utils/workspaceDefaults.ts#L134), [createSamplePresentation](../../../src/utils/workspaceDefaults.ts#L220), [buildNewPresentationDraft](../../../src/utils/workspaceDefaults.ts#L276), [buildFormalDraftForItem](../../../src/utils/workspaceDefaults.ts#L316), [buildNewWorkspaceItem](../../../src/utils/workspaceDefaults.ts#L382), [cloneWorkspaceItem](../../../src/utils/workspaceDefaults.ts#L451) | — | App, workspaceImport, storage |
| [src/utils/workspaceImport.ts](../../../src/utils/workspaceImport.ts) | [parseImportedFilesDetailed](../../../src/utils/workspaceImport.ts#L122), [parseImportedFiles](../../../src/utils/workspaceImport.ts#L365) | [ImportFilesResult](../../../src/utils/workspaceImport.ts#L19) | storage, WorkspaceHome |
| [src/utils/workspaceSelection.ts](../../../src/utils/workspaceSelection.ts) | [clearSelection](../../../src/utils/workspaceSelection.ts#L21), [selectAllVisible](../../../src/utils/workspaceSelection.ts#L28), [applyRowSelection](../../../src/utils/workspaceSelection.ts#L35), [normalizeRect](../../../src/utils/workspaceSelection.ts#L85), [rectsIntersect](../../../src/utils/workspaceSelection.ts#L99), [getMarqueeMode](../../../src/utils/workspaceSelection.ts#L103), [applyMarqueeSelection](../../../src/utils/workspaceSelection.ts#L109), [reconcileSelection](../../../src/utils/workspaceSelection.ts#L134) | [ExplorerSelectionState](../../../src/utils/workspaceSelection.ts#L1), [SelectionModifiers](../../../src/utils/workspaceSelection.ts#L6), [SelectionRect](../../../src/utils/workspaceSelection.ts#L12), [MarqueeMode](../../../src/utils/workspaceSelection.ts#L19) | assetView, useWorkspaceMarquee, DocumentAssetsPanel, AssetPickerPopover, WorkspaceLibraryTable, WorkspaceHome, WorkbenchSidebar; [src/utils/workspaceSelection.test.ts](../../../src/utils/workspaceSelection.test.ts) |

### Configurations and verification assets

Root HTML, metadata, package manager, TypeScript, Vite, Wrangler, edge headers, theme initialization, manifest, service-worker generation, framework governance inputs and workflow files have dedicated `INV:<path>/<criterion>` rows. The pinned fixture paths and individual unit-test modules remain visible under their `INV:` IDs. T1–T6 are anchored by the six `R02-T*` rows. A machine check’s success and a residual normative deviation can coexist.

## Stage 3 replacement and applicability map

Each Stage 2 `needs-expansion` ID below has a planning disposition. A prefix denotes all **active** descendants under that exact prefix in the catalog. Named exceptions refer to an already active row with equivalent evidence. Re-run the semantic review before restricting or freezing a candidate scope. Group levels organize work, while a frozen case always identifies its own assertion, host, state, fixture and method.

| Stage 2 ID | Stage 3 disposition | Active successor IDs or query |
| --- | --- | --- |
| `INV:docs/audits/2026-12-07-ui-ux-inspection-report.md` | Retired · 854 active successors | active `R01` cases with baseline finding trace |
| `INV:scripts/baselines/grid-spacing.json` | Retired · 2 active successors | `INV:scripts/baselines/grid-spacing.json/*` (1), `R02-T2` |
| `INV:scripts/baselines/retired-nomenclature.json` | Retired · 2 active successors | `INV:scripts/baselines/retired-nomenclature.json/*` (1), `R02-T6` |
| `INV:scripts/baselines/theme-contrast.json` | Retired · 2 active successors | `INV:scripts/baselines/theme-contrast.json/*` (1), `R02-T3` |
| `INV:scripts/check-static.mjs` | Retired · 5 active successors | `INV:scripts/check-static.mjs/*` (1), `R02-T1`, `R02-T2`, `R02-T3`, `R02-T6` |
| `INV:scripts/e2e/verify-pageworks.mjs` | Retired · 3 active successors | `INV:scripts/e2e/verify-pageworks.mjs/*` (1), `R02-T4`, `R02-T5` |
| `INV:src/App.tsx` | Retired · 1 active successors | `INV:src/App.tsx/*` (1) |
| `INV:src/components/A4FlowMeasurer.tsx` | Retired · 5 active successors | `X01-rule/page-overflow-engine`, `X01-rule/page-overflow-panel`, `D04-table/header`, `D04-table/rows`, `D04-table/landscape` |
| `INV:src/components/A4MarkdownRenderer.tsx` | Retired · 12 active successors | `INV:src/components/A4MarkdownRenderer.tsx/*` (2), 10 linked active cases in `D04-page-number`, `D04-table`, `X01-rule`; verify using the named subject and reciprocal source inventory |
| `INV:src/components/A4PageFrame.tsx` | Retired · 17 active successors | 17 linked active cases in `D02-banner`, `D02-cover`, `D04-page-number`, `X02-digital`, `X04-press-box`; verify using the named subject and reciprocal source inventory |
| `INV:src/components/A4PreviewPane.tsx` | Retired · 14 active successors | `INV:src/components/A4PreviewPane.tsx/*` (14) |
| `INV:src/components/A4SheetContent.tsx` | Retired · 11 active successors | 11 linked active cases in `D02-revisions`, `D04-page-number`, `D04-table`; verify using the named subject and reciprocal source inventory |
| `INV:src/components/AssetInspectDialog.tsx` | Retired · 12 active successors | `INV:src/components/AssetInspectDialog.tsx/*` (12) |
| `INV:src/components/AssetPickerPopover.tsx` | Retired · 13 active successors | `INV:src/components/AssetPickerPopover.tsx/*` (13) |
| `INV:src/components/CommandPaletteDialog.tsx` | Retired · 2 active successors | `INV:src/components/CommandPaletteDialog.tsx/*` (1), `R01-O07/palette-import` |
| `INV:src/components/CompactSelectMenu.tsx` | Retired · 3 active successors | `INV:src/components/CompactSelectMenu.tsx/*` (3) |
| `INV:src/components/ConfirmDialog.tsx` | Retired · 3 active successors | `INV:src/components/ConfirmDialog.tsx/*` (3) |
| `INV:src/components/CustomSelect.tsx` | Retired · 9 active successors | `INV:src/components/CustomSelect.tsx/*` (9) |
| `INV:src/components/DocumentAssetsPanel.tsx` | Retired · 39 active successors | `INV:src/components/DocumentAssetsPanel.tsx/*` (39) |
| `INV:src/components/DocumentCoverPanel.tsx` | Retired · 11 active successors | `INV:src/components/DocumentCoverPanel.tsx/*` (11) |
| `INV:src/components/DocumentEditor.tsx` | Retired · 2 active successors | `INV:src/components/DocumentEditor.tsx/*` (2) |
| `INV:src/components/DocumentEditorOptions.tsx` | Retired · 4 active successors | `INV:src/components/DocumentEditorOptions.tsx/*` (4) |
| `INV:src/components/DocumentExportPanel.tsx` | Retired · 12 active successors | `INV:src/components/DocumentExportPanel.tsx/*` (12) |
| `INV:src/components/DocumentOutlineRail.tsx` | Retired · 12 active successors | `INV:src/components/DocumentOutlineRail.tsx/*` (12) |
| `INV:src/components/DocumentSectionChecks.tsx` | Retired · 2 active successors | `INV:src/components/DocumentSectionChecks.tsx/*` (1), `R01-O07/section-checks-import` |
| `INV:src/components/DocumentSectionPanels.tsx` | Retired · 13 active successors | `INV:src/components/DocumentSectionPanels.tsx/*` (13) |
| `INV:src/components/DocumentStructuredPanels.tsx` | Retired · 20 active successors | `INV:src/components/DocumentStructuredPanels.tsx/*` (20) |
| `INV:src/components/EditorSidebarChrome.tsx` | Retired · 10 active successors | `INV:src/components/EditorSidebarChrome.tsx/*` (10) |
| `INV:src/components/Icons.tsx` | Retired · 42 active successors | `INV:src/components/Icons.tsx/*` (42) |
| `INV:src/components/PresentationEditor.tsx` | Retired · 18 active successors | `INV:src/components/PresentationEditor.tsx/*` (18) |
| `INV:src/components/PresentationExportPanel.tsx` | Retired · 6 active successors | `INV:src/components/PresentationExportPanel.tsx/*` (6) |
| `INV:src/components/PresentationOutlineRail.tsx` | Retired · 8 active successors | `INV:src/components/PresentationOutlineRail.tsx/*` (8) |
| `INV:src/components/PreviewZoomBar.tsx` | Retired · 8 active successors | `INV:src/components/PreviewZoomBar.tsx/*` (8) |
| `INV:src/components/SlideSheetBody.tsx` | Retired · 53 active successors | 53 linked active cases in `P02-layout-1`, `P02-layout-2`, `P02-layout-3`, `P02-layout-4`, `P02-layout-5`, `P02-layout-6`, `P02-layout-7`; verify using the named subject and reciprocal source inventory |
| `INV:src/components/SlideSheetFrame.tsx` | Retired · 55 active successors | 55 linked active cases in `P02-layout-1`, `P02-layout-2`, `P02-layout-3`, `P02-layout-4`, `P02-layout-5`, `P02-layout-6`, `P02-layout-7`, `X03-deck`; verify using the named subject and reciprocal source inventory |
| `INV:src/components/StatusBadge.tsx` | Retired · 36 active successors | 36 linked active cases in `S07-status-1`, `S07-status-2`, `S07-status-3`, `S07-status-4`, `S07-status-5`, `S07-status-6`; verify using the named subject and reciprocal source inventory |
| `INV:src/components/WorkbenchPreflightPanel.tsx` | Retired · 3 active successors | `INV:src/components/WorkbenchPreflightPanel.tsx/*` (3) |
| `INV:src/components/WorkbenchRightSidebar.tsx` | Retired · 14 active successors | `INV:src/components/WorkbenchRightSidebar.tsx/*` (14) |
| `INV:src/components/WorkbenchSidebar.tsx` | Retired · 68 active successors | `INV:src/components/WorkbenchSidebar.tsx/*` (68) |
| `INV:src/components/WorkspaceAssetsView.tsx` | Retired · 35 active successors | `INV:src/components/WorkspaceAssetsView.tsx/*` (35) |
| `INV:src/components/WorkspaceContextMenu.tsx` | Retired · 4 active successors | `INV:src/components/WorkspaceContextMenu.tsx/*` (4) |
| `INV:src/components/WorkspaceHome.tsx` | Retired · 4 active successors | `INV:src/components/WorkspaceHome.tsx/*` (4) |
| `INV:src/components/WorkspaceLaunchpadArt.tsx` | Retired · 3 active successors | `S02-hero/create-359`, `S02-hero/import-360`, `R01-O04/art` |
| `INV:src/components/WorkspaceLaunchpadHeader.tsx` | Retired · 6 active successors | `INV:src/components/WorkspaceLaunchpadHeader.tsx/*` (6) |
| `INV:src/components/WorkspaceLibraryTable.tsx` | Retired · 10 active successors | `INV:src/components/WorkspaceLibraryTable.tsx/*` (10) |
| `INV:src/components/WorkspaceLibraryToolbar.tsx` | Retired · 4 active successors | `INV:src/components/WorkspaceLibraryToolbar.tsx/*` (4) |
| `INV:src/components/WorkspaceNewMenu.tsx` | Retired · 4 active successors | `INV:src/components/WorkspaceNewMenu.tsx/*` (4) |
| `INV:src/components/WorkspacePreviewRail.tsx` | Retired · 12 active successors | `INV:src/components/WorkspacePreviewRail.tsx/*` (12) |
| `INV:src/hooks/useCompactViewport.ts` | Retired · 1 active successors | `INV:src/hooks/useCompactViewport.ts/*` (1) |
| `INV:src/hooks/useDocumentAssets.ts` | Retired · 1 active successors | `INV:src/hooks/useDocumentAssets.ts/*` (1) |
| `INV:src/hooks/useWorkspaceMarquee.ts` | Retired · 1 active successors | `INV:src/hooks/useWorkspaceMarquee.ts/*` (1) |
| `INV:src/index.css` | Retired · 211 active successors | `INV:src/index.css/*` (4), 207 linked active cases in `R01-F14`, `R02-T1`, `R02-T3`; verify using the named subject and reciprocal source inventory |
| `INV:src/styles/fonts.css` | Retired · 14 active successors | `INV:src/styles/fonts.css/*` (1), 13 linked active cases in `INV:public`; verify using the named subject and reciprocal source inventory |
| `INV:src/styles/irvantri-tokens.css` | Retired · 3 active successors | `INV:src/styles/irvantri-tokens.css/*` (1), `S08-token`, `R02-T3` |
| `INV:src/types/pageworks.ts` | Retired · 19 active successors | `INV:src/types/pageworks.ts/*` (19) |
| `INV:src/utils/assetView.test.ts` | Retired · 29 active successors | `INV:src/utils/assetView.test.ts/*` (29) |
| `INV:src/utils/assetView.ts` | Retired · 31 active successors | `INV:src/utils/assetView.ts/*` (2), 29 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/coverFields.test.ts` | Retired · 21 active successors | `INV:src/utils/coverFields.test.ts/*` (21) |
| `INV:src/utils/coverFields.ts` | Retired · 23 active successors | `INV:src/utils/coverFields.ts/*` (2), 21 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/crossReferences.test.ts` | Retired · 57 active successors | `INV:src/utils/crossReferences.test.ts/*` (57) |
| `INV:src/utils/crossReferences.ts` | Retired · 59 active successors | `INV:src/utils/crossReferences.ts/*` (2), 57 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/diagramSvg.test.ts` | Retired · 84 active successors | `INV:src/utils/diagramSvg.test.ts/*` (84) |
| `INV:src/utils/diagramSvg.ts` | Retired · 112 active successors | `INV:src/utils/diagramSvg.ts/*` (1), 111 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/documentFrame.test.ts` | Retired · 29 active successors | `INV:src/utils/documentFrame.test.ts/*` (29) |
| `INV:src/utils/documentFrame.ts` | Retired · 31 active successors | `INV:src/utils/documentFrame.ts/*` (5), 26 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/documentSections.test.ts` | Retired · 46 active successors | `INV:src/utils/documentSections.test.ts/*` (46) |
| `INV:src/utils/documentSections.ts` | Retired · 44 active successors | 44 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/exportFiles.test.ts` | Retired · 59 active successors | `INV:src/utils/exportFiles.test.ts/*` (59) |
| `INV:src/utils/exportFiles.ts` | Retired · 40 active successors | `INV:src/utils/exportFiles.ts/*` (3), 37 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/exportScope.test.ts` | Retired · 17 active successors | `INV:src/utils/exportScope.test.ts/*` (17) |
| `INV:src/utils/exportScope.ts` | Retired · 17 active successors | 17 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/figureAssets.test.ts` | Retired · 68 active successors | `INV:src/utils/figureAssets.test.ts/*` (68) |
| `INV:src/utils/figureAssets.ts` | Retired · 70 active successors | `INV:src/utils/figureAssets.ts/*` (2), 68 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/figures.test.ts` | Retired · 76 active successors | `INV:src/utils/figures.test.ts/*` (76) |
| `INV:src/utils/figures.ts` | Retired · 89 active successors | `INV:src/utils/figures.ts/*` (13), 76 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/flowLayout.test.ts` | Retired · 12 active successors | `INV:src/utils/flowLayout.test.ts/*` (12) |
| `INV:src/utils/flowLayout.ts` | Retired · 13 active successors | `INV:src/utils/flowLayout.ts/*` (1), 12 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/launchpadMorph.test.ts` | Retired · 16 active successors | `INV:src/utils/launchpadMorph.test.ts/*` (16) |
| `INV:src/utils/launchpadMorph.ts` | Retired · 16 active successors | 16 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/markdownInline.test.ts` | Retired · 6 active successors | `INV:src/utils/markdownInline.test.ts/*` (6) |
| `INV:src/utils/markdownInline.ts` | Retired · 6 active successors | 6 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/markdownTable.test.ts` | Retired · 41 active successors | `INV:src/utils/markdownTable.test.ts/*` (41) |
| `INV:src/utils/markdownTable.ts` | Retired · 85 active successors | `INV:src/utils/markdownTable.ts/*` (5), 80 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/nomenclature.test.ts` | Retired · 22 active successors | `INV:src/utils/nomenclature.test.ts/*` (22) |
| `INV:src/utils/nomenclature.ts` | Retired · 22 active successors | 22 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/pdfFinish.test.ts` | Retired · 34 active successors | `INV:src/utils/pdfFinish.test.ts/*` (34) |
| `INV:src/utils/pdfFinish.ts` | Retired · 42 active successors | `INV:src/utils/pdfFinish.ts/*` (2), 40 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/popoverPosition.test.ts` | Retired · 20 active successors | `INV:src/utils/popoverPosition.test.ts/*` (20) |
| `INV:src/utils/popoverPosition.ts` | Retired · 20 active successors | 20 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/preflight.test.ts` | Retired · 48 active successors | `INV:src/utils/preflight.test.ts/*` (48) |
| `INV:src/utils/preflight.ts` | Retired · 51 active successors | `INV:src/utils/preflight.ts/*` (3), 48 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/previewZoom.test.ts` | Retired · 43 active successors | `INV:src/utils/previewZoom.test.ts/*` (43) |
| `INV:src/utils/previewZoom.ts` | Retired · 48 active successors | `INV:src/utils/previewZoom.ts/*` (5), 43 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/responsiveControl.test.ts` | Retired · 16 active successors | `INV:src/utils/responsiveControl.test.ts/*` (16) |
| `INV:src/utils/responsiveControl.ts` | Retired · 16 active successors | 16 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/snippets.test.ts` | Retired · 8 active successors | `INV:src/utils/snippets.test.ts/*` (8) |
| `INV:src/utils/snippets.ts` | Retired · 8 active successors | 8 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/statusTones.ts` | Retired · 2 active successors | `INV:src/utils/statusTones.ts/*` (2) |
| `INV:src/utils/storage.test.ts` | Retired · 40 active successors | `INV:src/utils/storage.test.ts/*` (40) |
| `INV:src/utils/storage.ts` | Retired · 156 active successors | `INV:src/utils/storage.ts/*` (17), 139 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/theme.test.ts` | Retired · 31 active successors | `INV:src/utils/theme.test.ts/*` (31) |
| `INV:src/utils/theme.ts` | Retired · 28 active successors | 28 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/urlRoute.test.ts` | Retired · 9 active successors | `INV:src/utils/urlRoute.test.ts/*` (9) |
| `INV:src/utils/urlRoute.ts` | Retired · 9 active successors | 9 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/workbenchRightSidebar.test.ts` | Retired · 18 active successors | `INV:src/utils/workbenchRightSidebar.test.ts/*` (18) |
| `INV:src/utils/workbenchRightSidebar.ts` | Retired · 18 active successors | 18 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/workbenchSidebar.test.ts` | Retired · 27 active successors | `INV:src/utils/workbenchSidebar.test.ts/*` (27) |
| `INV:src/utils/workbenchSidebar.ts` | Retired · 27 active successors | 27 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/workspace.test.ts` | Retired · 48 active successors | `INV:src/utils/workspace.test.ts/*` (48) |
| `INV:src/utils/workspace.ts` | Retired · 20 active successors | 20 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/workspaceAssets.test.ts` | Retired · 37 active successors | `INV:src/utils/workspaceAssets.test.ts/*` (37) |
| `INV:src/utils/workspaceAssets.ts` | Retired · 38 active successors | `INV:src/utils/workspaceAssets.ts/*` (1), 37 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/workspaceDefaults.ts` | Retired · 38 active successors | `INV:src/utils/workspaceDefaults.ts/*` (10), 28 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/workspaceImport.ts` | Retired · 38 active successors | 38 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:src/utils/workspaceSelection.test.ts` | Retired · 28 active successors | `INV:src/utils/workspaceSelection.test.ts/*` (28) |
| `INV:src/utils/workspaceSelection.ts` | Retired · 36 active successors | 36 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `INV:tests/fixtures/sample-diagram.svg` | Retired · 1 active successors | `INV:tests/fixtures/sample-diagram.svg/*` (1) |
| `INV:tests/fixtures/sample-formal-doc.md` | Retired · 1 active successors | `INV:tests/fixtures/sample-formal-doc.md/*` (1) |
| `INV:tests/fixtures/sample-workspace.pageworks.json` | Retired · 1 active successors | `INV:tests/fixtures/sample-workspace.pageworks.json/*` (1) |
| `S01-route` | Retired · 6 active successors | `S01-route/*` (6) |
| `S02-hero` | Retired · 10 active successors | `S02-hero/*` (10) |
| `S02-sticky` | Retired · 10 active successors | `S02-sticky/*` (10) |
| `S02-tab` | Retired · 2 active successors | `S02-tab/*` (2) |
| `S02-motion` | Retired · 2 active successors | `S02-motion/*` (2) |
| `S02-new` | Retired · 9 active successors | `S02-new/*` (9) |
| `S03-selection` | Retired · 1 active successors | `S03-selection/*` (1) |
| `S03-selection-target` | Retired · 7 active successors | `S03-selection-target/*` (7) |
| `S03-row-actions` | Retired · 3 active successors | `S03-row-actions/*` (3) |
| `S03-filter-empty` | Retired · 4 active successors | `S03-filter-empty/*` (4) |
| `S03-select-state` | Retired · 6 active successors | `S03-select-state/*` (6) |
| `S04-actions` | Retired · 10 active successors | `S04-actions/*` (10) |
| `S05-figure` | Retired · 22 active successors | `S05-figure/*` (22) |
| `S06-chrome` | Retired · 30 active successors | `S06-chrome/*` (30) |
| `S07-primitives` | Retired · 36 active successors | `S07-primitives/*` (36) |
| `S07-focus` | Retired · 9 active successors | `S07-focus/*` (7), `R01-F10/rename-workspace`, `R01-F10/rename-document` |
| `S07-labels` | Retired · 37 active successors | `S07-labels/*` (29), 8 linked active cases in `R01-F10`; verify using the named subject and reciprocal source inventory |
| `S08-font` | Retired · 4 active successors | `S08-font/*` (4) |
| `S08-contrast` | Retired · 8 active successors | `S08-contrast/*` (5), `R02-T3`, `R01-F09/dark-border`, `R01-O12/irvantri` |
| `D01-sections` | Retired · 10 active successors | `D01-sections/*` (10) |
| `D02-cover` | Retired · 7 active successors | `D02-cover/*` (7) |
| `D03-insert` | Retired · 5 active successors | `D03-insert/*` (5) |
| `P01-slide-order` | Retired · 6 active successors | `P01-slide-order/*` (6) |
| `P02-overflow` | Retired · 9 active successors | `P02-overflow/*` (2), 7 linked active cases in `P02-layout-1`, `P02-layout-2`, `P02-layout-3`, `P02-layout-4`, `P02-layout-5`, `P02-layout-6`, `P02-layout-7`; verify using the named subject and reciprocal source inventory |
| `C01-storage` | Retired · 9 active successors | `C01-storage/*` (3), 6 linked active cases in `INV:src`; verify using the named subject and reciprocal source inventory |
| `C02-import` | Retired · 9 active successors | `C02-import/*` (4), `INV:src/utils/workspaceImport.ts/wrapped`, `INV:src/utils/workspaceImport.ts/raw-doc`, `INV:src/utils/workspaceImport.ts/raw-deck`, `INV:src/utils/workspaceImport.ts/wrapped-item`, `INV:src/utils/workspaceImport.ts/mixed` |
| `C03-body` | Retired · 9 active successors | `C03-body/*` (5), `X01-rule/summary-position-panel`, `X01-rule/figure-alt-panel`, `X01-rule/footnote-panel`, `X01-rule/xref-missing-panel` |
| `C04-offline` | Retired · 5 active successors | `C04-offline/*` (5) |
| `C05-ci` | Retired · 7 active successors | 7 linked active cases in `INV:.github`, `INV:bun.lock`, `R02-T4`, `R02-T5`; verify using the named subject and reciprocal source inventory |
| `C05-security` | Retired · 4 active successors | `C05-security/*` (1), `INV:metadata.json/permissions`, `INV:public/_headers/nosniff`, `INV:public/_headers/csp` |
| `R01-F12` | Retired · 352 active successors | `R01-F12/*` (352) |
| `R01-F13` | Retired · 152 active successors | `R01-F13/*` (152) |
| `R01-F14` | Retired · 209 active successors | `R01-F14/*` (209) |
| `R01-F13/EditorSidebarChrome` | Retired · 10 active successors | `R01-F13/EditorSidebarChrome/*` (10) |
| `R01-F13/WorkspaceLaunchpadHeader` | Retired · 9 active successors | `R01-F13/WorkspaceLaunchpadHeader/*` (9) |
| `R01-F13/WorkspaceHome` | Retired · 2 active successors | `R01-F13/WorkspaceHome/*` (2) |
| `R01-F13/WorkspaceLibraryToolbar` | Retired · 4 active successors | `R01-F13/WorkspaceLibraryToolbar/*` (4) |
| `R01-F13/WorkspaceLibraryTable` | Retired · 6 active successors | `R01-F13/WorkspaceLibraryTable/*` (6) |
| `R01-F13/WorkspaceAssetsView` | Retired · 20 active successors | `R01-F13/WorkspaceAssetsView/*` (20) |
| `R01-F13/DocumentAssetsPanel` | Retired · 10 active successors | `R01-F13/DocumentAssetsPanel/*` (10) |
| `R01-F13/WorkbenchSidebar` | Retired · 24 active successors | `R01-F13/WorkbenchSidebar/*` (24) |
| `R01-F13/WorkbenchRightSidebar` | Retired · 6 active successors | `R01-F13/WorkbenchRightSidebar/*` (6) |
| `R01-F13/DocumentOutlineRail` | Retired · 4 active successors | `R01-F13/DocumentOutlineRail/*` (4) |
| `R01-F13/PresentationOutlineRail` | Retired · 5 active successors | `R01-F13/PresentationOutlineRail/*` (5) |
| `R01-F13/DocumentSectionPanels` | Retired · 9 active successors | `R01-F13/DocumentSectionPanels/*` (9) |
| `R01-F13/DocumentExportPanel` | Retired · 6 active successors | `R01-F13/DocumentExportPanel/*` (6) |
| `R01-F13/AssetInspectDialog` | Retired · 12 active successors | `R01-F13/AssetInspectDialog/*` (12) |
| `R01-F13/AssetPickerPopover` | Retired · 6 active successors | `R01-F13/AssetPickerPopover/*` (6) |
| `R01-F13/PreviewZoomBar` | Retired · 14 active successors | `R01-F13/PreviewZoomBar/*` (14) |

### Baseline F12–F14 bindings

F12 successors retain the original family plus the exact TSX location, current source/accessible locator, fixture, host and independently judged Compact, Desktop Density or WCAG criterion. The default desktop tier is a role-based planning choice. Adopt only the tier applicable to the role after review. A compact-only control has a source applicability case when the corresponding desktop host is absent. Both recorded prose dismissal branches and host-specific storage notices have their own source-bound cases.

F13 maps each historical affected line to the current declaration and adjacent pair cases. Geometry comparisons require both named targets to be enabled and rendered in the same host/state. Invisible Launchpad FLIP mirrors map to their visible counterparts. The right-side Close/Pin branch is a source applicability case because compact Close and desktop Pin cannot render together.

| Original cited path and line | Current source anchor | Adjacent pair cases |
| --- | --- | --- |
| `EditorSidebarChrome.tsx:42` | [42](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/EditorSidebarChrome.tsx#L42) | `R01-F13/EditorSidebarChrome/baseline-42-document-1`, `R01-F13/EditorSidebarChrome/baseline-42-deck-1` |
| `EditorSidebarChrome.tsx:83` | [83](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/EditorSidebarChrome.tsx#L83) | `R01-F13/EditorSidebarChrome/baseline-83-document-1`, `R01-F13/EditorSidebarChrome/baseline-83-deck-1` |
| `WorkspaceLaunchpadHeader.tsx:313` | [313](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspaceLaunchpadHeader.tsx#L313) | `R01-F13/WorkspaceLaunchpadHeader/baseline-313-workspace-1` |
| `WorkspaceLaunchpadHeader.tsx:355` | [355](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspaceLaunchpadHeader.tsx#L355) | `R01-F13/WorkspaceLaunchpadHeader/baseline-355-workspace-1` |
| `WorkspaceLaunchpadHeader.tsx:428` | [428](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspaceLaunchpadHeader.tsx#L428) | `R01-F13/WorkspaceLaunchpadHeader/baseline-428-workspace-1`, `R01-F13/WorkspaceLaunchpadHeader/baseline-428-workspace-2` |
| `WorkspaceHome.tsx:732` | [732](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspaceHome.tsx#L732) | `R01-F13/WorkspaceHome/baseline-732-workspace-1` |
| `WorkspaceLibraryToolbar.tsx:85` | [85](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspaceLibraryToolbar.tsx#L85) | `R01-F13/WorkspaceLibraryToolbar/baseline-85-workspace-1`, `R01-F13/WorkspaceLibraryToolbar/baseline-85-workspace-2` |
| `WorkspaceLibraryTable.tsx:96` | [96](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspaceLibraryTable.tsx#L96) | `R01-F13/WorkspaceLibraryTable/baseline-96-workspace-1`, `R01-F13/WorkspaceLibraryTable/baseline-96-workspace-2`, `R01-F13/WorkspaceLibraryTable/baseline-96-workspace-3` |
| `WorkspaceAssetsView.tsx:549` | [549](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspaceAssetsView.tsx#L549) | `R01-F13/WorkspaceAssetsView/baseline-549-workspace-1` |
| `WorkspaceAssetsView.tsx:624` | [624](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspaceAssetsView.tsx#L624) | `R01-F13/WorkspaceAssetsView/baseline-624-workspace-1` |
| `WorkspaceAssetsView.tsx:629` | [629](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspaceAssetsView.tsx#L629) | `R01-F13/WorkspaceAssetsView/baseline-629-workspace-1` |
| `WorkspaceAssetsView.tsx:667` | [667](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspaceAssetsView.tsx#L667) | `R01-F13/WorkspaceAssetsView/baseline-667-workspace-1` |
| `WorkspaceAssetsView.tsx:732` | [732](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspaceAssetsView.tsx#L732) | `R01-F13/WorkspaceAssetsView/baseline-732-workspace-1` |
| `WorkspaceAssetsView.tsx:912` | [912](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspaceAssetsView.tsx#L912) | `R01-F13/WorkspaceAssetsView/baseline-912-workspace-1` |
| `WorkspaceAssetsView.tsx:1110` | [1110](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspaceAssetsView.tsx#L1110) | `R01-F13/WorkspaceAssetsView/baseline-1110-workspace-1` |
| `DocumentAssetsPanel.tsx:677` | [677](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentAssetsPanel.tsx#L677) | `R01-F13/DocumentAssetsPanel/baseline-677-document-1` |
| `DocumentAssetsPanel.tsx:756` | [756](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentAssetsPanel.tsx#L756) | `R01-F13/DocumentAssetsPanel/baseline-756-document-1` |
| `DocumentAssetsPanel.tsx:938` | [938](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentAssetsPanel.tsx#L938) | `R01-F13/DocumentAssetsPanel/baseline-938-document-1` |
| `DocumentAssetsPanel.tsx:1056` | [1056](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentAssetsPanel.tsx#L1056) | `R01-F13/DocumentAssetsPanel/baseline-1056-document-1` |
| `DocumentAssetsPanel.tsx:1224` | [1224](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentAssetsPanel.tsx#L1224) | `R01-F13/DocumentAssetsPanel/baseline-1224-document-1` |
| `DocumentAssetsPanel.tsx:1407` | [1407](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentAssetsPanel.tsx#L1407) | `R01-F13/DocumentAssetsPanel/baseline-1407-document-1` |
| `WorkbenchSidebar.tsx:434` | [452](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchSidebar.tsx#L452) | `R01-F13/WorkbenchSidebar/baseline-434-document-1`, `R01-F13/WorkbenchSidebar/baseline-434-deck-1` |
| `WorkbenchSidebar.tsx:649` | [667](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchSidebar.tsx#L667) | `R01-F13/WorkbenchSidebar/baseline-649-document-1`, `R01-F13/WorkbenchSidebar/baseline-649-deck-1` |
| `WorkbenchSidebar.tsx:994` | [1013](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchSidebar.tsx#L1013) | `R01-F13/WorkbenchSidebar/baseline-994-document-1`, `R01-F13/WorkbenchSidebar/baseline-994-deck-1` |
| `WorkbenchRightSidebar.tsx:219` | [219](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchRightSidebar.tsx#L219) | `R01-F13/WorkbenchRightSidebar/baseline-219-document-1`, `R01-F13/WorkbenchRightSidebar/baseline-219-deck-2` |
| `WorkbenchRightSidebar.tsx:353` | [353](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchRightSidebar.tsx#L353) | `R01-F13/WorkbenchRightSidebar/baseline-353-document-1`, `R01-F13/WorkbenchRightSidebar/baseline-353-deck-1` |
| `DocumentOutlineRail.tsx:120` | [120](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentOutlineRail.tsx#L120) | `R01-F13/DocumentOutlineRail/baseline-120-document-1` |
| `DocumentOutlineRail.tsx:145` | [145](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentOutlineRail.tsx#L145) | `R01-F13/DocumentOutlineRail/baseline-145-document-1` |
| `DocumentOutlineRail.tsx:253` | [253](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentOutlineRail.tsx#L253) | `R01-F13/DocumentOutlineRail/baseline-253-document-1` |
| `PresentationOutlineRail.tsx:125` | [125](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/PresentationOutlineRail.tsx#L125) | `R01-F13/PresentationOutlineRail/baseline-125-deck-1` |
| `DocumentSectionPanels.tsx:919` | [919](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentSectionPanels.tsx#L919) | `R01-F13/DocumentSectionPanels/baseline-919-document-1`, `R01-F13/DocumentSectionPanels/baseline-919-document-2`, `R01-F13/DocumentSectionPanels/baseline-919-document-3`, `R01-F13/DocumentSectionPanels/baseline-919-document-4` |
| `DocumentExportPanel.tsx:458` | [458](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentExportPanel.tsx#L458) | `R01-F13/DocumentExportPanel/baseline-458-document-1` |
| `DocumentExportPanel.tsx:635` | [635](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentExportPanel.tsx#L635) | `R01-F13/DocumentExportPanel/baseline-635-document-1` |
| `DocumentExportPanel.tsx:679` | [679](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentExportPanel.tsx#L679) | `R01-F13/DocumentExportPanel/baseline-679-document-1` |
| `DocumentExportPanel.tsx:751` | [751](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentExportPanel.tsx#L751) | `R01-F13/DocumentExportPanel/baseline-751-document-1` |
| `AssetInspectDialog.tsx:217` | [254](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/AssetInspectDialog.tsx#L254) | `R01-F13/AssetInspectDialog/baseline-217-document-1` |
| `AssetInspectDialog.tsx:320` | [357](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/AssetInspectDialog.tsx#L357) | `R01-F13/AssetInspectDialog/baseline-320-workspace-1`, `R01-F13/AssetInspectDialog/baseline-320-document-1`, `R01-F13/AssetInspectDialog/baseline-320-workspace-2`, `R01-F13/AssetInspectDialog/baseline-320-document-2`, `R01-F13/AssetInspectDialog/baseline-320-workspace-3`, `R01-F13/AssetInspectDialog/baseline-320-document-3` |
| `AssetPickerPopover.tsx:177` | [177](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/AssetPickerPopover.tsx#L177) | `R01-F13/AssetPickerPopover/baseline-177-document-1` |
| `AssetPickerPopover.tsx:248` | [248](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/AssetPickerPopover.tsx#L248) | `R01-F13/AssetPickerPopover/baseline-248-document-1` |
| `AssetPickerPopover.tsx:305` | [305](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/AssetPickerPopover.tsx#L305) | `R01-F13/AssetPickerPopover/baseline-305-document-1` |
| `PreviewZoomBar.tsx:36` | [36](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/PreviewZoomBar.tsx#L36) | `R01-F13/PreviewZoomBar/baseline-36-document-1`, `R01-F13/PreviewZoomBar/baseline-36-deck-1`, `R01-F13/PreviewZoomBar/baseline-36-document-2`, `R01-F13/PreviewZoomBar/baseline-36-deck-2`, `R01-F13/PreviewZoomBar/baseline-36-document-3`, `R01-F13/PreviewZoomBar/baseline-36-deck-3` |

F14 uses the current TSX class declaration and computing host for each distinct spacing, popover, corner-radius or elevation outcome. Nearby declarations are retained where the baseline cited a multi-line JSX expression. The CSS bindings for `.pw-lp-new`, `.pw-lp-outline`, `.pw-lp-quiet-btn` and the source `BAR_EDGE_GAP` are explicit. An inset boundary effect is judged by its boundary/contrast case.

| Original F14 citation | Current source anchor |
| --- | --- |
| `DocumentOutlineRail.tsx:86` | [86](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentOutlineRail.tsx#L86) |
| `DocumentOutlineRail.tsx:107` | [107](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentOutlineRail.tsx#L107) |
| `DocumentOutlineRail.tsx:202` | [202](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentOutlineRail.tsx#L202) |
| `PresentationOutlineRail.tsx:96` | [96](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/PresentationOutlineRail.tsx#L96) |
| `PresentationOutlineRail.tsx:183` | [183](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/PresentationOutlineRail.tsx#L183) |
| `WorkbenchSidebar.tsx:528` | [546](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchSidebar.tsx#L546) |
| `WorkbenchSidebar.tsx:621` | [639](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchSidebar.tsx#L639) |
| `WorkbenchSidebar.tsx:758` | [777](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchSidebar.tsx#L777) |
| `WorkbenchSidebar.tsx:1075` | [1094](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchSidebar.tsx#L1094) |
| `WorkbenchSidebar.tsx:1140` | [1159](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchSidebar.tsx#L1159) |
| `WorkbenchSidebar.tsx:1223` | [1242](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchSidebar.tsx#L1242) |
| `A4PreviewPane.tsx:235` | [235](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/A4PreviewPane.tsx#L235) |
| `A4PreviewPane.tsx:331` | [331](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/A4PreviewPane.tsx#L331) |
| `A4PreviewPane.tsx:342` | [342](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/A4PreviewPane.tsx#L342) |
| `PresentationEditor.tsx:908` | [916](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/PresentationEditor.tsx#L916) |
| `PresentationEditor.tsx:921` | [929](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/PresentationEditor.tsx#L929) |
| `PresentationEditor.tsx:999` | [1007](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/PresentationEditor.tsx#L1007) |
| `WorkspaceLaunchpadHeader.tsx:33` | [33](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspaceLaunchpadHeader.tsx#L33) |
| `CompactSelectMenu.tsx:202` | [202](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/CompactSelectMenu.tsx#L202) |
| `CompactSelectMenu.tsx:220` | [220](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/CompactSelectMenu.tsx#L220) |
| `DocumentSectionPanels.tsx:1257` | [1257](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentSectionPanels.tsx#L1257) |
| `WorkbenchRightSidebar.tsx:233` | [233](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchRightSidebar.tsx#L233) |
| `WorkbenchRightSidebar.tsx:255` | [255](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchRightSidebar.tsx#L255) |
| `WorkbenchRightSidebar.tsx:292` | [292](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchRightSidebar.tsx#L292) |
| `WorkbenchRightSidebar.tsx:340` | [340](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchRightSidebar.tsx#L340) |
| `WorkbenchRightSidebar.tsx:387-391` | [387](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkbenchRightSidebar.tsx#L387) |
| `DocumentAssetsPanel.tsx:1508-1510` | [1508](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentAssetsPanel.tsx#L1508) |
| `DocumentEditorOptions.tsx:92-141` | [92](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentEditorOptions.tsx#L92) |
| `PreviewZoomBar.tsx:60` | [60](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/PreviewZoomBar.tsx#L60) |
| `WorkspacePreviewRail.tsx:328` | [328](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspacePreviewRail.tsx#L328) |
| `WorkspacePreviewRail.tsx:370` | [370](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/WorkspacePreviewRail.tsx#L370) |
| `DocumentExportPanel.tsx:711` | [711](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/components/DocumentExportPanel.tsx#L711) |
| `index.css:921` | [922](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/index.css#L922) |
| `index.css:934` | [935](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/index.css#L935) |
| `index.css:947` | [948](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/index.css#L948) |

### Actual preflight emitter identity

The product `PreflightIssue` carries message, source-standard tag and optional field, line and fix metadata. The engine has no independent persistent rule-ID field. Each `X01-rule/<case>-engine` planning ID binds to the immutable source emitter, tag and fixture target below. Distinguish separate branches sharing a tag, and distinguish the actual emitted tag from the governing clause. Cover length uses a single emitter with 12 independently defined field limits. The Document and Deck export gates and Press raster restriction remain separate cases.

| X01 engine case suffix | Source emitter | Emitted standard | Target or fix branch |
| --- | --- | --- | --- |
| `cover-fit-title-engine` | [addCoverOverflowIssues L93](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L93) | E01 §5.5.5 | cov-title |
| `cover-fit-panel-engine` | [addCoverOverflowIssues L100](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L100) | E01 §5.5.5 | cov-owner |
| `page-overflow-engine` | [addPageOverflowIssues L122](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L122) | E01 §5.2 | body overflow page |
| `title-engine` | [runDocumentPreflight L184](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L184) | E01 §5.1.3 | cov-title |
| `identifier-engine` | [runDocumentPreflight L190](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L190) | E01 §5.1.3 | cov-id |
| `version-engine` | [runDocumentPreflight L196](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L196) | E02 §5.1 | cov-version |
| `status-engine` | [runDocumentPreflight L203](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L203) | C02 §5.4.1 | cov-status-trigger |
| `approved-version-engine` | [runDocumentPreflight L213](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L213) | C02 §5.4.1 | cov-version |
| `category-engine` | [runDocumentPreflight L220](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L220) | E01 §5.1.3 | cov-category |
| `issue-date-engine` | [runDocumentPreflight L226](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L226) | C04 §5.2 | cov-date |
| `review-date-engine` | [runDocumentPreflight L234](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L234) | C04 §5.2 | cov-next-review |
| `review-order-engine` | [runDocumentPreflight L240](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L240) | C04 §5.2 | cov-next-review |
| `classification-engine` | [runDocumentPreflight L248](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L248) | E01 §5.1.3 | cov-classification |
| `owner-engine` | [runDocumentPreflight L254](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L254) | E01 §5.1.3 | cov-owner |
| `approver-engine` | [runDocumentPreflight L260](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L260) | E01 §5.1.3 | cov-approver |
| `empty-chapter-engine` | [runDocumentPreflight L267](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L267) | E01 §5.1.3 | Cover check |
| `recipient-field-engine` | [runDocumentPreflight L276](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L276) | E01 §5.1.4 | Distribution List check |
| `missing-revision-engine` | [runDocumentPreflight L286](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L286) | E01 §5.1.4 / E05 §5.8 | Revision History check |
| `revision-field-engine` | [runDocumentPreflight L300](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L300) | E01 §5.1.4 | Revision History check |
| `revision-version-engine` | [runDocumentPreflight L306](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L306) | E01 §5.1.4 | Revision History check |
| `revision-top-version-engine` | [runDocumentPreflight L312](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L312) | E01 §5.1.4 | Revision History check |
| `revision-date-engine` | [runDocumentPreflight L318](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L318) | C04 §5.2 | Revision History check |
| `revision-type-engine` | [runDocumentPreflight L324](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L324) | E01 §5.1.4 | Revision History check |
| `table-source-engine` | [runDocumentPreflight / finalizeTableCheck L356](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L356) | E05 §5.5 | Fix · insert-table-source · insert-table-source |
| `table-portrait-engine` | [runDocumentPreflight / finalizeTableCheck L373](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L373) | E05 §5.4.8 | table line |
| `table-landscape-engine` | [runDocumentPreflight / finalizeTableCheck L381](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L381) | E05 §5.4.8 | table line |
| `chapter-h1-engine` | [runDocumentPreflight L407](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L407) | E05 §5.2.2 | Fix · demote-h1 · demote-h1 |
| `summary-position-engine` | [runDocumentPreflight L416](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L416) | E05 §5.8 | prose line |
| `table-empty-header-engine` | [runDocumentPreflight L449](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L449) | E05 §5.5 | header line/column |
| `table-empty-cell-engine` | [runDocumentPreflight L458](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L458) | E05 §5.5 | data line/row/column |
| `figure-count-engine` | [runDocumentPreflight L471](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L471) | E05 §5.6.3 | figure line |
| `figure-alt-engine` | [runDocumentPreflight L482](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L482) | E05 §5.6.1 | figure line |
| `figure-missing-engine` | [runDocumentPreflight L489](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L489) | E05 §5.6.2 | figure line |
| `figure-remote-engine` | [runDocumentPreflight L495](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L495) | E05 §5.6.2 | figure line |
| `figure-format-engine` | [runDocumentPreflight L501](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L501) | E05 §5.6.2 | figure line |
| `figure-uri-engine` | [runDocumentPreflight L507](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L507) | E05 §5.6.2 | figure line |
| `figure-svg-engine` | [runDocumentPreflight L519](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L519) | E05 §5.6.4 | Fix · sanitize-svg when repairable · sanitize-svg (repairable branch) |
| `footnote-engine` | [runDocumentPreflight L532](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L532) | E05 §5.7.1 | footnote line |
| `xref-missing-engine` | [runDocumentPreflight L546](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L546) | E05 §5.7.2 | reference line |
| `xref-duplicate-engine` | [runDocumentPreflight L556](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L556) | E05 §5.7.2 | duplicate line |
| `xref-reserved-engine` | [runDocumentPreflight L566](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L566) | E05 §5.7.2 | reserved line |
| `signoff-engine` | [runDocumentPreflight L579](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L579) | E05 §5.8 | sign-off line |
| `deck-headline-engine` | [runPresentationPreflight L610](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L610) | E04 §5.2.1 | Headline |
| `deck-lines-engine` | [runPresentationPreflight L617](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L617) | E04 §5.2.3 | Body |
| `deck-attribution-engine` | [runPresentationPreflight L623](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L623) | E04 §5.2.4 | Footer attribution |
| `deck-fit-engine` | [addSlideOverflowIssues L655](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/preflight.ts#L655) | E04 §5.2.3 | overflow slide |
| `waiver-id-engine` | [getWaiverIssues L131](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/coverFields.ts#L131) | E02 §5.3.5 | cov-waiver-id |
| `waiver-date-engine` | [getWaiverIssues L138](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/coverFields.ts#L138) | E02 §5.3.5 | cov-waiver-expiry |
| `waiver-expired-engine` | [getWaiverIssues L144](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/coverFields.ts#L144) | E02 §5.3.5 | cov-waiver-expiry |
| `length-title-engine` | [getCoverLengthIssues L108](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/coverFields.ts#L108) | E01 §5.5.4 | cov-title |
| `length-subtitle-engine` | [getCoverLengthIssues L108](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/coverFields.ts#L108) | E01 §5.5.4 | cov-subtitle |
| `length-id-engine` | [getCoverLengthIssues L108](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/coverFields.ts#L108) | E01 §5.5.4 | cov-id |
| `length-version-engine` | [getCoverLengthIssues L108](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/coverFields.ts#L108) | E01 §5.5.4 | cov-version |
| `length-category-engine` | [getCoverLengthIssues L108](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/coverFields.ts#L108) | E01 §5.5.4 | cov-category |
| `length-date-engine` | [getCoverLengthIssues L108](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/coverFields.ts#L108) | E01 §5.5.4 | cov-date |
| `length-next-review-engine` | [getCoverLengthIssues L108](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/coverFields.ts#L108) | E01 §5.5.4 | cov-next-review |
| `length-owner-engine` | [getCoverLengthIssues L108](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/coverFields.ts#L108) | E01 §5.5.4 | cov-owner |
| `length-approver-engine` | [getCoverLengthIssues L108](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/coverFields.ts#L108) | E01 §5.5.4 | cov-approver |
| `length-classification-engine` | [getCoverLengthIssues L108](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/coverFields.ts#L108) | E01 §5.5.4 | cov-classification |
| `length-waiver-id-engine` | [getCoverLengthIssues L108](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/coverFields.ts#L108) | E01 §5.5.4 | cov-waiver-id |
| `length-waiver-expiry-engine` | [getCoverLengthIssues L108](https://github.com/Irvantri-Standards/standards-pageworks/blob/4551085e5c94ce68482ff4dab4ab11a4b2d6e97d/src/utils/coverFields.ts#L108) | E01 §5.5.4 | cov-waiver-expiry |

### Proposed scope decisions for Owner review

At reconciled review head `c9bcdd5203efc601bb473b0cc5a840a5cc13053a`, all 58 candidate path omissions (40 R2, nine R1, nine R0) remain proposals. The following is the individual reference-only schedule for Owner review; every retained alternative is a proposed check or review binding, not evidence of execution. Review any applicable criterion not covered by the alternative and reinclude the path or case. The catalog reproduces this schedule exactly. Read-only alternatives must cover the omitted file's applicable criteria directly where product checks cannot establish them. Keep each path reference-only as a planning proposal pending actual coverage review and individual Owner disposition before freeze.

| Path | Change risk | Proposed reason and retained alternative check |
| --- | --- | --- |
| `.agents/skills/add-normative-rule/SKILL.md` | R2 | Reference-only proposed product-execution omission; Canonical add-normative-rule; Rule-authoring procedure, not runtime code; retain X01 preflight rule/emitter coverage and the skill mirror check. Individual Owner approval or reinclusion required. |
| `.agents/skills/ai-studio-pr-handoff/SKILL.md` | R2 | Reference-only proposed product-execution omission; Canonical ai-studio-pr-handoff; AI Studio handoff procedure, not product behavior; retain AGENTS constraints and CI verification checks plus mirror check. Individual Owner approval or reinclusion required. |
| `.agents/skills/inspection-report/SKILL.md` | R2 | Reference-only proposed product-execution omission; Canonical inspection-report; Inspection-report authoring procedure; retain G03 report/independent-review checks under #158 and mirror check. Individual Owner approval or reinclusion required. |
| `.agents/skills/sync-standards-tokens/SKILL.md` | R2 | Reference-only proposed product-execution omission; Canonical sync-standards-tokens; Token synchronization procedure; retain S08 token, sync-tokens drift, token-drift workflow and mirror checks. Individual Owner approval or reinclusion required. |
| `.agents/skills/verify-print-and-deploy/SKILL.md` | R2 | Reference-only proposed product-execution omission; Canonical verify-print-and-deploy; Print/deploy verification procedure; retain X02–X04 export, C04 manifest/live-smoke and mirror checks. Individual Owner approval or reinclusion required. |
| `.claude/skills/add-normative-rule/SKILL.md` | R2 | Reference-only proposed product-execution omission; Mirror of add-normative-rule; retain INV:scripts/sync-skills.mjs/mirror and corresponding source-skill review. Rule-authoring procedure, not runtime code; retain X01 preflight rule/emitter coverage and the skill mirror check. Individual Owner approval or reinclusion required. |
| `.claude/skills/ai-studio-pr-handoff/SKILL.md` | R2 | Reference-only proposed product-execution omission; Mirror of ai-studio-pr-handoff; retain INV:scripts/sync-skills.mjs/mirror and corresponding source-skill review. AI Studio handoff procedure, not product behavior; retain AGENTS constraints and CI verification checks plus mirror check. Individual Owner approval or reinclusion required. |
| `.claude/skills/inspection-report/SKILL.md` | R2 | Reference-only proposed product-execution omission; Mirror of inspection-report; retain INV:scripts/sync-skills.mjs/mirror and corresponding source-skill review. Inspection-report authoring procedure; retain G03 report/independent-review checks under #158 and mirror check. Individual Owner approval or reinclusion required. |
| `.claude/skills/sync-standards-tokens/SKILL.md` | R2 | Reference-only proposed product-execution omission; Mirror of sync-standards-tokens; retain INV:scripts/sync-skills.mjs/mirror and corresponding source-skill review. Token synchronization procedure; retain S08 token, sync-tokens drift, token-drift workflow and mirror checks. Individual Owner approval or reinclusion required. |
| `.claude/skills/verify-print-and-deploy/SKILL.md` | R2 | Reference-only proposed product-execution omission; Mirror of verify-print-and-deploy; retain INV:scripts/sync-skills.mjs/mirror and corresponding source-skill review. Print/deploy verification procedure; retain X02–X04 export, C04 manifest/live-smoke and mirror checks. Individual Owner approval or reinclusion required. |
| `.editorconfig` | R1 | Reference-only proposed product-execution omission; Source formatting configuration, not product-runtime behavior; retain C05 static/build checks and read-only formatting review if a relevant criterion applies. At planning review, compare the actual glob-specific indentation, charset and line-ending rules with representative tracked files; C05 alone does not evaluate EditorConfig. Individual Owner approval or reinclusion required. |
| `.github/ISSUE_TEMPLATE/config.yml` | R2 | Reference-only proposed product-execution omission; Issue intake routing; retain read-only governance review of actual issue channels and G01 compliance. Read the pinned config directly and verify its contact links and blank-issue setting against current intake policy; reviewing a resulting issue alone misses these settings. Individual Owner approval or reinclusion required. |
| `.github/ISSUE_TEMPLATE/task.md` | R2 | Reference-only proposed product-execution omission; Task intake structure; retain actual #158 issue scope/risk/capability review against G01. Read the pinned template directly for required prompts and defaults, including risk, capability and verification, as well as reviewing the actual issue. Individual Owner approval or reinclusion required. |
| `.github/pull_request_template.md` | R2 | Reference-only proposed product-execution omission; PR intake structure; retain actual PR Platform/risk/verification/authorization review against G01/H02. Read the pinned template directly for required Platform, risk, verification and authorization prompts as well as reviewing the actual PR. Individual Owner approval or reinclusion required. |
| `PRD.md` | R1 | Reference-only proposed product-execution omission; Product requirements reference; retain read-only truthfulness comparison of applicable claims with S/D/P/X/C groups, reinclude unsupported claim checks. Individual Owner approval or reinclusion required. |
| `README.md` | R1 | Reference-only proposed product-execution omission; Public project description; retain read-only truthfulness comparison of documented capabilities, commands and deployment with AGENTS and S01/C04/C05; reinclude unverified applicable claims. Resolve the actual README image reference and review the documentation lockup under B01 alongside the documented feature and command claims. Individual Owner approval or reinclusion required. |
| `ROADMAP.md` | R1 | Reference-only proposed product-execution omission; Planned feature reference, not evidence of implemented behavior; distinguish planned from shipped against actual inventory and PRD; retain applicable truthfulness checks. Individual Owner approval or reinclusion required. |
| `docs/adr/0001-upstream-first-token-vendoring.md` | R2 | Reference-only proposed product-execution omission; Token-vendoring decision; retain S08 and INV:scripts/sync-tokens.mjs/drift. Individual Owner approval or reinclusion required. |
| `docs/adr/0002-build-info-deploy-gate.md` | R2 | Reference-only proposed product-execution omission; Build manifest and deploy gate decision; retain C04 and INV:scripts/write-build-info.mjs/sha plus live-smoke manifest. Individual Owner approval or reinclusion required. |
| `docs/adr/0003-single-playbook-shims-symlinked-skills.md` | R2 | Reference-only proposed product-execution omission; Canonical rules and historical shim design; retain AGENTS constraints, CLAUDE/GEMINI shims and skill mirror check; account for superseding ADR 0013. Individual Owner approval or reinclusion required. |
| `docs/adr/0004-strict-ts-static-gate-pure-utils.md` | R2 | Reference-only proposed product-execution omission; Strict typing, static gate and utility separation decision; retain C05 package/tsconfig/CI checks and C03 utility tests. Individual Owner approval or reinclusion required. |
| `docs/adr/0005-print-dom-invariant-lazy-modules.md` | R2 | Reference-only proposed product-execution omission; Print DOM isolation and lazy-loading decision; retain X02–X03 print isolation and S01 lazy-load/C05 static checks. Individual Owner approval or reinclusion required. |
| `docs/adr/0006-diagram-svg-reserialization.md` | R2 | Reference-only proposed product-execution omission; SVG safety decision; retain C02 import sanitization and C03 diagramSvg checks. Individual Owner approval or reinclusion required. |
| `docs/adr/0007-tpl-e01-06-master-in-house-pagination.md` | R2 | Reference-only proposed product-execution omission; Formal-document master and pagination decision; retain D04 and X02 output geometry/flow criteria. Individual Owner approval or reinclusion required. |
| `docs/adr/0008-measured-flowing-pagination.md` | R2 | Reference-only proposed product-execution omission; Measured flowing pagination decision; retain D04 flow layout and X02 PDF checks. Individual Owner approval or reinclusion required. |
| `docs/adr/0009-offline-pwa-fonts-tokens-press-geometry.md` | R2 | Reference-only proposed product-execution omission; Offline, fonts, tokens and press geometry decision; retain C04, S08, X02 and X04. Individual Owner approval or reinclusion required. |
| `docs/adr/0010-asset-id-figure-references.md` | R2 | Reference-only proposed product-execution omission; Asset-reference architecture decision; retain D03, S05, C01 and C03 figure/asset checks. Individual Owner approval or reinclusion required. |
| `docs/adr/0011-adopt-development-standard-v2.md` | R2 | Reference-only proposed product-execution omission; Historical v2 development governance decision; retain current AGENTS constraints and C05 CI checks, applying superseding standards. Individual Owner approval or reinclusion required. |
| `docs/adr/0012-allow-window-open.md` | R2 | Reference-only proposed product-execution omission; Window-open exception decision; retain C05 permission/security and applicable X02/X03 export interactions. Read the currently reachable window.open call sites directly for the allowed targets and opener safeguards; a general C05 pass alone does not exercise this exception. Individual Owner approval or reinclusion required. |
| `docs/adr/0013-mirror-skills-without-symlink.md` | R2 | Reference-only proposed product-execution omission; Skill mirroring decision; retain INV:scripts/sync-skills.mjs/mirror and actual file-pair comparison. Individual Owner approval or reinclusion required. |
| `docs/adr/0014-committed-wrangler-config-and-previews.md` | R2 | Reference-only proposed product-execution omission; Wrangler config and preview decision; retain INV:wrangler.jsonc/worker, C04 manifest and preview/deploy checks. Individual Owner approval or reinclusion required. |
| `docs/adr/0015-manual-rollback.md` | R2 | Reference-only proposed product-execution omission; Manual rollback decision; retain INV:scripts/report-regression.sh/route, live-smoke failure check and separate read-only rollback readiness review; no actual rollback. Review the current runbook alongside the live-smoke workflow to verify Owner-only responsibility, available manifest/version identifiers and failure handoff. Individual Owner approval or reinclusion required. |
| `docs/adr/0016-single-owner-identity.md` | R2 | Reference-only proposed product-execution omission; Single-owner identity decision; retain AGENTS constraints and actual independent role/approval verification, without assuming distinct accounts. Individual Owner approval or reinclusion required. |
| `docs/adr/0017-keep-existing-platform-credentials.md` | R2 | Reference-only proposed product-execution omission; Existing sign-in decision; retain C05 credential-policy and actual authorized access review; no credential disclosure or changes. Individual Owner approval or reinclusion required. |
| `docs/adr/0018-adopt-series-g-h-standards.md` | R2 | Reference-only proposed product-execution omission; Historical G/H v1 adoption; retain current AGENTS conformance pins and effective G/H checks, including superseding ADR 0019/0025. Individual Owner approval or reinclusion required. |
| `docs/adr/0019-adopt-series-g-h-v2.md` | R2 | Reference-only proposed product-execution omission; G/H v2 adoption and historical restrictions; retain AGENTS constraints and current authorization review, including ADR 0020/0025. Individual Owner approval or reinclusion required. |
| `docs/adr/0020-agents-merge-on-authorization.md` | R2 | Reference-only proposed product-execution omission; Merge-on-authorization decision; retain actual PR authorization/required-check review under AGENTS and H02; no merge by inspection. Individual Owner approval or reinclusion required. |
| `docs/adr/0021-gemini-task-and-per-platform-instructions.md` | R2 | Reference-only proposed product-execution omission; Gemini Task platform boundary decision; retain AGENTS platform/capability and actual author/reviewer capability review. Individual Owner approval or reinclusion required. |
| `docs/adr/0022-nomenclature-standardization.md` | R2 | Reference-only proposed product-execution omission; Folio/Figure nomenclature decision; retain R02 T6 and S03/S05 relevant labels. Individual Owner approval or reinclusion required. |
| `docs/adr/0023-standardize-inspection-audit-review.md` | R2 | Reference-only proposed product-execution omission; G03 adoption decision; retain the baseline finding mappings, T1–T6 and G03 report review. Individual Owner approval or reinclusion required. |
| `docs/adr/0024-reusable-inspection-framework-pilots.md` | R2 | Reference-only proposed product-execution omission; Two-pilot architecture decision; retain #158 plan/ledger/report review and #171 semantic-contract review. Individual Owner approval or reinclusion required. |
| `docs/adr/0025-adopt-g01-v21-canonical-platform-naming.md` | R2 | Reference-only proposed product-execution omission; G01 v2.1.0 naming decision; retain AGENTS constraints and G01 canonical Platform-prefix/table verification. Individual Owner approval or reinclusion required. |
| `docs/adr/0026-pilot-inspection-scope-assurance-and-evidence-policy.md` | R2 | Reference-only proposed product-execution omission; E1–E8 pilot policy decision; retain #158 plan, #171 semantic controls, #172 evidence feasibility and actual scope/role/freeze review. Individual Owner approval or reinclusion required. |
| `docs/adr/README.md` | R2 | Reference-only proposed product-execution omission; Decision index; retain read-only index/link/effective-status reconciliation of ADRs 0024–0026 and AGENTS constraints. Individual Owner approval or reinclusion required. |
| `docs/assets/AST-B01-24_Pageworks-Lockup.svg` | R1 | Reference-only proposed product-execution omission; Documentation lockup asset; retain R01-O02/brand and actual S02 branding checks plus comparison with upstream B01 asset; reinclude if documentation branding is an applicable criterion. The pinned README embeds this local SVG. Compare that exact asset and its rendered README use with the pinned upstream B01 asset and applicable usage rules in read-only planning review; product artwork checks alone cannot establish documentation branding. Individual Owner approval or reinclusion required. |
| `docs/audits/framework/README.md` | R0 | Reference-only proposed product-execution omission; Framework orientation; validate currency and policy consistency during #158 independent planning review rather than duplicate product execution. Individual Owner approval or reinclusion required. |
| `docs/audits/framework/coverage-definitions.json` | R0 | Reference-only proposed product-execution omission; Living definitions; validate stable IDs, exact inventory, reciprocal references and registry with #158/#171; no recursive self-hash. Individual Owner approval or reinclusion required. |
| `docs/audits/framework/evidence-storage-study.md` | R0 | Reference-only proposed product-execution omission; Storage research; retain #172 empirical feasibility and E6/E7 policy review. Individual Owner approval or reinclusion required. |
| `docs/audits/framework/example-pageworks-ledger.json` | R0 | Reference-only proposed product-execution omission; Pending-only illustration; retain full schema validation and exact catalog snapshot comparison in #158, not inspection evidence. Individual Owner approval or reinclusion required. |
| `docs/audits/framework/example-publication-ledger.json` | R0 | Reference-only proposed product-execution omission; Pending-only portable illustration; retain schema and publication portability checks in #158 and separate PUB-05 pilot. Individual Owner approval or reinclusion required. |
| `docs/audits/framework/ledger.schema.json` | R0 | Reference-only proposed product-execution omission; Pilot schema; retain independent Draft 2020-12 metaschema, shape vectors and #171 semantic validation. Individual Owner approval or reinclusion required. |
| `docs/audits/framework/plan-template.md` | R0 | Reference-only proposed product-execution omission; Planning template; retain E1–E8, fixture, scope and independent plan acceptance checks in #158. Individual Owner approval or reinclusion required. |
| `docs/audits/framework/validation-notes.md` | R0 | Reference-only proposed product-execution omission; Historical planning evidence; retain exact-head command/digest/provenance review, no reuse as current execution results. Individual Owner approval or reinclusion required. |
| `docs/audits/framework/view-spec.md` | R0 | Reference-only proposed product-execution omission; Projection specification; retain #171 deterministic escaping, metrics and semantic-control review. Individual Owner approval or reinclusion required. |
| `docs/rollback.md` | R1 | Reference-only proposed product-execution omission; Operator rollback procedure, no destructive execution; retain read-only procedure/manifest/recovery readiness review and live-smoke failure routing. Walk through the pinned instructions read-only against the current Worker/version identifiers, operator authority, manifest verification and regression issue links; escalate any unresolved readiness gap for reinclusion. Individual Owner approval or reinclusion required. |
| `docs/superpowers/pilots/2026-12-07-pub-05-draft-pilot-inspection-report.md` | R1 | Reference-only proposed product-execution omission; Historical PUB-05 draft pilot material, not Pageworks runtime; retain comparison in Design #107 and separate PUB-05 pilot without claiming current approval. Individual Owner approval or reinclusion required. |
| `docs/superpowers/plans/2026-12-07-inspection-audit-review-standardization.md` | R1 | Reference-only proposed product-execution omission; Historical implementation plan; retain governance decision/actual G03 adoption checks and compare completed versus proposed milestones. Individual Owner approval or reinclusion required. |
| `docs/superpowers/specs/2026-12-07-inspection-audit-review-standardization-design.md` | R1 | Reference-only proposed product-execution omission; Historical design rationale; retain effective G03 and ADR 0023–0026 as controlling sources; compare any still-applicable claims read-only. Individual Owner approval or reinclusion required. |

Additional case-level proposals need explicit disposition before freeze.

| Candidate omission | Binding and reason |
| --- | --- |
| Standalone CommandPaletteDialog runtime traversal | `INV:src/components/CommandPaletteDialog.tsx/runtime-reachability` and `R01-O07/palette-import`. No mounted instance was found in the pinned App graph. Execute the source binding and the actual inline Omnisearch cases. Protected source remains in inventory. |
| Standalone DocumentSectionChecks runtime traversal | `INV:src/components/DocumentSectionChecks.tsx/runtime-reachability` and `R01-O07/section-checks-import`. Check the live WorkbenchPreflightPanel and editor inline notices instead of an unmounted component. |
| Compact joint right sidebar Close/Pin touch pair | `R01-F13/WorkbenchRightSidebar/baseline-353-*`. Both editor hosts share a mutually exclusive JSX branch. The source-only predicate and separate 1023/1024 cases remain applicable. |
| Deck custom-range and Press output | Deck export exposes whole-deck Digital 16:9. Document carries Full/Section/Page scope and Approved-only Commercial Press. Existing Deck checks remain in X03. |
| Low-level repeated controls | Use one seeded repeated row per implementation, except where first/last, usage count, selection, hidden action or placement changes reachability. |
| Additional native browser/OS/text-scaling contexts | Owner to declare the supported browser policy. An applicable context with unavailable prerequisites is a blocker at execution, not an exclusion or applicability decision. |

## Stage 3 supplement — governance criterion checkpoint

| Reference | Applicable criterion / proposed disposition |
| --- | --- |
| [G01 v2.1.0](https://github.com/Irvantri-Standards/standards-design/blob/3d81f13b4d2ac60dfa33bbda03c21d05d6a3ea5b/01_Standards/G_Processes-and-Delivery/G01_Change-Workflow-and-Roles.md) | §5.1.5 exact canonical Platform prefix; §5.2.5 platform table naming; G01-C2; TPL-G01-01/03 v2.1. Existing normative catalog pin already correct. |
| [AGENTS.md at effective main](https://github.com/Irvantri-Standards/standards-pageworks/blob/3ceb4ba3391fc8a498c305738962a6823b21d855/AGENTS.md) | Current governance input; active local criterion references were refreshed at c9bcdd5; verify the actual selected source again at freeze. Historical AGENTS refs at 4551085 remain historical, not current claims. |
| [ADR 0025](https://github.com/Irvantri-Standards/standards-pageworks/blob/3ceb4ba3391fc8a498c305738962a6823b21d855/docs/adr/0025-adopt-g01-v21-canonical-platform-naming.md) | New proposed R2 inventory exclusion from product execution; retain as pinned governance criterion input. Owner approval or reinclusion required. |
| G02/H01/H02 v2.0.0; G03 v1.0.0 | Unchanged. Preserve G03 §5.11.4 finding-based release recommendation. |

C2 structured Plan facts and freeze projection are [proposed, not adopted](https://github.com/Irvantri-Standards/standards-pageworks/issues/171#issuecomment-7536244954). No Owner authorization may be inferred from prose or a self-declared approval field. Before changing the serialized contract, agree fields, canonicalization, authority verification, correction lineage and evidence/report bindings with Workstream C; preserve exactly three authoritative artifacts.

## Post-synchronization policy checkpoint (planning only)

| New governance input | Individual proposed treatment |
| --- | --- |
| [ADR 0025](../../adr/0025-adopt-g01-v21-canonical-platform-naming.md) | Reference-only for product execution; evaluate G01 v2.1.0 adoption, canonical naming and applicable governance checks. Owner approval or reinclusion required. |
| [ADR 0026](../../adr/0026-pilot-inspection-scope-assurance-and-evidence-policy.md) | Reference-only for product execution; evaluate E1–E8 through actual Plan, scope, assurance and evidence reviews under #158/#171/#172. Owner approval or reinclusion required. |

ADR 0026 establishes a comprehensive initial pilot, criterion-driven mandatory flags, separate assurance and release recommendation, individual exclusions, Chromium-first applicability, public/restricted evidence, retention until the latest of the three E7 dates, and independent role review. Exact context, flag, exclusion, role and freeze decisions remain pending. Missing capability is Blocked. Inventory and active criteria were reconciled at c9bcdd5; the planning pin and all 58 path-specific rationales were synchronized at bec36a0 and independently verified. These proposals do not authorize execution.
