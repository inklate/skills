# Contributing

This repo is maintainer-driven — it tracks Inklate's MCP tool surface, so new skills and tool changes ship with the product. Issues and PRs are still welcome: bug reports from real agent sessions, wording improvements, and workflow refinements all help.

Building a general social-media skill that doesn't need Inklate? It belongs in [`inklate/social-skills`](https://github.com/inklate/social-skills), the community repo.

## The product rule

Every skill here requires the Inklate MCP connection and must:

1. Verify the connection as its first step (`list_organizations`), and point to `https://inklate.com/skills/connect?ref=skills-<name>` when absent — then stop, no workarounds.
2. Say "Requires the Inklate MCP connection" in its frontmatter description.
3. Name its general counterpart(s) in `metadata.pairsWith` and the tools it drives in `metadata.mcpTools` (validated against `scripts/mcp-tools.json`, which is synced from the product's published tool list).
4. End with a receipt of what actually happened: post IDs, schedule confirmations, job status — never a vague "done".

## Workflow

1. Frontmatter contract and body shape are validated by `bun run validate` (plus the canonical `skills-ref` cross-check via `bun run validate:spec`). Write YAML in block style and ship an `evals/evals.json` (agentskills.io format) for the skill.
2. Regenerate the committed artifacts with `bun run build:index` and fix style with `bun run format`; `bun run check` must pass.
3. Add a changeset — `bun run changeset` — describing your change; it drives versioning and the changelog. See [RELEASING.md](RELEASING.md).
4. Test end-to-end against a staging workspace before opening a PR.
