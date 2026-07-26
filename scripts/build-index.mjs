// Build every generated artifact from the skills — the repo's single source of
// truth — and, with `--check`, verify the committed copies are current without
// writing. CI runs `--check` so the artifacts can't drift from the skills.
//
// Generated artifacts:
//   - skills-index.json               (the repo→site contract)
//   - README.md skill table           (between the SKILLS:START/END markers)
//   - .claude-plugin/plugin.json       ┐ Claude Code plugin manifests, only when
//   - .claude-plugin/marketplace.json  ┘ repo.config.json declares a `plugin` block
//
// generatedAt is informational and ignored by the drift check.
import { execSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import * as prettier from "prettier";
import { config, firstSentence, loadSkills, repoRoot } from "./lib.mjs";

const check = process.argv.includes("--check");
const skills = loadSkills();
const isProductRepo = config.toolLint;
const pkg = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8"));

const asJson = (value) => `${JSON.stringify(value, null, 2)}\n`;

// skills-index.json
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
    ...(fm.metadata.cliCommands
      ? { cliCommands: fm.metadata.cliCommands }
      : {}),
  })),
};

// Claude Code plugin manifests — the whole repo is one plugin (`source: "./"`),
// and skills are auto-discovered from skills/, so we never enumerate them here.
// Version is sourced from package.json so there is exactly one place to bump it.
const jsonArtifacts = [
  {
    path: join(repoRoot, "skills-index.json"),
    content: asJson(index),
    stripDate: true,
  },
];

if (config.plugin) {
  const p = config.plugin;
  const pluginManifest = {
    name: p.name,
    displayName: p.displayName,
    version: pkg.version,
    description: p.description,
    author: p.author,
    homepage: p.homepage,
    repository: p.repository,
    license: p.license,
    keywords: p.keywords,
  };
  const marketplace = {
    name: p.marketplaceName,
    owner: p.owner,
    plugins: [
      {
        name: p.name,
        source: "./",
        description: p.description,
        version: pkg.version,
        author: p.author,
        homepage: p.homepage,
        license: p.license,
        keywords: p.keywords,
      },
    ],
  };
  jsonArtifacts.push(
    {
      path: join(repoRoot, ".claude-plugin/plugin.json"),
      content: asJson(pluginManifest),
    },
    {
      path: join(repoRoot, ".claude-plugin/marketplace.json"),
      content: asJson(marketplace),
    },
  );
}

// README table
const mono = (items) => items.map((i) => `\`${i}\``).join(", ");
const escape = (text) => text.replaceAll("|", "\\|");

let table;
if (isProductRepo) {
  // The CLI is the primary transport, so the table shows the commands a skill
  // drives; each skill's frontmatter carries the MCP twin of every one of them
  // (and skills-index.json carries both lists in full).
  table = [
    "| Skill | Pairs with | Drives (`inklate …`) | What it does |",
    "| --- | --- | --- | --- |",
    ...skills.map(({ frontmatter: fm }) => {
      const link = `[\`${fm.name}\`](skills/${fm.name}/SKILL.md)`;
      const pairs = (fm.metadata.pairsWith ?? [])
        .map(
          (p) =>
            `[\`${p}\`](https://github.com/${config.siblingRepo}/blob/main/skills/${p}/SKILL.md)`,
        )
        .join(", ");
      return `| ${link} | ${pairs} | ${mono(fm.metadata.cliCommands ?? fm.metadata.mcpTools ?? [])} | ${escape(firstSentence(fm.description))} |`;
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

const prettierOptions = (await prettier.resolveConfig(readmePath)) ?? {};
const formattedTable = (
  await prettier.format(table.join("\n"), {
    ...prettierOptions,
    parser: "markdown",
  })
).trimEnd();
const nextReadme = readme.replace(markers, `$1\n\n${formattedTable}\n\n$2`);

// write or check
const stripDate = (text) =>
  text.replace(/"generatedAt": "[^"]*"/, '"generatedAt": ""');

if (check) {
  const drift = [];
  for (const artifact of jsonArtifacts) {
    let current = "";
    try {
      current = readFileSync(artifact.path, "utf8");
    } catch {
      // missing file fails the comparison below
    }
    const norm = artifact.stripDate ? stripDate : (text) => text;
    if (norm(current) !== norm(artifact.content))
      drift.push(relative(repoRoot, artifact.path));
  }
  if (readme !== nextReadme) drift.push("README.md skill table");
  if (drift.length > 0) {
    console.error(
      `✗ stale: ${drift.join(", ")} — run \`bun run build:index\` and commit`,
    );
    process.exit(1);
  }
  console.log(
    `✓ ${jsonArtifacts.length} generated file(s) + README table are current`,
  );
} else {
  for (const artifact of jsonArtifacts)
    writeFileSync(artifact.path, artifact.content);
  writeFileSync(readmePath, nextReadme);
  console.log(
    `✓ wrote ${jsonArtifacts.length} generated file(s) (${skills.length} skills) and README table`,
  );
}
