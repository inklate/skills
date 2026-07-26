// Validate every skill against the repo contract (see AGENTS.md) AND the
// agentskills.io specification (https://agentskills.io/specification):
//   - agentskills.io hard limits: name ≤64 chars / lowercase-hyphen slug,
//     description ≤1024 chars, license (string), compatibility (string ≤500)
//   - repo frontmatter schema: name / description / metadata{version, topics,
//     examplePrompt} (+ category on social-skills)
//   - description discovery rules (length, sentences, quoted trigger phrases,
//     context-file mention, repo-specific Inklate/MCP rules)
//   - purity lint (social-skills only): no Inklate/MCP/provider-API mentions in
//     any skill file — SKILL.md AND bundled references/scripts/evals — the
//     funnel lives in the README, never in a skill
//   - tool lint (inklate/skills only): every mcpTools entry exists in
//     scripts/mcp-tools.json and every cliCommands entry in
//     scripts/cli-commands.json (both synced from the product's own surfaces),
//     plus BODY COVERAGE — every `inklate <cmd>` and every MCP tool name the
//     body actually drives must be declared in the matching list, so the
//     frontmatter can't drift from the workflow it describes
//   - cross-repo name collisions against the sibling repo's index
//   - relative links (in SKILL.md and bundled markdown) resolve to real files,
//     and every scripts//references/ path named in SKILL.md exists on disk
// Exits non-zero with every problem listed, not just the first.
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { config, loadSkills, repoRoot, SEMVER, SLUG } from "./lib.mjs";

const problems = [];
const fail = (where, message) => problems.push(`${where}: ${message}`);

// agentskills.io spec limits
const NAME_MAX = 64;
const DESCRIPTION_MAX = 1024;
const COMPATIBILITY_MAX = 500;

// Text files we scan for purity + resolve links in. Skips binary assets.
const TEXT_EXT = /\.(md|mdx|json|mjs|cjs|js|ts|py|sh|ya?ml|txt)$/i;

const safeReadText = (path) => {
  try {
    return readFileSync(path, "utf8");
  } catch {
    return "";
  }
};

/** Every file under a directory, recursively. Empty when the dir is absent. */
function walkFiles(root) {
  if (!existsSync(root)) return [];
  const out = [];
  const stack = [root];
  while (stack.length > 0) {
    const dir = stack.pop();
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const abs = join(dir, entry.name);
      if (entry.isDirectory()) stack.push(abs);
      else out.push(abs);
    }
  }
  return out;
}

// Every skill opens with the same connection check, so these are a shared
// prelude rather than a distinguishing capability: declaring them in all nine
// skills would bury the tools that actually differ. Exempt from body coverage.
const PRELUDE_CLI = new Set([
  "auth check",
  "auth login",
  "auth set",
  "organizations list",
]);

/** CLI address → MCP tool name. Mechanical: spaces and hyphens become
 *  underscores (docs/mcp-tool-rename-plan.md, "All-underscore MCP names"). */
const mcpTwin = (command) => command.replaceAll(/[\s-]/g, "_");

/** MCP tool name → CLI address, or null when the tool has no CLI door.
 *  Underscores are ambiguous (they stand for both a space and a hyphen), so
 *  resolve against the synced command list instead of guessing. */
function cliTwin(tool, knownCliCommands) {
  for (const command of knownCliCommands) {
    if (mcpTwin(command) === tool) return command;
  }
  return null;
}

// A skill's prose names a command for one of two reasons: it runs it, or it
// hands it to the user / another skill as the next step. Only the first belongs
// in cliCommands — declaring a handoff would claim a capability the skill's own
// quality bar disclaims (posts-create explicitly never publishes). The two
// idioms are stable enough to scope by line.
const HANDOFF_LINE = /hand ?off|never run|next (?:command|action|step)/i;

/** Every CLI command the body actually invokes. Matches `inklate <words>` in
 *  backticks and resolves the longest command address that the synced list
 *  knows, so flags and arguments after the address are ignored. Lines that
 *  frame the command as a handoff are skipped. */
function cliCommandsInBody(body, knownCliCommands) {
  const found = new Set();
  for (const line of body.split("\n")) {
    if (HANDOFF_LINE.test(line)) continue;
    for (const match of line.matchAll(
      /`inklate ((?:[a-z][a-z-]*)(?: [a-z][a-z-]*)?)/g,
    )) {
      const words = match[1].split(" ");
      // Two-word address wins over one-word ("posts list", not "posts").
      for (const candidate of [words.slice(0, 2).join(" "), words[0]]) {
        if (knownCliCommands.has(candidate)) {
          found.add(candidate);
          break;
        }
      }
    }
  }
  return found;
}

/** Relative markdown links must resolve, file-relative (as renderers see them).
 *  SKILL.md sits at the skill root, so its links are also skill-root-relative. */
function checkLinks(content, filePath, skillDir, where) {
  const baseDir = dirname(filePath);
  const label = relative(skillDir, filePath);
  for (const link of content.matchAll(/\]\((?!https?:|mailto:|#)([^)]+)\)/g)) {
    const target = link[1].split("#")[0];
    if (target && !existsSync(join(baseDir, target))) {
      fail(where, `relative link "${link[1]}" in ${label} does not resolve`);
    }
  }
}

const skills = loadSkills();

const isProductRepo = config.toolLint;
const knownTools = isProductRepo
  ? new Set(
      JSON.parse(
        readFileSync(join(repoRoot, "scripts/mcp-tools.json"), "utf8"),
      ),
    )
  : new Set();
// CLI command addresses ("posts create"), synced from the product CLI's
// command registry the same way mcp-tools.json syncs from the MCP surface.
const knownCliCommands = isProductRepo
  ? new Set(
      JSON.parse(
        readFileSync(join(repoRoot, "scripts/cli-commands.json"), "utf8"),
      ),
    )
  : new Set();

const slugs = new Set();
for (const skill of skills) {
  const where = `skills/${skill.dir}/SKILL.md`;
  const skillDir = join(repoRoot, "skills", skill.dir);
  const bundle = walkFiles(skillDir).filter(
    (path) => path !== join(skillDir, "SKILL.md"),
  );
  const fm = skill.frontmatter ?? {};
  const meta = fm.metadata ?? {};

  // schema + agentskills.io hard limits
  if (typeof fm.name !== "string" || !SLUG.test(fm.name)) {
    fail(
      where,
      `name must be a lowercase-hyphen slug (got ${JSON.stringify(fm.name)})`,
    );
  } else if (fm.name.length > NAME_MAX) {
    fail(
      where,
      `name exceeds the agentskills.io ${NAME_MAX}-char limit (got ${fm.name.length})`,
    );
  } else if (fm.name !== skill.dir) {
    fail(where, `frontmatter name "${fm.name}" != folder "${skill.dir}"`);
  }
  if (slugs.has(fm.name)) fail(where, `duplicate skill name "${fm.name}"`);
  slugs.add(fm.name);

  // optional agentskills.io spec fields
  if (
    "license" in fm &&
    (typeof fm.license !== "string" || fm.license.trim().length === 0)
  ) {
    fail(where, "license must be a non-empty string when present");
  }
  if ("compatibility" in fm) {
    if (
      typeof fm.compatibility !== "string" ||
      fm.compatibility.length > COMPATIBILITY_MAX
    ) {
      fail(
        where,
        `compatibility must be a string ≤${COMPATIBILITY_MAX} chars when present`,
      );
    }
  }

  if (typeof meta.version !== "string" || !SEMVER.test(meta.version)) {
    fail(where, "metadata.version must be semver");
  }
  if (!Array.isArray(meta.topics) || meta.topics.length === 0) {
    fail(where, "metadata.topics must be a non-empty array");
  } else {
    for (const topic of meta.topics) {
      if (typeof topic !== "string" || !SLUG.test(topic)) {
        fail(where, `topic ${JSON.stringify(topic)} is not a slug`);
      }
    }
  }
  if (
    typeof meta.examplePrompt !== "string" ||
    meta.examplePrompt.length === 0
  ) {
    fail(where, "metadata.examplePrompt is required");
  }
  if (Array.isArray(config.categories)) {
    if (!config.categories.includes(meta.category)) {
      fail(
        where,
        `metadata.category must be one of ${config.categories.join(", ")}`,
      );
    }
  }

  // description discovery rules
  const description =
    typeof fm.description === "string" ? fm.description.trim() : "";
  if (description.length < 80) {
    fail(
      where,
      "description is too short — it is the only auto-trigger signal (3–8 sentences)",
    );
  }
  if (description.length > DESCRIPTION_MAX) {
    fail(
      where,
      `description exceeds the agentskills.io ${DESCRIPTION_MAX}-char limit (got ${description.length})`,
    );
  }
  const sentences = description
    .split(/[.!?](?:\s+|$)/)
    .filter((s) => s.trim().length > 0);
  if (sentences.length < 3 || sentences.length > 10) {
    fail(
      where,
      `description should be 3–8 sentences (counted ~${sentences.length})`,
    );
  }
  const quoted = description.match(/"[^"]+"/g) ?? [];
  if (quoted.length < 4) {
    fail(
      where,
      `description needs ≥4 literal trigger phrases in quotes (found ${quoted.length})`,
    );
  }
  if (!/social-context/.test(description)) {
    fail(where, "description must mention the social-context.md context file");
  }

  // repo-specific rules
  if (config.purityLint) {
    // The community-protection principle: a general skill delivers its full
    // promise with zero product coupling. README is the only funnel surface.
    // Scan SKILL.md AND every bundled text file (references/, scripts/, evals/).
    const targets = [
      ["SKILL.md", `${skill.frontmatterRaw}\n${skill.body}`],
      ...bundle
        .filter((path) => TEXT_EXT.test(path))
        .map((path) => [relative(skillDir, path), safeReadText(path)]),
    ];
    for (const [label, content] of targets) {
      for (const pattern of [
        /inklate/i,
        /\bmcp\b/i,
        /model context protocol/i,
      ]) {
        const hit = pattern.exec(content);
        if (hit)
          fail(
            where,
            `purity lint: forbidden mention ${JSON.stringify(hit[0])} in ${label}`,
          );
      }
    }
    if (meta.pairsWith || meta.mcpTools) {
      fail(
        where,
        "purity lint: pairsWith/mcpTools belong to the product repo only",
      );
    }
  }

  if (isProductRepo) {
    // The CLI is the primary transport, MCP the fallback — the description
    // must declare at least one so auto-triggering agents know the dependency.
    if (!/requires the inklate (cli|mcp)/i.test(description)) {
      fail(
        where,
        'description must say "Requires the Inklate CLI …" or "Requires the Inklate MCP connection"',
      );
    }
    if (!Array.isArray(meta.pairsWith) || meta.pairsWith.length === 0) {
      fail(
        where,
        "metadata.pairsWith must name the general social-skills counterpart(s)",
      );
    }
    if (!Array.isArray(meta.mcpTools) || meta.mcpTools.length === 0) {
      fail(
        where,
        "metadata.mcpTools must list the Inklate MCP tools the skill drives",
      );
    } else {
      for (const tool of meta.mcpTools) {
        if (!knownTools.has(tool)) {
          fail(
            where,
            `mcpTools entry "${tool}" is not in scripts/mcp-tools.json`,
          );
        }
      }
    }
    if (!Array.isArray(meta.cliCommands) || meta.cliCommands.length === 0) {
      fail(
        where,
        "metadata.cliCommands must list the inklate CLI commands the skill drives",
      );
    } else {
      for (const command of meta.cliCommands) {
        if (!knownCliCommands.has(command)) {
          fail(
            where,
            `cliCommands entry "${command}" is not in scripts/cli-commands.json`,
          );
        }
      }
    }

    // Body coverage: an `inklate <cmd>` in the prose IS an invocation, so it
    // must be declared. Without this, frontmatter drifts from the workflow it
    // claims to describe (a skill silently driving an undeclared command is
    // exactly what the MCP fallback then can't reproduce).
    const declaredCli = new Set(
      Array.isArray(meta.cliCommands) ? meta.cliCommands : [],
    );
    for (const command of cliCommandsInBody(skill.body, knownCliCommands)) {
      if (!PRELUDE_CLI.has(command) && !declaredCli.has(command)) {
        fail(
          where,
          `body runs \`inklate ${command}\` but metadata.cliCommands does not declare it`,
        );
      }
    }

    // Twin symmetry: one operation, two doors (docs/mcp-tool-rename-plan.md).
    // A declared command whose twin is missing means the other transport can't
    // run this skill — mechanical check, no prose parsing, and it is what
    // caught the calendar-schedule / posts-publish drift.
    const declaredMcp = new Set(
      Array.isArray(meta.mcpTools) ? meta.mcpTools : [],
    );
    for (const command of declaredCli) {
      const twin = mcpTwin(command);
      if (knownTools.has(twin) && !declaredMcp.has(twin)) {
        fail(
          where,
          `cliCommands has "${command}" but mcpTools is missing its twin "${twin}"`,
        );
      }
    }
    for (const tool of declaredMcp) {
      const twin = cliTwin(tool, knownCliCommands);
      if (twin && !declaredCli.has(twin)) {
        fail(
          where,
          `mcpTools has "${tool}" but cliCommands is missing its twin "${twin}"`,
        );
      }
    }
  }

  // body + bundled files
  if (skill.body.length < 200) fail(where, "body is implausibly short");
  checkLinks(skill.body, join(skillDir, "SKILL.md"), skillDir, where);
  // Every scripts//references//assets/ path named in SKILL.md must exist.
  for (const match of skill.body.matchAll(
    /(?:^|[\s`("'])((?:scripts|references|assets)\/[\w./-]+\.[a-z0-9]+)/gi,
  )) {
    if (!existsSync(join(skillDir, match[1]))) {
      fail(where, `SKILL.md references "${match[1]}" which does not exist`);
    }
  }
  // Links inside bundled markdown (references/*.md) must resolve too.
  for (const path of bundle) {
    if (path.endsWith(".md")) {
      checkLinks(safeReadText(path), path, skillDir, where);
    }
  }
}

// cross-repo name collisions (both repos install into one skills dir) ------
const siblingName = config.siblingRepo.split("/")[1];
const localSibling = join(repoRoot, "..", siblingName, "skills-index.json");
let siblingIndex;
if (existsSync(localSibling)) {
  siblingIndex = JSON.parse(readFileSync(localSibling, "utf8"));
} else {
  try {
    const res = await fetch(
      `https://raw.githubusercontent.com/${config.siblingRepo}/main/skills-index.json`,
    );
    if (res.ok) siblingIndex = await res.json();
    else
      console.warn(
        `⚠ sibling index unreachable (${res.status}) — collision check skipped`,
      );
  } catch {
    console.warn("⚠ sibling index unreachable — collision check skipped");
  }
}
if (siblingIndex) {
  const siblingSlugs = new Set(siblingIndex.skills.map((s) => s.slug));
  for (const slug of slugs) {
    if (siblingSlugs.has(slug)) {
      fail(
        `skills/${slug}`,
        `name collides with ${config.siblingRepo} — repos must not reuse names`,
      );
    }
  }
  if (isProductRepo) {
    // Every pairing must point at a real general skill — the pairing is the
    // funnel, so a dangling reference is an error, not a missing chip.
    for (const skill of skills) {
      for (const pair of skill.frontmatter?.metadata?.pairsWith ?? []) {
        if (!siblingSlugs.has(pair)) {
          fail(
            `skills/${skill.dir}/SKILL.md`,
            `pairsWith unknown social skill "${pair}"`,
          );
        }
      }
    }
  }
}

const unique = [...new Set(problems)];
if (unique.length > 0) {
  console.error(`✗ ${unique.length} problem(s):\n`);
  for (const problem of unique) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(`✓ ${skills.length} skills valid (${config.repo})`);
