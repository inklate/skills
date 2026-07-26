---
name: posts-update
description: >
  Change or call off a post that already exists in Inklate: find it, show what it says now,
  edit the content or targets, re-validate, and re-book — or take it off the calendar and
  delete it. Covers LinkedIn, X (Twitter), Mastodon, Instagram, Facebook, and Threads.
  Use when the user says "edit that scheduled post", "change the time", "unschedule that",
  "cancel tomorrow's post", or "delete that draft". Requires the Inklate CLI
  (npm i -g inklate) or the Inklate MCP connection. Reads social-context.md when present so
  edits stay on-voice. Published posts are immutable and this skill says so rather than
  pretending; every edit re-runs preflight, and every cancellation is confirmed first.
license: MIT
metadata:
  version: 0.1.0
  topics:
    - editing
    - publishing
  examplePrompt: "Change the time on tomorrow's LinkedIn post and fix the typo in the first line"
  pairsWith:
    - social-post
  mcpTools:
    - posts_list
    - posts_get
    - posts_update
    - posts_unschedule
    - posts_schedule
    - posts_delete
    - posts_preflight
    - search
  cliCommands:
    - posts list
    - posts get
    - posts update
    - posts unschedule
    - posts schedule
    - posts delete
    - posts preflight
    - search
---

Edit, reschedule, or cancel a post that already exists — the half of the loop `posts-create` and `posts-publish` leave to the dashboard.

## Transports

- **CLI (preferred):** `inklate` (`npm i -g inklate`) — structured YAML on stdout (`--json` for JSON), progress on stderr, and typed exit codes: `3` no credentials, `4` a deliberate refusal with its machine-readable payload on stdout, `6` the resource changed underneath you, `7` rate limited but safe to re-run later. Pass `--no-input` when running unattended so a missing flag fails loudly instead of prompting, and `--yes` to carry an approval the user has already given in chat.
- **MCP (fallback):** the Inklate MCP tools when the CLI is not installed.

Steps below name the MCP operation with the CLI form in parentheses; the fields are the same on both.

## Connection check

1. Run `inklate auth check` (MCP: `organizations_list`) first.
2. On exit 3 (no credentials): interactively run `inklate auth login`; headless, the key comes from `INKLATE_API_KEY=inklate_…` in the environment or `inklate auth set --token inklate_…`. If neither transport is available at all, tell the user to install with `npm i -g inklate` (or connect at `https://inklate.com/skills/connect?ref=skills-posts-update`) and STOP.
3. If multiple organizations exist, ask which one owns the post (CLI: `--org <slug>`).

## What can change, and what cannot

Read this before touching anything — it decides whether the request is even possible:

| Post state             | Editable? | How                                                           |
| ---------------------- | --------- | ------------------------------------------------------------- |
| draft                  | yes       | `posts_update`, then re-preflight                             |
| scheduled              | yes       | `posts_update` for content; `posts_schedule` to move the time |
| failed                 | yes       | `posts_update`, then retry via `posts-publish`                |
| publishing (in flight) | no — wait | poll `posts_status`; it is mid-flight, not stuck              |
| published              | **never** | immutable; say so and offer the real alternatives             |

**Published is immutable.** No flag changes that. When the user asks to edit something already live, say it plainly and offer what actually exists: delete it on the platform and publish a corrected post, or leave it and post a follow-up. Never imply an edit went through.

## Craft boundary

This skill owns find → show → change → re-validate → confirm. The WRITING belongs to the paired craft skill: when `social-post` is installed, hand it the new copy and use what comes back. Without it, make the edit the user asked for and nothing more — an edit request is not an invitation to restyle the post.

## Context

Read `social-context.md` (project root, then `.agents/social-context.md`) if present. `## Voice` and `## Never` constrain any rewriting you do while editing; `## Platforms` resolves a vague reference ("the LinkedIn one") to a channel. Proceed without it if absent.

## Workflow

1. **Find the post, don't guess it.** A vague reference ("tomorrow's post", "the roadmap one") resolves through `posts_list` (CLI: `inklate posts list --status scheduled --scheduled-from … --scheduled-to …`) or `search` (CLI: `inklate search "roadmap"`) — never through memory of an earlier session. If more than one candidate matches, list them with IDs and times and ask which one. Acting on the wrong post is unrecoverable once it publishes.
2. **Read it before you change it.** Call `posts_get` (CLI: `inklate posts get <id>`) and show the user what the post says right now — content, per-channel placements, media, scheduled time, and status. This is also where you capture the post's `updatedAt` for step 4's concurrency guard, and where you check the state table above.
3. **State the change in one line and get a yes.** "Replacing the first line and moving Tuesday 9:00 → Wednesday 14:00" — then wait. Editing a scheduled post is a real-world action: it changes what goes out and when.
4. **Apply the edit** with `posts_update` (CLI: `inklate posts update <id> --text … --channels … --media … --expected-updated-at <from step 2>`).
   - **`--expected-updated-at` is not optional.** It is the optimistic-concurrency guard: pass the `updatedAt` you read in step 2 and the edit refuses (exit 6) if anyone touched the post in between. Skip it and you silently overwrite a teammate's dashboard edit.
   - On exit 6, do not retry with a fresh timestamp on autopilot. Re-read the post, show the user what changed underneath them, and let them decide.
   - Changing `--channels` re-materializes renditions, so per-channel text authored earlier may be regenerated — say so before doing it.
5. **Mind the approval pipeline.** If the organization gates publishing on approval, any content change after approval sends the post back through it. Say this at the moment of editing, not after: a user who thinks they fixed a typo on an approved post needs to know it now needs re-approval.
6. **Re-validate.** Call `posts_preflight` (CLI: `inklate posts preflight`) after every content or target change. An edit that was fine on LinkedIn can overflow X. Auto-fixable violations are applied and shown before/after, as in `posts-preflight`; judgment calls go back to the user.
7. **Rescheduling** is `posts_schedule` (CLI: `inklate posts schedule <id> <at> --yes` — ISO-8601 with offset, or `30m`/`2h`/`3d`/`1w`). Restate the new time unambiguously in the organization's timezone before booking it.
8. **Taking it off the calendar** is `posts_unschedule` (CLI: `inklate posts unschedule <id> --yes`) — the post returns to draft, content intact, nothing published. This is the reversible cancellation and the right default when the user says "cancel that".
9. **Deleting** is `posts_delete` (CLI: `inklate posts delete <id> --yes`) and it is not reversible. Confirm the specific post by ID and summary, name what is being destroyed, and get an explicit yes. When the user's intent might be "just don't post it", offer unschedule first — most "cancel" requests mean unschedule, not delete.
10. **Verify from the platform, not from your own request.** Re-read with `posts_get` (or `posts_list` for the window) and report the state that came back. For anything still settling, poll `posts_status`.

## Quality bar

- Every post acted on was resolved this session by ID from `posts_list`, `search`, or `posts_get` — never from a remembered ID or an assumed "the one we just made".
- `--expected-updated-at` accompanies every `posts_update`. An edit without it is a bug, even when it succeeds.
- Published posts are reported as immutable, with the two real alternatives — never worked around, never described as edited.
- Unschedule is offered before delete whenever the user's words are ambiguous; delete requires the post named back to them and an explicit yes.
- Every content or target change is followed by a fresh `posts_preflight` before the post is left scheduled.
- When approval gating is in play, re-entry into the approval pipeline is stated at edit time.
- Exit 6 is a fact about the world, not a retry signal: re-read, show, ask.
- This skill changes and cancels; it never publishes. Shipping is `posts-publish`'s job.

## Receipt

End with what actually changed, one row per action:

| Post ID     | Action      | Before                 | After                    | Status                     |
| ----------- | ----------- | ---------------------- | ------------------------ | -------------------------- |
| post_abc123 | edited      | "Our roadmap is dead…" | "We killed our roadmap…" | scheduled, preflight green |
| post_abc123 | rescheduled | Tue Jul 21, 9:00 AM    | Wed Jul 22, 2:00 PM      | scheduled                  |
| post_def456 | unscheduled | scheduled Wed Jul 22   | draft                    | draft, content intact      |

Below the table: the post IDs touched, any preflight fixes applied on the way, anything refused with the reason (published, exit 6 conflict, approval re-entry), and the single next action — publish via `posts-publish`, or nothing if the user wanted it parked.
