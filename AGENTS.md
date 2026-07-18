# Working in this repo

This is `inklate/skills`: Inklate-native execution skills that require the Inklate MCP connection. Skills live in `skills/<name>/SKILL.md` (flat layout). The general, vendor-neutral companion repo is `inklate/social-skills`.

## Commands

- `bun run validate` — frontmatter schema + agentskills.io hard limits (name ≤ 64, description ≤ 1024), description rules, MCP tool-name lint, pairing + cross-repo collision checks, relative-link resolution, and the eval-shape lint.
- `bun run validate:spec` — cross-check every skill with the canonical [`skills-ref`](https://github.com/agentskills/agentskills/tree/main/skills-ref) validator (via `uvx` when available; soft-skips otherwise). `validate` is the production gate.
- `bun run format` / `bun run format:check` — Prettier (write / check). Generated JSON, the README table, and CHANGELOG are excluded so their generators stay authoritative.
- `bun run build:index` — regenerate `skills-index.json`, the README skill table, and the Claude Code plugin manifests (`.claude-plugin/plugin.json` + `marketplace.json`). Commit them.
- `bun run check` — validate + validate:spec + format:check + drift-check (what CI runs).
- `bun run zips` — package per-skill zips into `dist/zips/`.
- `bun run changeset` / `bun run version` — Changesets: add a changeset for a change; apply pending changesets (bump `package.json` + CHANGELOG + manifests). See [RELEASING.md](RELEASING.md).

## Rules that gate every change

1. **Connection-first:** every skill's first step calls `list_organizations`; if the MCP is unreachable it points to `https://inklate.com/skills/connect?ref=skills-<name>` and stops. No workarounds, no degraded advisory mode.
2. **Frontmatter contract:** `name` (lowercase-hyphen slug ≤ 64 chars, = folder name), `description` (≤ 1024 chars; 3–8 sentences, ≥ 4 quoted trigger phrases, mentions `social-context.md`, says "Requires the Inklate MCP connection"), optional `license` / `compatibility` (agentskills.io spec fields), and `metadata.{version (semver), topics, examplePrompt, pairsWith (slugs in social-skills), mcpTools}`. Write YAML in **block style** — no flow arrays like `topics: [a, b]` — so the canonical `skills-ref` validator accepts it.
3. **`metadata.mcpTools` must exist in `scripts/mcp-tools.json`** — that file is a synced copy of the product's published MCP tool list (docs/mcp.md in the product repo). When the product adds or renames tools, update it in the same PR as the skills that use them.
4. **Receipts, not summaries:** every skill body ends with the executed action's receipt — post IDs, schedule confirmations, job status.
5. **Evals:** each skill ships `evals/evals.json` (agentskills.io format: `skill_name`, `evals[]` with `id` / `prompt` / `expected_output` / `assertions`). `bun run validate` lints their shape.
6. **Names must not collide** with `inklate/social-skills` (both repos install into one skills directory).
7. Skills speak the product vocabulary and are product documentation in executable form — precision over marketing tone.

After editing any skill, run `bun run check` before committing; `skills-index.json`, the README table, and the `.claude-plugin/` manifests are build artifacts that must stay in sync (CI fails on drift).
