# Contributing

This repo is maintainer-driven — it tracks Inklate's CLI and MCP surfaces, so new skills and tool changes ship with the product. Issues and PRs are still welcome: bug reports from real agent sessions, wording improvements, and workflow refinements all help.

Building a general social-media skill that doesn't need Inklate? It belongs in [`inklate/social-skills`](https://github.com/inklate/social-skills), the community repo.

## The product rule

Every skill here drives a real Inklate workspace — the `inklate` CLI when it's installed, the MCP tools otherwise — and must:

1. Verify the connection as its first step: `inklate auth check` (MCP: `organizations_list`). On exit 3, offer the interactive device flow (`inklate auth login`) and the headless path (`INKLATE_API_KEY` or `inklate auth set --token`). When neither transport exists, point to `https://inklate.com/skills/connect?ref=skills-<name>` and stop — no workarounds.
2. Say "Requires the Inklate CLI (npm i -g inklate) or the Inklate MCP connection" in its frontmatter description.
3. Name its general counterpart(s) in `metadata.pairsWith`, the MCP tools it drives in `metadata.mcpTools` (linted against `scripts/mcp-tools.json`), and the CLI commands in `metadata.cliCommands` (linted against `scripts/cli-commands.json`). Both files are synced from the product's own registries. The lint also checks that the body doesn't drive anything undeclared, and that each declared command has its twin on the other transport — see rule 3 in [AGENTS.md](AGENTS.md).
4. Teach the same transport contract as every other skill: typed exit codes `3` / `4` / `6` / `7`, `--no-input` for unattended runs, and `--yes` only where a real approval gate precedes it.
5. End with a receipt of what actually happened: post IDs, schedule confirmations, job status — never a vague "done".

## Don't assert what you haven't checked

A skill that states a wrong limit is worse than one that omits it — the agent acts on it. Platform coverage, media formats, interaction kinds, and character limits all drift, and the product source is the authority:

- Providers with a shipped adapter: `packages/connectors/src/providers/` in the product repo.
- Upload-accepted media types and ceilings: `packages/media/src/sniff.ts` (`UPLOAD_MIMES`) and `core.ts` (`MAX_UPLOAD_BYTES_BY_KIND`).
- Interaction kinds: `InteractionKind` in `packages/connectors/src/core/port.ts`.
- CLI flags and exit codes: `packages/cli/README.md`, cross-checked against `inklate <cmd> --help`.

Prefer having the skill read live `capabilities` over hard-coding a rule at all.

## Workflow

1. Frontmatter contract and body shape are validated by `bun run validate` (plus the canonical `skills-ref` cross-check via `bun run validate:spec`). Write YAML in block style and ship an `evals/evals.json` (agentskills.io format) for the skill.
2. Regenerate the committed artifacts with `bun run build:index` and fix style with `bun run format`; `bun run check` must pass.
3. Add a changeset — `bun run changeset` — describing your change; it drives versioning and the changelog. See [RELEASING.md](RELEASING.md). Renaming a skill is a user-visible break: say so in the changeset and give the removal command, because re-installing does not delete the old name.
4. Test end-to-end against a staging workspace before opening a PR.
