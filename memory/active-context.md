objectives:

- Configure naming-analyzer skill in openspec-store and wire for code-review
- Commit + push both repos
- Revalidate hooks + rules after push

blockers:

- none

progress:

- read naming-analyzer skill from softaworks/agent-toolkit README.md + SKILL.md
- added naming-analyzer to openspec-store manifest.yaml + lock.json at pinned SHA 3027f20f...
- synced naming-analyzer into openspec-store/skills/naming-analyzer/ (README.md + SKILL.md)
- committed openspec-store fc29560, pushed origin/master
- updated opsx-sample-store-repo openspec/config.yaml store_ref to fc295600...
- created naming-analyzer symlinks in .opencode/skills/, .claude/skills/, .codex/skills/
- added naming-analyzer to opsx-sample-store-repo AGENTS.md as code-review skill (lazy, ask-gated)
- prettier/eslint/habit-hooks/vitest all previously validated and passing

pending:

- commit + push opsx-sample-store-repo
- revalidate drift check + hooks post-push

last updated: 2026-12-31
