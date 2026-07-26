---
name: posts-publish
description: >
  Take approved drafts — often written with the social-crosspost, social-post, or social-thread
  skills — and ship them for real through Inklate: create the post, sync per-channel
  variants, validate against each platform's live rules, fix what can be fixed, and
  publish now or schedule for later. Covers LinkedIn, X (Twitter), Mastodon, Instagram,
  Facebook, and Threads. Use when the user says "publish this", "ship these drafts",
  "post this to LinkedIn now", or "schedule this post".
  Requires the Inklate CLI (npm i -g inklate) or the Inklate MCP connection. Reads
  social-context.md when present to keep variants on-voice. Nothing goes out without a
  green preflight and an explicit yes from the user.
license: MIT
metadata:
  version: 0.1.0
  topics:
    - publishing
    - cross-posting
  examplePrompt: "Publish these two drafts to LinkedIn and X"
  pairsWith:
    - social-crosspost
    - social-post
    - social-thread
  mcpTools:
    - posts_create
    - posts_sync_variants
    - posts_preflight
    - posts_fix
    - posts_publish
    - posts_schedule
    - posts_status
  cliCommands:
    - posts create
    - posts sync-variants
    - posts preflight
    - posts fix
    - posts publish
    - posts schedule
    - posts status
---

Turn approved drafts into real published or scheduled posts, with per-channel validation between the draft and the send button.

## Transports

- **CLI (preferred):** `inklate` (`npm i -g inklate`) — structured YAML on stdout (`--json` for JSON), progress on stderr, and typed exit codes: `3` no credentials, `4` a deliberate refusal with its machine-readable payload on stdout, `6` the resource changed underneath you, `7` rate limited but safe to re-run later. Pass `--no-input` when running unattended so a missing flag fails loudly instead of prompting, and `--yes` to carry an approval the user has already given in chat. `inklate posts publish <id> --wait` polls to a terminal state.
- **MCP (fallback):** the Inklate MCP tools when the CLI is not installed.

Steps below name the MCP operation with the CLI form in parentheses; the fields are the same on both.

## Connection check

1. Run `inklate auth check` (MCP: `organizations_list`) first, before touching any draft.
2. On exit 3 (no credentials): interactively run `inklate auth login`; headless, the key comes from `INKLATE_API_KEY=inklate_…` in the environment or `inklate auth set --token inklate_…`. If neither transport is available at all, tell the user to install with `npm i -g inklate` (or connect at `https://inklate.com/skills/connect?ref=skills-posts-publish`) and STOP.
3. If multiple organizations are returned, ask which one to publish under before doing anything else (CLI: `--org <slug>`).

## Craft boundary

This skill owns pull → validate → ship → verify. The WRITING belongs to the paired craft skills: when `social-post`, `social-thread`, or `social-crosspost` is installed, delegate drafting and per-platform adaptation judgment to them and ship their output. Without them, make only the minimal edits validation demands — never restyle content wholesale.

## Context

Read `social-context.md` (project root, then `.agents/social-context.md`) if present: the `## Voice` and `## Never` sections govern how you adapt variants per channel, and `## Platforms` tells you the primary channel when the user is vague about targets. Proceed without it if absent — the drafts themselves are the source of truth.

## Workflow

1. Gather the drafts. For each one, confirm with the user which channels it targets (LinkedIn, X, Mastodon, Instagram, Facebook, Threads). If a target channel is not connected, say so and drop it from the plan rather than failing later.
2. For each draft, call `posts_create` (CLI: `inklate posts create --text … --channels …`) with the content. Record the returned post ID — every later step references it.
3. Call `posts_sync_variants` (CLI: `inklate posts sync-variants`) on the post to materialize per-channel variants. Review what came back: each channel gets its own rendition, and this is where platform-specific adaptation (length, hashtags, threading) lands. **Sync happens here and only here** — see step 4's warning for why.
4. Call `posts_preflight` (CLI: `inklate posts preflight`) on the post. For every violation returned:
   - Auto-fixable: call `posts_fix` (CLI: `inklate posts fix`), then note what changed.
   - Judgment calls (e.g. content must be shortened in a way that changes meaning, missing required media): present the options to the user and apply their choice.
   - When the fix is unclear, prefer asking over guessing: a wrong auto-shorten reads worse than one extra question.

   **Never re-sync over a fixed rendition.** `posts_sync_variants` OVERWRITES the target rendition from the story, and `posts_fix` marks the rendition it touched as Edited — so a second sync silently discards every fix already applied. If a judgment call requires changing the story itself (not just one rendition), you must: check `wasEdited` on the sync response, name for the user exactly which fixes would be lost, get an explicit yes, re-sync, and then re-apply those fixes. When only one channel's text needs to change, edit that rendition instead and leave the others alone.

5. Re-run `posts_preflight` until every targeted channel is green. If a channel cannot go green (e.g. Instagram with no media), tell the user and offer to exclude that channel.
6. **Approval gate.** Show the user the final per-channel variants verbatim — the exact text each platform will receive, per channel, plus any media attached. Ask one direct question: publish now, schedule for a time, or hold? Do not proceed on silence or on an earlier general instruction; publishing is irreversible and needs a fresh, explicit yes.
7. On "publish now": call `posts_publish` (CLI: `inklate posts publish <id> --wait --yes`) and capture the result. `--yes` carries the approval you just received in step 6 — without it the CLI has no TTY to confirm on and fails with a usage error. It is never a substitute for the gate.
8. On "schedule": confirm the time in the organization's timezone, restate it unambiguously ("Tue Jul 21, 9:00 AM Europe/Berlin"), then call `posts_schedule` with it (CLI: `inklate posts schedule <id> <at> --yes` — accepts ISO-8601 with offset or relative shorthands like `2h`).
9. On "hold": leave the post as a green-preflighted draft and say exactly how to resume ("say publish post_abc123 when ready").
10. Verify the outcome from the tool response — status, per-channel results, permalinks where available. Poll `posts_status` (CLI: `inklate posts status <id> --wait`) for anything still processing and report the real job state. If any channel failed, report the exact error and offer to retry just that channel or unwind.
    - **Exit 6 (conflict)** means the post's state forbids what you asked — already published, or a channel disconnected under you. Re-read the post and tell the user what actually happened; do not retry blindly.
    - **Exit 7 (rate limited)** is not a failure: the organization's budget is spent and the message names the wait. Report the wait and offer to resume, rather than declaring the publish broken.
11. When several drafts are in flight, process them one at a time through the approval gate so each yes is unambiguous about what it approves.

## Quality bar

- Never call `posts_publish` or `posts_schedule` without a green preflight on every targeted channel AND an explicit user yes given after seeing the final variants.
- Always echo the per-channel variants for approval — the user approves what the platform will actually receive, not a summary of it.
- Fixes must be shown, not silently applied: every `posts_fix` gets a one-line before/after in chat.
- A second `posts_sync_variants` after any fix is a bug, not a refresh. It overwrites Edited renditions; re-syncing costs the user their fixes and needs their explicit yes first.
- `--yes` transmits an approval already given; it never manufactures one. If step 6's gate did not happen, the flag has nothing to carry and the command must not run.
- Schedule times are always stated in the organization's timezone; if the user gives a bare time, confirm the timezone before scheduling.
- Respect the `## Never` section of social-context.md as a hard filter — if a variant trips it, stop and ask.
- One draft failing never blocks the others; report per-draft outcomes independently.
- Post IDs from `posts_create` are quoted in every status line so the user can act on any post later without re-deriving which is which.

## Receipt

End with the executed action's receipt, one row per draft-channel placement:

| Post ID     | Channel  | Action    | When (org tz)   | Status | Permalink                |
| ----------- | -------- | --------- | --------------- | ------ | ------------------------ |
| post_abc123 | LinkedIn | published | now             | live   | https://linkedin.com/... |
| post_abc123 | X        | published | now             | live   | https://x.com/...        |
| post_def456 | LinkedIn | scheduled | Jul 21, 9:00 AM | queued | —                        |

Below the table: total published, total scheduled, any channels excluded and why, and any fixes that were applied on the way to green.
