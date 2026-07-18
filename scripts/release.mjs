// Cut a GitHub Release for the version currently in package.json, with the
// per-skill zips attached. This is the `publish` step of the Changesets release
// flow (.github/workflows/release.yml) — it runs after the "Version Packages"
// PR merges — but it also works by hand (needs the `gh` CLI, authenticated).
//
// Idempotent: if a release for the current version already exists, it no-ops,
// so re-runs on every push to main are harmless.
import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { repoRoot } from "./lib.mjs";

const pkg = JSON.parse(readFileSync(join(repoRoot, "package.json"), "utf8"));
const tag = `v${pkg.version}`;

const run = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, { cwd: repoRoot, encoding: "utf8", ...opts });

// Already released? Nothing to do.
try {
  run("gh", ["release", "view", tag], {
    stdio: ["ignore", "ignore", "ignore"],
  });
  console.log(`✓ release ${tag} already exists — nothing to do`);
  process.exit(0);
} catch {
  // not found → create it below
}

// Release notes: the matching section of CHANGELOG.md, else let GitHub generate them.
function changelogSection(version) {
  let text = "";
  try {
    text = readFileSync(join(repoRoot, "CHANGELOG.md"), "utf8");
  } catch {
    return null;
  }
  const lines = text.split("\n");
  const heading = new RegExp(`^##\\s+${version.replace(/\./g, "\\.")}\\b`);
  const start = lines.findIndex((line) => heading.test(line));
  if (start === -1) return null;
  const rest = lines.slice(start + 1);
  const end = rest.findIndex((line) => /^##\s/.test(line));
  const body = (end === -1 ? rest : rest.slice(0, end)).join("\n").trim();
  return body || null;
}

// Build the per-skill zips.
run("bun", ["run", "zips"], { stdio: "inherit" });

const zipsDir = join(repoRoot, "dist/zips");
const zips = readdirSync(zipsDir)
  .filter((f) => f.endsWith(".zip"))
  .map((f) => join(zipsDir, f));
if (zips.length === 0) {
  console.error("✗ no zips found in dist/zips — aborting release");
  process.exit(1);
}

const notes = changelogSection(pkg.version);
const noteArgs = notes ? ["--notes", notes] : ["--generate-notes"];

run("gh", ["release", "create", tag, ...zips, "--title", tag, ...noteArgs], {
  stdio: "inherit",
});
console.log(`✓ published ${tag} with ${zips.length} skill zips`);
