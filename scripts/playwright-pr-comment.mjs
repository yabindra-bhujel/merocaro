import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const logPath = process.argv[2] ?? "e2e-output.txt";
const visualReportPath = process.argv[3] ?? "e2e/artifacts/visual-diff.json";

function readEvent() {
  const eventPath = process.env.GITHUB_EVENT_PATH;
  if (!eventPath || !existsSync(eventPath)) {
    return null;
  }
  return JSON.parse(readFileSync(eventPath, "utf8"));
}

function buildVisualSection() {
  if (!existsSync(visualReportPath)) {
    return null;
  }

  const report = JSON.parse(readFileSync(visualReportPath, "utf8"));
  if (report.pass) {
    return "✅ **Visual check:** screenshots match the base branch (within threshold).";
  }

  const lines = [
    "⚠️ **UI changes detected** — screenshots differ from the base branch.",
    "",
    "If this is intentional, say so in the PR (e.g. **intentional UI change**) and attach before/after context for reviewers.",
    "",
    "| Screen | Diff ratio |",
    "| --- | --- |",
  ];

  for (const item of report.results) {
    if (item.status === "changed" || item.status === "size_mismatch" || item.status === "missing") {
      const ratio =
        typeof item.diffRatio === "number" ? `${(item.diffRatio * 100).toFixed(2)}%` : item.status;
      lines.push(`| ${item.name} | ${ratio} |`);
    }
  }

  lines.push("", "Diff images (local): `e2e/artifacts/diff/`");
  return lines.join("\n");
}

function buildBody({ smokeFailed, logText, visualSection }) {
  const lines = ["### E2E (Playwright)", ""];

  if (visualSection) {
    lines.push(visualSection, "");
  }

  if (!smokeFailed) {
    lines.push("✅ Smoke flows passed on this branch.");
  } else {
    lines.push("❌ Smoke E2E failed. See log tail below.");
  }

  if (logText.trim()) {
    const tail = logText.slice(-3500);
    const fence = tail.includes("```") ? "````" : "```";
    lines.push(
      "",
      "<details>",
      "<summary>Smoke log (tail)</summary>",
      "",
      fence,
      tail,
      fence,
      "</details>",
    );
  }

  return lines.join("\n");
}

function main() {
  if (process.env.GITHUB_EVENT_NAME !== "pull_request") {
    return;
  }

  const event = readEvent();
  const prNumber = event?.pull_request?.number;
  if (!prNumber) {
    return;
  }

  const smokeFailed = process.env.E2E_OUTCOME === "failure";
  const logText = existsSync(logPath) ? readFileSync(logPath, "utf8") : "";
  const visualSection = buildVisualSection();
  const marker = "<!-- merocaro-playwright-e2e -->";
  const body = buildBody({ smokeFailed, logText, visualSection });
  const fullBody = `${marker}\n${body}`;
  const bodyFile = join(tmpdir(), "merocaro-e2e-pr-comment.md");
  writeFileSync(bodyFile, fullBody, "utf8");

  const token = process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN;
  if (!token) {
    console.warn("No GITHUB_TOKEN; skipping PR comment.");
    return;
  }

  const env = { ...process.env, GH_TOKEN: token };
  const existing = execFileSync(
    "gh",
    [
      "api",
      `repos/${event.repository.full_name}/issues/${prNumber}/comments`,
      "--paginate",
      "--slurp",
    ],
    { encoding: "utf8", env },
  );
  const comments = JSON.parse(existing).flat();
  const prior = comments.find((comment) => comment.body?.includes(marker));

  if (prior) {
    execFileSync(
      "gh",
      [
        "api",
        "-X",
        "PATCH",
        `repos/${event.repository.full_name}/issues/comments/${prior.id}`,
        "-F",
        `body=@${bodyFile}`,
      ],
      { stdio: "inherit", env },
    );
    return;
  }

  execFileSync(
    "gh",
    ["pr", "comment", String(prNumber), "--body-file", bodyFile, "-R", event.repository.full_name],
    { stdio: "inherit", env },
  );
}

main();
