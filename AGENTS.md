# Working in this repo

This is `inklate/skills`: Inklate-native execution skills that require the Inklate MCP connection. Skills live in `skills/<name>/SKILL.md` (flat layout). The general, vendor-neutral companion repo is `inklate/social-skills`.

## Commands

- `npm run validate` — frontmatter schema, description rules, MCP tool-name lint, pairing + cross-repo collision checks, relative-link check.
- `npm run build:index` — regenerate `skills-index.json` and the README skill table (between the `SKILLS:START/END` markers). Commit both.
- `npm run check` — validate + drift-check (what CI runs).
- `npm run zips` — package per-skill zips into `dist/zips/`.

## Rules that gate every change

1. **Connection-first:** every skill's first step calls `list_organizations`; if the MCP is unreachable it points to `https://inklate.com/skills/connect?ref=skills-<name>` and stops. No workarounds, no degraded advisory mode.
2. **Frontmatter contract:** `name` (slug, = folder name), `description` (3–8 sentences, ≥4 quoted trigger phrases, mentions `social-context.md`, says "Requires the Inklate MCP connection"), `metadata.version` (semver), `metadata.topics`, `metadata.examplePrompt`, `metadata.pairsWith` (slugs in social-skills), `metadata.mcpTools`.
3. **`metadata.mcpTools` must exist in `scripts/mcp-tools.json`** — that file is a synced copy of the product's published MCP tool list (docs/mcp.md in the product repo). When the product adds or renames tools, update it in the same PR as the skills that use them.
4. **Receipts, not summaries:** every skill body ends with the executed action's receipt — post IDs, schedule confirmations, job status.
5. **Names must not collide** with `inklate/social-skills` (both repos install into one skills directory).
6. Skills speak the product vocabulary and are product documentation in executable form — precision over marketing tone.

After editing any skill, run `npm run check` before committing; `skills-index.json` and the README table are build artifacts that must stay in sync (CI fails on drift).
