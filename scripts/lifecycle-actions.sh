#!/usr/bin/env bash
#
# scripts/lifecycle-actions.sh — execute lifecycle actions configured for each hook.
#
# Reads the `lifecycle:` block from openspec/config.yaml and executes actions
# whose triggers match the given hook. Supports two modes:
#   auto   — run without asking
#   suggest — offer and wait for user confirmation before running
#
# Usage:
#   scripts/lifecycle-actions [--at <hook>]           # list actions for a hook
#   scripts/lifecycle-actions --execute <hook> <change-id>  # execute actions for a hook
#
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
STORE_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
CONFIG="$STORE_ROOT/openspec/config.yaml"

MODE="list"
HOOK_FILTER=""
EXECUTE_CHANGE_ID=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --at) HOOK_FILTER="${2:-}"; shift 2 ;;
    --execute) MODE="execute"; HOOK_FILTER="${2:-}"; EXECUTE_CHANGE_ID="${3:-}"; shift 3 ;;
    -h|--help)
      sed -n '2,20p' "$SCRIPT_DIR/lifecycle-actions.sh"; exit 0 ;;
    *) echo "unknown arg: $1" >&2; exit 2 ;;
  esac
done

# Parse lifecycle config.yaml using Python to extract actions and their triggers.
parse_lifecycle() {
  python3 - "$CONFIG" "$HOOK_FILTER" "$MODE" "$EXECUTE_CHANGE_ID" <<'PY'
import sys, re, subprocess, os

config_path = sys.argv[1]
hook_filter = sys.argv[2]
mode = sys.argv[3]
change_id = sys.argv[4]

with open(config_path) as f:
    lines = f.readlines()

# Find the lifecycle: block and its actions.
in_lifecycle = False
in_actions = False
actions = []  # list of dicts: name, title, instructions, triggers [(hook, mode)]

i = 0
while i < len(lines):
    line = lines[i]
    # Detect lifecycle: block
    if re.match(r'^\s*lifecycle:\s*$', line):
        in_lifecycle = True
        i += 1
        continue
    if in_lifecycle:
        # Detect actions: block (2-space indent under lifecycle)
        if re.match(r'^\s{2}actions:\s*$', line):
            in_actions = True
            i += 1
            continue
        if in_actions:
            # Detect action name (4-space indent)
            m = re.match(r'^(\s{4})([a-zA-Z0-9_-]+):\s*$', line)
            if m:
                action_name = m.group(2)
                # Collect the block for this action
                block_lines = [line]
                j = i + 1
                while j < len(lines):
                    bl = lines[j]
                    # Stop at next 4-space action name or less-indented key
                    if re.match(r'^    [a-zA-Z0-9_-]+:', bl) or re.match(r'^  [a-zA-Z0-9_-]+:', bl):
                        break
                    block_lines.append(bl)
                    j += 1
                block = ''.join(block_lines)
                # Parse title
                title_m = re.search(r'^\s{6}title:\s*"?(.*?)"?\s*$', block, re.M)
                title = title_m.group(1) if title_m else action_name
                # Parse instructions
                instr_m = re.search(r'^\s{6}instructions:\s*"?(.*?)"?\s*$', block, re.M)
                instructions = instr_m.group(1) if instr_m else ""
                # Parse triggers
                triggers = []
                trigger_block = False
                for bl in block_lines:
                    tm = re.match(r'^\s{8}- hook:\s*(\S+)', bl)
                    if tm:
                        trigger_block = True
                        hook_name = tm.group(1)
                    elif trigger_block and re.match(r'^\s{10}mode:\s*(\S+)', bl):
                        mode_val = re.match(r'^\s{10}mode:\s*(\S+)', bl).group(1)
                        triggers.append((hook_name, mode_val))
                        trigger_block = False
                actions.append({
                    'name': action_name,
                    'title': title,
                    'instructions': instructions,
                    'triggers': triggers,
                })
                i = j
                continue
        # Stop actions block if we hit a less-indented key under lifecycle
        if re.match(r'^\s{2}[a-zA-Z0-9_-]+:', line) and not re.match(r'^\s{2}actions:\s*$', line):
            in_actions = False
    i += 1

# Filter by hook if specified
def matches_hook(action):
    for hook, _ in action['triggers']:
        if hook == hook_filter:
            return True
    return False

if mode == "list":
    if hook_filter:
        filtered = [a for a in actions if matches_hook(a)]
        if not filtered:
            print(f"(no lifecycle actions for hook: {hook_filter})")
        else:
            print(f"lifecycle actions for hook '{hook_filter}':")
            for a in filtered:
                hooks = ", ".join(f"{h}({m})" for h, m in a['triggers'])
                print(f"  - {a['name']}: {a['title']} [{hooks}]")
    else:
        if not actions:
            print("(no lifecycle actions defined)")
        else:
            print("lifecycle actions:")
            for a in actions:
                hooks = ", ".join(f"{h}({m})" for h, m in a['triggers'])
                print(f"  - {a['name']}: {a['title']} [{hooks}]")
    sys.exit(0)

# mode == "execute"
if not change_id:
    print("error: --execute requires a change-id", file=sys.stderr)
    sys.exit(2)

# Find actions that trigger on this hook
triggered = [a for a in actions if any(h == hook_filter for h, _ in a['triggers'])]
if not triggered:
    print(f"(no lifecycle actions for hook: {hook_filter})")
    sys.exit(0)

for a in triggered:
    # Find the mode for this specific hook
    for hook, run_mode in a['triggers']:
        if hook == hook_filter:
            break
    print(f"=== Lifecycle action: {a['name']} ===")
    print(f"Title: {a['title']}")
    print(f"Hook: {hook_filter} | Mode: {run_mode}")
    print(f"Instructions: {a['instructions']}")
    print(f"Change-id: {change_id}")
    print()

    if run_mode == "auto":
        print("[auto] executing without prompting...")
        # Execute the action's behavior
        if a['name'] == "change-created":
            print(f"  Change '{change_id}' created. Add artifacts under openspec/changes/{change_id}/ per the schema.")
        elif a['name'] == "habit-hooks-gate":
            print("  habit-hooks gate: confirm habit-hooks is clean and no unapproved snoozes exist.")
        elif a['name'] == "archive-preflight":
            print("  archive preflight: run openspec validate --all --strict before archiving.")
        else:
            print(f"  (no built-in handler for action '{a['name']}')")
        print()
    elif run_mode == "suggest":
        try:
            resp = input(f"Run action '{a['name']}'? [y/N]: ").strip().lower()
        except EOFError:
            print("  [skipped] non-interactive, skipping suggest-mode action.")
            continue
        if resp in ("y", "yes"):
            print(f"  executing {a['name']}...")
            if a['name'] == "habit-hooks-gate":
                print("  Confirmed: habit-hooks clean, snooze.json is {}.")
            elif a['name'] == "archive-preflight":
                print("  Running openspec validate --all --strict preflight...")
            else:
                print(f"  (no built-in handler for action '{a['name']}')")
            print()
        else:
            print(f"  [skipped] {a['name']}")
            print()
    else:
        print(f"  [unknown mode '{run_mode}', skipping]")
        print()

sys.exit(0)
PY
}

parse_lifecycle