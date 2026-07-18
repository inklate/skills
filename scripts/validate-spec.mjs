// Cross-check every skill against the CANONICAL agentskills.io validator
// (`skills-ref validate`, https://github.com/agentskills/agentskills/tree/main/skills-ref).
//
// This is an OPTIONAL second opinion. Our own scripts/validate-skills.mjs is the
// production gate and already enforces the spec's hard limits (name ≤64,
// description ≤1024, etc.); skills-ref is a Python/uv package the authors label
// "for demonstration purposes only," so we never make CI hard-depend on it.
//
// Runner resolution, in order:
//   1. a `skills-ref` binary on PATH        (e.g. `uv tool install …`)
//   2. `uvx` on PATH  → run from the git source with no install step
//   3. neither        → print install hints and SKIP (exit 0, soft gate)
//
// When a runner IS found, any skill it rejects fails this check (exit 1).
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { loadSkills, repoRoot } from "./lib.mjs";

const SOURCE =
  process.env.SKILLS_REF_SOURCE ??
  "git+https://github.com/agentskills/agentskills.git#subdirectory=skills-ref";

const onPath = (cmd) =>
  spawnSync(cmd, ["--version"], { stdio: "ignore" }).status === 0;

/** Returns argv prefix for `skills-ref`, or null if no runner is available. */
function resolveRunner() {
  if (onPath("skills-ref")) return ["skills-ref"];
  if (onPath("uvx")) return ["uvx", "--from", SOURCE, "skills-ref"];
  return null;
}

const runner = resolveRunner();
if (!runner) {
  console.warn(
    "⚠ skills-ref not found — skipping the canonical spec cross-check.\n" +
      "  (scripts/validate-skills.mjs already enforces the agentskills.io limits.)\n" +
      "  To enable it, install uv (https://docs.astral.sh/uv/) — then this runs via uvx —\n" +
      "  or install the binary: uv tool install --from \\\n" +
      `    '${SOURCE}' skills-ref`,
  );
  process.exit(0);
}

const skills = loadSkills();
const failed = [];
for (const { dir } of skills) {
  const skillPath = join(repoRoot, "skills", dir);
  const result = spawnSync(
    runner[0],
    [...runner.slice(1), "validate", skillPath],
    {
      encoding: "utf8",
    },
  );
  if (result.error) {
    console.warn(
      `⚠ could not run skills-ref (${result.error.message}) — skipping cross-check`,
    );
    process.exit(0);
  }
  if (result.status !== 0) {
    failed.push(dir);
    const out = `${result.stdout ?? ""}${result.stderr ?? ""}`.trim();
    console.error(`✗ skills/${dir}\n${out.replace(/^/gm, "    ")}`);
  }
}

if (failed.length > 0) {
  console.error(
    `\n✗ skills-ref rejected ${failed.length} skill(s): ${failed.join(", ")}`,
  );
  process.exit(1);
}
console.log(
  `✓ skills-ref validated ${skills.length} skills (via ${runner[0]})`,
);
