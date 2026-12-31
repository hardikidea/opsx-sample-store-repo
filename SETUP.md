# ⚙️ Setup — opsx-sample-store-repo (Execution Plane)

Projects `rules/`, `skills/`, and `schemas/openspec-flux/` from `openspec-store` as read-only. All schema/rule/skill changes originate in `openspec-store` and are promoted here via PR → re-sync.

---

## 📊 Stats

| Step                        | Command                                                      |
| --------------------------- | ------------------------------------------------------------ |
| 1️⃣ Clone both repos         | `git clone ... && git clone ...`                             |
| 2️⃣ Install pre-commit guard | `ln -s ... && chmod +x ...`                                  |
| 3️⃣ Re-project artifacts     | `OPENSPEC_SYNC=1 ./scripts/sync.sh --check`                  |
| 4️⃣ Install deps + tests     | `npm install && npm test`                                    |
| 5️⃣ Verify OpenSpec CLI      | `bin/openspec --version`                                     |
| 6️⃣ Run habit-hooks          | `bin/habit-hooks check`                                      |
| 7️⃣ opsx-flux commands       | `/opsx-flux-explorer → ... → /opsx-flux-archive`             |
| 8️⃣ Promote                  | `./scripts/promote.sh --from specs/spec.md --change-id <id>` |

![Steps](https://img.shields.io/badge/setup-8%20steps-blue)
![Tests](https://img.shields.io/badge/tests-11-green)

---

## 📋 Prerequisites

- `git`
- `node` >= 20
- `npm`
- `python3` and `jq` (for `scripts/sync.sh --check`)

---

## 1️⃣ Clone both repos side by side

```bash
git clone git@github.com:hardikidea/openspec-store.git ../openspec-store
git clone git@github.com:hardikidea/opsx-sample-store-repo.git
cd opsx-sample-store-repo
```

## 2️⃣ Install the pre-commit guard

```bash
ln -s ../../.githooks/pre-commit .git/hooks/pre-commit
chmod +x .git/hooks/pre-commit
```

Blocks edits to `.opencode/` and `openspec/schemas/` unless `OPENSPEC_SYNC=1`,
runs prettier, eslint, and habit-hooks on commit.

## 3️⃣ Re-project read-only artifacts from openspec-store

```bash
OPENSPEC_SYNC=1 ./scripts/sync.sh --check \
  --store-ref <STORE_SHA> \
  --store-repo <openspec-store-url>
```

Re-projects `.opencode/rules`, `.opencode/skills`, and
`openspec/schemas/openspec-flux` from `openspec-store@<STORE_SHA>`, then runs a
drift self-test. `STORE_SHA` must be a full 40-char SHA (recorded in
`opencode-sync-lock.json`).

## 4️⃣ Install dependencies and run tests

```bash
npm install
npm test
```

Runs vitest over `src/**/*.test.ts`. All 11 math tests must pass.

## 5️⃣ Verify OpenSpec CLI

```bash
bin/openspec --version
bin/openspec schema validate openspec/schemas/openspec-flux/schema.yaml
```

## 6️⃣ Run habit-hooks

```bash
bin/habit-hooks check --config .habit-hooks/config.toml
```

Verifies `snooze.json == {}`, scans `src/` and `artifacts/changes/` for stale
markers, implicit `any`, and functions over 50 lines.

## 7️⃣ opsx-flux commands (run in order)

```bash
/opsx-flux-explorer   # research + grill; zero open questions
/opsx-flux-propose    # proposal.md ≤150, spec.md, design.md ≤250, tasks
/opsx-flux-apply      # TDD → habit-hooks → habit-hooks-review → stryker ≥80% → commit
/opsx-flux-archive    # review → docs → merge → archive → validate
```

Each command ends with a handoff; type the next explicitly.

## 8️⃣ Promote a change (execution plane → control plane)

```bash
./scripts/promote.sh --from specs/spec.md --change-id <id>
```

Copies only `specs/` or `rules/` deltas (never `artifacts/`) to `openspec-store`.
Open a PR, merge, then re-sync:

```bash
OPENSPEC_SYNC=1 ./scripts/sync.sh --check
```

---

## 🔒 Integrity rules

- `.opencode/`, `openspec/schemas/`, and projected paths are read-only. Edit in `openspec-store` and promote.
- `.habit-hooks/snooze.json` must be `{}` on `main`.
- `store_ref` in `opencode-sync-lock.json` and `openspec/config.yaml` must match `openspec-store` HEAD.
- Mutation testing (stryker) is scoped to `design.md` targets only, threshold ≥80%.

---
