#!/usr/bin/env bash
# Opens (or comments on) a `regression` issue after a failed live smoke run on main.
# Called by .github/workflows/live-smoke.yml; rollback itself stays manual (docs/adr/0015).
#
# Needs: gh CLI, GH_TOKEN with issues:write, GH_REPO, GITHUB_SHA, RUN_URL.
# Optional: SMOKE_LOG (default /tmp/live-smoke.log), DRY_RUN=1 to print instead of calling GitHub.
set -euo pipefail

SHA="${GITHUB_SHA:?GITHUB_SHA is required}"
SHORT="${SHA:0:7}"
RUN_URL="${RUN_URL:?RUN_URL is required}"
LOG="${SMOKE_LOG:-/tmp/live-smoke.log}"
TITLE="Live smoke failed on main at ${SHORT}"

FAILURES="(no smoke log; the run failed before the smoke test started)"
if [ -f "$LOG" ]; then
  FAILURES="$(grep -E 'FAIL|Error|Timed out' "$LOG" | head -20 || true)"
  [ -n "$FAILURES" ] || FAILURES="$(tail -20 "$LOG")"
fi

BODY_FILE="$(mktemp)"
{
  echo "The live smoke test failed against production after commit \`${SHA}\` reached \`main\`."
  echo
  echo "- Failed run: ${RUN_URL}"
  echo "- Commit: https://github.com/${GH_REPO}/commit/${SHA}"
  echo
  echo "**Next:** follow [\`docs/rollback.md\`](https://github.com/${GH_REPO}/blob/main/docs/rollback.md). Merge nothing else to \`main\` until production is rolled back and the revert PR is merged."
  echo
  echo "<details><summary>Failing checks</summary>"
  echo
  echo '```text'
  printf '%s\n' "$FAILURES"
  echo '```'
  echo
  echo "</details>"
} > "$BODY_FILE"

if [ "${DRY_RUN:-0}" = "1" ]; then
  echo "DRY RUN — would create or update: ${TITLE}"
  cat "$BODY_FILE"
  exit 0
fi

EXISTING="$(gh issue list --state open --label regression --search "${SHORT} in:title" --json number --jq '.[0].number // empty')"
if [ -n "$EXISTING" ]; then
  gh issue comment "$EXISTING" --body "Live smoke failed again on \`${SHORT}\`: ${RUN_URL}"
  echo "Commented on regression issue #${EXISTING}"
else
  gh issue create --title "$TITLE" --label regression --body-file "$BODY_FILE"
fi
