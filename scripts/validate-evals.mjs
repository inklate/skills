// Lint every skill's evals/evals.json against the agentskills.io eval format
// (https://agentskills.io/skill-creation/evaluating-skills):
//   { "skill_name": "<slug>", "evals": [
//     { "id", "prompt", "expected_output", "assertions": [...], "files"?: [...] } ] }
//
// Evals are OPTIONAL per the spec, so a skill without an evals/ directory passes.
// When evals/evals.json IS present it must be well-formed. Set "requireEvals": true
// in repo.config.json to additionally require every skill to ship one.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { config, loadSkills, repoRoot } from "./lib.mjs";

const problems = [];
const fail = (where, message) => problems.push(`${where}: ${message}`);

const isNonEmptyString = (value) =>
  typeof value === "string" && value.trim().length > 0;

const skills = loadSkills();
let linted = 0;

for (const { dir } of skills) {
  const skillDir = join(repoRoot, "skills", dir);
  const evalsPath = join(skillDir, "evals", "evals.json");
  const where = `skills/${dir}/evals/evals.json`;

  if (!existsSync(evalsPath)) {
    if (config.requireEvals)
      fail(`skills/${dir}`, "missing evals/evals.json (requireEvals is on)");
    continue;
  }

  let doc;
  try {
    doc = JSON.parse(readFileSync(evalsPath, "utf8"));
  } catch (error) {
    fail(where, `invalid JSON — ${error.message}`);
    continue;
  }

  if (doc.skill_name !== dir) {
    fail(
      where,
      `skill_name ${JSON.stringify(doc.skill_name)} must equal the folder "${dir}"`,
    );
  }
  if (!Array.isArray(doc.evals) || doc.evals.length === 0) {
    fail(where, "evals must be a non-empty array");
    continue;
  }

  const ids = new Set();
  doc.evals.forEach((testCase, index) => {
    const at = `${where} eval[${index}]`;
    if (testCase == null || typeof testCase !== "object") {
      fail(at, "must be an object");
      return;
    }

    if (testCase.id === undefined || testCase.id === null) {
      fail(at, "id is required");
    } else if (ids.has(testCase.id)) {
      fail(at, `duplicate id ${JSON.stringify(testCase.id)}`);
    } else {
      ids.add(testCase.id);
    }

    if (!isNonEmptyString(testCase.prompt))
      fail(at, "prompt must be a non-empty string");
    if (!isNonEmptyString(testCase.expected_output)) {
      fail(at, "expected_output must be a non-empty string");
    }

    if (
      !Array.isArray(testCase.assertions) ||
      testCase.assertions.length === 0
    ) {
      fail(at, "assertions must be a non-empty array of strings");
    } else if (!testCase.assertions.every(isNonEmptyString)) {
      fail(at, "every assertion must be a non-empty string");
    }

    if (testCase.files !== undefined) {
      if (!Array.isArray(testCase.files)) {
        fail(at, "files must be an array when present");
      } else {
        for (const file of testCase.files) {
          if (!isNonEmptyString(file))
            fail(at, "each file must be a non-empty string");
          else if (!existsSync(join(skillDir, file)))
            fail(at, `file "${file}" does not exist`);
        }
      }
    }
  });
  linted++;
}

if (problems.length > 0) {
  console.error(`✗ ${problems.length} eval problem(s):\n`);
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(`✓ evals valid (${linted}/${skills.length} skills have evals)`);
