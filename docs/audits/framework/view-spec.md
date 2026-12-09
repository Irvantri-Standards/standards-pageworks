# Inspection contract 0.2.0-pilot: validation and projection

Candidate under #176, pending independent exact-head acceptance and separate Owner merge authorization. Local pilot only; ADRs 0024-0026 and G03 v1.0.0 remain effective. Tool implementation is #171 after contract acceptance. No inspection, scope/exclusion approval, backend adoption, upload or release authorization.

## Versions and authoritative artifacts

Exactly three authoritative run artifacts: Plan with inline fixtures/facts, Ledger, and ten-section TPL-G03-01 Report with report facts. Schema/catalog are reusable framework assets. Generated views, temporary projections and local resolver/verification receipts are supporting material, never a fourth editable run artifact.

Root schema accepts 0.2.0-pilot runs/portable catalogs and unchanged 0.1.0-pilot catalogs. Runs explicitly declare the matching catalogFormatVersion. The historical catalog format retains its original Pageworks planning fields; the portable 0.2.0-pilot catalog instead uses typed subjectRef, groups, typed criteriaSources, fixture definitions, portable inventory, base definitions, explicit retired-to-successor lineage and limitations, with no mandatory UI/build or Pageworks planning fields. Preserve catalog bytes, all 3,416 stable IDs, retired lineage, provenance and individual proposed exclusion reasons. Catalog string references remain historical observations; actual executable identities resolve through the approved Plan, never current-main assumptions.

Historical 0.1.0-pilot runs use only the schema/examples at immutable commit 3ea7d16f75232de855d2ae8b23ecfb95093f7fcd, schema SHA-256 464a661b67dd8c192d2e86b0314e655dd9cf69e9032575a283b5d4cf30280ab6. They are Pending planning examples, never executable freeze/finalized assurance. Unknown revisions fail (2). No automatic migration or silent reinterpretation; real runs require a new approved Plan/scope.

## Typed identities

Closed union v2Reference has namespace, immutable revision, optional label, and these tags:

| kind | Additional required fields | Meaning |
| --- | --- | --- |
| git-file | full lowercase 40/64-hex commit, relative POSIX path, sha256 | Actual blob at immutable commit; SHA-256 of exact bytes. |
| git-commit | full lowercase 40/64-hex commit | Actual commit/tree; Git object ID is not file SHA-256. |
| artifact | opaque objectId, sha256 | Immutable versioned bytes with separately verified provenance. |
| attestation | opaque objectId, sha256 | Exact decision evidence bytes plus independently verified authority. |

Git revision must equal commit; verify repository identity and Git object format. Byte-required slots accept git-file/artifact; decisions require attestation. Namespace is a stable authority/repository name, not a URL. Reject mutable tags/branches/latest, private provider locators, bearer URLs/credentials and unsafe labels. Git path must have nonempty segments, no dot/dot-dot, backslash, NUL, scheme, drive or leading slash. Immutability is verified, not inferred from an identifier's syntax. Exact bytes include original line endings; never label a CRLF checkout digest as its LF Git blob digest. All report/schema/catalog/Plan/fixture/evidence byte identities are distinct from canonical projection hashes.

## Inline facts and authority

Plan contains exactly one whole-line opening marker `<!-- inspection-plan-facts:0.2.0-pilot -->` and closing `<!-- /inspection-plan-facts -->`, enclosing exactly one json fenced block and whitespace only. Report uses `inspection-report-facts:0.2.0-pilot` and `/inspection-report-facts` identically. Missing, duplicate, nested, mismatched, malformed or unknown-version blocks fail (2); never select the first match. Strictly parse UTF-8 Markdown and JSON, validate fragments v2PlanFacts/v2ReportFacts against the exact schema. Plan facts equal the freeze payload below minus planRef, plus factsVersion. No Plan self-hash. Methods/context digests, evidence/access/retention/sanitization/qualified-gap/sampling policy and actual fixtures are inside that block; narrative keeps creation/cleanup instructions. Plan/report narrative contradictions require independent review and resolution; automation cannot establish their absence. Narrative consistency review binds exact complete bytes.

Report facts retain run/scope/snapshot identity, pre-report result digest, approved assessmentTime, assurance/rationale/qualified gaps, limitations, finding-to-row mappings, finding kind/severity/priority/status (Critical/Major/Minor for Non-Conformity; null severity and Advisory for Observation), due dates, new SHALL breaches, protected authorization, evidence/decision refs and recorded G03 recommendation. qualifiedGaps lists exact rowId, impact, ownerId and retryCondition; IDs must equal qualifiedGapRowIds. Each gap requires explicit Owner candidate approval covering its row ID; only nonmandatory normal/low gaps are eligible. They supplement all ten report sections.

Decision evidence JSON conforms to v2AttestationFacts: actual actor/role/time, decision, run/scope/snapshot, exact subject/Plan/schema/catalog, scopeDigest, targetType/targetDigest, coveredIds, evidenceRefs and statement. Freeze approval covers the run plus each exclusion, overridden definition and N/A row individually; no blanket catalog approval. Missing individual decisions cannot be inferred from ADR policy acceptance. Actual role independence/authority at decision time needs independently verified evidence; shared login alone neither proves nor disproves it. The tool never manufactures approval.

## Canonical profile

pilot-canonical-v1 is not JCS. Strict UTF-8, no BOM, duplicate keys (including escape-equivalent keys), lone surrogates, nonfinite tokens, -0, fractional/exponent tokens or integers outside +/-9007199254740991. Measurements are strings. Sort object keys by Unicode scalar sequence; preserve array order. Emit compact JSON, literal Unicode, no normalization/BOM/newline. Escape quote/backslash, standard short escapes for backspace/formfeed/newline/carriage-return/tab, lowercase u00xx escapes for other U+0000-U+001F controls; slash literal. Numeric-looking JS keys require explicit emission, not sorted-object JSON.stringify. Reject invalid input before serialization. Let C(x) be these bytes and H(x)=lowercase SHA-256(C(x)).

## Exact digest projections

Each named projection is exactly {profile:"pilot-canonical-v1",projectionType:TYPE,payload:PAYLOAD}. Optional fields are omitted when absent, never injected as null. Arrays keep original order. Unknown fields fail before hashing. Do not remove fields recursively by name.

**freeze-v1 payload** is exactly these Ledger fields:

`runId, scopeRevision, activity, subjectProfile, scopeMode, catalogFormatVersion, schemaRef, definitionRef, planRef, pins, roles, policy, inventory, exclusions, fixturePins, rows`.

Each rows[i] includes only `id, definition, overrides, context, applicability, fixtureVariant`. Include every nested schema-declared field within those fields. definition is the complete base catalog entry. Only mandatory/requiresBuild overrides are allowed, at most once each, preserving original/effective values and rationale. No expectation/method/identity rewrite. Actual effective flags require approved decisions; never suppress genuinely required provenance. Role authority/capability byte references predate scope and cannot transitively depend on its digest. No approval references inside this payload.

Excluded top-level paths: kind, schemaVersion, revision, exampleOnly, state, scopeDigest, approvalRef, frozenRef, scopeChange, correctionOf, resultContentDigest, reportRef, candidateDigest, finalization. Excluded row paths: disposition, attempts, currentAttemptId, selectionReviewRef. Nested approval evidence is outside the scope in linked approvalRef. scopeDigest=H(freeze-v1 envelope).

**result-v1 payload** is exactly `schemaVersion, runId, scopeRevision, revision, scopeDigest, frozenRef, approvalRef, rows`, optional scopeChange/correctionOf, plus `proposedAssurance={assurance,rationale,qualifiedGapRowIds,qualifiedGaps}` from finalization. Include full rows with every attempt, correction/selection reference and finding/issue trace. Scope facts are bound through scopeDigest and immutable frozenRef. Exclude reportRef/candidateDigest and all finalization fields except the four explicitly selected proposedAssurance fields; no decidedAt, final reviewer/approver refs, ledgerDigest or full-file digest. resultContentDigest=H(result-v1 envelope). This proposal is not tool approval.

**candidate-v1 payload** is exactly `runId, scopeRevision, revision, scopeDigest, resultContentDigest, reportRef`. candidateDigest=H(candidate-v1 envelope). Report exact bytes contain scopeDigest and resultContentDigest only; never candidateDigest, final ledgerDigest or final Ledger exact-byte identity, which would introduce cycles. Both independent candidate review and Owner candidate approval attest this same candidateDigest. finalization stores those references and decision time.

**decision-v1 payload** is exactly `runId, scopeRevision, revision, decision, coveredIds, content`. For attempt-correction, content={rowId,attempt}, omitting only that attempt's reviewRef. For attempt-selection, content={rowId,currentAttemptId,attempts}, omitting only each attempts[i].reviewRef. These earlier refs then enter result-v1. For finding-closure/waiver/accepted-risk/protected-authorization, content is the complete report finding omitting only decisionRefs; decisions precede Report and cannot depend on its bytes or pre-report result digest. Freeze/exclusion/override/applicability/scope-change decisions target freeze-v1. Candidate-review/candidate-approval/report-review target candidate-v1. The schema enforces these decision-to-targetType combinations and excludes result-v1 from attestation targets. Reject other combinations and arbitrary caller-chosen projections.

**final ledgerDigest** is H(the full final Ledger with only /finalization/ledgerDigest omitted), without an envelope. Keep all other finalization fields. Record complete file SHA-256 externally in immutable Git/history evidence, never in the already-bound Report or Ledger. Hashes do not confer authority.

Dependency order: schema/catalog/subject/fixtures/prior role proof -> complete Plan -> freeze projection -> freeze decision -> initial frozen Ledger -> external exact frozenRef -> attempts/earlier decisions -> proposed result projection -> complete Report/earlier finding decisions -> candidate projection -> independent review and Owner approval -> final Ledger canonical digest -> external full-file/history identity. Reject direct and indirect reference cycles. Temporary in-memory projections during assembly are not a fourth authoritative artifact. An assembled finalized input has all schema fields; intermediate projections are not falsely presented as structurally finalized ledgers.

## Scope, attempts and corrections

Initial freeze requires exampleOnly=false, active definitions, resolved real subject/corpus and Approved criteria, verified role capability, individual scope decisions, nonempty actual fixtures, Pending applicable rows with empty attempts and fixed reviewed N/A rows. UI or effective build-dependent execution needs source/manifest/SHA/URL parity; base requiresBuild=true conservatively requires build structurally. Source-only technical/publication needs no UI/build fields; pin actual input corpus, never a dummy fixture.

Initial state=frozen baseline contains approvalRef/scopeDigest but no frozenRef or attempts; pin its exact bytes externally after writing. Every later working ledger with attempts, and every finalized ledger even all-N/A, supplies frozenRef resolving to that initial baseline for the scope. Validate the actual baseline, not a convenient later snapshot. Working state=frozen may evolve results while freeze projection remains identical. State text does not prove authorization.

Check unique group/definition/inventory/fixture/run/attempt IDs; row semantic identity is definition + canonical typed context + effective fixture variant and exact pins, never tag alone. Compare complete embedded base definitions, retired lineage and active leaves with exact catalog; reject cycles/deleted/reused IDs/retired execution. Reconcile actual subject inventory, reciprocal row links and every exclusion/reference-only rationale and approved alternative check. Comprehensive scopes account for every actual path; targeted scopes reconcile declared subject/scope out.

Append-only attempts have stable IDs, recordedAt, kind and outcome. Execution kind has actual executor/tool/time/subject/fixture/build and Pass/Fail expected/actual/measurement/grade/reproduction/relevant evidence. Prerequisite kind has Blocked owner/prerequisite/retry, never execution/result. N/A is not an attempt outcome. Pending/N/A contain no attempts/current selection. Pass/Fail/Blocked select an existing matching latest eligible attempt; nonlatest selection needs independently verified selectionReviewRef and reason. Preserve all failure findings in report until independently resolved; later Pass never closes one. Aborted assertions remain unexecuted; shared artifacts require per-row trace. Judgment alone cannot support Blocking.

Within scope, compare authoritative prior working/final history: no deletion/mutation/reuse/reordering of attempts. Corrections append supersedes to earlier same-row attempt, correctionReason and reviewRef; reject cycles/forward links. Blocked can gain a later execution attempt, never change to N/A in the same scope.

scopeRevision increments exactly one for approved scope change. New complete Plan/approval/baseline required, with scopeChange previousFrozenRef, previousLedgerRef (actual immutable execution history), previousScopeRevision/digest, reason, affected-row action/priorAttemptIds and reviewRef targeting new freeze digest. Preserve prior scope/results immutably. Affected rows reset and re-execute; old attempts remain in previousLedgerRef. Unchanged attempts may be restored after initial Pending/N/A baseline only through reviewed identical subject/criterion/context/fixture/build trace. Missing proof=3. No scope approval by tool.

revision separately counts finalized snapshots: revision 1 forbids correctionOf; later revisions bind actual immediate prior finalized snapshotRef, same run, n-1, canonical ledgerDigest, reason and reviewed pointer before/after digests. For changed values hash {present:boolean,value:VALUE}, omitting value when absent, to distinguish null/absence. Correction change pointers are restricted to /rows (and descendants), /scopeDigest, /frozenRef, /approvalRef, /scopeChange (and descendants), and /finalization/assurance, /finalization/rationale, /finalization/qualifiedGapRowIds and /finalization/qualifiedGaps (and array descendants). Enumerate every changed fact in those pre-report domains with non-overlapping pointers. Never put reportRef, resultContentDigest, candidateDigest, correctionOf itself, final decision refs/time/digest or full-file identity in correctionOf.changes: doing so can create report/result or self-hash cycles. Changes to Report and post-result assembly metadata are bound by candidate/final digests and explained in correction reason plus independent review, with actual prior/new Report comparison. Revision/run metadata is checked directly against registered history. Compare actual registered authoritative history, not caller's preferred chain; reject cycles/forks/skips/replaced heads/future predecessor. Result-only correction may retain scopeRevision. Never overwrite finalized history.

## Local-only resolution and trust

Resolver interface: explicit authorized local root, finite entries `{identity,relativePath,proofRefs}`. identity is a typed reference; proofRefs identify byte/decision evidence. Reject duplicate identities, conflicting bytes, path escape, unsafe symlinks/reparse points/devices and unavailable inputs. Local paths stay in configuration, never public fields. No automatic HTTP/DNS/Git fetch/provider API/upload or credentials during validation/rendering. Use only supplied local Git objects; missing objects=3. Only local fragment schema refs permitted; remote schema ref/config failure=4.

Verify separately: bytes, immutable provenance, subject/build/fixture relationship, sanitization/relevance, independent retrieval/access, retention and authority/independence at decision time. Receipt, login, URL, digest or declared verified status is a claim, not authentication. Owner must separately approve an out-of-band trust bootstrap/process identifying actual principals, authorized verifiers, methods, authority intervals and byte-pinned proof material. Explicit local trust configuration names that approved process; receipts name verifier, principal, time, identity/digest and actual checks. Tool checks bindings against independently established trust roots; configuration never self-authenticates by parsing. Unsupported/missing root or unverified human narrative/measurement/access/retention proof=3. #171 documents concrete verification it actually supports; no new authentication service/backend/dependency is adopted here.

Known mismatches/unauthorized decisions=2; missing verification=3. Draft lists unresolved prerequisites, never freeze-ready. Freeze/finalized fail closed. Workstream D separately establishes feasibility; same-owner day-0 retrieval proves neither independent access nor durability. ADR 0026 E7 retains required evidence until latest of 15 months, 90 days after next accepted applicable periodic review, or 90 days after related finding/waiver/appeal closure, with targeted/open-finding rules and annual review. Cleanup/upload/permission changes require separate scope; validator never performs them or promises future availability.

## Parsing bounds, modes, exits and diagnostics

Limits per JSON/Markdown input: 32 MiB, JSON depth 64, 1,000,000 total JSON values, 100,000 rows/material entries/references and 10,000 attempts per row. Count before expensive semantics, no silent truncation. Content limit violation=2, unavailable execution capability/configuration=4.

Pipeline: strict parse -> real Draft 2020-12 validation with exact local schema -> semantics/trust -> deterministic Markdown. draft requires state=draft, zero attempts and only proposed Pending/N/A dispositions; scopeDigest, approvalRef, frozenRef and correctionOf are forbidden. Because later snapshot revisions require correctionOf, draft represents revision 1; corrective working snapshots use frozen mode with verified predecessor history. exampleOnly=true requires state=draft, Pending-only rows and zero attempts. Committed examples remain illustrative drafts. Draft prerequisites can remain explicitly unverified without a freeze verdict. freeze requires state=frozen and validates initial or working frozen scope. finalized requires state=finalized, verified history/Report/review/approval and digests. Mode/state mismatch=2. Renderer independently runs full validation for each invocation, never stale success output.

| Exit | Meaning |
| --- | --- |
| 0 | Valid for declared mode only; draft unresolved prerequisites labelled. |
| 2 | Invalid or contradictory. |
| 3 | Unverifiable or blocked. |
| 4 | Tool/configuration failure. |

2 prevails over mixed 2/3; 4 prevails when validation cannot run. Neither 2 nor 3 may create a successful freeze/finalized view. Diagnostic JSON={mode,exitCode,diagnostics}; each entry={ruleId,kind,pointer,message}, optional validated safe rowId; kind=invalid/unverifiable/tool. RFC6901 pointers escape tilde/slash; unknown attacker keys use nearest schema-known parent pointer. Constant redacted messages, never evidence/paths/URLs/raw keys/exception text. Stable rule families: IP-PARSE, IP-LIMIT, IP-SCHEMA, IP-VERSION, IP-IDENTITY, IP-SCOPE, IP-AUTHORITY, IP-ATTEMPT, IP-HISTORY, IP-DIGEST, IP-EVIDENCE, IP-REPORT, IP-RENDER, IP-CONFIG; ruleId is exactly one of these values, without implementation-specific suffixes. Sort scalar-order (ruleId,pointer,rowId-or-empty,kind,message), deduplicate identical entries.

## Markdown projection and metrics

UTF-8 LF, one trailing newline, no ambient clock/locale. Sort group/definition/run-row by scalar order, one row per fixed context. Header: mode/draft warning, exact run/scope/revision, schema/catalog/Plan identities, verified scope/result/candidate/final canonical digests where present, recorded assurance/Report recommendation and verification status. Output full-file SHA-256 external. Never invent absent finalization/digests.

Exact columns: Run row ID; Group; Inventory IDs; Subject / state; Criterion source / version / ref / clause; Expectation; Method; Fixture IDs / variant; Context; Criticality / protection; Applicability; Disposition; Attempt ID / history; Actual / measurement / grade; Evidence IDs / integrity / access; Finding / issue; Blocker owner / retry; Rationale / reviewer. Use base/effective flags and actual selection/history. Pending=Not executed; Blocked=prerequisite/retry; N/A=fixed rationale/review status. No manufactured evidence verification.

Escape untrusted ampersand/angle brackets/quotes/backticks/pipes/brackets/parentheses/Markdown controls as numeric entities; line breaks as literal &#10;. No active HTML/links/images/autolinks/ANSI/control characters or secret-bearing URLs. Context is escaped canonical JSON. Restricted evidence shows validated opaque evidence ID/digest/classification only, never namespace/provider/private locator. Source identities are safe opaque text; unknown refs redacted. Reject unsafe public metadata without echo. Output stdout or explicit safe non-input path, atomically created only after successful validation, reject input overwrite/symlink alias; no input mutation.

P/F/B/U/N are Pass/Fail/Blocked/Pending/N/A, R=P+F+B+U+N, A=P+F+B+U. Raw counts/fractions: completeness=(P+F)/A, executed pass rate=P/(P+F), unverified=(B+U)/A, N/A=N/R. Exact rational half-up one decimal (2/3=66.7%); zero denominator=N/A (0/0). Repeat for high/normal/low and effective mandatory/nonmandatory strata. Inventory separately: mapped in-scope/declared in-scope, excluded/total and reference-only count. No retired seeds, exclusions or fixture-only controls counted as execution. Ratchet success is not normative conformance.

Compare recorded E3 assurance: Sufficient needs all applicable executed with sufficient evidence/integrity/authority; Qualified needs every mandatory/high executed, only accepted nonmandatory normal/low gaps with impact/owner/retry; otherwise Insufficient. No arbitrary threshold or tool finalization authority. Compare verified findings to G03 section 5.11.4 top-to-bottom at approved assessmentTime: unresolved Blocking, open Critical, new unwaived SHALL breach or overdue unwaived Major -> Blocked; otherwise Open/Waived/Accepted Risk/awaiting protected authorization -> Proceed with conditions; all Closed/none -> recorded Proceed. Verify closure/waiver/risk/protected decisions and authority. Mismatch=2, missing reliable proof=3. Comparison only; no tool release decision, waiver, risk acceptance, exclusion or finding closure.

Allowed-context digests are H(the complete typed context object), and every selected context must occur in the approved list. Effective fixture identity includes the selected variant ID plus the exact matching fixturePins, not only fixture ID spelling. Decision coveredIds are compared as sets after rejecting duplicates; canonical arrays retain their approved order.

## Stable diagnostic messages

Each message is exactly the constant below. kind supplies invalid/unverifiable/tool distinction without exposing material. These strings and IDs are contract-versioned; detailed conditions are expressed through safe schema-known pointers and separately verified local evidence, never attacker text.

| ruleId | message |
| --- | --- |
| IP-PARSE | Invalid encoding or syntax. |
| IP-LIMIT | Input exceeds contract limits. |
| IP-SCHEMA | Input does not match the contract. |
| IP-VERSION | Unsupported contract version. |
| IP-IDENTITY | Immutable identity verification failed. |
| IP-SCOPE | Scope verification failed. |
| IP-AUTHORITY | Authority verification failed. |
| IP-ATTEMPT | Attempt history verification failed. |
| IP-HISTORY | Snapshot history verification failed. |
| IP-DIGEST | Digest verification failed. |
| IP-EVIDENCE | Evidence verification failed. |
| IP-REPORT | Report consistency verification failed. |
| IP-RENDER | Safe projection failed. |
| IP-CONFIG | Required tool or configuration unavailable. |
