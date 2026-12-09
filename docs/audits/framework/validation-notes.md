# Planning validation notes

2026-12-09 WITA. Authoring host ChatGPT (Codex / Work / Web) (Web). Validated generated JSON objects against the authored schema's keyword subset using an ephemeral in-memory evaluator (type/required/properties/additionalProperties/items/enum/const/pattern/minimum/minLength/minItems/uniqueItems/ref/oneOf/allOf/if/then/not); **not** an independent full Draft 2020-12 validator and no executable code committed. Standard-validator check and detailed inventory refinement remain required before closing planning.

- Definitions, example Pageworks ledger and portable publication ledger: structural validation passed.
- All inventory IDs/row IDs unique, in-scope rows linked, row inventory/group/fixture refs present. 217 tracked blobs accounted for, 270 planned definition rows, 197 explicitly require expansion, 73 named case seeds; no executed results.
- 27 prior finding refs and T1–T6 mapped; scope, exclusion approval, detailed rendered element/symbol and per-criterion expansion still need review. Planning pin discrepancy G01 identified. No fresh browser, PDF or npm checks executed here. CI only assesses repository, not this JSON schema unless later explicitly scoped.

| Fixture vector (hypothetical mutation, not a real run) | Expected | Actual |
| --- | --- | --- |
| Pending example | valid | valid |
| Pass without execution/evidence | invalid | invalid |
| Fail without finding link | invalid | invalid |
| Blocked without prerequisite | invalid | invalid |
| N/A without rationale | invalid | invalid |
| High criticality N/A without review | invalid | invalid |
| Blocked with owner/prerequisite/retry | valid | valid |
| N/A with reviewer | valid | valid |
| Wrong context fields | invalid | invalid |
| Finalized without attestation | invalid | invalid |
| Revision without previous revision link | invalid | invalid |

Next validator acceptance: run a standard Draft 2020-12 validator (e.g. already-installed trusted platform tool; no dependency changes), validate exact file bytes, add positive hypothetical Pass/Fail vectors with mandatory execution and evidence and rejection of missing evidence, invalid digests, context mismatch, invalid finalized revision. Keep fabricated examples clearly marked and outside executed ledger. Record command, validator version and output on PR. Test actual semantic checks from view-spec; a structurally valid record is not proof of executed inspection.

## Snapshot refinement

Added mandatory flag (proposed), portable frozen inventory, fixture pins, and approval plus digests at freeze. Revalidated the three exact generated JSON objects in the same ephemeral evaluator. The following additional mutations were tested; positive Pass/Fail cases below are fictional shape-only vectors, not recorded inspection results and not persisted as executed ledgers.

| Vector | Expected | Actual |
| --- | --- | --- |
| Hypothetical Pass shape with execution and evidence | valid | valid |
| Hypothetical Fail shape with finding/issue and evidence | valid | valid |
| Fail lacks finding ID | invalid | invalid |
| Pass has invalid hash | invalid | invalid |
| Frozen without digest or approval | invalid | invalid |
| Missing frozen inventory | invalid | invalid |
| Missing fixture-pin array | invalid | invalid |

## Independent review of previous revision and FR-167-02/04 correction

[Independent review at ade2da6](https://github.com/Irvantri-Standards/standards-pageworks/pull/167#issuecomment-7534920675): Python jsonschema 4.26.0 Draft202012Validator.check_schema and exact three JSON files passed; conditional vectors checked. Review also reports exact-preview Chromium 159.0.8154.6 / Node 24.22.2 E2E and synthetic PDF capability, not docs-only CI browser execution; Bun and supported-browser policy remain unresolved. This evidence is for ade2da6 only.

Inventory at that reviewed head: nontruncated 226 blobs, 217 base entries matched exact blob hashes, nine framework files explicitly mapped as proposed out-of-product exclusions with historical observedRef (170 candidate in scope, 56 proposed exclusions). Row/inventory reciprocal links and counts checked in-memory. No new case rows or execution results; FR-167-01 remains open. At kickoff verify actual current source/criteria and immutable inventory references, not historical self-hashes.

Revised schema requires verified/access-capable evidence for executed results, actual build pair for build-dependent execution, repository-backed UI/build-dependent freeze pins, nonempty fixture pins, active definitions, non-example freeze and no execution/results on unexecuted states. Standard validator on current exact bytes still needs independent re-run. The following 26 hypothetical vectors were evaluated with the ephemeral authored-keyword evaluator (including anyOf, contains and maxItems); not a full metaschema/compliance validator. All fabricated evidence/approvals in these in-memory vectors are shape-only and never written as run records. Both committed ledgers remain draft Pending-only.

| Vector | Expected | Actual |
| --- | --- | --- |
| Draft Pageworks example | valid | valid |
| Draft portable publication example | valid | valid |
| Frozen repository UI, valid build and fixtures | valid | valid |
| Frozen repository UI missing build pair | invalid | invalid |
| Frozen UI missing build even if flags false | invalid | invalid |
| Frozen UI with SHA but no URL | invalid | invalid |
| Frozen deployment-only technical row missing build | invalid | invalid |
| Frozen portable publication no UI/build required | valid | valid |
| Frozen portable publication empty fixture pins | invalid | invalid |
| Frozen exampleOnly true | invalid | invalid |
| Frozen retired row | invalid | invalid |
| Valid hypothetical Pass, verified evidence | valid | valid |
| Valid hypothetical Fail, verified evidence | valid | valid |
| Pass unverified evidence | invalid | invalid |
| Fail unavailable evidence | invalid | invalid |
| Immutable commit evidence valid full SHA | valid | valid |
| Immutable commit evidence missing SHA | invalid | invalid |
| Pending with execution only | invalid | invalid |
| Blocked with execution only | invalid | invalid |
| N/A with execution only | invalid | invalid |
| Valid blocked without execution | valid | valid |
| Executed UI missing actual build pair | invalid | invalid |
| Executed with blocker | invalid | invalid |
| Draft with finalization attestation | invalid | invalid |
| Finalized without attestation | invalid | invalid |
| Correction missing previous revision | invalid | invalid |

Re-review FR-167-02 and FR-167-04 using full standard validator and actual inventory reconciliation. Remaining FR-167-01 granular mapping, FR-167-03 governance, FR-167-05 separate semantic implementation, FR-167-06 empirical storage study and FR-167-07 Owner exclusions are not closed by this change.

## Stage 2 independent validation and coverage refinement

ChatGPT (Codex / Work / Web), 2026-12-08–09 UTC. Stage 1 input `4a4864877a570eabe878ed3ce75778124d650c5e`. Source/criterion review included AGENTS, Architecture, Design, Glossary, ADRs 0001/0002/0005/0014/0023/0024, the pinned Standards Design series and Handoff Note, #158, and the [Stage 1 handoff](https://github.com/Irvantri-Standards/standards-pageworks/pull/167#issuecomment-7535054462) and [independent review](https://github.com/Irvantri-Standards/standards-pageworks/pull/167#issuecomment-7534920675). Scope is R0 pilot planning under ADR 0024.

### Counts and lifecycle

| Measure | Stage 1 exact | Stage 2 working |
| --- | ---: | ---: |
| Current tracked paths / inventory entries | 226 / 226 | 226 / 226 |
| Candidate in scope / proposed exclusions | 170 / 56 | 170 / 56 |
| Base blobs unchanged from the Pageworks planning pin / historical framework observation blobs | 217 / 9 | 217 / 9 |
| Coverage groups / original finding IDs / automation IDs | 25 / 27 / 6 | 25 / 27 / 6 |
| Total definition records | 270 | 1,031 |
| Active candidate cases | 73 | 772 |
| Needs expansion | 197 | 168 |
| Retired parent seeds retained for traceability | 0 | 91 |
| In-scope paths with at least one active candidate | See original seed mapping | 126 of 170 |

Of the 197 original expansion rows, 75 became retired parents with successor cases and 122 still need refinement. All 73 named seeds were considered against their definitions, context, flags, or successor cases. Of these, 27 remain active, 30 were reclassified as needing expansion, and 16 were retired. The 16 new F13 component-level discovery rows also require expansion. The 761 newly introduced IDs use the old stable ID followed by a condition or host suffix. Retired historical rows are preserved, including references to their original inventory. An active candidate denotes a sufficiently identified starting case for review. A comprehensive or frozen denominator still requires a case-by-case review of applicable contexts and unresolved subcases.

### Remaining expansion

The exact machine-readable list is `rows[?lifecycle == "needs-expansion"]` in [coverage-definitions.json](coverage-definitions.json). Each remaining module or parent has a reason in its `state`. The 168 rows include 119 inventory module/asset/test/verification rows, 30 reviewed named cases, three original baseline families and 16 F13 child candidates.

- **UI and configurations.** The [source index](plan-template.md#stage-2-source-index) inventories 43 TSX modules, 300 literal locator candidates, 37 utility/hook/type modules, 280 runtime export declarations or re-exports, and 119 type-only declarations or re-exports. Counts are lexical and include aliases and repeated locator literals across files. Complete dynamic IDs, list item controls, popover portals, alternate host instances, computed accessible names, per-field states and actual activation witnesses. The 44 in-scope paths without an active candidate still have explicit inventory rows. Other paths with an active candidate can still contain unresolved criteria. Dormant Command Palette and DocumentSectionChecks need an import/reachability decision before any execution exclusion. Input type, OS-specific shortcuts, native text-only scaling, assistive technology and additional browser engines remain capability work.
- **Utility, test and rule bindings.** Resolve remaining exported behavior to exact assertions, fixtures and consumers. Tests, type-only exports, re-exports and dead call sites have different execution contexts. The 61 preflight fixture inputs include the independently emitted branches and per-field cover length variants. Each has an engine and live display candidate, with separately scoped host gates, three implemented inline fixes and the Press raster guard. The source tags some behaviors with a broader or different clause than the pinned standards. For example, blank data cells emit E05 §5.5 in source while E05 §5.4.5 governs the export block. The Deck 12-line limit is an implementation guard. Review rule-to-clause mappings and any normative gaps independently before freeze.
- **Baseline.** All 27 original IDs have at least one candidate. F02 has 12 edge, hit-target or keyboard cases tracing back to its four original groups. F10 reuses the same modal case IDs in Workspace and Document rather than counting each twice. F12 still needs exact selectors and host splits within named sizing families, F13 needs the remaining adjacent pairs, and F14 needs individual token/exception and computed-style bindings. Advisory rows with multiple measured sites still require per-site decisions before denominator freeze. Carry forward original finding states until independently confirmed and reconcile against the baseline closure log and live issues.
- **Output and state.** Deck print currently uses the whole deck in `PresentationExportPanel` and `PresentationPrintRoot`; Document has full, section and page-range scope. Applicability of a Deck custom range is a proposed scope decision. Native print cancel/retry, independent mode-specific clipping and output typography/contrast gaps remain. Fixture IDs in the living catalog denote input families. Reviewers must turn variants into exact synthetic bytes and pin those bytes before execution.

### Equivalence, flags and Owner decisions

- Viewport pairs 359/360 and 479/480 cover Launchpad layout and sticky Import/search transitions. The 1023/1024 pair covers each editor’s distinct drawer host geometry. Record 320×640 for F02 together with its adjacent breakpoint checks. Use shared evidence for host instances only when props, styles, view state, clipping ancestors and focus behavior match. Separate Document and Deck chrome, Focus in Dark and host-specific modal restoration because these can differ. Use 390×844 touch targets, 1440×900 keyboard/desktop controls and native text scaling where the criterion requires them. Baseline 768×1024 remains in the plan.
- All seven layouts have branch-specific content, dense preview, print and typography cases. Reuse the same pinned seven-layout PDF, then judge page-indexed outputs independently. All six statuses have controlled name/tone cases and independent Document Press eligibility checks. Reuse a clean v1.0.0 fixture with one altered status. All five theme resolutions have explicit bindings. System→Light and System→Dark share actual resolved Light/Dark token assertions where the branches produce identical attributes, but preference changes and persistence have distinct cases. Use one engine fixture per distinct rule with paired conforming controls and add only the host/context combinations that alter the criterion.
- Among 772 active candidates, 636 are marked `requiresBuild` and 366 are proposed mandatory. The four combinations of requiresBuild/mandatory are true/true 257, true/false 379, false/true 109, false/false 27. Source and deterministic unit checks use the pinned checkout and named tools. Rendered UI, generated outputs, actual edge headers, offline/manifest and dist observations use the actual build pair. Selectively propose mandatory engine/gate, provenance, print geometry and higher-risk live diagnostics while retaining broader comprehensive candidates. Owner approves final scope, browser/OS and text-scaling policy, fixture corpus, named independent roles, mandatory rows and assurance thresholds. Inspect `requiresBuild` against each finished criterion before freeze.
- The 56 proposed path exclusions include 38 R2, nine R1 and nine R0 paths. The 38 R2 candidates are the two mirrored sets of five skills, three GitHub intake/PR templates and 25 ADR/index records. Preserve referenced decisions and policies as read-only criteria. The other groups include current framework planning records, product planning materials, logo documentation and rollback guidance. Owner must explicitly accept or reinclude all 56 and review protected/Finalized-area and R2 applicability per criterion. Verify shared component reachability before proposing scope exclusions. Deck custom range, optional platform/fixture samples and narrowed cross-browser matrices also require a recorded scope decision. The Owner still needs to resolve G01 v2.0.0 versus v2.1.0 and approve any later empirical evidence study, retention/access policy and backend choice.

### Draft 2020-12 actual output

The standard validator used `Draft202012Validator.check_schema` and `Draft202012Validator.iter_errors` on exact bytes read by `git show`. The 26 vectors were reconstructed as in-memory mutations of the committed Pageworks and publication examples. Each negative mutates a structurally valid control where applicable. The storage URLs, build and fixture digests, roles, approval refs and results in the vectors are fictional. Both saved snapshots are draft and Pending-only.

```text
ledger.schema.json 464a661b67dd8c192d2e86b0314e655dd9cf69e9032575a283b5d4cf30280ab6
jsonschema 4.26.0 Draft 2020-12 metaschema PASS
coverage-definitions.json a20fa50f085dd282a94b1275ff1b51eec2326e8ffc10a6d44ab52fdb5cf368b2
example-pageworks-ledger.json d83b6636440850dec990a50c6eb39171ec5dae4adf46f68ec2cc024bcb32e00c
example-publication-ledger.json 157b3817f4096a0d1a8b05b9081aa630db166b1969a3cebe26ef796990430d4d
definitions 0 errors
EXAMPLE-ONLY-PAGEWORKS 0 errors
EXAMPLE-ONLY-PUBLICATION 0 errors
Draft Pageworks example | expected valid | actual valid
Draft portable publication example | expected valid | actual valid
Frozen repository UI, valid build and fixtures | expected valid | actual valid
Frozen repository UI missing build pair | expected invalid | actual invalid
Frozen UI missing build even if flags false | expected invalid | actual invalid
Frozen UI with SHA but no URL | expected invalid | actual invalid
Frozen deployment-only technical row missing build | expected invalid | actual invalid
Frozen portable publication no UI/build required | expected valid | actual valid
Frozen portable publication empty fixture pins | expected invalid | actual invalid
Frozen exampleOnly true | expected invalid | actual invalid
Frozen retired row | expected invalid | actual invalid
Valid hypothetical Pass, verified evidence | expected valid | actual valid
Valid hypothetical Fail, verified evidence | expected valid | actual valid
Pass unverified evidence | expected invalid | actual invalid
Fail unavailable evidence | expected invalid | actual invalid
Immutable commit evidence valid full SHA | expected valid | actual valid
Immutable commit evidence missing SHA | expected invalid | actual invalid
Pending with execution only | expected invalid | actual invalid
Blocked with execution only | expected invalid | actual invalid
N/A with execution only | expected invalid | actual invalid
Valid blocked without execution | expected valid | actual valid
Executed UI missing actual build pair | expected invalid | actual invalid
Executed with blocker | expected invalid | actual invalid
Draft with finalization attestation | expected invalid | actual invalid
Finalized without attestation | expected invalid | actual invalid
Correction missing previous revision | expected invalid | actual invalid
26/26 matched
```

The revised local catalog and revised Pageworks draft snapshot passed the same validation and matched 26/26 again. They had zero errors. The revised Pageworks example embeds exact current definitions. The publication snapshot and schema have the same bytes as Stage 1. Validation also confirmed unique mapping IDs, reciprocal row/inventory references in definitions and both examples, valid group and fixture IDs in definitions, and complete path-set/historical-blob reconciliation for the 226-path input tree. Path reconciliation used `git ls-tree -rz` at the reviewed head and both historical pins. Each of 217 base inventory blobs matched the audited head; each of nine framework observations matched its recorded `ade2da6` tree blob.

Additional controls confirmed that the same N/A vector accepts a rationale and reviewer after execution is removed. The structural validator accepts an unrelated nonempty fixture pin and an existing but different actual build SHA. Semantic validation must match exact fixture IDs/bytes and planned/actual source/build pair, verify digest retrieval and immutable permalink identity, check access by the actual reviewer and compare corrected revisions. The validator also accepted an impossible timestamp matching the regex and a revision-one record with `correctionOf`. Require an actual calendar instant and apply one-way correction lineage before pilot freeze. Fixture-free source-only freeze rejects the test shape intentionally under the current plan, which pins the real static input corpus. Portable publication with a pinned source artifact and no UI/build fields passes.

| Review finding | Stage 2 recommendation |
| --- | --- |
| FR-167-01 | Keep open. The catalog now includes 761 new candidate or discovery rows and an indexed source inventory. The unresolved rows, unvisited conditional controls, remaining sub-defect bindings and scope decisions still block comprehensive planning acceptance. |
| FR-167-02 | Accept the Stage 1 correction for path completeness and historical provenance. Verify the actual execution subject again at freeze and keep Owner exclusion approval open under FR-167-07. The candidate branch still treats the nine historical framework items as proposed exclusions. |
| FR-167-04 | Accept Stage 1's documented structural corrections. Keep freeze readiness open for the semantic checks and residual timestamp/correction-lineage probes, and have a separate reviewer confirm the Stage 2 applicability flags. No schema edits were made in Stage 2. |

### Capability, effort and verification

- Local Node v24.22.2 built the pinned checkout. `npm run check` exited successfully with 207 tests, production build and static checks. The normal sandbox first blocked the test runner's Unix IPC socket; the approved isolated invocation passed. The static diagnostic retained one failing theme-contrast pair within the checked ratchet, with 272 off-grid and 18 extended nomenclature matches. Use the T2/T3/T6 records and baselines for any later judgments.
- Chromium 159.0.8154.6, Linux, new temporary browser profile, local build at `http://127.0.0.1:18673/`. The manifest returned the full Stage 1 SHA and branch, built at 2026-12-08 23:56:14 UTC. Discovery observed Workspace Folios and Figures, the Create folio menu, and fresh synthetic Document and Deck routes. At 1023×768 each editor exposed five `btn-compact-*` controls. At 1024×768 those controls were absent and desktop controls were present. Launchpad discovery traversed expanded/scrolled states at 359/360 and 479/480 and observed the layout change at 360 and compact 44 px scrolled Import at 480. Bounding width or DOM presence alone did not establish tabbability, hit-testing or clipping conformance. No PDF generation, native screen-reader/text-scaling evaluation, E2E execution or deployed-browser smoke in this stage. Stage 1 CI and the previous review's dry run remain separate evidence.
- Approximate elapsed Stage 2 planning effort through the catalog and notes: 25 minutes UTC. The estimate includes live review, validation, source mapping, temporary local/browser setup and edits. Active time by activity was not instrumented. Bun frozen-install parity, non-Chromium engines and actual pilot fixture/evidence collection remain capability prerequisites. No task under #168 was executed.
- Changed files under `docs/audits/framework/` only. `coverage-definitions.json` binds successor cases and retains legacy IDs. `example-pageworks-ledger.json` points to current, still Pending cases. `plan-template.md` adds the source index. `README.md` summarizes active planning scope. `validation-notes.md` records the independent evidence and recommendations.

Commands used from the isolated checkout (validation and CDP harnesses were temporary and were not added to the repository).

```sh
git ls-tree -rz 4a4864877a570eabe878ed3ce75778124d650c5e
git ls-tree -rz 4551085e5c94ce68482ff4dab4ab11a4b2d6e97d
git ls-tree -rz ade2da6cc4023339b1a9478b062e9361d533692f
python /tmp/pw167-validate.py
python /tmp/pw167-validate.py --working
npm run check
npm run build
python -m http.server 18673 --bind 127.0.0.1 --directory dist
node /tmp/pw167-discover.cjs
git diff --check
git diff --name-status
```

To independently repeat the exact-byte metaschema and three input checks from any clone with Python jsonschema 4.26.0, run the following. To reproduce the shape vectors, copy one example per case, apply the indicated mutation in the output above and call `validator.is_valid`; use one valid nonempty fixture pin, 40 hex digits for immutable Git and build SHA, 64 for SHA-256, and an `example.invalid` URL in fabricated positive controls.

```python
from importlib.metadata import version
import hashlib, json, subprocess
from jsonschema import Draft202012Validator

head = "4a4864877a570eabe878ed3ce75778124d650c5e"
def committed(name):
    data = subprocess.check_output(["git", "show", f"{head}:docs/audits/framework/{name}"])
    print(name, hashlib.sha256(data).hexdigest())
    return json.loads(data)

schema = committed("ledger.schema.json")
Draft202012Validator.check_schema(schema)
print("jsonschema", version("jsonschema"), "Draft 2020-12 metaschema PASS")
validator = Draft202012Validator(schema)
for name in ("coverage-definitions.json", "example-pageworks-ledger.json", "example-publication-ledger.json"):
    errors = list(validator.iter_errors(committed(name)))
    print(name, len(errors), "errors")
    assert not errors
```

## Stage 3 granular refinement and lineage

PR #167 started at `51514a9f15d86ca51679f457cee72b75f9b466b9`. Main initially matched the source pin `4551085e5c94ce68482ff4dab4ab11a4b2d6e97d`, then advanced to `cf7f5430b4fbfd4378a4014ab940947248838121` through PR #170. The four changed paths are `.github/pull_request_template.md`, `AGENTS.md`, `docs/adr/README.md` and the new `docs/adr/0025-adopt-g01-v21-canonical-platform-naming.md` (blob `67b11af2d5fb6640fef0851aed7fc2df9535c03a`). Main now has 218 tracked paths, and the PR branch still has 226. The merge base remains `4551085`. Product source and verification scripts have no main-side drift in this interval. Stage 3 keeps the existing branch and criterion pins. Reconcile governance and the selected subject at freeze. [ADR 0025 and PR #170](https://github.com/Irvantri-Standards/standards-pageworks/pull/170)

| Catalog measure | Stage 2 | Stage 3 |
| --- | ---: | ---: |
| Tracked paths reconciled on branch | 226 | 226 |
| Candidate in scope / proposed excluded | 170 / 56 | 170 / 56 |
| All definition records | 1,031 | 3,416 |
| Active candidates | 772 | 3,047 |
| Needs expansion | 168 | 0 |
| Retired records | 91 | 369 |
| Candidate in-scope paths with at least one active case | 126 | 170 |
| Groups, findings and automation checks | 25 / 27 / 6 | 25 / 27 / 6 |

All 168 starting unresolved records point to active candidate replacements. The 278 newly retired records include those 168 and 110 overlapping control/family records with more specific successors. All 1,031 starting IDs are preserved. Retirement preserves the original inventory and criterion references, and the [Stage 3 map](plan-template.md#stage-3-replacement-and-applicability-map) records each resolution. The two dormant components retain source-only reachability cases and proposed runtime omissions. Planning acceptance depends on independent review of the mappings, grouped sub-defects, fixture variants and Owner applicability decisions.

### Source and rendered discovery

- Parsed the pinned TypeScript and TSX to identify export declarations, public import aliases, JSX positions, named node:test callbacks and exact assertions. The plan has 990 assertion bindings, including individually traceable assertions inside multi-assertion tests. One test run can supply evidence for multiple assertions when each source line is reached. Source-only invariants, consuming controls and reviewed re-exports share contract evidence where applicable.
- Used Chromium 159.0.8154.6 and Node v24.22.2, isolated browser profiles, and synthetic imports and sample folios. The Vite discovery server attached source coordinates to markup in memory. It recorded 196 unique host/state/width discovery entries and 231 distinct host/source control locations. A separate run on the ordinary Stage 2 production build recorded 56 host/state/width entries. The temporary tags were used to locate source declarations and are absent from the normal build.
- Discovery included empty and populated Folios, expanded and sticky Launchpad, Create folio, Figure List/Grid and Inspect, both editor sidebars, search, Document Cover and structured sections, Figure insertion, Preview modes/Zoom, Preflight and Export scope. Some attempts reached an intermediate state. A 1024 px sample navigation timed out in the Stage 3 sweep. The exact 1023/1024 bindings use pinned source plus Stage 2 discovery in both hosts. Stage 3 independently observed the 390 and 1440 px chrome. Native text-only scaling, assistive technology, additional engines and some conditional branches still need capability or applicability review.
- F12 added 351 selector/host/context proposals for desktop tiers, Compact targets and WCAG. F13 added 147 pair or applicability proposals and mapped each historical citation to current source. F14 added 209 declaration and host bindings across grid spacing, popovers, radii and elevation. The catalog keeps Dark focus, System preference changes, layout density, boundary states, scoped exports and independently judged accessibility criteria as distinct cases. The browser session gathered reachability information. No inspection dispositions were recorded and #168 was not initiated.

### Applicability and flags

Of 3,047 active cases, 1,671 are UI, 57 publication and 1,319 technical. Proposed build/mandatory counts are 377 both, 1,398 build only, 159 mandatory without a build, and 1,113 neither. UI, generated publication and deployed/derived cases require the actual build pair. Source, compile-time, pure assertion, and mutually exclusive-branch applicability cases use immutable source or fixture identity. Review F12 role classifications, F13 conditional pairs and F14 exceptions before freeze. The Owner still decides scope, supported contexts, fixture variants, exclusions and thresholds. The [semantic interface](view-spec.md#stage-3-interface-for-workstream-c) covers duplicate context and denominator controls for cases sharing evidence.

### Verification and scope

- Python jsonschema 4.26.0, Draft 2020-12. The schema and both example ledgers retain their Stage 2 bytes. Both examples are draft and Pending-only. Metaschema and three exact JSON inputs passed with zero errors, and all 26 existing vectors matched. Four added shape vectors rejected unresolved freeze, missing build classifier, missing approval and malformed digest. Four shape-valid controls demonstrated duplicate run ID, broken inventory backlink, wrong-run correction pointer and unknown pinned fixture ID remain semantic checks. Timestamp and planned/actual fixture/build probes from Stage 2 still apply.
- Local `npm run check` passed with 207/207 tests, build and static verification under Node v24.22.2. Docs-only CI E2E execution status is recorded on the PR handoff.
- Changed only `README.md`, `coverage-definitions.json`, `plan-template.md`, `validation-notes.md` and `view-spec.md` under `docs/audits/framework/`. Temporary harnesses are outside the repository. Reconciliation checked unique IDs, all initial IDs and criterion refs, 168 active replacement chains, both example back-link maps, 226 paths and historical blobs, 25 groups, 27 findings, six automation IDs and active cases for all 170 in-scope paths.

Commands used from the branch checkout. The reproducible structural check above also applies to the Stage 3 commit. Temporary harnesses read the exact Git blobs or local build.

```sh
git ls-remote origin refs/heads/main refs/heads/docs/158-inspection-framework
git diff --name-status 4551085..origin/main
git merge-base HEAD origin/main
git ls-tree -rz HEAD
python /tmp/pw167-stage3-tools/verify.py
python /tmp/pw167-stage3-tools/verify.py <Stage-3-commit>
npm run check
npm run build
node /tmp/pw167-stage3-tools/dev.mjs
PW_DISCOVERY_LOG=/tmp/pw167-stage3-browser4.ndjson node /tmp/pw167-stage3-tools/discover-more.cjs
python -m http.server 18673 --bind 127.0.0.1 --directory dist
PW_DISCOVERY_ORIGIN=http://127.0.0.1:18673 node /tmp/pw167-stage3-tools/discover-more.cjs
git diff --check
git diff --name-status 51514a9..HEAD
```

## Stage 3 supplement — governance reconciliation and C2 coordination

2026-12-09 WITA. Platform: ChatGPT (Codex / Work / Web) (Web). Reviewed exact Stage 3 candidate `ec51eaf0a5514eff324f8077dca812e29196cad3`, current main `cf7f5430b4fbfd4378a4014ab940947248838121`, common ancestor `4551085e5c94ce68482ff4dab4ab11a4b2d6e97d`. Read main AGENTS.md, accepted ADRs 0024/0025, pinned G01/G03, C1 and D3 coordination comments. FR-167-03 governance discrepancy resolved on main by #170; no new governance decision under #158. The G01 catalog criterion already pins Approved v2.1.0 at Design 3d81f13. AGENTS subject-local catalog reference at 4551085 remains a historical branch reference until actual source/catalog refresh. Current prospective governance checks use the exact main references below and G01 §§5.1.5/5.2.5, G01-C2. G02/H01/H02 v2.0.0, G03 v1.0.0 remain unchanged.

GitHub recursive trees for both exact commits returned non-truncated. Compared all path/blob pairs: 226 branch paths, 218 main paths; only nine framework additions and four governance differences. No application source or verification script drift.

| Path | Historical branch blob | Effective main blob |
| --- | --- | --- |
| .github/pull_request_template.md | ecfcacbc4df0382b7230c540955dc7906009d952 | ee74c797c7a63a0abe53690601629367d1451601 |
| AGENTS.md | f6449214713cc8e5c7e6b4a1a9cea9241c019fd8 | 091c33d2427a73203993873ab228ef417ba33422 |
| docs/adr/README.md | 081a7b45e366ee47fc88d95d10aba7bdcc65d2d2 | b8e82f045f9c61944f101175452957f07d4475c1 |
| docs/adr/0025-adopt-g01-v21-canonical-platform-naming.md | absent | 67b11af2d5fb6640fef0851aed7fc2df9535c03a |

| Planning inventory | Total | Candidate in scope | Proposed exclusions |
| --- | ---: | ---: | ---: |
| Original base (historical) | 217 | 170 | 47 |
| Stage 3 branch (actual) | 226 | 170 | 56 |
| Current main (projected scope) | 218 | 170 | 48 |
| Main plus nine framework paths (prospective) | 227 | 170 | 57 |

The prospective extra exclusion is the new ADR 0025 (R2 governance input, retain criterion reference; no product execution proposed). No approval is inferred. Current catalog retains exact branch/historical inventory and all Stage 3 stable IDs (3416 total, 3047 active, 369 retired, 0 needs-expansion). Do not rewrite historical pins or represent projected counts as observed current branch scope. To import main's governance changes without authoring new R2 content, obtain recorded Owner confirmation on issue/PR under H02 §5.4.2 before the R2-touching branch sync; use non-rewriting merge/update with exact inherited main blobs, then verify the 227-path tree, refresh live catalog inventory and current applicable local criterion references, preserve historical observations, rerun independent structural and semantic checks. This supplement deliberately changes only framework prose; no Git branch merge, no governance edit, no schema/definition/example byte changes. Final execution source/build/fixture freeze remains separate.

[C2 response on #171](https://github.com/Irvantri-Standards/standards-pageworks/issues/171#issuecomment-7536244954) answers C-Q01–07 (all Agree with changes), proposes explicit field/projection deltas, 16 synthetic semantic test vectors with expected outcomes and Owner decision list. It is coordination evidence, not executed test results or agreement by C. No independent schema rerun, local npm check or browser work performed in this supplement; prior Stage 3 checks remain exact-commit evidence. New docs-only PR checks, if triggered, do not prove semantic or inspection execution. #168 remains blocked. Do not merge #167.

## Post-synchronization planning status (historical, before machine reconciliation; 2026-12-09 WITA)

The authorized synchronization is complete at `302743288cf23dc61f298e17bc9d507950a2dccb` (main `3ceb4ba3391fc8a498c305738962a6823b21d855`), with 228 paths: 219 exact main blobs plus nine framework files at the synchronized head. ADR 0025 and [ADR 0026](../../adr/0026-pilot-inspection-scope-assurance-and-evidence-policy.md) are effective. The machine catalog and examples still have the earlier pins; the catalog records 226 paths, 170 in-scope candidates, 56 proposed exclusions (38 R2). Proposed reconciliation is 228 / 170 / 58 (40 R2), not an approved scope. Do not use either as an execution freeze.

The R0 catalog candidate was constructed in memory: 1,460 active subject-local criteria re-pinned to exact main, 51 missing active source entries added to the registry, both ADRs retained as reference-only criterion inputs, three changed governance blob observations and two new inventory observations, all 3,416 stable definition IDs and 369 retired rows preserved. A direct Git blob write returned an HTTP/2 body error for the 5,265,337-character candidate; no catalog or example bytes were changed. Local Git access also failed DNS resolution. This is a prepared transformation, not a committed or structurally validated catalog. Reconcile machine files and regenerate the illustrative Pending snapshots together before independent review. Full Draft 2020-12 validation and semantic checks on the resulting exact commit remain outstanding. No inspection, merge, exclusion approval or additional R2 synchronization is authorized.

Checks in this session were in-memory parsing and invariant assertions (not a standard schema validator): 228 unique path observations expected, 170 candidate in scope, 40 proposed R2 exclusions, 1,460 local pin updates, 51 registry additions, unchanged 369 retired rows and 3,416 definitions. The previous successful CI/E2E workflows apply to the synchronization head, not this documentation update, and no browser execution is inferred. No local npm run check. Follow the exact reconciliation inputs in [PR #167](https://github.com/Irvantri-Standards/standards-pageworks/pull/167#issuecomment-7536622838).

## Independent review and current planning baseline (2026-12-09 WITA)

The machine reconciliation was committed at `c9bcdd5203efc601bb473b0cc5a840a5cc13053a`. The [independent Gemini (Task) review](https://github.com/Irvantri-Standards/standards-pageworks/pull/167#issuecomment-7537211649) confirmed 228 paths (219 main and nine framework), 170 candidate in scope, 58 proposed exclusions (40 R2, nine R1, nine R0), 83 registry sources, 3,416 stable definitions (3,047 active, 369 unchanged retired, zero needing expansion), all 27 baseline findings and T1–T6, reciprocal mapping, and both Pending-only examples. Main and active local criteria pin `3ceb4ba3391fc8a498c305738962a6823b21d855`; the original Pageworks pin `4551085e5c94ce68482ff4dab4ab11a4b2d6e97d` and historical framework observations remain distinct. The author follow-up synchronizes the machine planning pin (FR-167-08) while retaining the original pin in catalog limitations. None of these numbers is an approved freeze scope. The review recommendation was Changes Required (FR-167-08–11), not planning acceptance. The policy/prose corrections and proposed individual exclusion schedule are documented here and in the Plan; the catalog now mirrors all 58 individual reference-only proposals (FR-167-11). Independent re-review remains outstanding. C2 contract agreement, individual Owner scope/flags/roles, execution capability and evidence feasibility remain separate gates. No #168 execution or merge authorization.

### Recorded reviewer evidence (not rerun by this author)

At `c9bcdd5203efc601bb473b0cc5a840a5cc13053a` the reviewer reported Python 3.11.2 / jsonschema 4.26.0: metaschema passed, zero errors for three input objects, 26/26 existing vectors and 4/4 additional negative vectors matched, six semantic gaps confirmed structurally valid (duplicate run IDs, backlinks, revision-one correctionOf, invalid calendar instant, mismatched build, unknown fixture). Node v22.23.5 check-static passed; local full npm check unavailable due dependency-install timeout/Bun missing. Exact-head verify, E2E (docs-only skip) and Workers Builds succeeded. SHA-256: catalog `61ea03eb63197ca109056f53c5f1b7c997a2c43857b5a834a831592a9d519827`; Pageworks example `cc044eb1f4c3a0242bb7174f8bb9dac23f088d6980fc5edf205af92f254a4b9f`; publication example `157b3817f4096a0d1a8b05b9081aa630db166b1969a3cebe26ef796990430d4d`; schema `464a661b67dd8c192d2e86b0314e655dd9cf69e9032575a283b5d4cf30280ab6`. Other exact digests and commands: [review](https://github.com/Irvantri-Standards/standards-pageworks/pull/167#issuecomment-7537211649). No claim of validation of later commits or actual inspection. Author corrections require fresh independent acceptance.


## Author follow-up for FR-167-08 and FR-167-11

Platform: ChatGPT (Codex / Work / Web) (Codex). Starting head `fd83ba68b82eee732374691ecca1fac2710a2357`; synchronized Pageworks planning pin `3ceb4ba3391fc8a498c305738962a6823b21d855`. The original `4551085e5c94ce68482ff4dab4ab11a4b2d6e97d` is explicitly retained in catalog limitations. Historical per-path observations, including the nine framework observations at `ade2da6cc4023339b1a9478b062e9361d533692f`, are preserved.

The Plan and machine inventory agree on all 58 path/risk/rationale triples. Review distinguished product behavior from applicable read-only checks. The README actually embeds the local documentation lockup, so reviewing the product branding cannot cover that use. Issue intake config enables blank issues and defines no contact links; an example issue cannot establish that config. The task and PR templates need direct review of prompts and defaults. The pinned rollback runbook names the Worker, assigns action to the Owner, and uses the manifest SHA plus the prior version ID; checking workflow failure routing alone cannot establish procedure readiness. EditorConfig needs a source formatting review. A literal `window.open` search in `src` found no call, while the export helper sets `rel = 'noopener'`; retain a direct reachability and opener-safeguard review where applicable. Nine rationales were strengthened in both records to state these checks explicitly. Retain all 58 as candidate reference-only proposals with these alternatives. Reinclude any affected path or case if its applicable checks cannot be covered at approved freeze.

### Executed validation

Windows, Python 3.13.17 / jsonschema 4.26.0, Node v26.14.0. A temporary local harness read staged Git bytes via `git show :docs/audits/framework/<file>` and the same bytes after commit via `git show HEAD:docs/audits/framework/<file>`. Commands and primitives:

```powershell
python -u "$env:TEMP/verify_pr167.py" HEAD
git ls-tree -rz fd83ba68b82eee732374691ecca1fac2710a2357
git ls-tree -rz 3ceb4ba3391fc8a498c305738962a6823b21d855
git ls-tree -rz ade2da6cc4023339b1a9478b062e9361d533692f
git diff --check HEAD^ HEAD
npm run check
node scripts/e2e/verify-pageworks.mjs
```

Harness SHA-256 `71e75791d8a6e978fb3684f694bc1b225aea1aa095a9d517288e22ddf13a7a83`. The temporary harness is outside Git. It used strict `json.loads` with a duplicate-key hook, `Draft202012Validator.check_schema` and `iter_errors` on the complete inputs. Each earlier shape vector was reconstructed in memory from the exact examples, using synthetic pins, roles and evidence. Results: four strict JSON parses and the metaschema passed, zero errors for each candidate input, 26/26 Stage 1/2 vectors matched and 4/4 Stage 3 shape negatives rejected.

| Input | Git bytes | SHA-256 |
| --- | ---: | --- |
| `coverage-definitions.json` | 5,271,302 | `78c9c08f6a70ec49f8059535c0d15da30da77e8ebcb408733e2bd9922651c3d5` |
| `ledger.schema.json` | 38,979 | `464a661b67dd8c192d2e86b0314e655dd9cf69e9032575a283b5d4cf30280ab6` |
| `example-pageworks-ledger.json` | 11,043 | `cc044eb1f4c3a0242bb7174f8bb9dac23f088d6980fc5edf205af92f254a4b9f` |
| `example-publication-ledger.json` | 2,432 | `157b3817f4096a0d1a8b05b9081aa630db166b1969a3cebe26ef796990430d4d` |

- Catalog controls passed for all 228 paths, 219 synchronized main blobs and nine historically observed framework blobs. Verified all 58 proposal triples against the Plan, R2 classification against CODEOWNERS and exact `INV:` alternative case IDs against active rows.
- All 3,416 definition rows are byte-identical to the start, including all 369 retired records. ID lineage through the 270-, 1,031- and 3,416-row revisions, inventory reciprocity, 25 coverage groups, 83 source entries (60 synchronized local refs), active criterion refs, all 27 finding IDs and T1–T6 passed. Both illustrative ledgers are byte-identical and Pending-only. All four Pageworks embedded definitions and eight inventory refs reconcile; the publication example remains portable.
- Eight schema-valid semantic negatives were rejected by targeted local checks. These covered duplicate row ID, broken backlink, revision-one predecessor, impossible timestamp, different build SHA, unknown executed fixture, duplicate fixture pin and unapproved build URL. Six additional synthetic negatives exercised duplicate context under a fresh row ID, unknown embedded definition, wrong predecessor run and digest, and mismatched fixture and evidence bytes. Matched the documented denominator vector (6 applicable, 3/6 complete, 2/3 executed pass rate, 3/6 unverified, 1/7 N/A) and zero-denominator handling.
- `npm run check` passed TypeScript, all 207 unit tests, build and static/dist checks. Local `node scripts/e2e/verify-pageworks.mjs` exited 1 at startup because `playwright` was unavailable. No browser or PDF inspection evidence was generated.

These targeted author controls do not exercise the full future semantic validator or renderer. Actual emitter/target behavior, chronological run attestations, independent access and authorization, applicability and approved exclusions, deterministic rendered output and real evidence retrieval remain freeze/review inputs. No inspection results, exclusion approvals, Workstream C agreement or #168 execution are recorded here. Request independent re-review on the corrected head; PR #167 stays draft with Refs #158.
