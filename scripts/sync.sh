#!/usr/bin/env bash
#
# openspec-store/scripts/sync.sh
#
# Control Plane sync script.
#
# Usage:
#   scripts/sync.sh [--bump SKILL] [--check] [--fix]
#
#   (no args)   Re-project/copy upstream skills at pinned SHAs from lock.json
#               into skills/<name>/, strip .git, validate SKILL.md frontmatter
#               and relative links.
#   --bump SKILL   Bump the pinned SHA for SKILL to latest HEAD of its upstream
#                  repo and rewrite manifest.yaml + lock.json.
#   --check      Idempotent verification mode: exit non-zero if any SKILL.md
#                lacks valid YAML frontmatter (name:, description:) or contains
#                a broken relative link. Fails on invalid fixtures.
#   --fix        Best-effort repair of common frontmatter issues (dry-run safe).
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STORE_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
LOCK_FILE="$STORE_ROOT/lock.json"
MANIFEST_FILE="$STORE_ROOT/manifest.yaml"
SKILLS_DIR="$STORE_ROOT/skills"

MODE="sync"
BUMP_SKILL=""
FIX=0

while [[ $# -gt 0 ]]; do
  case "$1" in
    --bump) BUMP_SKILL="${2:-}"; MODE="bump"; shift 2 ;;
    --check) MODE="check" ; shift ;;
    --fix)   FIX=1        ; shift ;;
    -h|--help)
      sed -n '2,20p' "$SCRIPT_DIR/sync.sh"; exit 0 ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
done

if ! command -v python3 >/dev/null 2>&1; then
  echo "error: python3 is required for YAML/link validation" >&2
  exit 1
fi

# ---------------------------------------------------------------------------
# Helpers
# ---------------------------------------------------------------------------
sha_of() {
  # resolve ref to full sha (HEAD if ref missing/empty)
  local repo="$1" ref="${2:-}"
  local tmpdir
  tmpdir="$(mktemp -d)"
  if git -C "$tmpdir" ls-remote "$repo" "${ref:-HEAD}" 2>/dev/null | awk '{print $1}' | grep -E '^[0-9a-f]{40,64}$' >/dev/null 2>&1; then
    git -C "$tmpdir" ls-remote "$repo" "${ref:-HEAD}" 2>/dev/null | awk '{print $1}'
  else
    echo ""
  fi
  rm -rf "$tmpdir"
}

copy_skill() {
  # copy_skill NAME REPO REF SOURCE TARGET
  local name="$1" repo="$2" ref="$3" src="$4" tgt="$5"
  local work
  work="$(mktemp -d)"
  git clone --quiet --depth 1 "$repo" "$work/src" >/dev/null 2>&1
  (cd "$work/src" && git checkout -q "$ref" 2>/dev/null || true)
  rm -rf "$STORE_ROOT/$tgt"
  mkdir -p "$STORE_ROOT/$tgt"
  # IFS-friendly multi source path (comma separated)
  local IFS=,
  for s in $src; do
    s="$(echo "$s" | xargs)"
    if [[ -d "$work/src/$s" ]]; then
      cp -r "$work/src/$s/." "$STORE_ROOT/$tgt/"
    elif [[ -f "$work/src/$s" ]]; then
      cp -r "$work/src/$s" "$STORE_ROOT/$tgt/"
    else
      echo "warn: source path '$s' not found in $name (ref $ref)" >&2
    fi
  done
  unset IFS
  # strip .git from copied skills
  find "$STORE_ROOT/$tgt" -name .git -type d -prune -exec rm -rf {} + 2>/dev/null || true
  rm -rf "$work"
  echo "synced $name -> $tgt (@$ref)"
}

validate_skill_md() {
  # returns 0 if all SKILL.md under $1 are valid, non-zero on any invalid fixture
  local root="$1" fail=0
  while IFS= read -r -d '' f; do
    if ! python3 - "$f" <<'PY'
import sys, re
from pathlib import Path
p = Path(sys.argv[1])
text = p.read_text(encoding="utf-8", errors="replace")
# Valid YAML frontmatter: opening --- ... closing --- with name: and description:
m = re.match(r"^---\s*\n(.*?)\n---\s*\n", text, re.S)
if not m:
    print(f"INVALID frontmatter: {p}", file=sys.stderr); sys.exit(1)
fm = m.group(1)
if not re.search(r"(?m)^name:\s*\S", fm):
    print(f"MISSING name: in frontmatter: {p}", file=sys.stderr); sys.exit(1)
if not re.search(r"(?m)^description:\s*", fm):
    print(f"MISSING description: in frontmatter: {p}", file=sys.stderr); sys.exit(1)
# no broken relative links: [text](relative.md) must resolve next to the file
base = p.parent
for mm in re.finditer(r"\[([^\]]*)\]\(([^)]+)\)", text):
    link = mm.group(2)
    if link.startswith(("http://", "https://", "mailto:", "#")):
        continue
    # strip anchor/fragment
    link_path = link.split("#", 1)[0].split("?", 1)[0]
    if not link_path:
        continue
    target = (base / link_path)
    if not target.exists():
        print(f"BROKEN link '{link}' in {p} -> {target} not found", file=sys.stderr); sys.exit(1)
PY
    then
      fail=1
    fi
  done < <(find "$root" -name 'SKILL.md' -type f -print0)
  return $fail
}

# ---------------------------------------------------------------------------
# Modes
# ---------------------------------------------------------------------------
if [[ "$MODE" == "bump" ]]; then
  if [[ -z "$BUMP_SKILL" ]]; then
    echo "error: --bump requires a skill name" >&2; exit 2
  fi
  if ! command -v jq >/dev/null 2>&1; then
    echo "error: jq is required for --bump" >&2; exit 1
  fi
  ENTRY="$(jq -r ".lock.\"$BUMP_SKILL\"" "$LOCK_FILE")"
  if [[ "$ENTRY" == "null" || -z "$ENTRY" ]]; then
    echo "error: skill '$BUMP_SKILL' not in lock.json" >&2; exit 2
  fi
  REPO="$(jq -r ".lock.\"$BUMP_SKILL\".repo" "$LOCK_FILE")"
  NEW_SHA="$(sha_of "$REPO" "")"
  if [[ -z "$NEW_SHA" ]]; then
    echo "error: could not resolve HEAD for $REPO" >&2; exit 1
  fi
  jq ".lock.\"$BUMP_SKILL\".ref = \"$NEW_SHA\"" "$LOCK_FILE" > "$LOCK_FILE.tmp" && mv "$LOCK_FILE.tmp" "$LOCK_FILE"
  # bump manifest too
  python3 - "$MANIFEST_FILE" "$BUMP_SKILL" "$NEW_SHA" <<'PY'
import sys, re
path, skill, new_sha = sys.argv[1], sys.argv[2], sys.argv[3]
text = open(path, encoding="utf-8").read()
text = re.sub(rf"(  - name: {re.escape(skill)}\n(?:.{0,120}?\n)??    ref: )[0-9a-f]{{40}}", rf"\g<1>{new_sha}", text, count=1)
open(path, "w", encoding="utf-8").write(text)
PY
  echo "bumped $BUMP_SKILL to $NEW_SHA"
  # re-sync that skill at new sha
  INFO="$(jq -c ".lock.\"$BUMP_SKILL\"" "$LOCK_FILE")"
  NAME="$BUMP_SKILL"; REPO="$(echo "$INFO" | jq -r .repo)"
  REF="$(echo "$INFO" | jq -r .ref)"
  SRC="$(echo "$INFO" | jq -r .source_path)"
  TGT="$(echo "$INFO" | jq -r .target_path)"
  copy_skill "$NAME" "$REPO" "$REF" "$SRC" "$TGT"
  exit 0
fi

# sync / check: read lock.json and (re)project skills
if [[ "$MODE" == "sync" ]]; then
  if ! command -v jq >/dev/null 2>&1; then
    echo "error: jq is required for sync" >&2; exit 1
  fi
  jq -r '.lock | to_entries[] | "\(.key)\t\(.value.repo)\t\(.value.ref)\t\(.value.source_path)\t\(.value.target_path)"' "$LOCK_FILE" | \
  while IFS=$'\t' read -r name repo ref src tgt; do
    copy_skill "$name" "$repo" "$ref" "$src" "$tgt"
  done
fi

# Validation (always run in sync/check; required in check)
if [[ -d "$SKILLS_DIR" ]]; then
  echo "validating SKILL.md frontmatter + relative links under $SKILLS_DIR ..."
  if validate_skill_md "$SKILLS_DIR"; then
    echo "OK: all SKILL.md frontmatter valid, no broken relative links"
  else
    echo "FAIL: invalid SKILL.md fixture(s) found" >&2
    exit 1
  fi

  # Idempotency self-test: running --check again must exit 0 with no changes.
  if [[ "$MODE" == "check" ]]; then
    BEFORE="$(find "$SKILLS_DIR" -type f | sort | sha256sum)"
    validate_skill_md "$SKILLS_DIR" >/dev/null
    AFTER="$(find "$SKILLS_DIR" -type f | sort | sha256sum)"
    if [[ "$BEFORE" != "$AFTER" ]]; then
      echo "FAIL: --check modified the skills tree (not idempotent)" >&2; exit 1
    fi
    echo "OK: --check is idempotent"
  fi
else
  echo "warn: skills directory not found at $SKILLS_DIR (skills projected to .opencode/skills/ in destination repos)"
fi

# Validate schema.yaml structure (docs artifacts contract) — always run in --check
if [[ "$MODE" == "check" ]]; then
  SCHEMA_FILE="$STORE_ROOT/openspec/schemas/openspec-flux/schema.yaml"
  if [[ -f "$SCHEMA_FILE" ]]; then
    schema_fail=0
    grep -qE 'name: openspec-flux' "$SCHEMA_FILE" || { echo "FAIL: schema missing name: openspec-flux" >&2; schema_fail=1; }
    grep -qE 'artifacts:' "$SCHEMA_FILE" || { echo "FAIL: schema missing artifacts section" >&2; schema_fail=1; }
    for artifact in proposal specs design apply archive; do
      grep -qE "id: $artifact" "$SCHEMA_FILE" || { echo "FAIL: schema missing artifact: $artifact" >&2; schema_fail=1; }
    done
    if [[ "$schema_fail" -ne 0 ]]; then
      echo "FAIL: schema.yaml structure invalid (docs artifacts contract)" >&2; exit 1
    fi
    echo "OK: schema.yaml structure valid (docs artifacts contract)"
  else
    echo "warn: schema.yaml not found at $SCHEMA_FILE" >&2
  fi
fi

exit 0
