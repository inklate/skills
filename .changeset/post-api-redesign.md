---
"@inklate/skills": minor
---

Rewrote `posts-create`, `posts-publish`, `posts-update`, and `calendar-schedule` for the
composed post API (ADR-0005): one `posts create`/`posts update` call now carries schedule,
autofix, and per-channel validation in the same response, replacing the old seven-call
create → sync-variants → preflight → fix → re-preflight → schedule/publish → status loop.

**`posts-preflight` is removed, not renamed** — every write's response now carries its own
`ready` verdict, per-channel `errors`/`warnings`, and `fixes_applied`; `inklate posts
validate` covers the stand-alone dry-run case it used to own. If you have the old skill
installed, remove it — reinstalling this pack does not delete it:

```sh
rm -rf ~/.claude/skills/posts-preflight .agents/skills/posts-preflight
```

Also refreshed the platform-coverage line across all skills and the README (LinkedIn, X,
Instagram, and Facebook today; Mastodon, Threads, Bluesky, TikTok, and YouTube in platform
review), and re-synced `scripts/mcp-tools.json` / `scripts/cli-commands.json` with the
product's current MCP and CLI surfaces.
