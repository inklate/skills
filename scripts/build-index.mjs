// Build skills-index.json (the repo→site contract) and the README skill table
// (between the SKILLS:START/END markers). `--check` verifies both are current
// without writing — CI runs it so the committed artifacts can't drift from the
// skills. generatedAt is informational and ignored by the drift check.
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { config, firstSentence, loadSkills, repoRoot } from "./lib.mjs";

const check = process.argv.includes("--check");
const skills = loadSkills();
const isProductRepo = config.toolLint;

// --- skills-index.json ---------------------------------------------------------

function generatedAt() {
  try {
    return execSync("git log -1 --format=%cI -- skills", {
      cwd: repoRoot,
      stdio: ["ignore", "pipe", "ignore"],
    })
      .toString()
      .trim();
  } catch {
    return "";
  }
}

const index = {
  generatedAt: generatedAt() || new Date().toISOString(),
  repo: config.repo,
  skills: skills.map(({ dir, frontmatter: fm }) => ({
    slug: fm.name,
    name: fm.name,
    description: fm.description.trim(),
    version: fm.metadata.version,
    topics: fm.metadata.topics,
    examplePrompt: fm.metadata.examplePrompt,
    rawUrl: `https://raw.githubusercontent.com/${config.repo}/main/skills/${dir}/SKILL.md`,
    githubUrl: `https://github.com/${config.repo}/blob/main/skills/${dir}/SKILL.md`,
    ...(fm.metadata.pairsWith ? { pairsWith: fm.metadata.pairsWith } : {}),
    ...(fm.metadata.mcpTools ? { mcpTools: fm.metadata.mcpTools } : {}),
  })),
};
const indexJson = `${JSON.stringify(index, null, 2)}\n`;

// --- README table ----------------------------------------------------------------

const mono = (items) => items.map((i) => `\`${i}\``).join(", ");
const escape = (text) => text.replaceAll("|", "\\|");

let table;
if (isProductRepo) {
  table = [
    "| Skill | Pairs with | MCP tools | What it does |",
    "| --- | --- | --- | --- |",
    ...skills.map(({ frontmatter: fm }) => {
      const link = `[\`${fm.name}\`](skills/${fm.name}/SKILL.md)`;
      const pairs = (fm.metadata.pairsWith ?? [])
        .map((p) => `[\`${p}\`](https://github.com/${config.siblingRepo}/blob/main/skills/${p}/SKILL.md)`)
        .join(", ");
      return `| ${link} | ${pairs} | ${mono(fm.metadata.mcpTools ?? [])} | ${escape(firstSentence(fm.description))} |`;
    }),
  ];
} else {
  const order = config.categories ?? [];
  const byCategory = [...skills].sort(
    (a, b) =>
      order.indexOf(a.frontmatter.metadata.category) -
        order.indexOf(b.frontmatter.metadata.category) ||
      a.dir.localeCompare(b.dir),
  );
  table = [
    "| Skill | Category | What it does |",
    "| --- | --- | --- |",
    ...byCategory.map(({ frontmatter: fm }) => {
      const link = `[\`${fm.name}\`](skills/${fm.name}/SKILL.md)`;
      return `| ${link} | ${fm.metadata.category} | ${escape(firstSentence(fm.description))} |`;
    }),
  ];
}

const readmePath = join(repoRoot, "README.md");
const readme = readFileSync(readmePath, "utf8");
const markers = /(<!-- SKILLS:START -->)[\s\S]*?(<!-- SKILLS:END -->)/;
if (!markers.test(readme)) {
  console.error("✗ README.md is missing the SKILLS:START/END markers");
  process.exit(1);
}
const nextReadme = readme.replace(markers, `$1\n\n${table.join("\n")}\n\n$2`);

// --- write or check ---------------------------------------------------------------

const indexPath = join(repoRoot, "skills-index.json");
if (check) {
  const stripDate = (text) => text.replace(/"generatedAt": "[^"]*"/, '"generatedAt": ""');
  let current = "";
  try {
    current = readFileSync(indexPath, "utf8");
  } catch {
    // missing file fails the comparison below
  }
  const drift = [];
  if (stripDate(current) !== stripDate(indexJson)) drift.push("skills-index.json");
  if (readme !== nextReadme) drift.push("README.md skill table");
  if (drift.length > 0) {
    console.error(`✗ stale: ${drift.join(", ")} — run \`npm run build:index\` and commit`);
    process.exit(1);
  }
  console.log("✓ skills-index.json and README table are current");
} else {
  writeFileSync(indexPath, indexJson);
  writeFileSync(readmePath, nextReadme);
  console.log(`✓ wrote skills-index.json (${skills.length} skills) and README table`);
}
