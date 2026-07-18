// Package each skill directory as dist/zips/<name>.zip for GitHub Release
// attachments (the Claude Desktop / Cowork upload rail).
import { execSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { loadSkills, repoRoot } from "./lib.mjs";

const outDir = join(repoRoot, "dist/zips");
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const skills = loadSkills();
for (const { dir } of skills) {
  execSync(
    `zip -qr ${JSON.stringify(join(outDir, `${dir}.zip`))} ${JSON.stringify(dir)}`,
    {
      cwd: join(repoRoot, "skills"),
    },
  );
}
console.log(`✓ ${skills.length} zips in dist/zips/`);
