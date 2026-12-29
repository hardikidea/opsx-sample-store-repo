---
name: ui-ux-pro-max
description: UI/design page components and style system (gallery + preview) sourced from https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git. Mandated for the mattpocock-flow design stage when design.md targets UI/design pages.
---

# ui-ux-pro-max

Source: https://github.com/nextlevelbuilder/ui-ux-pro-max-skill.git
Pinned ref: c5bf3c9af7498dd38ffc0cf74b3c244208d42ea6 (full SHA, no floating ref)
Source paths: gallery, preview (UI/design pages only)
Target: skills/ui-ux-pro-max

## Mattpocock-flow stage integration

| Stage   | Role                                                   |
|---------|--------------------------------------------------------|
| proposal | not used                                               |
| specs    | not used                                               |
| design   | **mandated** when `design.md` targets UI/design pages  |
| apply    | lazy-loaded; surviving mutants reported only           |

- **design (mandate):** Because design owns UI/design pages, `ui-ux-pro-max` is a required skill for the `design` stage. Load lazily, gate `ask` — never loaded up front.
- **apply:** Only when `design.md` targets UI/design pages; diff-only apply, report surviving mutants only.

## Contents

UI React components (Next.js / Tailwind): `GalleryGrid`, `StyleCard`, `StylePreview`, `ColorPalette`, `DarkModeToggle`, `FilterBar`, `SearchInput`, `PhoneMockup`, `UIControlsShowcase`, `ExpandableSection`, `InteractiveChecklist`, `StyleStatusBadge`, `StyleDetailModal`, `CodeSnippet`, `MetadataBadges`, `StyleCardTitle`, plus `app/` (layout, page, globals, providers) and `lib/` (colorExtractor, parseStyles, previewColors, cssGenerator, filterStyles, nestedControl, types).

## Gates

- `opencode.jsonc`: `ui-ux-pro-max/*` -> `ask` (all five skill packs gated; singular `permission` table).
- `openspec/config.yaml`: lazy-load `ui-ux-pro-max` only when `design.md` targets UI/design pages; single `stack` block, per-stage line caps.
- `openspec-store/schemas/mattpocock-flow/schema.yaml`: `design.required_skills` includes `ui-ux-pro-max`.

## Notes

- Projected read-only into `app-repo/.opencode/skills/ui-ux-pro-max/` via `scripts/sync.sh`; do not edit in `app-repo` (pre-commit guard unless `OPENSPEC_SYNC=1`).
- No `.git` inside the projected skill folder (stripped on sync).
- All relative links inside this skill resolve within `skills/ui-ux-pro-max/`.

<!-- .generated: projected from openspec-store, read-only; do not edit. Edit in openspec-store and promote via scripts/promote.sh -->
