#!/usr/bin/env bash
# Publish the log location for later summary and evidence steps in this job.
set -eu
key=$1
shift
log=$(mktemp "${RUNNER_TEMP:?runner storage required}/pageworks.XXXXXXXX")
printf '%s=%s\n' "$key" "$log" >> "${GITHUB_ENV:?}"
set +e
"$@" 2>&1 | tee "$log"
status=("${PIPESTATUS[@]}")
if (( status[1] )); then
  echo "::error::Incomplete $key capture (tee exit ${status[1]})" >&2
fi
if (( status[0] )); then exit "${status[0]}"; fi
exit "${status[1]}"
