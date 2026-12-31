import { execFileSync, execSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

const [, , gitRef, captureDirArg] = process.argv;

if (!gitRef || !captureDirArg) {
  console.error("Usage: node scripts/e2e-capture-at-ref.mjs <git-ref> <capture-output-dir>");
  process.exit(1);
}

const repoRoot = resolve(process.cwd());
const captureDir = resolve(repoRoot, captureDirArg);
const headRev = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const targetRev = execFileSync("git", ["rev-parse", gitRef], { encoding: "utf8" }).trim();

function runCapture(cwd) {
  if (!process.env.E2E_SKIP_PLAYWRIGHT_INSTALL) {
    execSync("pnpm exec playwright install chromium", { cwd, stdio: "inherit" });
  }
  execSync("pnpm build", { cwd, stdio: "inherit" });
  execSync("pnpm exec playwright test e2e/capture.spec.ts", {
    cwd,
    stdio: "inherit",
    env: {
      ...process.env,
      CI: "1",
      E2E_SKIP_BUILD: "1",
      E2E_CAPTURE_DIR: captureDir,
    },
  });
}

if (targetRev === headRev) {
  runCapture(repoRoot);
  process.exit(0);
}

const worktreeParent = mkdtempSync(join(tmpdir(), "merocaro-e2e-"));
const worktreeDir = join(worktreeParent, "tree");

try {
  execFileSync("git", ["worktree", "add", "--detach", worktreeDir, targetRev], {
    cwd: repoRoot,
    stdio: "inherit",
  });
  execSync("pnpm install --frozen-lockfile", { cwd: worktreeDir, stdio: "inherit" });
  runCapture(worktreeDir);
} finally {
  if (existsSync(worktreeDir)) {
    execFileSync("git", ["worktree", "remove", "--force", worktreeDir], {
      cwd: repoRoot,
      stdio: "inherit",
    });
  }
  rmSync(worktreeParent, { recursive: true, force: true });
}
