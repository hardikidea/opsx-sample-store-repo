#!/usr/bin/env bash
#
# app-repo/scripts/sync.sh
#
# Execution Plane sync script. Re-projects read-only OpenSpec artifacts from
# openspec-store (store_ref) into app-repo as relative symlinks (not copies).
#
# Usage:
#   scripts/sync.sh [--check] [--store-ref SHA] [--store-repo URL]
#
#   (no args)   Symlinks .opencode/rules, .opencode/skills,
#               openspec/schemas/openspec-flux to openspec-store@store_ref.
#               Requires OPENSPEC_SYNC=1 to overwrite projected paths.
#   --check     Sets OPENSPEC_SYNC=1, (re)creates symlinks, and runs a drift
#               self-test: projected symlinks must resolve to the exact
#               store_ref paths. Exits non-zero on drift or missing markers.
#   --store-ref / --store-repo  Override the pinned store ref/url for this run.
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
STORE_ROOT="${OPSPEC_STORE_ROOT:-"$APP_ROOT/../openspec-store"}"
LOCK_FILE="$APP_ROOT/opencode-sync-lock.json"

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

if ! command -v jq >/dev/null 2>&1; then
  echo "error: jq is required" >&2; exit 1
fi
if ! command -v python3 >/dev/null 2>&1; then
  echo "error: python3 is required" >&2; exit 1
fi

STORE_REF="${STORE_REF:-$(jq -r '.store_ref' "$LOCK_FILE")}"
STORE_REPO="${STORE_REPO:-$(jq -r '.store_url // empty' "$LOCK_FILE")}"
ARTIFACTS_ROOT="$(jq -r '.artifacts_root' "$LOCK_FILE")"

if [[ -z "$STORE_REF" || "$STORE_REF" == "null" ]]; then
  echo "error: store_ref is not set in $LOCK_FILE" >&2; exit 1
fi
if ! echo "$STORE_REF" | grep -E '^[0-9a-f]{40,64}$' >/dev/null; then
  echo "error: store_ref '$STORE_REF' is not a pinned SHA (no floating refs allowed)" >&2; exit 1
fi

PROJECTIONS=(
  ".opencode/rules|rules"
  ".opencode/skills|skills"
  "openspec/schemas/openspec-flux|schemas/openspec-flux"
)

# Print a relative path from $1 (a path inside app-repo) to $2 (a path anywhere).
relpath() {
  python3 - "$1" "$2" <<'PY'
import os, sys
print(os.path.relpath(sys.argv[2], os.path.dirname(os.path.abspath(sys.argv[1]))))
PY
}

reproject() {
  # Symlink a projected path to the matching path in openspec-store@store_ref.
  local target="$1" src="$2"
  if [[ "${OPENSPEC_SYNC:-0}" != "1" ]]; then
    echo "refusing to write projected path '$target' without OPENSPEC_SYNC=1" >&2
    exit 1
  fi

  if [[ ! -d "$STORE_ROOT/.git" ]]; then
    echo "error: openspec-store not found at $STORE_ROOT (set OPSPEC_STORE_ROOT)" >&2
    exit 1
  fi

  # Ensure openspec-store is checked out at the pinned store_ref.
  local current
  current="$(git -C "$STORE_ROOT" rev-parse HEAD 2>/dev/null || echo "")"
  if [[ "$current" != "$STORE_REF" ]]; then
    echo "checking out openspec-store to $STORE_REF ..."
    (cd "$STORE_ROOT" && git checkout -q "$STORE_REF" 2>/dev/null) \
      || { echo "error: could not checkout $STORE_REF in $STORE_ROOT" >&2; exit 1; }
  fi

  # Remove existing target (real dir, file, or stale symlink).
  rm -rf "$APP_ROOT/$target"

  # Parent directory must exist for the symlink.
  mkdir -p "$APP_ROOT/$(dirname "$target")"

  # Create a relative symlink so the workspace stays movable.
  local link_target
  link_target="$(relpath "$APP_ROOT/$target" "$STORE_ROOT/$src")"
  ln -s "$link_target" "$APP_ROOT/$target"
  echo "re-projected $target -> openspec-store/$src (symlink: $link_target)"
}

drift_self_test() {
  # Confirm each projected path is a symlink pointing at the correct store path.
  local drift=0

  for entry in "${PROJECTIONS[@]}"; do
    local target="${entry%%|*}"
    local src="${entry##*|}"

    if [[ ! -L "$APP_ROOT/$target" ]]; then
      echo "DRIFT: $target is not a symlink" >&2
      drift=1
      continue
    fi

    local actual expected
    actual="$(readlink "$APP_ROOT/$target")"
    expected="$(relpath "$APP_ROOT/$target" "$STORE_ROOT/$src")"
    if [[ "$actual" != "$expected" ]]; then
      echo "DRIFT: $target -> $actual (expected -> $expected)" >&2
      drift=1
    fi

    # Symlink must resolve (store file must exist).
    if [[ ! -e "$APP_ROOT/$target" ]]; then
      echo "DRIFT: $target is a broken symlink" >&2
      drift=1
    fi
  done

  # .generated markers must be present on all projected files (grep follows symlinks).
  while IFS= read -r -d '' f; do
    if ! grep -q ".generated" "$f"; then
      echo "MISSING .generated marker: $f" >&2
      drift=1
    fi
  done < <(find -L "$APP_ROOT/.opencode" "$APP_ROOT/openspec/schemas" -type f -print0 2>/dev/null)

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
      echo "OK: no drift; projected symlinks match openspec-store@$STORE_REF"
    else
      echo "FAIL: drift detected or missing .generated markers" >&2
      exit 1
    fi
    ;;
esac

exit 0
