# Working in this repo

This is `inklate/skills`: Inklate-native execution skills that drive the product through the **`inklate` CLI as their preferred transport**, with the Inklate MCP tools as the fallback. Skills live in `skills/<name>/SKILL.md` (flat layout). The general, vendor-neutral companion repo is `inklate/social-skills`.

**Vocabulary warning:** "skills" means two different things around here. In this repo it means _agent skills_ (`SKILL.md` files). In the Inklate CLI and MCP surface, `skills list` / `skills run` / `skills status` mean the product's _durable server-side workflows_ (e.g. `cross_platform_publish`). Never let the two blur in a skill body.

## Commands

- `bun run validate` — frontmatter schema + agentskills.io hard limits (name ≤ 64, description ≤ 1024), description rules, the tool lint (MCP tool names, CLI command addresses, body coverage, and twin symmetry), pairing + cross-repo collision checks, relative-link resolution, and the eval-shape lint.
- `bun run validate:spec` — cross-check every skill with the canonical [`skills-ref`](https://github.com/agentskills/agentskills/tree/main/skills-ref) validator (via `uvx` when available; soft-skips otherwise). `validate` is the production gate.
- `bun run format` / `bun run format:check` — Prettier (write / check). Generated JSON, the README table, and CHANGELOG are excluded so their generators stay authoritative.
- `bun run build:index` — regenerate `skills-index.json`, the README skill table, and the Claude Code plugin manifests (`.claude-plugin/plugin.json` + `marketplace.json`). Commit them.
- `bun run check` — validate + validate:spec + format:check + drift-check (what CI runs).
- `bun run zips` — package per-skill zips into `dist/zips/`.
- `bun run changeset` / `bun run version` — Changesets: add a changeset for a change; apply pending changesets (bump `package.json` + CHANGELOG + manifests). See [RELEASING.md](RELEASING.md).

## Rules that gate every change

1. **Connection-first:** every skill's first step is `inklate auth check` (MCP: `organizations_list`). On exit 3 it offers the interactive device flow (`inklate auth login`) and the headless path (`INKLATE_API_KEY` or `inklate auth set --token`); when neither transport exists at all it points to `https://inklate.com/skills/connect?ref=skills-<name>` and stops. No workarounds, no degraded advisory mode.
2. **Frontmatter contract:** `name` (lowercase-hyphen slug ≤ 64 chars, = folder name), `description` (≤ 1024 chars; 3–8 sentences, ≥ 4 quoted trigger phrases, mentions `social-context.md`, and says "Requires the Inklate CLI …" or "Requires the Inklate MCP connection"), optional `license` / `compatibility` (agentskills.io spec fields), and `metadata.{version (semver), topics, examplePrompt, pairsWith (slugs in social-skills), mcpTools, cliCommands}`. Write YAML in **block style** — no flow arrays like `topics: [a, b]` — so the canonical `skills-ref` validator accepts it.
3. **Both tool lists are linted against synced copies of the product's own surfaces:** `metadata.mcpTools` against `scripts/mcp-tools.json` (the published MCP tool list, `docs/mcp.md` in the product repo) and `metadata.cliCommands` against `scripts/cli-commands.json` (the CLI's command registry, `packages/cli/README.md`). When the product adds or renames either, update the synced file in the same PR as the skills that use it. Two further checks keep the frontmatter honest:
   - **Body coverage** — every `` `inklate <cmd>` `` the body invokes must be declared. Lines framed as a handoff ("hand off", "never run", "next command") are exempt, because naming another skill's command is not driving it.
   - **Twin symmetry** — one operation, two doors: a declared `posts create` requires `posts_create` and vice versa, since MCP is a real fallback and an undeclared tool there means the skill can't run. Genuinely one-sided operations (`auth *`, `mcp`, `api` on the CLI; `connections_*`, `billing_*` on MCP) have no twin and are skipped automatically.
4. **The transport contract is uniform.** Every skill's Transports block teaches the same typed exit codes — `3` auth, `4` refusal (machine-readable payload on stdout), `6` conflict, `7` rate limited but retryable — plus `--no-input` for unattended runs and `--yes` to carry an approval the user already gave. `--yes` transmits a decision; it never manufactures one, so it appears only after a real approval gate.
5. **Claims are verified against the product, not remembered.** Platform coverage, media formats, interaction kinds, and limits all drift. Six providers ship adapters today (LinkedIn, X, Mastodon, Instagram, Facebook, Threads); interactions are comments and mentions only; uploads accept jpg/jpeg/png/gif/webp and mp4/mov but not webm. Check the source before asserting any of it — a skill that lies costs more than a skill that omits.
6. **Receipts, not summaries:** every skill body ends with the executed action's receipt — post IDs, schedule confirmations, job status.
7. **Evals:** each skill ships `evals/evals.json` (agentskills.io format: `skill_name`, `evals[]` with `id` / `prompt` / `expected_output` / `assertions`). `bun run validate` lints their shape.
8. **Names must not collide** with `inklate/social-skills` (both repos install into one skills directory). Skill names are `resource-action` after the CLI's command groups, so a name doubles as a pointer into the CLI reference — except `inklate-setup`, which is an onboarding workflow spanning four command groups and is namespaced deliberately.
9. Skills speak the product vocabulary and are product documentation in executable form — precision over marketing tone.

After editing any skill, run `bun run check` before committing; `skills-index.json`, the README table, and the `.claude-plugin/` manifests are build artifacts that must stay in sync (CI fails on drift).
