# 0054. Run the shared neutrality scan in enforcing mode

- **Status:** Accepted
- **Date:** 2026-12-25
- **Effective date:** When the PR introducing this record is squash-merged into `main`.
- **Context:** [ADR 0053](0053-shared-report-only-neutrality-check.md) added the shared scan in report-only mode. The [trial report](https://github.com/Irvantri-Standards/standards-design/issues/388#issuecomment-8061797927) found no missing or unexplained result. Standards Design set the enforcing mode in its trust manifest under [REC-A04-113](https://github.com/Irvantri-Standards/standards-design/blob/9c90f210cc95416390e86e14381c3eae8eddfeb3/05_Records/REC-A04-113_Enforcing-Neutrality-Mode-Decision.md).
- **Decision:**
  1. The `shared-neutrality` job pins the workflow commit that reads the enforcing manifest. The job fails on an unwaived blocking finding, an incomplete scan or a failed `verify`.
  2. The Independent Neutrality Check of `H01 (v3.1.0) §5.10.7` is `standards-neutrality`, published by the GitHub App `standards-neutrality` (ID `6388447`). It is additional to the Required Checks and replaces none.
  3. The report-only `neutrality` job and `.neutrality/binding.json` are removed. A pull request could edit that job.
  4. The `H01` target moves to v3.1.0. No other target changes.
- **Not decided:** The check stays advisory until the Repository Owner adds a ruleset that requires it. Before that, a failure does not block a merge.
- **Limits:** The scan runs on pull requests, not on pushes to `main`. A pull request opened by a workflow gets no result until a person selects **Approve workflows to run**. The checker covers `ubuntu-24.04` with Node 22. If the App or its Cloudflare Worker is unavailable, no result appears.
- **Alternatives:** Keeping the old job next to the new one was rejected: its mode no longer matches the profile, so every report would be incomplete.
- **To undo:** Revert the pull request, and set the App back to the earlier trust manifest.
- **Tracking:** [Standards Design #388](https://github.com/Irvantri-Standards/standards-design/issues/388)
