#!/usr/bin/env bash
# Draft tool: rebuilds the execution environment for Pilot 1 run PAGEWORKS-PILOT1-200 on a Linux x86_64 host. Not an accepted harness.
# Usage: setup-environment.sh <work dir>   (creates <work dir>/subj, <work dir>/node22; prints the paths to use)
set -euo pipefail
W=${1:?work dir}; mkdir -p "$W"; cd "$W"
SUBJECT=5370befa4c5236036cdce9fa3c8fe098252de9cf
# 1. Node 22.24.0, checked against the published checksum.
mkdir -p node22 && cd node22
curl -sSfO https://nodejs.org/dist/v22.24.0/SHASUMS256.txt
curl -sSfO https://nodejs.org/dist/v22.24.0/node-v22.24.0-linux-x64.tar.xz
grep ' node-v22.24.0-linux-x64.tar.xz$' SHASUMS256.txt | sha256sum -c -
mkdir -p x && tar -xJf node-v22.24.0-linux-x64.tar.xz -C x; cd ..
NODE_BIN="$PWD/node22/x/node-v22.24.0-linux-x64/bin"
"$NODE_BIN/node" --version | grep -qx v22.24.0
# 2. The approved subject, built once in a separate worktree (run from a pageworks checkout).
git worktree add --detach "$W/subj" "$SUBJECT"
(cd "$W/subj" && test "$(git rev-parse HEAD)" = "$SUBJECT" && bun install --frozen-lockfile && PATH="$NODE_BIN:$PATH" bun run build)
# 3. Browser probes need Playwright with Chromium 156.0.8078.79 and pdf-lib 1.17.1 (already in the subject's node_modules).
echo "Set PATH=$NODE_BIN:\$PATH and NODE_PATH to a global node_modules that has playwright. tsx 4.23.15 comes from the subject."
echo "Validator runtime: Python 3.13.17 with jsonschema 4.26.0, jsonschema-specifications 2025.9.1, referencing 0.37.0, rpds-py 2026.9.1 and attrs 26.1.0 (see scripts/inspection/README.md); validate.py rejects any other versions."
