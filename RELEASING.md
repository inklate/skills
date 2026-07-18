# Releasing

Versioning and releases run on [Changesets](https://github.com/changesets/changesets). The repo is one versioned unit (`@inklate/skills`); that version drives the Claude Code plugin manifests (`.claude-plugin/plugin.json` + `marketplace.json`).

> Per-skill `metadata.version` is separate — it's each skill's own content version. Bump it in the skill's `SKILL.md` when you meaningfully change that skill.

## The everyday flow

1. **Make your change** (add or edit a skill, fix tooling, etc.).
2. **Add a changeset** describing it:
   ```sh
   bun run changeset
   ```
   Pick a bump — `patch` (fixes, copy tweaks), `minor` (new skills/features), `major` (breaking) — and write a one-line summary. This drops a markdown file in `.changeset/`; commit it with your PR.
3. **Open your PR.** CI (`bun run check`) must pass.

That's it for contributors. The rest is automated.

## The automated release (maintainers)

The [`Release` workflow](.github/workflows/release.yml) watches `main`:

1. When changesets are pending, it opens/updates a **"Version Packages" PR** that runs `bun run version` — bumping `package.json` + `CHANGELOG.md` and regenerating the plugin manifests.
2. **Merge that PR** when you're ready to ship.
3. The workflow then runs `bun run release` ([`scripts/release.mjs`](scripts/release.mjs)): it builds the per-skill zips and cuts a **GitHub Release** (`vX.Y.Z`) with them attached and notes from the changelog. It's idempotent — re-runs are no-ops.

**One-time setup:** in repo **Settings → Actions → General**, enable _"Allow GitHub Actions to create and approve pull requests"_ so the workflow can open the Version PR.

## Releasing by hand (fallback)

If automation is disabled:

```sh
bun run version        # changeset version + regenerate manifests
git commit -am "Version packages" && git push
bun run release        # builds zips + `gh release create` (needs an authenticated gh CLI)
```

## What ships

- A GitHub Release tagged `vX.Y.Z` with one `<skill>.zip` per skill (the Claude Desktop / Cowork upload rail).
- The updated `.claude-plugin/` manifests on `main`, so `/plugin marketplace add inklate/skills` and `npx skills add inklate/skills` always resolve the current version.
