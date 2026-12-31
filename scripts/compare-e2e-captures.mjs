import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { PNG } from "pngjs";
import pixelmatch from "pixelmatch";

const baseDir = process.argv[2] ?? "e2e/artifacts/base";
const headDir = process.argv[3] ?? "e2e/artifacts/head";
const diffDir = process.argv[4] ?? "e2e/artifacts/diff";
const reportPath = process.argv[5] ?? "e2e/artifacts/visual-diff.json";

const SHOTS = ["calendar.png", "budget.png", "notes.png"];
const MAX_DIFF_RATIO = Number(process.env.E2E_MAX_DIFF_RATIO ?? "0.02");

function loadPng(filePath) {
  return PNG.sync.read(readFileSync(filePath));
}

mkdirSync(diffDir, { recursive: true });

const results = [];
let failed = false;

for (const name of SHOTS) {
  const basePath = join(baseDir, name);
  const headPath = join(headDir, name);
  const entry = { name, basePath, headPath, status: "ok" };

  if (!existsSync(basePath) || !existsSync(headPath)) {
    entry.status = "missing";
    entry.message = `Missing capture (${existsSync(basePath) ? "head" : "base"}): ${name}`;
    failed = true;
    results.push(entry);
    continue;
  }

  const img1 = loadPng(basePath);
  const img2 = loadPng(headPath);

  if (img1.width !== img2.width || img1.height !== img2.height) {
    entry.status = "size_mismatch";
    entry.message = `Size mismatch for ${name}: base ${img1.width}x${img1.height}, head ${img2.width}x${img2.height}`;
    failed = true;
    results.push(entry);
    continue;
  }

  const diff = new PNG({ width: img1.width, height: img1.height });
  const diffPixels = pixelmatch(img1.data, img2.data, diff.data, img1.width, img1.height, {
    threshold: 0.1,
  });
  const ratio = diffPixels / (img1.width * img1.height);
  entry.diffPixels = diffPixels;
  entry.diffRatio = ratio;

  if (ratio > MAX_DIFF_RATIO) {
    entry.status = "changed";
    failed = true;
    const diffPath = join(diffDir, name);
    writeFileSync(diffPath, PNG.sync.write(diff));
    entry.diffPath = diffPath;
  }

  results.push(entry);
}

const report = {
  baseDir,
  headDir,
  maxDiffRatio: MAX_DIFF_RATIO,
  changed: results.filter(
    (r) => r.status === "changed" || r.status === "size_mismatch" || r.status === "missing",
  ),
  results,
  pass: !failed,
};

writeFileSync(reportPath, JSON.stringify(report, null, 2), "utf8");

if (!report.pass) {
  console.error("Visual captures differ from base branch.");
  for (const item of report.changed) {
    console.error(`- ${item.name}: ${item.message ?? `diff ratio ${item.diffRatio?.toFixed(4)}`}`);
  }
  process.exit(1);
}

console.log("Visual captures match base branch within threshold.");
