// Shared helpers for the repo scripts. Identical file in both skills repos
// (inklate/social-skills and inklate/skills); behavior differences live in
// repo.config.json, not in code forks.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";

export const repoRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
export const config = JSON.parse(readFileSync(join(repoRoot, "repo.config.json"), "utf8"));

export const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const SEMVER = /^\d+\.\d+\.\d+$/;

/** Split a SKILL.md into raw frontmatter and body. Throws when absent. */
export function splitFrontmatter(markdown, where) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(markdown);
  if (!match) throw new Error(`${where}: missing YAML frontmatter`);
  return { frontmatterRaw: match[1] ?? "", body: markdown.slice(match[0].length).trim() };
}

/** Load every skills/<name>/SKILL.md, sorted by name. No validation here. */
export function loadSkills() {
  const skillsDir = join(repoRoot, "skills");
  const dirs = readdirSync(skillsDir, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();
  return dirs.map((dir) => {
    const path = join(skillsDir, dir, "SKILL.md");
    if (!existsSync(path)) throw new Error(`skills/${dir}: missing SKILL.md`);
    const markdown = readFileSync(path, "utf8");
    const { frontmatterRaw, body } = splitFrontmatter(markdown, `skills/${dir}/SKILL.md`);
    const frontmatter = parseYaml(frontmatterRaw);
    return { dir, path, markdown, frontmatterRaw, frontmatter, body };
  });
}

/** First sentence of a description — the README table one-liner. */
export function firstSentence(description) {
  const text = description.trim().replace(/\s+/g, " ");
  const match = /^.*?[.!?](?=\s|$)/.exec(text);
  return (match ? match[0] : text).trim();
}
