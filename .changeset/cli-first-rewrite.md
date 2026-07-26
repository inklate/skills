---
"@inklate/skills": minor
---

CLI-first rewrite. Every skill now drives the `inklate` CLI as its preferred transport with MCP as the fallback, declares `cliCommands` alongside `mcpTools` (both linted against synced copies of the product's own registries), and teaches one uniform transport contract: typed exit codes `3`/`4`/`6`/`7`, `--no-input` for unattended runs, `--yes` to carry an approval the user already gave, and the headless auth path (`INKLATE_API_KEY` / `inklate auth set`) for agents with no browser.

**Renames** — skills are now `resource-action`, matching the CLI's command groups: `publish` → `posts-publish`, `preflight` → `posts-preflight`, `schedule-week` → `calendar-schedule`, `inbox` → `inbox-triage`. `inklate-setup` keeps its name: it spans four command groups, so it is an onboarding workflow rather than a resource-action. **Installing the new version does not delete the old skills** — until you remove them, both names match the same request. See "Upgrading from 0.0.x" in the README for the exact command.

**New skills:** `posts-create` (the draft → preflight → fix loop, the apex install's default workflow), `posts-update` (edit, reschedule, unschedule, or delete a post that already exists — the undo path the pack was missing), and `files-upload`.

**Corrections, each verified against the product rather than remembered:**

- Platform coverage was two providers short everywhere. All nine skills now name the six that ship adapters: LinkedIn, X, **Mastodon**, Instagram, Facebook, **Threads**.
- `files-upload` claimed `.webm` uploads; ingest deliberately refuses WebM (the prober can't produce the duration and dimension facts the per-provider gates need), so it is now refused up front with a transcode suggestion.
- `inbox-triage` claimed DMs; Inklate ingests comments and mentions only. It now says so instead of letting an empty result read as "no DMs either".
- `posts-publish` could discard its own fixes: it re-synced variants after `posts_fix`, and sync overwrites edited renditions. Syncing now happens once, before fixing, with an explicit `wasEdited` gate on any re-sync.
- `capabilities` was called once per channel; one call returns every channel plus every provider manifest.
- `analytics-review` answered follower questions from `channels_metrics`; it now uses `channels_growth`, which is the followers trajectory.

**Tooling:** the tool lint gained body coverage (a command the prose invokes must be declared) and twin symmetry (a declared `posts create` requires `posts_create`, and vice versa) — the two rules that would have caught the frontmatter drift in this release. The README table now shows the CLI commands each skill drives.
