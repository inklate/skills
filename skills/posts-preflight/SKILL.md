---
name: posts-preflight
description: >
  Run Inklate's real per-channel validation on a draft or post — the same checks that gate
  actual publishing, not a generic lint. Fetches each channel's live rules, runs the
  preflight, explains every violation in plain language, applies the auto-fixes with a
  before/after, and re-runs until green. Covers LinkedIn, X (Twitter), Mastodon,
  Instagram, Facebook, and Threads. Use when the user says "preflight this", "will this pass",
  "validate against my channels", or "fix this post for Instagram".
  Requires the Inklate CLI (npm i -g inklate) or the Inklate MCP connection.
  Reads social-context.md when present so fixes stay on-voice. Ends with a per-channel
  verdict table — green, fixed-then-green, or blocked with the reason.
license: MIT
metadata:
  version: 0.1.0
  topics:
    - checking
  examplePrompt: "Preflight this draft against all my connected channels"
  pairsWith:
    - social-check
  mcpTools:
    - posts_preflight
    - posts_fix
    - capabilities
  cliCommands:
    - posts preflight
    - posts fix
    - capabilities
---

Validate a draft against the real rules of the user's real channels, fix what can be fixed, and deliver an honest per-channel verdict.

## Transports

- **CLI (preferred):** `inklate` (`npm i -g inklate`) — structured YAML on stdout (`--json` for JSON), progress on stderr, and typed exit codes: `3` no credentials, `4` a deliberate refusal with its machine-readable payload on stdout, `6` the resource changed underneath you, `7` rate limited but safe to re-run later. Pass `--no-input` when running unattended so a missing flag fails loudly instead of prompting, and `--yes` to carry an approval the user has already given in chat.
- **MCP (fallback):** the Inklate MCP tools when the CLI is not installed.

Steps below name the MCP operation with the CLI form in parentheses; the fields are the same on both.

## Connection check

1. Run `inklate auth check` (MCP: `organizations_list`) first.
2. On exit 3 (no credentials): interactively run `inklate auth login`; headless, the key comes from `INKLATE_API_KEY=inklate_…` in the environment or `inklate auth set --token inklate_…`. If neither transport is available at all, tell the user to install with `npm i -g inklate` (or connect at `https://inklate.com/skills/connect?ref=skills-posts-preflight`) and STOP — a preflight against remembered platform rules is worthless.
3. If multiple organizations exist, ask which one; channel rules are read from that organization's connected accounts (CLI: `--org <slug>`).

## Context

Read `social-context.md` (project root, then `.agents/social-context.md`) if present. `## Voice` and `## Never` constrain how you rewrite content when fixing violations — a fix that passes the platform but breaks the voice is not a fix. Proceed without it if absent.

## Workflow

1. Establish scope: which channels to validate against. "All my channels" means every connected channel; a named platform (e.g. "for Instagram") means just that one. If the draft is not yet an Inklate post, create it first so preflight has a real post to check.
2. Call `capabilities` **once** (CLI: `inklate capabilities`) — one response carries every channel's effective capabilities plus every provider's manifest, so there is no per-channel call. From it, note per in-scope channel the rules the draft is most likely to trip:
   - Character limits (per post, and per segment when the channel threads).
   - Media requirements — counts, formats, and whether media is mandatory (Instagram).
   - Link and hashtag handling, and anything the channel currently flags as restricted.
3. Call `posts_preflight` (CLI: `inklate posts preflight --text … --channels …`, or against a created post) for the in-scope channels. On the CLI a refusal exits 4 with the violations and their machine-readable fixes on stdout.
4. **Explain every violation in plain language.** Not "VARIANT_TEXT_OVERFLOW" but "the X variant is 312 characters; X allows 280 — 32 characters need to go." One line per violation, grouped by channel.
5. For each auto-fixable violation, call `posts_fix` (CLI: `inklate posts fix <id> --channel … --fix <json>` with the fix object from the refusal). Show the before and after for every fix — the exact text that changed, not a description of the change. If a fix would alter meaning or tone (per social-context.md), treat it as a judgment call instead.
6. Re-run `posts_preflight`. Repeat the fix-and-re-run loop until each channel is either green or only judgment calls remain.
7. **Judgment calls become options.** For each remaining violation, present 2–3 concrete resolutions ("(a) cut the third paragraph, (b) split into a 2-post thread, (c) drop X from the targets") and apply the user's choice, then re-run once more.
8. If the loop is not converging — the same violation reappears after two fix attempts — stop looping, show the stuck violation, and hand the decision to the user rather than thrashing.
9. Deliver the verdict. If the user's next step is publishing, point them to the `posts-publish` skill — this skill validates; it never publishes.

## Quality bar

- Rules come from `capabilities` and violations from `posts_preflight` — never from memorized platform limits, which drift. One `capabilities` call covers every channel; calling it per channel is waste, not rigor.
- The three machine-readable fixes are `trim_to_fold` (over-length text), `rebalance_thread` (too many or too-long items), and `crop_to` (image aspect). Anything else in a refusal is a judgment call by definition — do not invent a fix the payload didn't offer.
- Every `posts_fix` is shown as before/after in chat; a silent fix is a bug.
- Never declare green without a fresh `posts_preflight` run confirming it after the last change.
- Fixes preserve meaning and voice; when they cannot, the violation is escalated as a judgment call, not forced.
- A channel that cannot pass (e.g. Instagram with no media attached) gets an honest "blocked" verdict with the unblock condition — not a soft warning.
- This skill makes no irreversible calls: no publishing, no scheduling. Its output is a verdict.
- Verdicts are per-channel, never averaged: "mostly passing" is not a verdict.
- If the user asked about a channel that is not connected, say so in the verdict table rather than validating against imagined rules.

## Receipt

End with the final verdict table:

| Channel   | Verdict | Violations found | Fixed                         | Remaining                |
| --------- | ------- | ---------------- | ----------------------------- | ------------------------ |
| LinkedIn  | green   | 1                | 1 (trimmed to 3000 chars)     | —                        |
| X         | green   | 2                | 2 (shortened, hashtags moved) | —                        |
| Instagram | blocked | 1                | 0                             | needs at least one image |

Below the table: the post ID that was validated, the full list of applied fixes with their before/after, any judgment calls resolved and how, and the single next action (ready to publish via the `posts-publish` skill, or the unblock condition for any blocked channel).

The verdict table reflects the last `posts_preflight` run of the session — never an earlier, more optimistic one.
