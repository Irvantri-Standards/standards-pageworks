# 0058. Use the shared file-size checker

- **Status:** Accepted
- **Date:** 2026-12-26
- **Effective date:** When the PR introducing this record is squash-merged into `main`.
- **Upstream:** the [contract](https://github.com/Irvantri-Standards/standards-design/blob/main/07_Documentation/99_Plans/specs/2026-12-25-file-maintainability-contract.md) of the shared checker, which records that the Repository Owner chose identical copies on 2026-12-25.
- **Context:** Three repositories each kept their own version of the file-size checker. Standards Hub now owns one version, and Array Framework and Standards Design already use it. The comparison in [issue #398](https://github.com/Irvantri-Standards/standards-pageworks/issues/398) found one difference, which the contract intends.
- **Decision:**
  1. `scripts/file_maintainability.py` is an identical copy of the file in `standards-hub` at `22a33539c82c4e66f49b4ea30aa163ed929ef122`. It is changed only there.
  2. `scripts/shared-checker.mjs` records the `SHA-256` digest and the commit. `npm run check:static` fails when the copy differs, apart from line endings, or when the workflow is pinned to another commit.
  3. The report on pull requests comes from the shared workflow at the same commit. The policy, exclusions and starting inventory stay in this repository.
- **Consequence:** The local command stays the same and works offline. It now always scans this repository. Before, a start inside another repository gave an empty report for that one. A report that cannot be made now fails its job, which earlier passed. The job is not a Required Check, so it does not block a merge. A new version needs one R2 pull request here.
- **Alternatives:** Running the checker only from Standards Hub was rejected, because contributors would lose the local command.
- **To undo:** Revert the pull request.
- **Tracking:** [Issue #398](https://github.com/Irvantri-Standards/standards-pageworks/issues/398)
