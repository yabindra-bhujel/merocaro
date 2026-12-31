import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";

const baseRef = process.env.BASE_BRANCH ?? process.argv[2] ?? "main";
const headRef = process.env.HEAD_BRANCH ?? process.argv[3] ?? "HEAD";

const repoRoot = resolve(process.cwd());
const baseDir = join(repoRoot, "e2e/artifacts/base");
const headDir = join(repoRoot, "e2e/artifacts/head");
const diffDir = join(repoRoot, "e2e/artifacts/diff");

for (const dir of [baseDir, headDir, diffDir]) {
  if (existsSync(dir)) {
    rmSync(dir, { recursive: true, force: true });
  }
  mkdirSync(dir, { recursive: true });
}

const baseSha = execFileSync("git", ["rev-parse", baseRef], {
  encoding: "utf8",
  cwd: repoRoot,
}).trim();

console.log(`Capturing visuals at ${baseRef} (${baseSha})…`);
execFileSync("node", ["scripts/e2e-capture-at-ref.mjs", baseSha, "e2e/artifacts/base"], {
  cwd: repoRoot,
  stdio: "inherit",
});

console.log(`Capturing visuals at ${headRef}…`);
execFileSync("node", ["scripts/e2e-capture-at-ref.mjs", headRef, "e2e/artifacts/head"], {
  cwd: repoRoot,
  stdio: "inherit",
});

console.log("Comparing captures…");
execFileSync(
  "node",
  ["scripts/compare-e2e-captures.mjs", baseDir, headDir, diffDir, "e2e/artifacts/visual-diff.json"],
  { cwd: repoRoot, stdio: "inherit" },
);
