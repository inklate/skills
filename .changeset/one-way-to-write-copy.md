---
"@inklate/skills": minor
---

Re-aligned every CLI invocation with the product's flag names, and fixed a scheduling bug
that had been in the pack since an earlier rename.

**`--at` was never a flag.** `calendar-schedule`, `posts-publish`, and `posts-update` all
instructed `inklate posts create … --at <time>`; the flag is `--scheduled-at`, and the CLI
has no aliases, so every scheduling call these skills made exited `2` (usage). Fixed
everywhere, and the product now has a contract test asserting each flag is named for the
wire field it carries, so this class of drift fails the build rather than a user's script.

**One way to write copy: `--content`, as markdown.** `--text` and `--literal` are gone —
copy is markdown on every door, and markdown with no markup posts exactly as typed
(handles, URLs and `snake_case` included; `\*` shows a literal delimiter). Structured
content documents are no longer accepted over the CLI, REST, or MCP; they were only ever
the dashboard editor's shape.

**`--channels x,y` is now `--channel x --channel y`** (repeatable, singular), matching
`posts list --channel` and every other repeatable flag in the CLI.

**The wire field `schedule` is now `scheduled_at`** over MCP and REST — the CLI flag is
unchanged. It joins `created_at` / `updated_at` / `published_at` on the same response, and
matches the column it has always written.

**Reading a post for editing now has a lossless field.** Each channel entry carries
`content.markdown` — the copy exactly as you would write it back — beside `content.text`,
which is what the platform will show. `posts-update` reads the first and writes it back;
the approval gates still show `content.text`, because that is what gets published.
