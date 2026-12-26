# 0059. Use the shared pull request description check

- **Status:** Accepted
- **Date:** 2026-12-26
- **Effective date:** When the PR introducing this record is squash-merged into `main`.
- **Amends:** [0031](0031-adopt-chatgpt-surface-registrations.md), only in which script applies its rules. The rules and dates stay.
- **Upstream:** [ADR 0005](https://github.com/Irvantri-Standards/standards-hub/blob/main/docs/adr/0005-share-the-pull-request-description-check.md) of Standards Hub. The Repository Owner chose identical copies on 2026-12-26.
- **Context:** Pageworks had a JavaScript version of the Python check in Standards Design. Every change to the rules had to be made twice. Standards Hub now owns one version.
- **Decision:**
  1. `scripts/pr_body_check.py` is an identical copy of the file in `standards-hub` at `705975f76d0bd8beff59539921d80f3ee0844189`. It replaces `scripts/pr-body-check.mjs` and is changed only there.
  2. `scripts/shared-checker.mjs` records its `SHA-256` digest. `npm run check:static` fails when the copy differs, apart from line endings.
  3. The Required Check keeps its name `pr-body-check`, its triggers and its access.
  4. `scripts/pr-body-check.test.mjs` tests the copy with the `AGENTS.md` of this repository. The rules themselves are tested in Standards Hub.
- **New here:** For pull requests opened from 2026-12-29, the check also requires a branch named `<type>/<issue-number>-<slug>` (`G01 §5.5.2`), with the types listed in `AGENTS.md`. Automation is exempt. The branch that GitHub creates with **Revert** does not have such a name, so the rollback guide says how to use a conforming branch.
- **Consequence:** The local check needs Python 3.12 instead of Node. A new version needs one R2 pull request here.
- **Alternatives:** A reusable workflow was rejected, because it would rename the Required Check and remove the local check.
- **To undo:** Revert the pull request.
- **Tracking:** [Issue #405](https://github.com/Irvantri-Standards/standards-pageworks/issues/405)
