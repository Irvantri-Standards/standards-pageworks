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
| Criteria | Approved version/commit + exact clause; local criteria pinned; proposed pilot criteria explicitly agreed; G01 version discrepancy resolved |
| Roles | named Inspector, independent Inspection Reviewer or Owner, Owner Approver; no agent Approver |
| Methods / tools | versions, OS, browser(s), actual supported-browser policy, PDF tools, actual test commands, CI run IDs |
| Scope in/out | exact inventory IDs, routes/elements, states, criteria, dimensions; exclusions and rationale; high-risk approval reference |
| Assurance thresholds | propose and agree before freeze; mandatory rows and high-risk coverage, allowed qualified gaps, explicit approver reference |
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

## Pilot assurance proposal (not approved normative thresholds)

Sufficient: all mandatory applicable rows executed, no unverified high-criticality rows, agreed completeness and evidence quality met; Fail does not by itself reduce evidence assurance (it affects findings). Qualified: all missing mandatory/high-risk scope explicitly disclosed and approved limitation permits qualified finalization; never claim unqualified completion. Insufficient: prerequisites/evidence or mandatory scope prevent a defensible conclusion. No numeric threshold chosen here; Approver agrees per plan, may decline finalization. Coverage completeness is independent of findings and release. Apply G03 §5.11.4 unchanged: Blocked for unresolved Blocking/Critical/new unwaived SHALL or overdue Major; Proceed with conditions when remaining eligible findings/waivers/risks exist; Proceed only all closed or no findings. A high pass rate is not permission to release.

## Report and evaluation

Use existing TPL-G03-01 YAML + ten numbered sections, including protected areas, remediation plan, automation gaps, closure log and review date; ledger and plan links supplement, never replace. Baseline findings remain tracked (F02 Closed, 21 Open); no closure without independent criterion + measurement. Retain standing T1–T6 and gaps, no new ratchet for freshly fixed Blocking/Critical. Record preparation/discovery/fixture/validation/execution/review/retrieval/correction person-minutes, rows added/retired/split, schema exceptions, duplicated fields, evidence bytes/retrieval success and elapsed time, platform blockers, false positives/negative controls and review effort. Compare targeted vs comprehensive cost and PUB-05 portability in Design #107. No new normative threshold, template code or backend decision.


## Freeze enforcement (FR-167-04)

Freeze actual nonempty fixture pins (a source-only/static run pins its real inspection input corpus rather than inventing UI fixtures), active definitions, named roles, approved scope, plan/definition digests and approval ref. Repository-backed UI and all build-dependent rows require actual manifest SHA and URL; actual execution must match these pins. A blocked prerequisite does not constitute criterion execution. Pass/Fail requires reproducible evidence with a SHA-256 digest or immutable full Git commit SHA and accessible sanitized/restricted reference; unverified or unavailable references are limitations, not sufficient evidence. Preserve the three artifacts and separate G03 decision.
