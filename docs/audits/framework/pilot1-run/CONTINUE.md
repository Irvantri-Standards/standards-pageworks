# Continuing Pilot 1 run PAGEWORKS-PILOT1-200 on any registered platform

Standards Design exists so that cross-platform AI-assisted work can pass from one registered platform to another. This note lets a platform with enough capability pick up exactly where the last one stopped. It is a procedure, not an authority record. Read `AGENTS.md`, then the live state on GitHub, never memory.

**Handing over to another platform? Read [HANDOFF.md](HANDOFF.md) first.**

## State (update this section at every batch)

- **Frozen:** scope digest `8cef6dd0dd25afd0dd256439b86d600f435739366c5329e6d5becad263c24edf`, trust digest `1e5d25f606ea6221116b3452b4f058059668f610512ae0db74943612b5da100b`, frozen Ledger, resolver, attestation and trust file in `docs/audits/framework/pilot1-freeze-package/frozen/`. Confirm with `--mode freeze` after `pilot1-freeze-package/tools/build.py` regenerates the material root.
- **Authorized by the Owner on 2026-12-12 (issue #200):** the run, the build `5370befa4c5236036cdce9fa3c8fe098252de9cf`, Node 22.24.0, and the private Drive evidence folder (ID in the #200 comment; owner-only, no sharing links).
- **Executed through batch 21 (complete)** — `562` of `562` rows executed (`551 Pass`, `10 Fail`, `1 Blocked` — `C04-provenance` with Owner ADR 0026 gap acceptance in `ADR 0041`). Batches `01–17` (`282` rows) executed by `Claude (Code / Web)`; Batches `18–21` (`280` rows) executed by `Antigravity` under Owner appointment (`#200#issuecomment-7771392409`, `ADR 0041`). See [batch records](README.md) and [unsigned attempts](attempts-draft.json). All frozen dispositions remain Pending; `0` rows remain unexecuted.
- **Finalized package ready for Owner trust-digest adoption & merge (`2026-12-16`)** — All 9 Batch 18–21 synthetic JSON files were independently verified (`9/9` SHA-256 parity) and moved into private owner-only folder `13WUKM6yQDxGX0RP78Wkjc5jFpMfqwoV7` (`inheritedPermissionsDisabled: true`), `PAGEWORKS-PILOT1-RERUN-10` passed `10/10` (`#310` / PR `#311` merged `fb69c28`), and the single-pass finalized package ([pilot1-finalized/](../pilot1-finalized/)) + `TPL-G03-01` report ([2026-12-16-pilot1-targeted-inspection-report.md](../../2026-12-16-pilot1-targeted-inspection-report.md)) passed `validate.py --mode finalized` (`exitCode: 0`, `0` diagnostics, `trustSha256: a15d6f08846524f73ce2faf8ab808cb807001523276412956c2a37954aed37d0`). Frozen `ledger-frozen.json` and scope digest `8cef6dd0…` remain untouched.

- **Owner decisions:** see `pilot1-run/OWNER-DECISIONS.md` (press tolerance ±0.5 mm, state-text viewport governs, overlap row accepted as run, product fixes after the run in separate PRs) and `ADR 0041` (PR `#308`: Antigravity appointment for Batches 18–21, `C04-provenance` ADR 0026 gap acceptance, Batch 15 table-panel Pass stands, 10-Fail re-run deferred to separate post-Pilot-1 run, Owner-mediated Drive fallback, single-pass signing).

## What a platform needs

`EXEC` (Node, a headless Chromium, Python 3.13.17), `GH` (REST; GraphQL is blocked here), and a route to the private Drive folder. A platform without a browser or git (AI Studio, Gemini Task) can review records but cannot execute. Run `pilot1-run/tools/setup-environment.sh <work dir>` to rebuild the environment, and follow `pilot1-freeze-draft/HANDOFF.md` for the helper scripts.

## What does not transfer by itself

- **The Inspector role.** The frozen Ledger names Claude's principal as Inspector. A different platform executing is a role change: the Owner decides it, and the platform records it (as ADR 0030 did for review depth) before executing. Without that, it can prepare probes and reviews only.
- **Drive access.** Upload goes through whatever authorized route that platform has, or the Owner mediates it. Never share the folder or create a link.
- **Authority.** Run authorization names the run, build and toolchain. Nothing here lets a platform freeze, change scope, approve, or create authority records.

## Rules that stay in force

Self-re-review is the default (ADR 0030, `G01 §5.5.9`, `G03 §5.7.6`); do not open independent-review loops. Never close a finding you remediated (`G03 §5.7.5`). One issue, one branch, one PR; never commit to `main`; use the canonical platform name in `**Platform:**`; end with Done, Not done and why, Next. Report outcomes faithfully: a row is run only after it ran.
