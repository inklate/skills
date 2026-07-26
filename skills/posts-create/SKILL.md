---
name: posts-create
description: >
  The default Inklate loop: turn an idea or a finished draft into a validated draft post —
  create it, preflight it against every target channel's live rules, apply the
  machine-readable fixes, and leave it green and ready to publish or schedule.
  Covers LinkedIn, X (Twitter), Mastodon, Instagram, Facebook, and Threads. Use when the user says
  "draft this on Inklate", "create a post", "get this ready to publish", or
  "make this pass validation". Requires the Inklate CLI (npm i -g inklate) or the
  Inklate MCP connection. Reads social-context.md when present so drafts and fixes stay
  on-voice. Creates drafts only — publishing and scheduling live in the posts-publish
  skill and always need an explicit yes.
license: MIT
metadata:
  version: 0.1.0
  topics:
    - drafting
    - checking
  examplePrompt: "Draft this announcement on Inklate for LinkedIn and X and get it green"
  pairsWith:
    - social-post
    - social-thread
    - social-crosspost
  mcpTools:
    - posts_create
    - posts_preflight
    - posts_fix
    - files_upload
    - posts_status
  cliCommands:
    - posts create
    - posts preflight
    - posts fix
    - files upload
    - posts status
---

Create a draft on real channels and walk it to a green preflight — the safe half of the loop, ending exactly where a human (or the posts-publish skill) takes over.

## Transports

- **CLI (preferred):** `inklate` (`npm i -g inklate`) — structured YAML on stdout (`--json` for JSON), progress on stderr, and typed exit codes: `3` no credentials, `4` a deliberate refusal with its machine-readable payload on stdout, `6` the resource changed underneath you, `7` rate limited but safe to re-run later. Pass `--no-input` when running unattended so a missing flag fails loudly instead of prompting, and `--yes` to carry an approval the user has already given in chat. `inklate posts create --preflight` creates and validates in one call.
- **MCP (fallback):** the Inklate MCP tools when the CLI is not installed.

Steps below name the MCP operation with the CLI form in parentheses; the fields are the same on both.

## Connection check

1. Run `inklate auth check` (MCP: `organizations_list`) first.
2. On exit 3 (no credentials): interactively run `inklate auth login`; headless, the key comes from `INKLATE_API_KEY=inklate_…` in the environment or `inklate auth set --token inklate_…`. If neither transport is available at all, tell the user to install with `npm i -g inklate` (or connect at `https://inklate.com/skills/connect?ref=skills-posts-create`) and STOP.
3. If multiple organizations exist, ask which one (CLI: `--org <slug>`).

## Craft boundary

This skill owns create → validate → fix. The WRITING belongs to the paired craft skills: when `social-post`, `social-thread`, or `social-crosspost` is installed, get the draft from them first and feed their output in. Without them, use the user's text as given and make only the edits validation demands.

## Context

Read `social-context.md` (project root, then `.agents/social-context.md`) if present. `## Voice` and `## Never` constrain any fix that rewrites text; `## Platforms` resolves vague targets ("post this" → the user's primary channel). Proceed without it if absent.

## Workflow

1. Establish content and targets. Markdown is the input sugar: a `---` line splits thread items on channels that thread. Confirm target channels; provider names work when the organization has one channel per platform.
2. If the post needs media from local files, upload them first with `files_upload` (CLI: `inklate files upload ./photo.jpg` — prints reusable `file_…` ids; the CLI also accepts local paths directly on `--media` and uploads them in-line). Media already on the web passes as a public https URL.
3. Create and validate in one motion: `inklate posts create --text … --channels … --media … --preflight` (MCP: `posts_create`, then `posts_preflight` with the same content and placements). A clean run returns the draft and its green verdict; a refusal exits 4 with the draft STILL CREATED and every violation's machine-readable fix on stdout. Add `--idempotency-key <key>` when a create might be retried — a rerun replays instead of leaving two drafts of the same post behind.
4. For each violation, apply its fix from the refusal payload with `posts_fix` (CLI: `inklate posts fix <id> --channel <chn> --fix '<json>'`), showing a one-line before/after. The payload offers exactly three: `trim_to_fold`, `rebalance_thread`, and `crop_to`. Judgment calls — anything the payload didn't offer, or a fix that would change meaning or trip `## Never` — go to the user as 2–3 concrete options instead.
5. Re-run `posts_preflight` (CLI: `inklate posts preflight`) until every placement is green or explicitly parked. If the same violation survives two fix attempts, stop and hand the decision to the user.
6. Stop at green. Publishing and scheduling are the `posts-publish` skill's job (or the user's, in the dashboard) — offer the handoff and the exact command (`inklate posts publish <id> --wait`), but never run it from this skill.

## Quality bar

- Rules come from the live preflight, never from memorized platform limits.
- Every applied fix is shown as before/after; a silent fix is a bug.
- Never declare green without a fresh preflight run after the last change.
- The receipt's post ID is the contract: any later skill or command can pick the draft up from it.
- This skill never publishes, schedules, or deletes — its output is a green draft. Editing or cancelling an existing post is `posts-update`'s job.

## Receipt

End with:

| Post ID     | Channel  | Verdict | Fixes applied             |
| ----------- | -------- | ------- | ------------------------- |
| post_abc123 | LinkedIn | green   | 1 (trimmed to 3000 chars) |
| post_abc123 | X        | green   | 1 (rebalanced thread)     |

Below the table: the exact next command to ship it (`inklate posts publish post_abc123 --wait` or the posts-publish skill), any placements parked with reasons, and any media file ids attached.
