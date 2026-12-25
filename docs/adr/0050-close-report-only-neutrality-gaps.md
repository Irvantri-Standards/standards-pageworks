# 0050. Close the report-only neutrality gaps

- **Status:** Accepted, amended by [0055](0055-neutrality-operations-and-coverage.md)
- **Date:** 2026-12-24
- **Effective date:** When the PR introducing this record is squash-merged into `main`.
- **Upstream:** `G01 v8.0.0 §5.12`, `H01 v3.0.0 §5.10` and `REC-A04-095`, at Standards Design commit `3b139602bc7803a298740833e1b254ba05e54a0f`.
- **Amends:** the statement in the Pilot 1 adapter README and planning issue #321 that the Pilot 1 freeze tools stay unmodified. The frozen Ledger, trust file, resolver, attestation, fixtures and roles stay unmodified, as [0041](0041-pilot1-antigravity-execution-and-decisions.md) requires.
- **Owner decision:** On 2026-12-24 the Repository Owner answered "Allow the edit" in the agent session chat, when asked whether these three tools may be edited or must stay frozen.
- **Decision:**
  1. **Freeze tools:** The three scripts in `docs/audits/framework/pilot1-freeze-package/tools/` find this checkout from their own location. `build.py` takes the Standards Design checkout from `STANDARDS_DESIGN_ROOT`, or a sibling `standards-design` folder by default.
  2. **Adapter test:** The test in `scripts/pilot1-freeze-adapter/test_adapter.py` now rejects any home folder and the shared temporary folder. It first proves that each pattern matches a sample.
  3. **Mapping:** `.neutrality/profile.json` maps `scripts/` to the `verify` operation as shared code. Decision `D2` covers the processes those scripts start.
  4. **Pins:** The checker and policy move from `3d21dfcd314af424a88df715bad7dcf69443070d` to the upstream commit above. The policy text is unchanged.
- **Mode:** Report-only. A clean report is not a conformance pass (`H01 §5.10.2`). Turning enforcement on is a separate decision.

## Evidence for editing the tools

No digest, Git object ID or manifest in the repository pins the three scripts. Records link them at earlier commits, which this change does not alter. On 2026-12-24 the edited `build.py`, run from a relocated checkout whose path contains a space, reproduced `trust.json`, `resolver.json` and `ledger-frozen.json` byte for byte. That includes scope digest `8cef6dd0dd25afd0dd256439b86d600f435739366c5329e6d5becad263c24edf` and trust digest `1e5d25f606ea6221116b3452b4f058059668f610512ae0db74943612b5da100b`. Its other output, and the output of the other two scripts, matched the original scripts.

## Coverage

| Subject and pins | Tracked | Scanned | Excluded | Blocking | Review |
| --- | --- | --- | --- | --- | --- |
| `235b8b8`, old pins | 1613 | 559 | 1054 | 6 | 18 |
| `235b8b8` with new pins and the old mapping | 1613 | 559 | 1054 | 6 | 18 |
| This change | 1614 | 560 | 1054 | 0 | 18 |

The one added path is this record. No exclusion was added.

## Review items

Each reviewed item is a name or import match that needs judgement (`G01 §5.12.8`). None is waived.

| Paths | Items | Disposition | Evidence |
| --- | --- | --- | --- |
| `scripts/check-static.mjs`, `scripts/write-build-info.mjs`, `scripts/file_maintainability.py` | 3 | Isolated | Start only `git` |
| `scripts/inspection-exec/run.mjs` | 1 | Isolated | Starts `git`, `bun` and the command that the request names; a failed probe stops the run |
| `scripts/pilot1-freeze-adapter/adapter.py` | 1 | Isolated | Starts only `git`; tests cover missing Git and missing roots |
| `scripts/e2e/verify-pageworks.mjs` | 1 | Isolated | Starts the local Vite preview for the E2E job |
| `scripts/pr-body-check.test.mjs`, `scripts/upstream-pin.test.mjs`, `scripts/inspection/tests/test_canonical.py`, `scripts/pilot1-freeze-adapter/test_adapter.py` | 4 | Isolated | Tests start the current runtime or `git` |
| `docs/audits/` probes and evaluators | 7 | Historical, unchanged | One-off Pilot 1 run records, not shared commands |
| `docs/audits/framework/pilot1-run/batch-20-utils-contracts-probe-output.json` | 1 | Historical, unchanged | Recorded output that contains a machine path |

- **Limits:** The mapping covers the `verify` scan on `ubuntu-24.04` with Node 22. It claims no support for another environment.
- **Rationale:** Relative paths remove the blocking findings at their source. A waiver or an exclusion would hide them.
- **Consequence:** CI reads the pins from the base commit, so the report on this PR, and on its merge push, is incomplete at the `profile` stage. The next PR gives the first complete report. To undo, restore the earlier files and pins.
- **Tracking:** [Issue #351](https://github.com/Irvantri-Standards/standards-pageworks/issues/351)
