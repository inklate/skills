# Inklate skills

**Skills that let your agent ship: publish, schedule, preflight, reply, and measure through [Inklate](https://inklate.com).**

[![Install with skills.sh](https://skills.sh/b/inklate/skills)](https://skills.sh/inklate/skills)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![Skills](https://img.shields.io/badge/skills-6-black)
[![Agent Skills spec](https://img.shields.io/badge/spec-agentskills.io-black)](https://agentskills.io)

![Inklate skills for AI agents — six skills that publish, schedule, preflight, reply, and measure across LinkedIn, X, Instagram, and Facebook through the Inklate MCP, installable with "npx skills add inklate/skills" or the Claude Code plugin marketplace](assets/skills.png)

The companion pack [`inklate/social-skills`](https://github.com/inklate/social-skills) teaches your agent to draft and plan — free, for any platform, no accounts. **This pack is the execution layer:** with the Inklate MCP connected, your agent takes those drafts and actually publishes, schedules, validates, replies, and reads real metrics across LinkedIn, X, Instagram, and Facebook.

## Prerequisites

1. An Inklate account with at least one social channel connected → [inklate.com/skills/connect](https://inklate.com/skills/connect?ref=skills-readme)
2. An organization API key, pasted into your agent's MCP config:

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

3. Install the skills:

```sh
npx skills add inklate/skills
```

> **Tip:** when an agent runs this non-interactively it may install only to `.agents/skills/`, which Claude Code doesn't read — pass `-a claude-code`.

Or as a Claude Code plugin: `/plugin marketplace add inklate/skills` then `/plugin install inklate-skills@inklate`.

4. Say **"set up Inklate"** — the `inklate-setup` skill verifies the connection, lists your real channels, and pre-fills your `social-context.md`.

## Skills

<!-- SKILLS:START -->

| Skill                                                  | Pairs with                                                                                                                                                                                                                                                                                                      | MCP tools                                                                                      | What it does                                                                                                                                                                                                                                                                                          |
| ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`analytics-review`](skills/analytics-review/SKILL.md) | [`social-audit`](https://github.com/inklate/social-skills/blob/main/skills/social-audit/SKILL.md), [`social-calendar`](https://github.com/inklate/social-skills/blob/main/skills/social-calendar/SKILL.md)                                                                                                      | `get_post_metrics`, `get_channel_metrics`, `list_posts`                                        | Run a weekly retro on real numbers: pull the period's posts and their actual metrics from connected channels, say honestly what worked and what didn't, and turn it into three concrete content moves for next week.                                                                                  |
| [`inbox`](skills/inbox/SKILL.md)                       | [`social-reply`](https://github.com/inklate/social-skills/blob/main/skills/social-reply/SKILL.md)                                                                                                                                                                                                               | `list_interactions`, `search_content`                                                          | Work the real social inbox: pull actual comments, mentions, and DMs from connected channels, triage them into buckets (question, praise, objection, lead, spam), and draft on-voice replies ready to paste.                                                                                           |
| [`inklate-setup`](skills/inklate-setup/SKILL.md)       | [`social-context`](https://github.com/inklate/social-skills/blob/main/skills/social-context/SKILL.md)                                                                                                                                                                                                           | `list_organizations`, `list_channels`, `get_capabilities`                                      | Connect the agent to a real Inklate workspace and prove the connection works end to end.                                                                                                                                                                                                              |
| [`preflight`](skills/preflight/SKILL.md)               | [`social-check`](https://github.com/inklate/social-skills/blob/main/skills/social-check/SKILL.md)                                                                                                                                                                                                               | `preflight_post`, `apply_fix`, `get_capabilities`                                              | Run Inklate's real per-channel validation on a draft or post — the same checks that gate actual publishing, not a generic lint.                                                                                                                                                                       |
| [`publish`](skills/publish/SKILL.md)                   | [`social-crosspost`](https://github.com/inklate/social-skills/blob/main/skills/social-crosspost/SKILL.md), [`social-post`](https://github.com/inklate/social-skills/blob/main/skills/social-post/SKILL.md), [`social-thread`](https://github.com/inklate/social-skills/blob/main/skills/social-thread/SKILL.md) | `create_post`, `sync_variants`, `preflight_post`, `apply_fix`, `publish_post`, `schedule_post` | Take approved drafts — often written with the social-crosspost, social-post, or social-thread skills — and ship them for real through Inklate: create the post, sync per-channel variants, validate against each platform's live rules, fix what can be fixed, and publish now or schedule for later. |
| [`schedule-week`](skills/schedule-week/SKILL.md)       | [`social-calendar`](https://github.com/inklate/social-skills/blob/main/skills/social-calendar/SKILL.md), [`social-repurpose`](https://github.com/inklate/social-skills/blob/main/skills/social-repurpose/SKILL.md)                                                                                              | `preflight_post`, `schedule_placements`, `list_posts`, `get_job_status`                        | Turn a content plan — often produced by the social-calendar or social-repurpose skills — into real scheduled placements on the real calendar: parse the plan, map every row to a connected channel, validate each post against live platform rules, propose the full week's schedule, and book it.    |

<!-- SKILLS:END -->

Each skill pairs with a general skill from `social-skills`: your `social-calendar` plans become real scheduled posts via `schedule-week`; your `social-crosspost` drafts ship via `publish`; `social-check`'s advice becomes `preflight`'s enforced, auto-fixed validation against live channel rules.

## How it works

These skills drive the same MCP tools the Inklate dashboard uses — full agent/human parity. The API key is organization-scoped and revocable; the agent can act only inside that organization, with the key owner's permissions, and every action shows up in the dashboard like any teammate's. Docs: [docs.inklate.com/for-agents](https://docs.inklate.com/for-agents).

## Contributing

Issues and PRs welcome. This repo tracks Inklate's MCP surface, so it's maintainer-driven — for general, product-independent skills, contribute to [`inklate/social-skills`](https://github.com/inklate/social-skills) instead.

[MIT LICENSE](LICENSE). Built by [Inklate](https://inklate.com).
