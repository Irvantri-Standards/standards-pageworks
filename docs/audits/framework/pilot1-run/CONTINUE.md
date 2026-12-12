# Continuing Pilot 1 run PAGEWORKS-PILOT1-200 on any registered platform

Standards Design exists so that cross-platform AI-assisted work can pass from one registered platform to another. This note lets a platform with enough capability pick up exactly where the last one stopped. It is a procedure, not an authority record. Read `AGENTS.md`, then the live state on GitHub, never memory.

**Handing over to another platform? Read [HANDOFF.md](HANDOFF.md) first.**

## State (update this section at every batch)

- **Frozen:** scope digest `8cef6dd0dd25afd0dd256439b86d600f435739366c5329e6d5becad263c24edf`, trust digest `1e5d25f606ea6221116b3452b4f058059668f610512ae0db74943612b5da100b`, frozen Ledger, resolver, attestation and trust file in `docs/audits/framework/pilot1-freeze-package/frozen/`. Confirm with `--mode freeze` after `pilot1-freeze-package/tools/build.py` regenerates the material root.
- **Authorized by the Owner on 2026-12-12 (issue #200):** the run, the build `5370befa4c5236036cdce9fa3c8fe098252de9cf`, Node 22.24.0, and the private Drive evidence folder (ID in the #200 comment; owner-only, no sharing links).
- **Executed:** batch 01, the 17 `X02` export rows, 17 Pass (`batch-01-*`); batch 02, the 21 PDF rows, 21 Pass (`batch-02-*`; the press MediaBox tolerance was set in `OWNER-DECISIONS.md`). Everything else is not executed; all frozen dispositions are Pending and no outcome is yet entered as a Ledger attempt. Batches 03-10 as in the README; batch 11, 10 technical rows, 10 Pass; batch 12, 25 cover panel rows, 25 Pass; batch 13, `C04-offline/cache-update`, Pass. 282 of 562 rows executed after batch 17 (batch 17: the six R02 gate rows, 6 Pass; batch 14: 25 cover engine rows; batch 15: 10 rows, 2 Fail, issue #275; batch 16: 19 storage, import, skip-link, sticky and offline rows, 3 Fail, issue #230); 280 remain (mostly source-inspection rows: 242 `INV:src/utils`, 19 `INV:src/types` and a few scripts, workflow and manifest rows).
- **Order of work (PDF rows, components, R01 and all S07 rows done):**, `X01`, `C04`, then the source-inspection and criterion rows (these need new probes). Report after each batch; record each batch as a PR with an evaluator script and results file, and upload raw evidence to the Drive folder.

- **Owner decisions:** see `pilot1-run/OWNER-DECISIONS.md` (press tolerance ±0.5 mm, state-text viewport governs, overlap row accepted as run, product fixes after the run in separate PRs).

## What a platform needs

`EXEC` (Node, a headless Chromium, Python 3.13.17), `GH` (REST; GraphQL is blocked here), and a route to the private Drive folder. A platform without a browser or git (AI Studio, Gemini Task) can review records but cannot execute. Run `pilot1-run/tools/setup-environment.sh <work dir>` to rebuild the environment, and follow `pilot1-freeze-draft/HANDOFF.md` for the helper scripts.

## What does not transfer by itself

- **The Inspector role.** The frozen Ledger names Claude's principal as Inspector. A different platform executing is a role change: the Owner decides it, and the platform records it (as ADR 0030 did for review depth) before executing. Without that, it can prepare probes and reviews only.
- **Drive access.** Upload goes through whatever authorized route that platform has, or the Owner mediates it. Never share the folder or create a link.
- **Authority.** Run authorization names the run, build and toolchain. Nothing here lets a platform freeze, change scope, approve, or create authority records.

## Rules that stay in force

Self-re-review is the default (ADR 0030, `G01 §5.5.9`, `G03 §5.7.6`); do not open independent-review loops. Never close a finding you remediated (`G03 §5.7.5`). One issue, one branch, one PR; never commit to `main`; use the canonical platform name in `**Platform:**`; end with Done, Not done and why, Next. Report outcomes faithfully: a row is run only after it ran.
