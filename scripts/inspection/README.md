# Inspection Ledger validation and Markdown projection

Workstream C for [Pageworks #171](https://github.com/Irvantri-Standards/standards-pageworks/issues/171) and [Design #107](https://github.com/Irvantri-Standards/standards-design/issues/107) uses the [0.2.0-pilot contract](../../docs/audits/framework/view-spec.md) at `a69ce437d599bd74f00ad8f8658fae830d0fbec9`. Pilot planning and execution remain separately governed by [#158](https://github.com/Irvantri-Standards/standards-pageworks/issues/158) and [#168](https://github.com/Irvantri-Standards/standards-pageworks/issues/168).

## Runtime

Use the pre-provisioned offline environment accepted on [#171](https://github.com/Irvantri-Standards/standards-pageworks/issues/171#issuecomment-7544416954).

| Component | Exact version |
| --- | --- |
| Python | 3.13.17 |
| jsonschema | 4.26.0 |
| attrs | 26.1.0 |
| jsonschema-specifications | 2025.9.1 |
| referencing | 0.37.0 |
| rpds-py | 2026.9.1 |
| Node, cross-runtime vectors | 26.14.0 |

Both entry points check the complete Python version set before validation. The recorded Windows runtime in [validation notes](../../docs/audits/framework/validation-notes.md) had clean installed RECORD hash checks and pip dependency consistency. Those observations cover installed metadata and installed bytes. Original wheel and publisher provenance, the provisioning chain, and a reproducible dependency lock remain unverified. The Owner must resolve or explicitly bound those limits before production or freeze readiness. These scripts require an existing provisioned environment and perform zero package installations.

## Commands

Run from the checkout root. Supply the exact schema and the catalog selected by the Ledger. The Pageworks catalog uses the historical 0.1.0-pilot bytes, pinned within the successor contract. A publication selects its own 0.2.0-pilot catalog. Historical 0.1.0-pilot runs require their original schema and belong to the historical workflow.

```sh
python scripts/inspection/validate.py --mode draft \
  --schema docs/audits/framework/ledger.schema.json \
  --catalog docs/audits/framework/coverage-definitions.json \
  --ledger docs/audits/framework/example-pageworks-ledger.json

python scripts/inspection/render.py --mode draft \
  --schema docs/audits/framework/ledger.schema.json \
  --catalog docs/audits/framework/coverage-definitions.json \
  --ledger docs/audits/framework/example-pageworks-ledger.json \
  --output pageworks-draft-view.md
```

For a freeze or finalized invocation, pass `--mode freeze` or `--mode finalized` and supply `--root`, `--resolver`, `--trust`, and an independently obtained `--trust-sha256` alongside the schema, catalog, and ledger paths. Plan and Report bytes resolve from the Ledger references under the explicit root. Draft success labels the view as a preview with unresolved prerequisites. The validator emits one JSON document on stdout. The renderer sends failures as JSON on stderr and writes Markdown to stdout when `--output` is omitted. A named output is published atomically to a new path. Record an output SHA-256 externally when needed.

| Exit | Meaning |
| --- | --- |
| 0 | Valid for the supplied mode |
| 2 | Invalid or contradictory material |
| 3 | Required verification unavailable |
| 4 | Tool or configuration unavailable |

## Local material and trust

The resolver file is a strict JSON object with an `entries` array and optional `gitObjects` map. Each entry has `identity` (the contract's typed reference), `relativePath` (POSIX syntax under the explicitly authorized root), and `proofRefs` (an array of opaque receipt IDs). The Git object map binds a repository namespace to a relative directory of supplied loose objects. Repository subjects need the explicit object directory for their immutable tree. The reader checks object format, object IDs, path membership, exact bytes, and comprehensive scope coverage. A Git file whose object directory is unavailable requires separately verified `git-object-path` proof. Packed objects must be supplied as loose objects through an independently authorized offline preparation step. Local paths are never projected.

The trust file is a strict JSON object with these fields.

| Field | Contents |
| --- | --- |
| `process` | Opaque identifier of the independently approved bootstrap process |
| `verifiers` | Entries with `id`, `method`, `from`, and `until`, using offset-bearing instants |
| `receipts` | Entries with `id`, `verifier`, `principal`, `time`, `identityDigest`, `byteDigest`, `checks`, and `binding` |
| `history` | Entries keyed by `runId` and `scopeRevision`, with `workingHead` and `finalizedHead` typed byte references or null |

The process must independently authorize actual principals, verification methods, authority intervals, independence and history. Supply the SHA-256 of its exact trust bytes through that independent channel. An input producer's locally generated hash is insufficient to establish trust. The program checks the supplied anchor, verifier intervals, review bindings and receipt requirements. Human evidence, authority at decision time, actual execution, independent access and retention all depend on what the independently established process verified.

Receipt `identityDigest` is the canonical typed reference with only the optional display label omitted. `byteDigest` is the exact material SHA-256. Each receipt covers `immutable` and the required check names for its role, listed at the check sites in [semantics.py](semantics.py) and [history.py](history.py). The binding is normally the freeze digest. Exact decisions use the digest of the complete decision facts. Execution evidence uses the digest of `[rowId, attemptId, evidence]`. Report narrative review binds the candidate digest. Prior Report comparison binds the digest of `[priorReportRef, newReportRef, correctionReason]`. Registered snapshot receipts bind the scope being validated. Review and approval carry the corresponding actor as principal. Attempt decisions cover the row and attempt IDs, finding decisions cover the finding ID, and final candidate decisions cover the run and all qualified-gap row IDs.

Check names reflect verifications performed by the independent process. Plan narrative, portable inventory or corpus reconciliation, measurement relevance, manifests' deployment URL parity, role authority, and evidence access, sanitization and retention depend on those independently pinned proofs. The scripts compare exact bytes, artifact projections and policy facts. Inspection findings, actual approvals, releases, waivers, retention commitments and future retrieval remain decisions and responsibilities of the applicable reviewers and Owner. Resolver activity is local only with no network calls, Git fetching, credential handling or uploads.

## Verification

```sh
python -m unittest discover -s scripts/inspection/tests -v
npm run check
```

The suite uses synthetic test material and the existing illustrative examples. The structural matrix reproduces the successor 26+4 controls with the intentional impossible-calendar rejection when the format checker is enabled. The FR-177-02/03 regressions cover draft restrictions and the 14 × 4 decision-target matrix. The FR-180-01–03 regressions cover prior-revision attempt, selection and finding decisions in corrective snapshots, future-predecessor rejection and non-Qualified gap fields. Additional tests exercise SV and C2 semantics, canonical bytes across runtimes, exact metrics, redaction and atomic projection.

For local Cloud verification, Python 3.13.17 and Node 26.14.0 were installed in workspace-local prefixes from archives checked against the published SHA-256 values. The Owner separately approved provisioning the five exact pinned wheels into an isolated import directory. All five wheel SHA-256 values matched PyPI metadata. The platform-specific wheel was `rpds_py-2026.9.1-cp313-cp313-manylinux_2_17_x86_64.manylinux2014_x86_64.whl`. The archive check establishes integrity against registry metadata. Publisher attestations and the original Windows provisioning chain remain unverified. The Python tests ran offline after provisioning, without pip or repository pin changes.

Unittest discovery contains 34 tests, including the structural matrices, seven cross-runtime canonical vectors and the FR-180-01–03 regressions. On this Windows host, 32 tests pass; the two pre-existing symlink controls (`test_sv06_material_path_escape_and_symlink` and `test_sv10_c215_projection_is_stable_and_input_is_immutable`) raise `WinError 1314` because the session lacks symbolic-link privilege, so full-suite evidence requires a POSIX environment. The committed Pending-only Pageworks example validated in draft mode, and draft rendering reproduced SHA-256 `b18c7909bda406245fd872e804e0ffd34987c71d621748afc8a4b3d49ec814c5`. In a separate worktree, Bun 1.4.5 installed the repository dependencies with `bun install --frozen-lockfile`. The Bun archive matched the registry's SHA-512 value. `npm run check` passed typechecking, all 207 application tests, the build and static checks. CI and independent review remain pending. Pilot effort measurement and any #168 execution are separate work.
