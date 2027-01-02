#!/usr/bin/env bash
#
# scripts/openspec-validate.sh — validates changes and specs for structural
# issues (delta specs, task checkboxes, archive merge preflight, lifecycle config).
#
# Usage:
#   scripts/openspec-validate [--all --strict]
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STORE_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

# --- Extended validation (--all --strict) ---
validate_all_strict() {
  local fail=0

  echo "=== openspec validate --all --strict ==="
  echo ""

  # --- 1. Store structure (delegated to bin/openspec validate) ---
  echo "--- Store structure ---"
  "$STORE_ROOT/bin/openspec" validate --all --strict >/dev/null 2>&1 || {
    echo "error: store structure validation failed" >&2
    return 1
  }
  echo "OK: store structure clean"
  echo ""

  # --- 2. Change artifact structure ---
  echo "--- Change artifact structure ---"
  if [[ -d "$STORE_ROOT/openspec/changes" ]]; then
    for d in "$STORE_ROOT/openspec/changes"/*/; do
      [[ -d "$d" ]] || continue
      name="$(basename "$d")"
      [[ "$name" == "archive" ]] && continue

      echo "Change: $name"
      local change_fail=0
      for artifact in proposal.md spec.md design.md tasks.md change.json; do
        if [[ -f "$d/$artifact" ]]; then
          echo "  [x] $artifact"
        else
          echo "  [ ] $artifact (missing)"
          change_fail=1
        fi
      done

      # Validate change.json is valid JSON
      if [[ -f "$d/change.json" ]]; then
        if ! python3 -c "import json; json.load(open('$d/change.json'))" 2>/dev/null; then
          echo "  [error] change.json is not valid JSON"
          change_fail=1
        fi
      fi

      if [[ "$change_fail" -ne 0 ]]; then
        fail=1
      fi
      echo ""
    done
  else
    echo "(no active changes directory)"
    echo ""
  fi

  # --- 3. Budget compliance (proposal.md ≤150, design.md ≤250) ---
  echo "--- Budget compliance ---"
  if [[ -d "$STORE_ROOT/openspec/changes" ]]; then
    for d in "$STORE_ROOT/openspec/changes"/*/; do
      [[ -d "$d" ]] || continue
      name="$(basename "$d")"
      [[ "$name" == "archive" ]] && continue

      if [[ -f "$d/proposal.md" ]]; then
        local lines
        lines=$(wc -l < "$d/proposal.md")
        if [[ "$lines" -gt 150 ]]; then
          echo "error: $name/proposal.md exceeds 150-line budget ($lines lines)"
          fail=1
        else
          echo "OK: $name/proposal.md $lines lines (≤150)"
        fi
      fi

      if [[ -f "$d/design.md" ]]; then
        local lines
        lines=$(wc -l < "$d/design.md")
        if [[ "$lines" -gt 250 ]]; then
          echo "error: $name/design.md exceeds 250-line budget ($lines lines)"
          fail=1
        else
          echo "OK: $name/design.md $lines lines (≤250)"
        fi
      fi
    done
  fi
  echo ""

  # --- 4. Snooze emptiness ---
  echo "--- Snooze audit ---"
  local snooze_file="$STORE_ROOT/.habit-hooks/snooze.json"
  if [[ -f "$snooze_file" ]]; then
    local content
    content=$(cat "$snooze_file" | tr -d '[:space:]')
    if [[ "$content" == "{}" ]]; then
      echo "OK: $snooze_file is {} (empty on main)"
    else
      echo "error: $snooze_file is not empty — unapproved snoozes fail CI"
      fail=1
    fi
  else
    echo "error: $snooze_file missing — create it as {}"
    fail=1
  fi
  echo ""

  # --- 5. Mutation gate records for design.md targets ---
  echo "--- Mutation gate records ---"
  if [[ -d "$STORE_ROOT/openspec/changes" ]]; then
    for d in "$STORE_ROOT/openspec/changes"/*/; do
      [[ -d "$d" ]] || continue
      name="$(basename "$d")"
      [[ "$name" == "archive" ]] && continue

      if [[ -f "$d/design.md" && -f "$d/change.json" ]]; then
        if python3 -c "
import json, sys
d = json.load(open('$d/change.json'))
m = d.get('mutation', {})
score = m.get('score', 0)
threshold = m.get('threshold', 80)
if score < threshold:
    sys.exit(1)
" 2>/dev/null; then
          echo "OK: $name mutation gate passes (score ≥ threshold)"
        else
          echo "warn: $name mutation gate not yet met (design.md target — requires ≥80% mutants killed)"
        fi
      fi
    done
  fi
  echo ""

  if [[ "$fail" -ne 0 ]]; then
    echo "FAIL: openspec validate --all --strict not clean" >&2
    return 1
  fi
  echo "OK: openspec validate --all --strict clean"
  return 0
}

# --- Entry point ---
if [[ "${1:-}" == "--all" && "${2:-}" == "--strict" ]]; then
  validate_all_strict
else
  # Delegate to bin/openspec validate for basic checks
  "$STORE_ROOT/bin/openspec" validate "$@"
fi