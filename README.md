# Inklate skills

**Skills that let your agent ship: draft, validate, publish, schedule, edit, reply, and measure through [Inklate](https://inklate.com).**

[![Install with skills.sh](https://skills.sh/b/inklate/skills)](https://skills.sh/inklate/skills)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Skills](https://img.shields.io/badge/skills-8-black)
[![Agent Skills spec](https://img.shields.io/badge/spec-agentskills.io-black)](https://agentskills.io)

![Inklate skills for AI agents — eight skills that draft, validate, publish, schedule, edit, reply, and measure across LinkedIn, X, Instagram, and Facebook today (with Mastodon, Threads, Bluesky, TikTok, and YouTube in platform review) through the Inklate CLI or MCP, installable with "npx skills add https://inklate.com" or the Claude Code plugin marketplace](assets/skills.png)

The companion pack [`inklate/social-skills`](https://github.com/inklate/social-skills) teaches your agent to draft and plan — free, for any platform, no accounts. **This pack is the execution layer:** driving the `inklate` CLI (or the MCP connection when there's no terminal), your agent takes those drafts and actually publishes, schedules, validates, edits, replies, and reads real metrics across LinkedIn, X, Instagram, and Facebook today, with Mastodon, Threads, Bluesky, TikTok, and YouTube in platform review.

## Prerequisites

1. An Inklate account → [inklate.com](https://inklate.com)
2. The Inklate CLI — the skills' preferred transport (agents in terminals get login, channel connect, and local-file media for free):

```sh
npm i -g inklate && inklate auth login
```

Running in CI or an unattended agent, with no browser to approve? Skip the device flow — set `INKLATE_API_KEY=inklate_…` in the environment, or run `inklate auth set --token inklate_…` once. Add `--no-input` to any command so a missing flag fails loudly instead of waiting on a prompt nobody will answer.

No terminal at all? Use the MCP connection instead — paste an organization API key into your agent's MCP config:

```json
{
  "mcpServers": {
    "inklate": {
      "url": "https://api.inklate.com/mcp",
      "headers": { "Authorization": "Bearer inklate_YOUR_ORG_KEY" }
    }
  }
}
```

3. Install the skills — straight from the apex, or by repo:

```sh
npx skills add https://inklate.com
# equivalent: npx skills add inklate/skills
```

> **Tip:** when an agent runs this non-interactively it may install only to `.agents/skills/`, which Claude Code doesn't read — pass `-a claude-code`.

Or as a Claude Code plugin: `/plugin marketplace add inklate/skills` then `/plugin install inklate-skills@inklate`.

4. Say **"set up Inklate"** — the `inklate-setup` skill verifies the connection, lists your real channels, and pre-fills your `social-context.md`.

## Skills

<!-- SKILLS:START -->

| Skill                                                    | Pairs with                                                                                                                                                                                                                                                                                                      | Drives (`inklate …`)                                                                                                                     | What it does                                                                                                                                                                                                                                                                                                                      |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`analytics-review`](skills/analytics-review/SKILL.md)   | [`social-audit`](https://github.com/inklate/social-skills/blob/main/skills/social-audit/SKILL.md), [`social-calendar`](https://github.com/inklate/social-skills/blob/main/skills/social-calendar/SKILL.md)                                                                                                      | `posts metrics`, `channels metrics`, `channels growth`, `posts list`                                                                     | Run a weekly retro on real numbers: pull the period's posts and their actual metrics from connected channels, say honestly what worked and what didn't, and turn it into three concrete content moves for next week.                                                                                                              |
| [`calendar-schedule`](skills/calendar-schedule/SKILL.md) | [`social-calendar`](https://github.com/inklate/social-skills/blob/main/skills/social-calendar/SKILL.md), [`social-repurpose`](https://github.com/inklate/social-skills/blob/main/skills/social-repurpose/SKILL.md)                                                                                              | `posts create`, `posts validate`, `posts list`, `posts get`                                                                              | Turn a content plan — often produced by the social-calendar or social-repurpose skills — into real scheduled posts on the real calendar: parse the plan, map every row to a connected channel, preview each row's server-side readiness, propose the full week's schedule, and book every row with one call each.                 |
| [`files-upload`](skills/files-upload/SKILL.md)           | [`social-carousel`](https://github.com/inklate/social-skills/blob/main/skills/social-carousel/SKILL.md)                                                                                                                                                                                                         | `files upload`, `files get`, `files list`, `files delete`, `mcp`                                                                         | Get images and video into Inklate media storage and ready to attach: upload local files (or reference public URLs), wait for processing, and hand back reusable file ids with their readiness.                                                                                                                                    |
| [`inbox-triage`](skills/inbox-triage/SKILL.md)           | [`social-reply`](https://github.com/inklate/social-skills/blob/main/skills/social-reply/SKILL.md)                                                                                                                                                                                                               | `interactions list`, `search`                                                                                                            | Work the real social inbox: pull the actual comments and mentions Inklate has ingested from connected channels, triage them into buckets (question, praise, objection, lead, spam), and draft on-voice replies ready to paste.                                                                                                    |
| [`inklate-setup`](skills/inklate-setup/SKILL.md)         | [`social-context`](https://github.com/inklate/social-skills/blob/main/skills/social-context/SKILL.md)                                                                                                                                                                                                           | `auth login`, `auth check`, `auth set`, `organizations list`, `channels list`, `channels connect`, `channels disconnect`, `capabilities` | Connect the agent to a real Inklate workspace and prove the connection works end to end.                                                                                                                                                                                                                                          |
| [`posts-create`](skills/posts-create/SKILL.md)           | [`social-post`](https://github.com/inklate/social-skills/blob/main/skills/social-post/SKILL.md), [`social-thread`](https://github.com/inklate/social-skills/blob/main/skills/social-thread/SKILL.md), [`social-crosspost`](https://github.com/inklate/social-skills/blob/main/skills/social-crosspost/SKILL.md) | `posts create`, `posts update`, `files upload`                                                                                           | Create a post on Inklate in one call — a draft, a scheduled post, or a publish-now, decided entirely by whether you pass a schedule time — with the server's per-channel validation riding along in the same response instead of a separate check.                                                                                |
| [`posts-publish`](skills/posts-publish/SKILL.md)         | [`social-crosspost`](https://github.com/inklate/social-skills/blob/main/skills/social-crosspost/SKILL.md), [`social-post`](https://github.com/inklate/social-skills/blob/main/skills/social-post/SKILL.md), [`social-thread`](https://github.com/inklate/social-skills/blob/main/skills/social-thread/SKILL.md) | `posts create`, `posts update`, `posts validate`, `posts publish`, `posts get`                                                           | Take approved drafts — often written with the social-crosspost, social-post, or social-thread skills — and ship them for real through Inklate in as few calls as the redesigned API needs: one create call with a schedule time for brand-new content, or a dry-run validate followed by publish for a draft that already exists. |
| [`posts-update`](skills/posts-update/SKILL.md)           | [`social-post`](https://github.com/inklate/social-skills/blob/main/skills/social-post/SKILL.md)                                                                                                                                                                                                                 | `posts list`, `posts get`, `posts update`, `posts delete`, `search`                                                                      | Change or call off a post that already exists in Inklate: find it, show what it says now, edit the content, channels, media, labels, campaign, or the schedule in one call, and let the server re-validate it on the spot — or take it off the calendar and delete it.                                                            |

<!-- SKILLS:END -->

Each skill pairs with a general skill from `social-skills`: your `social-calendar` plans become real scheduled posts via `calendar-schedule`; your `social-crosspost` drafts ship via `posts-publish`. There's no separate check-and-fix skill to pair with `social-check` anymore — every `posts-create`/`posts-publish`/`posts-update` call gets the server's own per-channel validation back in the same response, autofixed by default; `inklate posts validate` remains for a stand-alone dry run. Skills are named `resource-action` after the CLI's command groups, so a skill name doubles as a pointer into the [CLI reference](https://docs.inklate.com/cli) — `inklate-setup` is the one exception, an onboarding workflow that spans four command groups.

### Upgrading to 0.2.0

The post API was redesigned around one composed write instead of a seven-call loop (create → sync-variants → preflight → fix → re-preflight → schedule/publish → status). `posts-preflight` is **removed, not renamed** — every `posts-create`, `posts-publish`, and `posts-update` response now carries its own `ready` verdict, per-channel `errors`/`warnings`, and `fixes_applied`; `inklate posts validate` covers the stand-alone dry-run case `posts-preflight` used to own.

### Upgrading from 0.0.x

Three skills were renamed to match the CLI's vocabulary, and a fourth is gone — `preflight` was renamed to `posts-preflight` in 0.1.x, then removed in 0.2.0 (see above), so there is nothing to migrate it to:

| Old             | New                 |
| --------------- | ------------------- |
| `publish`       | `posts-publish`     |
| `preflight`     | _removed in 0.2.0_  |
| `schedule-week` | `calendar-schedule` |
| `inbox`         | `inbox-triage`      |

`inklate-setup` keeps its name. **Installing the new version does not remove the old files** — and until you delete them, both names match the same request ("publish this" hits `publish` and `posts-publish` alike), with no error to tell you which one ran. Remove them explicitly:

```sh
rm -rf ~/.claude/skills/{publish,preflight,schedule-week,inbox} \
       .agents/skills/{publish,preflight,schedule-week,inbox}
```

Installed as a Claude Code plugin instead? The plugin owns its directory, so `/plugin update inklate-skills@inklate` replaces the whole set and there's nothing to clean up.

## How it works

These skills drive the same guarded operations the Inklate dashboard uses — full agent/human parity — through the `inklate` CLI when it's installed (structured YAML, typed exit codes, every write's response carrying its own machine-readable fixes) and the MCP tools otherwise. The API key is organization-scoped and revocable; the agent can act only inside that organization, with the key owner's permissions, and every action shows up in the dashboard like any teammate's. Docs: [docs.inklate.com/for-agents](https://docs.inklate.com/for-agents).

## Contributing

Issues and PRs welcome. This repo tracks Inklate's MCP surface, so it's maintainer-driven — for general, product-independent skills, contribute to [`inklate/social-skills`](https://github.com/inklate/social-skills) instead.

[MIT LICENSE](LICENSE). Built by [Inklate](https://inklate.com).
