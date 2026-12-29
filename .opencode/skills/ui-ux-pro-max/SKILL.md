---
name: ui-ux-pro-max
description: Open-source UI/design page components and style system (gallery + preview) from https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git. MIT License; no API key required. Mandated for the mattpocock-flow design stage when design.md targets UI/design pages.
---

# ui-ux-pro-max (open source)

Source: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git
Pinned ref: c5bf3c9af7498dd38ffc0cf74b3c244208d42ea6 (full SHA, no floating ref)
Source paths: gallery, preview (UI/design pages only)
Target: skills/ui-ux-pro-max
License: MIT License (fully open source — Basic Version)

## Open-source configuration (no API key)

- **Installation (open-source CLI, no vendor key):**
  - `npm install -g ui-ux-pro-max-cli` then `uipro init --ai opencode` (installs to `~/.config/opencode/skills/`)
  - Or one-shot: `npx ui-ux-pro-max-cli init --ai opencode` (no global install)
  - `uipro versions` / `uipro update` / `uipro init --offline` / `uipro init --dry-run` are supported
- **Design system generator (Python stdlib only, no network calls):**
  - `python3 scripts/search.py "<query>" --design-system -p "<project>"`
  - `python3 scripts/search.py "<query>" --design-system --tokens dtcg` (W3C Design Tokens JSON)
  - `python3 scripts/search.py "<query>" --design-system --tokens css` (CSS variables)
  - `--rtl` for Arabic/Hebrew/Persian; `--stack react|next|html-tailwind|vue|...` for stack-specific guidance
- **Offline / network-independent:** ordinary development and CI run without network; live catalog refresh is isolated and manual.
- **No `CONTEXT7_API_KEY` or any paid service** is required; all MCP servers remain disabled by default in `opencode.jsonc`.

## Features (open-source Basic Version)

| Item | Count |
|------|-------|
| Industry-specific reasoning rules | 194 |
| Searchable UI styles (51 active) | 80 |
| Color palettes (1:1 with product types) | 194 |
| Font pairings (Google Fonts) | 74 |
| Chart types | 25 |
| Tech stacks | 22 |
| UX guidelines | 141 |

Supported stacks (default HTML + Tailwind): React, Next.js, shadcn/ui, Vue, Nuxt.js, Nuxt UI, Angular, Laravel, Svelte, Astro, Three.js, JavaFX, WPF, WinUI 3, Avalonia, Uno Platform, UWP, SwiftUI, Jetpack Compose, React Native, Flutter.

## Mattpocock-flow stage integration

| Stage   | Role                                                   |
|---------|--------------------------------------------------------|
| proposal | not used                                               |
| specs    | not used                                               |
| design   | **mandated** when `design.md` targets UI/design pages  |
| apply    | lazy-loaded; surviving mutants reported only           |

- **design (mandate):** `ui-ux-pro-max` is a required skill for the `design` stage. Load lazily, gate `ask` — never loaded up front.
- **apply:** Only when `design.md` targets UI/design pages; diff-only apply, report surviving mutants only.

## Contents

UI React components (Next.js / Tailwind): `GalleryGrid`, `StyleCard`, `StylePreview`, `ColorPalette`, `DarkModeToggle`, `FilterBar`, `SearchInput`, `PhoneMockup`, `UIControlsShowcase`, `ExpandableSection`, `InteractiveChecklist`, `StyleStatusBadge`, `StyleDetailModal`, `CodeSnippet`, `MetadataBadges`, `StyleCardTitle`, plus `app/` (layout, page, globals, providers) and `lib/` (colorExtractor, parseStyles, previewColors, cssGenerator, filterStyles, nestedControl, types). Catalog data at `data/styles.csv`.

## Gates

- `opencode.jsonc`: `ui-ux-pro-max/*` -> `ask` (all five skill packs gated; singular `permission` table). MCP disabled by default.
- `openspec/config.yaml`: lazy-load `ui-ux-pro-max` only when `design.md` targets UI/design pages; single `stack` block, per-stage line caps.
- `openspec-store/schemas/mattpocock-flow/schema.yaml`: `design.required_skills` includes `ui-ux-pro-max`.

## Notes

- Projected read-only into `app-repo/.opencode/skills/ui-ux-pro-max/` via `scripts/sync.sh`; do not edit in `app-repo` (pre-commit guard unless `OPENSPEC_SYNC=1`).
- No `.git` inside the projected skill folder (stripped on sync).
- All relative links inside this skill resolve within `skills/ui-ux-pro-max/`.

<!-- .generated: projected from openspec-store, read-only; do not edit. Edit in openspec-store and promote via scripts/promote.sh -->
