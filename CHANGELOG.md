# Changelog

## 0.0.1

### Patch Changes

- Spec-compliant tooling and release automation, mirrored from `inklate/social-skills`.

  **Added**

  - agentskills.io spec compliance: frontmatter hard limits (name ≤ 64, description ≤ 1024) and optional `license` / `compatibility`; `bun run validate:spec` cross-checks every skill against the canonical `skills-ref` validator.
  - Prettier (`bun run format` / `format:check`).
  - Generated Claude Code plugin manifests (`plugin.json` + `marketplace.json`) from a single version source, drift-checked in CI.
  - Per-skill `evals/evals.json` for all 6 skills.

  **Changed**

  - All skill frontmatter uses block-style YAML; every skill declares `license: MIT`.
  - CI runs Prettier and the spec cross-check, and drift-checks the plugin manifests. Releases are Changesets-driven with per-skill zips.

## 0.0.0

Initial release: 6 execution skills that drive the Inklate MCP.

- `inklate-setup` — connect + smoke test, channel inventory, capability rules
- `publish` — approved drafts → validated, published or scheduled posts
- `schedule-week` — a content plan → real scheduled placements across channels
- `preflight` — real per-channel validation with auto-applied fixes
- `inbox` — pull mentions/comments/DMs, triage, draft on-voice replies
- `analytics-review` — weekly retro from real metrics
