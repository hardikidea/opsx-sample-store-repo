#!/usr/bin/env bash
#
# app-repo/scripts/promote.sh
#
# Copy only approved specs/ or rules/ deltas to a branch in openspec-store,
# ready for a PR. NEVER copies artifacts/ or openspec/ (control plane is
# artifact-free, openspec/ is read-only projection).
#
# Usage:
#   scripts/promote.sh --from <delta-path> --change-id <id> [--message <msg>]
#
#   --from        Path to the approved delta (must be under specs/ or rules/,
#                 relative to app-repo root).
#   --change-id   Change identifier used for the promote branch name.
#   --message     Commit message (default: promote <change-id>).
#
# The delta is copied into openspec-store at the matching relative path on a
# `promote/<change-id>` branch. A PR must then be opened manually from that
# branch into openspec-store main.
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
STORE_ROOT="${OPSPEC_STORE_ROOT:-"$APP_ROOT/../openspec-store"}"

DELTA_PATH=""
CHANGE_ID=""
MESSAGE=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --from)       DELTA_PATH="${2:-}"; shift 2 ;;
    --change-id)  CHANGE_ID="${2:-}";  shift 2 ;;
    --message)    MESSAGE="${2:-}";    shift 2 ;;
    --store-root) STORE_ROOT="${2:-}"; shift 2 ;;
    -h|--help)
      sed -n '2,30p' "$SCRIPT_DIR/promote.sh"; exit 0 ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
done

if [[ -z "$DELTA_PATH" || -z "$CHANGE_ID" ]]; then
  echo "error: --from and --change-id are required" >&2; exit 2
fi

# Normalize delta path (relative, no leading slash).
DELTA_PATH="${DELTA_PATH#/}"
DELTA_PATH="${DELTA_PATH%/}"

# Guard: only specs/ or rules/ deltas may be promoted; NEVER artifacts/ or openspec/.
case "$DELTA_PATH" in
  specs/*)   TARGET_SUBDIR="specs" ;;
  rules/*)   TARGET_SUBDIR="rules" ;;
  artifacts/*|*/artifacts/*|artifacts|openspec/*|*/openspec/*|openspec)
    echo "error: refusing to promote $DELTA_PATH — control plane is artifact-free and openspec/ is read-only projection" >&2
    exit 3 ;;
  *)
    echo "error: --from must be under specs/ or rules/ (got '$DELTA_PATH')" >&2
    exit 2 ;;
esac

if [[ ! -e "$APP_ROOT/$DELTA_PATH" ]]; then
  echo "error: delta path does not exist: $APP_ROOT/$DELTA_PATH" >&2; exit 1
fi

if [[ ! -d "$STORE_ROOT/.git" ]]; then
  echo "error: openspec-store not found at $STORE_ROOT (set OPSPEC_STORE_ROOT)" >&2; exit 1
fi

BRANCH="promote/${CHANGE_ID}"
MESSAGE="${MESSAGE:-promote $CHANGE_ID}"

echo "promoting $DELTA_PATH -> openspec-store/$TARGET_SUBDIR/ on branch $BRANCH"

# Work directly in openspec-store (local). Create promote branch from main.
(
  cd "$STORE_ROOT"
  git fetch -q origin 2>/dev/null || true
  git checkout -q main 2>/dev/null || git checkout -q master 2>/dev/null || true
  git checkout -q -B "$BRANCH" 2>/dev/null || git checkout -b "$BRANCH"

  # Copy only the approved delta (specs/ or rules/) into the store.
  rsync -a --delete "$APP_ROOT/$DELTA_PATH/" "$STORE_ROOT/$TARGET_SUBDIR/${DELTA_PATH#*/}/" \
    || cp -r "$APP_ROOT/$DELTA_PATH/." "$STORE_ROOT/$TARGET_SUBDIR/${DELTA_PATH#*/}/"

  # Never allow artifacts into the store (belt and suspenders).
  if [[ -e "$STORE_ROOT/artifacts" ]]; then
    echo "error: artifacts/ appeared in openspec-store — aborting" >&2
    exit 1
  fi

  git add -A "$TARGET_SUBDIR/"
  if ! git diff --cached --quiet; then
    git -c user.email='architect@ops-local' -c user.name='Lead Solution Architect' \
      commit -q -m "promote(app-repo): $CHANGE_ID

$MESSAGE

Promoted from app-repo/$DELTA_PATH to openspec-store/$TARGET_SUBDIR/.
artifacts/ is intentionally never copied."
    echo "committed on branch $BRANCH in $STORE_ROOT"
  else
    echo "no changes to commit"
  fi

  echo "next: open a PR in openspec-store from branch $BRANCH into main, then"
  echo "      run: cd app-repo && ./scripts/sync.sh --check"
)
