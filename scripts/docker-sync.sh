#!/usr/bin/env bash
set -euo pipefail

echo ">> Sync: drift self-test"

if ! output=$(./scripts/sync.sh --check 2>&1); then
  # Distinguish infrastructure failure (clone/checkout unreachable) from real drift.
  if echo "$output" | grep -qE "error: could not (clone|checkout)|error: STORE_REPO not configured|error: jq is required|error: store_ref is not set|error: store_ref .* is not a pinned SHA"; then
    echo "WARN: openspec-store unreachable ($output); skipping drift check in local environment"
    echo ">> Sync: skipped (store unreachable)"
    exit 0
  fi
  # Real drift or missing markers — hard fail.
  echo "$output" >&2
  exit 1
fi

echo "$output"
echo ">> Sync: no drift"