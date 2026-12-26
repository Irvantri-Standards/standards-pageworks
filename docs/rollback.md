# Rollback runbook

What to do when a deploy to production is bad: the live smoke test failed (an issue labelled `regression` opens automatically), or someone reports a break. Rollback is manual ([ADR 0015](adr/0015-manual-rollback.md)). The Owner runs it.

Production: `https://standards-pageworks.haryirfantri.workers.dev/` · Worker: `standards-pageworks`

## 1. Confirm and freeze

1. Check which commit production serves: open `/build-info.json` on the production URL and note `sha`.
2. Confirm the break, in a browser or from the failed smoke run linked in the `regression` issue.
3. **Declare the Merge Freeze (`G02 §5.6.1`):** comment on the `regression` issue that the Merge Freeze has started, and **merge nothing else to `main` until step 4 is done.** Every merge to `main` redeploys `main`, which still contains the bad change.

## 2. Roll production back (seconds)

Pick the deployment **before** the bad one. Production deploys and PR Previews are listed separately, so the list below only holds `main` deploys.

**Dashboard:** Workers & Pages → `standards-pageworks` → **Deployments** → on the last good version, the three-dot menu → **Rollback**.

**CLI** (run from the repo root so `wrangler.jsonc` supplies the Worker name; needs `npx wrangler login` with access to the account):

```bash
npx wrangler deployments list        # take the deploy before the bad one
npx wrangler rollback <version-id> --message "Rollback: #<regression issue>"
```

Always pass the version ID. To match a version to a commit, compare deploy times with `git log`, or read "Current Version ID" in that commit's Workers Builds log (linked from its **Workers Builds** check on GitHub).

## 3. Verify the rollback

1. `/build-info.json` now shows the last good `sha`. Cloudflare's network can take a short while to switch over everywhere.
2. Run the workflow **Live deployment smoke test** on `main` with **Skip waiting for commit SHA match** selected. It tests whatever is live.

   **On the GitHub website:** Actions → **Live deployment smoke test** → **Run workflow**, select the option, then **Run workflow**.

   **With the `gh` CLI:**

   ```bash
   gh workflow run live-smoke.yml -f skip_sha_wait=true
   ```

3. Comment on the `regression` issue: rolled back to which version and commit, smoke result.

## 4. Make `main` match production again

Open a pull request into `main` that reverts the bad merge commit. Fill in the pull request template, with `Refs #<regression issue>`. `pr-body-check` fails without the completed template, and from 2026-12-29 also when the branch is not named `fix/<issue#>-revert-<short-sha>` (`G01 §5.5.2`). If you open it yourself, write `Platform: human author`.

**From a phone:** ask an agent session to open this pull request. The rollback in production stays yours, and the merge needs your authorization.

**On the GitHub website:** open the merged pull request and select **Revert**. GitHub makes a branch that starts with `revert-`, which the check refuses. Do not create that pull request. Open the new branch in the branch menu, type `fix/<issue#>-revert-<short-sha>` there to create a branch from it, and open the pull request from that one.

**With Git and the `gh` CLI:**

```bash
git switch -c fix/<issue#>-revert-<short-sha> origin/main
git revert <bad merge commit sha>
git push -u origin HEAD
gh pr create --title "revert: <original PR title>" --body-file <completed template>
```

Merge it once `verify` and `e2e` pass. Its deploy restores the same code as the rollback, and the freeze from step 1 ends; record the end of the Merge Freeze in a comment on the `regression` issue (`G02 §5.6.1`). Live smoke runs after merge when the revert touches app files, `wrangler.jsonc` or the smoke workflow; otherwise run it as in step 3.

## 5. Fix forward

Fix the cause in a new PR through the normal flow, with a test that would have caught it. That PR closes the `regression` issue.

## What a rollback cannot undo

- **Data in users' browsers.** All app data lives in each browser's `localStorage`. If the bad version wrote data in a new or changed format, the older version may not read it. Treat that as a fix-forward incident, and say so in the `regression` issue.
- **Open pages and the service worker.** Pages loaded before the rollback can still ask for the bad version's files, and the offline service worker updates on a later visit. A reload fixes it for users.
- **Versions older than the last 100 deploys** can't be rolled back to.
