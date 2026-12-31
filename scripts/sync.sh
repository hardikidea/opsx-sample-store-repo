#!/usr/bin/env bash
#
# app-repo/scripts/sync.sh
#
# Execution Plane sync script. Re-projects read-only OpenSpec artifacts from
# openspec-store (store_ref) into app-repo and runs a drift self-test.
#
# Usage:
#   scripts/sync.sh [--check] [--store-ref SHA] [--store-repo URL]
#
#   (no args)   Re-project rules/, skills/, schemas/openspec-flux/ from
#               openspec-store at store_ref (recorded in opencode-sync.lock.json).
#               Requires OPENSPEC_SYNC=1 to overwrite projected paths.
#   --check     Sets OPENSPEC_SYNC=1, re-projects from store_ref, and runs a
#               drift self-test: after re-projection, the projected trees must
#               match store_ref content exactly (no drift). Exits non-zero on
#               drift or on invalid projected fixtures.
#   --store-ref / --store-repo  Override the pinned store ref/url for this run.
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LOCK_FILE="$APP_ROOT/opencode-sync.lock.json"

MODE="sync"
STORE_REF=""
STORE_REPO=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --check)   MODE="check" ; shift ;;
    --store-ref)   STORE_REF="${2:-}";   shift 2 ;;
    --store-repo)  STORE_REPO="${2:-}";  shift 2 ;;
    -h|--help)
      sed -n '2,22p' "$SCRIPT_DIR/sync.sh"; exit 0 ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
done

if [[ "$MODE" == "check" ]]; then
  export OPENSPEC_SYNC=1
fi

# Resolve pinned refs from opencode-sync.lock.json (no floating refs).
if ! command -v jq >/dev/null 2>&1; then
  echo "error: jq is required" >&2; exit 1
fi

STORE_REF="${STORE_REF:-$(jq -r '.store_ref' "$LOCK_FILE")}"
STORE_REPO="${STORE_REPO:-$(jq -r '.store_url // empty' "$LOCK_FILE")}"
ARTIFACTS_ROOT="$(jq -r '.artifacts_root' "$LOCK_FILE")"

if [[ -z "$STORE_REF" || "$STORE_REF" == "null" ]]; then
  echo "error: store_ref is not set in $LOCK_FILE" >&2; exit 1
fi
# Reject floating refs (must be a full SHA, 40 or 64 chars for SHA-1/SHA-256).
if ! echo "$STORE_REF" | grep -E '^[0-9a-f]{40,64}$' >/dev/null; then
  echo "error: store_ref '$STORE_REF' is not a pinned SHA (no floating refs allowed)" >&2; exit 1
fi

PROJECTIONS=(
  ".opencode/rules|rules"
  ".opencode/skills|skills"
  "openspec/schemas/openspec-flux|schemas/openspec-flux"
)

reproject() {
  # Re-project a path from a temporary checkout of openspec-store at store_ref.
  local target="$1" src="$2"
  if [[ "${OPENSPEC_SYNC:-0}" != "1" ]]; then
    echo "refusing to write projected path '$target' without OPENSPEC_SYNC=1" >&2
    exit 1
  fi
  local work
  work="$(mktemp -d)"
  if [[ -n "$STORE_REPO" ]]; then
    git clone --quiet --depth 1 "$STORE_REPO" "$work/store" >/dev/null 2>&1 \
      || { echo "error: could not clone $STORE_REPO" >&2; rm -rf "$work"; exit 1; }
    (cd "$work/store" && git checkout -q "$STORE_REF" 2>/dev/null) \
      || { echo "error: could not checkout $STORE_REF" >&2; rm -rf "$work"; exit 1; }
  else
    echo "error: STORE_REPO not configured; cannot re-project" >&2; rm -rf "$work"; exit 1
  fi
  rm -rf "$APP_ROOT/$target"
  mkdir -p "$APP_ROOT/$target"
  cp -r "$work/store/$src/." "$APP_ROOT/$target/"
  find "$APP_ROOT/$target" -name .git -type d -prune -exec rm -rf {} + 2>/dev/null || true
  rm -rf "$work"
  echo "re-projected $target from openspec-store@$STORE_REF"
}

drift_self_test() {
  # Confirm projected trees match store_ref content exactly (no drift).
  local work
  work="$(mktemp -d)"
  git clone --quiet --depth 1 "$STORE_REPO" "$work/store" >/dev/null 2>&1 \
    || { echo "error: could not clone $STORE_REPO for drift self-test" >&2; rm -rf "$work"; exit 1; }
  (cd "$work/store" && git checkout -q "$STORE_REF" 2>/dev/null) \
    || { echo "error: could not checkout $STORE_REF for drift self-test" >&2; rm -rf "$work"; exit 1; }

  local drift=0
  for entry in "${PROJECTIONS[@]}"; do
    local target="${entry%%|*}"
    local src="${entry##*|}"
    local a b
    a="$(cd "$APP_ROOT/$target" 2>/dev/null && find . -type f | sort | xargs sha256sum 2>/dev/null | sha256sum)" || true
    b="$(cd "$work/store/$src" 2>/dev/null && find . -type f | sort | xargs sha256sum 2>/dev/null | sha256sum)" || true
    if [[ "$a" != "$b" ]]; then
      echo "DRIFT detected in $target (projected tree differs from openspec-store@$STORE_REF/$src)" >&2
      drift=1
    fi
  done

  # .generated markers must be present on all projected files.
  while IFS= read -r -d '' f; do
    if ! grep -q ".generated" "$f"; then
      echo "MISSING .generated marker: $f" >&2
      drift=1
    fi
  done < <(find "$APP_ROOT/.opencode" "$APP_ROOT/openspec/schemas" -type f -print0 2>/dev/null)

  rm -rf "$work"
  return $drift
}

case "$MODE" in
  sync)
    if [[ "${OPENSPEC_SYNC:-0}" != "1" ]]; then
      echo "will not overwrite projected paths; run with --check (sets OPENSPEC_SYNC=1)" >&2
      exit 0
    fi
    for entry in "${PROJECTIONS[@]}"; do
      reproject "${entry%%|*}" "${entry##*|}"
    done
    ;;
  check)
    for entry in "${PROJECTIONS[@]}"; do
      reproject "${entry%%|*}" "${entry##*|}"
    done
    echo "running drift self-test against openspec-store@$STORE_REF ..."
    if drift_self_test; then
      echo "OK: no drift; projected trees match openspec-store@$STORE_REF"
    else
      echo "FAIL: drift detected or missing .generated markers" >&2
      exit 1
    fi
    ;;
esac

exit 0
