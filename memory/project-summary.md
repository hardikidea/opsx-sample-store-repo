goals:

- execution plane for OpenSpec workspace
- store_ref pinned SHA, no floating refs

workflows:

- /opsx-flux-explorer → propose → apply → archive
- sync.sh --check drift self-test

constraints:

- .opencode/ and openspec/ read-only
- snooze.json = {} on main
- no edits in projected paths unless OPENSPEC_SYNC=1
