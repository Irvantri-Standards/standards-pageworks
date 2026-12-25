# 0055. List every operation in the neutrality profile and record enforcing coverage

- **Status:** Accepted
- **Date:** 2026-12-25
- **Effective date:** When the PR introducing this record is squash-merged into `main`.
- **Upstream:** `G01 v8.0.0 §5.12`, `H01 v3.1.0 §5.10` and `REC-A04-094`.
- **Amends:** the mapping in [0050](0050-close-report-only-neutrality-gaps.md), decision 3. Its dispositions stay.
- **Context:** The [assessment](https://github.com/Irvantri-Standards/standards-design/issues/434#issuecomment-8069406251) found gaps. The profile listed only the neutrality scan. It claimed `ubuntu-24.04`, but `verify` ran on `ubuntu-26.04` through `ubuntu-latest`. Relocation tests covered one tool and did not run in CI. The change to enforcing mode did not show its coverage, and one finding had no disposition.
- **Decision:** The profile lists five operations. Every workflow runs on `ubuntu-24.04`, and a test compares the workflows with the profile.

| Operation | Environment | Tests |
| --- | --- | --- |
| `verify`: the shared neutrality scan | Node 22 | Checker tests in Standards Design; the App verifies each run |
| `repository-check`: types, unit tests, build and static checks | Node 22, Python 3.12, Bun 1.4.5 | `scripts/portability.test.mjs`: relocated checkout, missing Git, unknown commit; the Pilot 1 adapter tests |
| `browser-check`: the built app in Chromium | Node 22, Chromium | `scripts/e2e/portability.test.mjs`: relocated checkout and missing Playwright, when browser files change |
| `repository-jobs`: pull request text, file size, scheduled, manual and live smoke jobs | Node 22, Python 3.12, GitHub Actions | The unit tests of their scripts |
| `deploy`: the production app | Cloudflare Workers | The live smoke test after a change to a Production Path |

The GitHub workflows and the Cloudflare deployment cite `REC-A04-094`, which makes both services required platforms.

## Coverage

All runs use checker `3b139602bc7803a298740833e1b254ba05e54a0f`.

| Commit | Mode | Tracked | Scanned | Excluded | Blocking | Review |
| --- | --- | --- | --- | --- | --- | --- |
| `79aae5a`, before enforcing mode | report-only | 1625 | 571 | 1054 | 0 | 19 |
| `582eb6a`, enforcing mode | enforcing | 1625 | 571 | 1054 | 0 | 19 |
| `15e1cf0`, before this change | enforcing | 1625 | 571 | 1054 | 0 | 19 |
| This change | enforcing | 1628 | 574 | 1054 | 0 | 21 |

The change to enforcing mode replaced one scanned path with another: `.neutrality/binding.json` was removed and ADR 0054 was added. No exclusion changed in either step. The three paths added here are this record and two tests.

## Review items

The 18 items of [0050](0050-close-report-only-neutrality-gaps.md) keep their dispositions. None of the 21 is waived.

| Path | Disposition | Evidence |
| --- | --- | --- |
| `scripts/e2e/verify-recovery.mjs` | Isolated | Starts only `pdftotext`, a prerequisite named in its pull request. It is a manual check and does not run in CI |
| `scripts/portability.test.mjs` | Isolated | Starts `git`, `python3` and the current Node executable |
| `scripts/e2e/portability.test.mjs` | Isolated | Starts only the current Node executable |

- **Limits:** No other operating system or runtime version is claimed. The inspection tools in `scripts/inspection/` record their own offline environment and do not run in CI, so this profile claims nothing for them. The Python version comes from the runner image, so an image update can fail `verify` until this record is revised. This record does not claim conformance.
- **Alternatives:** Leaving `ubuntu-latest` was rejected, because it moved to a newer system without a change here. Claiming `ubuntu-26.04` was rejected, because the shared scan runs on `ubuntu-24.04`.
- **To undo:** Revert the pull request.
- **Tracking:** [Issue #384](https://github.com/Irvantri-Standards/standards-pageworks/issues/384)
