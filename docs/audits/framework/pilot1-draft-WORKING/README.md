# #168 row-review handoff — mechanical Plan draft (WORKING, not an artifact)

**Not one of the three authoritative run artifacts** (Plan, Ledger, TPL-G03-01 Report — see
[`../README.md`](../README.md)). This folder holds a disposable, fully reproducible *draft of the
Plan* from `scripts/inspection/plan_draft.py --mode generate` (#189), kept here only so the
row-by-row applicability review for #168 has something concrete to work from. The Plan draft
remains unapproved. The completed applicability review helps prepare the catalog for freeze.
Generate the original files from the committed schema and catalog, then apply the saved
amendment batches in order.

## What this is

- `plan-draft.md` — the mechanical `v2PlanFacts` block, reflecting every applied amendment.
- `plan-manifest.json` — the review-tracking manifest: one entry per catalog row (3,047 rows).
- `amendments-chatgpt-01..03.json` (reviewer `ChatGPT (Codex / Work / Web)`) and
  `amendments-codex-04..30.json` (reviewer `Codex`) — amendment batches as received from each
  reviewer, kept verbatim alongside the manifest they were applied to, for an audit trail of who confirmed what and when.

**Current review state:** all 3,047 rows are reviewer-confirmed. The manifest contains
3,022 applicable decisions and 25 not-applicable decisions. Batch 01 confirmed 15 rows, batch 02 completed the 34 active S01 shell
and routing rows, batch 03 completed the 64 active S02 Launchpad and Topbar rows, and batch
04 completed the 117 active S03 Folios library rows. Batch 05 confirmed 25 S04 Folio actions
and Preview rows. Batch 06 completed all 146 S05 Figures and Inspect dialog rows.
Batches 07 and 08 completed the 240 active S06 editor shell, sidebar, and preview zoom
rows. Batches 09 and 10 completed the remaining shared-control cases in S07 (204 rows).
Batch 11 confirmed 78 more S08 theme, font, and token cases, completing S08. Batch 12
completed the 11 R02 automated verification gate applicability cases. Batches 13–18
completed the remaining Document editor, A4 output and Deck editor and preview cases
(D01–D04, P01–P02). Batches 19–22 completed Document and Deck preflight, print,
export scope, and PDF finishing (X01–X04, 296 rows). Batches 23 and 24 completed
95 Workspace storage and migration rows and 75 import and backup rows. Batch 25
completed all 362 content and figure utility applicability reviews. Batch 26 completed
51 offline lifecycle and build governance rows and the Folio Rename decision. Batches 27–30
completed the 854 remaining R01 regression rows, including 352 target-size and compact-header
cases, 152 separation cases, and 209 geometry, radius and elevation cases.

Batches 04 and 05 record fixture corrections for the empty Folios actions, Reset filters,
and the empty and multi-selection Preview branches. The selection count is a local behavior
and needs a citation other than D03 §5.2.5. Batch 26 marks S04 Actions → Rename not
applicable to this source revision. The Folio menu exposes Open, Duplicate, Export as JSON
and Delete. Document and Deck metadata can be edited through their dedicated editor routes.

Batches 27–30 retain the original regression finding links. Batch 27 identifies cases where
the historical finding or local Design criterion governs the check, including desktop
structured-panel geometry, counter clipping and the Deprecated listbox option. Batch 28
records unavailable control branches and identifies 768–1023 CSS px for the desktop
density checks on drawer Close controls. Batch 29 retains separate source checks for the
mutually exclusive right drawer Close and Pin branches and excludes two nonadjacent pairs.
Batch 30 excludes named CSS rules that declare neither the requested radius nor shadow
property for the individual row. The base search field radius and shadow remain applicable.

Batches 23 and 24 retain the isolated Command Palette preference keys as source-only
contracts and distinguish a retained persisted record from the live UI after a failed write.
The metadata-only sample Workspace file remains an import rejection fixture. Use a separate
valid bundle for the successful round trip.

Batches 19–22 record source citation differences for Document preflight, the retained but
unmounted DocumentSectionChecks source, and the distinction between Press preview, browser
proof output, and PDF finishing. The 230 × 317 mm browser proof has printed crop marks.
Finishing adds Press TrimBox and BleedBox to a recognized sheet. These applicability
decisions do not establish PDF/X-4 conformance.

Batches 13–18 record the Chapter menu wording mismatch, the prior source line pins for
document-frame and flow assertions, and the static Chapter Actions divider. The divider
stays in source inventory. The catalog's keyboard resize check does not apply to it.

Batch 10 records the C02 controlled-class citation issue, the compact header badge's
640 px visibility threshold, and the retained CommandPaletteDialog export. Source search only
found its declaration. The current editor shortcut opens WorkbenchSidebar Omnisearch.
Resolve the Command Palette runtime scope at freeze.

Batches 07 and 08 distinguish the app's 1024 px editor switch from the D02 viewport
tiers and identify compact, expanded, and pinned fixtures for the relevant controls.

Batch 06 records that Jump to usage and Insert at cursor require the Document host, and
that the usage-link variants need their respective host and reference fixtures.

Batch 03 records citation gaps for the 479/480 px sticky Import checks and the shipped icon
checks. The 480 px breakpoint is a Pageworks expectation, and keyboard operability is covered
by D04 §5.2.1. Icon paths and declarations are subject-local. Reconcile the catalog citations
before freeze. The 200% text-scaling cases require native browser or OS scaling.

Self-review replayed batches 26–30 from the prior manifest. It verified the 906 intended
updates, the 2,141 prior decisions, the 3,047 row identities, and the 27 baseline finding
links in the catalog. The local `npm run check` passed with 248 unit tests.

All batches used the pinned Python and package versions below. Batch 03 used a uv-managed
Python build that passed the repository's exact runtime check.


## Exact inputs (verify before trusting the digests below)

| File | SHA-256 |
| --- | --- |
| `docs/audits/framework/ledger.schema.json` | `192139a8128d24fa2e4e5fddf428eb84a75f198f4b6cac6ee3e06fa309558c45` |
| `docs/audits/framework/coverage-definitions.json` | `45b87cb7354a2ddeaa2b2204790b2826ff947ff7de0bc68d4f88a76fb521a8d5` |

Both match the files committed on `main` at `6a26de0` (after #183/#184/#185/#186/#189 merged). The
manifest records the same two digests under `schemaSha256`/`catalogSha256`; `apply-review` mode
refuses to run if they don't match the schema/catalog you pass it (`IDENTITY` failure) — that is the
built-in guard against reviewing against the wrong catalog revision.

## How this was generated (environment note)

`plan_draft.py` calls `inspection_core.runtime()`, which requires exactly Python `3.13.17` plus
`jsonschema==4.26.0`, `attrs==26.1.0`, `jsonschema-specifications==2025.9.1`, `referencing==0.37.0`,
`rpds-py==2026.9.1`. This container's system Python was `3.13.18` (one patch version off — not
available via `apt`) with `rpds-py 2026.6.3`, so the generator refused to run (`CONFIG` failure) the
first time it was tried for #168. Rather than loosen that check, an exactly-pinned environment was
built locally with `micromamba` from `conda-forge` (`python=3.13.17`) plus `pip install` for the
exact package pins, and `inspection_core.runtime()` was independently confirmed to pass clean before
generating anything. Anyone re-running this (ChatGPT's platform included) who hits the same `CONFIG`
error can reproduce that exact environment instead of patching the check:

```bash
curl -sL "https://github.com/mamba-org/micromamba-releases/releases/latest/download/micromamba-linux-64" -o /tmp/micromamba
chmod +x /tmp/micromamba
MAMBA_ROOT_PREFIX=/tmp/mm_root /tmp/micromamba create -y -n pinned -c conda-forge "python=3.13.17"
/tmp/mm_root/envs/pinned/bin/pip install --no-cache-dir \
  "jsonschema==4.26.0" "attrs==26.1.0" "jsonschema-specifications==2025.9.1" "referencing==0.37.0" "rpds-py==2026.9.1"
```

Then run `plan_draft.py` with `/tmp/mm_root/envs/pinned/bin/python3`.

## Reproduce the original mechanical draft

```bash
python3 scripts/inspection/plan_draft.py \
  --mode generate \
  --schema docs/audits/framework/ledger.schema.json \
  --catalog docs/audits/framework/coverage-definitions.json \
  --plan-output /tmp/plan-draft.md \
  --manifest-output /tmp/plan-manifest.json \
  --run-id pw-pilot1-draft-2026-12-11
```

`plan-draft.md`/`plan-manifest.json` content is deterministic from the schema+catalog bytes alone
(the only non-deterministic field is `generatedAt`, which `apply-review` reads back from the
manifest rather than recomputing, so it doesn't matter for review).

## Original applicability defaults

All **3,047 of 3,047 rows** came out `signal: "none"`, `toolDefault: true`,
`proposedStatus: "applicable"`, `proposedRationale: "Default under E1 comprehensive scope; not yet
reviewer-confirmed."`. The catalog itself carries no mechanically-extractable applicability signal
the generator could use — every single row needs a human (here, ChatGPT's) judgment call. This tool
did not, and does not, make any applicability decision; it only copied catalog facts verbatim and
flagged everything else `UNASSIGNED`/`TBD`/unreviewed. Nothing in this draft should be read as
pre-judging any row.

## Handoff: how to do the row review (apply-review mode)

Review `plan-manifest.json`'s 3,047 `rows[]` entries. For each one you can confidently confirm,
produce an **amendment** — do not edit `plan-manifest.json` by hand:

```json
[
  {
    "rowId": "S08-token:a",
    "status": "applicable",
    "rationale": "<your real justification, not a placeholder>",
    "reviewer": "<your name/handle>",
    "confirmedAt": "2026-12-18T00:00:00Z"
  }
]
```

`status` must be `"applicable"` or `"not-applicable"`; `rationale` must be a non-empty real
justification (the tool refuses a missing or blank one). Save your amendments as a JSON array in one
file, then run:

```bash
python3 scripts/inspection/plan_draft.py \
  --mode apply-review \
  --schema docs/audits/framework/ledger.schema.json \
  --catalog docs/audits/framework/coverage-definitions.json \
  --manifest docs/audits/framework/pilot1-draft-WORKING/plan-manifest.json \
  --amendments /path/to/your-amendments.json \
  --plan-output /tmp/plan-reviewed.md \
  --manifest-output /tmp/plan-manifest-reviewed.json
```

This only updates the rows your amendments name — every other row stays exactly as the mechanical
default, still flagged unreviewed. You do not need to confirm all 3,047 rows in one pass: re-run
`apply-review` as many times as you like, each time passing the manifest your previous pass produced
plus a new amendments file, to confirm more rows incrementally.

## What this still is not

Even a manifest with every row reviewer-confirmed is **still not a freeze**. `roles.*.principalId`
stays `UNASSIGNED`, every placeholder value stays `TBD`, and #168's freeze requires the named
Inspector/Reviewer/Approver roles and the Owner's separate authorization (`ADR 0026 §E8`,
`G03 §5.7.5`/`§5.7.6`) regardless of how complete the row review is. This tool, and this handoff,
cover the row-by-row applicability review only.
