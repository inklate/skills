---
"@inklate/skills": patch
---

Point every `pairsWith` and prose reference at the renamed `social-*` skills in `inklate/social-skills` (`content-calendar`→`social-calendar`, `reply-writer`→`social-reply`, `post-check`→`social-check`, `cross-post`→`social-crosspost`, `linkedin-post`→`social-post`, `x-thread`→`social-thread`, `repurpose`→`social-repurpose`). The marketing site's cross-repo `assemble()` rejects any pairing that names a social skill that no longer exists under its old name, which was failing the build; the generated index and README table are regenerated to match.
