# Architecture Decision Records

One decision per file. Read this index, then only the ADRs your task touches.

To record a decision, add `NNNN-short-title.md` (next number) in the same PR as the change, with **Status**, **Date**, **Decision**, **Rationale** and **Consequence**, and list it below. To reverse one, add a new ADR and set the old one's status to `Superseded by NNNN`; never delete or rewrite an accepted ADR.

| ADR | Title | Status |
| --- | --- | --- |
| [0001](0001-upstream-first-token-vendoring.md) | Upstream-first design token vendoring (`REC-A04-031`) | Accepted |
| [0002](0002-build-info-deploy-gate.md) | Zero-secret Cloudflare deploy-ready gate via `dist/build-info.json` | Accepted |
| [0003](0003-single-playbook-shims-symlinked-skills.md) | Single canonical playbook, thin platform shims and symlinked repo skills | Superseded by 0011 |
| [0004](0004-strict-ts-static-gate-pure-utils.md) | Strict TypeScript, deterministic static gate and pure `src/utils/` | Accepted, amended by 0012 |
| [0005](0005-print-dom-invariant-lazy-modules.md) | Scoped print DOM invariant and lazy-loaded heavy modules | Accepted |
| [0006](0006-diagram-svg-reserialization.md) | Diagram SVG safety by re-serialization; styling preset stays optional | Accepted |
| [0007](0007-tpl-e01-06-master-in-house-pagination.md) | Formal document output follows the TPL-E01-06 master; in-house pagination | Accepted |
| [0008](0008-measured-flowing-pagination.md) | Measured flowing pagination for formal documents | Accepted, amended by 0028 |
| [0009](0009-offline-pwa-fonts-tokens-press-geometry.md) | Offline-first PWA, self-hosted Noto fonts, single-source tokens and press proof geometry | Accepted, amended by 0052 |
| [0010](0010-asset-id-figure-references.md) | Compact `asset:<id>` figure references backed by `FormalDocumentDraft.assets` | Accepted |
| [0011](0011-adopt-development-standard-v2.md) | Adopt the Multi-Platform AI-Assisted Development Standard v2 | Superseded by 0018 |
| [0012](0012-allow-window-open.md) | Allow `window.open` | Accepted |
| [0013](0013-mirror-skills-without-symlink.md) | Mirror repo skills into `.claude/skills/` instead of a symlink | Accepted |
| [0014](0014-committed-wrangler-config-and-previews.md) | Committed Wrangler config and PR Previews | Accepted, amended by 0052 |
| [0015](0015-manual-rollback.md) | Manual rollback, automatic regression issue | Accepted |
| [0016](0016-single-owner-identity.md) | Stay on Tier 1: one owner identity for agents and the Owner | Accepted, amended by 0017 |
| [0017](0017-keep-existing-platform-credentials.md) | Keep existing platform credentials | Accepted |
| [0018](0018-adopt-series-g-h-standards.md) | Adopt Standards Design Series G and H (`v1.0.0`) | Superseded by 0019 |
| [0019](0019-adopt-series-g-h-v2.md) | Adopt Standards Design Series G and H `v2.0.0`; agents still never merge or roll back | Accepted, amended by 0020 and 0049 |
| [0020](0020-agents-merge-on-authorization.md) | Agents merge on Owner Authorization | Accepted, amended by 0044 |
| [0021](0021-gemini-task-and-per-platform-instructions.md) | Gemini Task replaces Gemini Web; per-platform chat instructions | Accepted |
| [0022](0022-nomenclature-standardization.md) | Standardize product UI nomenclature around the Folio/Figure model and C03 §5.1.2 sentence case | Accepted, amended by 0060 |
| [0023](0023-standardize-inspection-audit-review.md) | Standardize inspection, audit, and review across Irvantri Standards products (`REC-A04-044`) | Accepted |
| [0024](0024-reusable-inspection-framework-pilots.md) | Pilot a reusable inspection planning and coverage framework before upstream standardisation | Accepted |
| [0025](0025-adopt-g01-v21-canonical-platform-naming.md) | Adopt G01 v2.1.0 and canonical platform naming | Accepted |
| [0026](0026-pilot-inspection-scope-assurance-and-evidence-policy.md) | Pilot inspection scope, assurance and evidence policy | Accepted, amended by 0027, 0030 and 0046 |
| [0027](0027-self-re-review-default-upstream-activation.md) | Self-re-review default takes effect on the adopted upstream clauses | Accepted |
| [0028](0028-page-foot-footnote-placement.md) | Page-foot footnote placement by reference, not source position | Accepted |
| [0029](0029-adopt-g01-v23-agent-response-form.md) | Adopt G01 v2.3.0 and the Agent Response form | Accepted |
| [0030](0030-pilot1-freeze-roles-follow-self-re-review.md) | Pilot 1 freeze roles follow the self-re-review default | Accepted, amended by 0041 |
| [0031](0031-adopt-chatgpt-surface-registrations.md) | Adopt separate ChatGPT surface registrations and the attribution transition | Accepted |
| [0032](0032-adopt-g01-v300-capability-based-routing.md) | Adopt G01 v3.0.0 capability-based routing and the assessment templates | Accepted |
| [0033](0033-pin-upstream-token-sync-to-exact-commit.md) | Pin the upstream token sync to an exact commit | Accepted |
| [0034](0034-adopt-ci-evidence-manifest.md) | Adopt SHA-bound CI evidence manifests for CI and browser E2E | Accepted |
| [0035](0035-controlled-dependency-upgrade.md) | Prototype a controlled single-package dependency upgrade workflow | Accepted |
| [0036](0036-inspection-execution-prototype.md) | Prototype repository-owned inspection execution for future inspections | Accepted |
| [0037](0037-adopt-g01-v400-progressive-capability.md) | Adopt G01 v4.0.0 platform-neutral tasks and progressive capability checks | Accepted |
| [0038](0038-adopt-g01-v410-repository-first-delivery.md) | Adopt G01 v4.1.0 repository-first delivery | Accepted |
| [0039](0039-register-gemini-cli-code-assist.md) | Register `Gemini (CLI / Code Assist)` in the Platforms table | Accepted |
| [0040](0040-adopt-g01-v430-context-window-standard.md) | Adopt G01 v4.3.0 context window utilization standard | Accepted |
| [0041](0041-pilot1-antigravity-execution-and-decisions.md) | Pilot 1 Antigravity execution appointment and remaining-batch decisions | Accepted |
| [0042](0042-adopt-g03-v120-platform-neutral-execution.md) | Adopt G03 v1.2.0 platform-neutral execution and opaque evidence handoff | Accepted, amended by 0049 |
| [0043](0043-adopt-g01-v440-proactive-interactive-ui.md) | Adopt G01 v4.4.0 proactive native interactive UI in chat responses | Accepted, amended by 0044, 0045 and 0047 |
| [0044](0044-adopt-g01-v460-h02-v300-owner-approval.md) | Adopt G01 v4.6.0 and H02 v3.0.0: Owner approval by Risk Class | Accepted, amended by 0049 and 0056 |
| [0045](0045-adopt-single-delivery.md) | Adopt single delivery of Agent Responses (`G01 §5.5.10`) | Superseded by 0048 |
| [0046](0046-end-drive-evidence-trial.md) | End the Google Drive evidence trial | Accepted |
| [0047](0047-reply-screen-every-reply.md) | Show the reply screen with every reply to the Owner | Superseded by 0048 |
| [0048](0048-adopt-g01-v800-mobile-first-responses.md) | Adopt G01 v8.0.0 §5.5.10: complete mobile-first Agent Responses | Accepted, amended by 0049 |
| [0049](0049-target-current-standards-editions.md) | Target G01 v8.0.0, G02 v2.0.1, G03 v1.3.0, H01 v3.0.0 and H02 v3.1.0 | Accepted, amended by 0056 and 0057 |
| [0050](0050-close-report-only-neutrality-gaps.md) | Close the report-only neutrality gaps | Accepted, amended by 0055 |
| [0051](0051-adopt-chrome-devtools-cli.md) | Adopt the Chrome DevTools command-line tool as an optional debugging aid | Accepted |
| [0052](0052-recover-from-missing-release-files.md) | Recover when a release leaves an app file missing | Accepted |
| [0053](0053-shared-report-only-neutrality-check.md) | Call the shared report-only neutrality check | Superseded by 0054 |
| [0054](0054-enforcing-neutrality-scan.md) | Run the shared neutrality scan in enforcing mode | Accepted |
| [0055](0055-neutrality-operations-and-coverage.md) | List every operation in the neutrality profile and record enforcing coverage | Accepted |
| [0056](0056-adopt-h02-v410.md) | Adopt H02 v4.1.0: R2 approval with an eligible proactive warning | Accepted |
| [0057](0057-target-g01-v810.md) | Target G01 v8.1.0: rules for retiring a repository | Accepted |
| [0058](0058-shared-file-size-checker.md) | Use the shared file-size checker | Accepted |
| [0059](0059-shared-pull-request-description-check.md) | Use the shared pull request description check | Accepted |
| [0060](0060-command-palette-in-the-sidebar.md) | Keep the Command Palette in the sidebar | Accepted |
