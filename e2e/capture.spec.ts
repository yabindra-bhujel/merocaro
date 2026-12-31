import { mkdirSync } from "node:fs";
import { join } from "node:path";

import { expect, test } from "@playwright/test";

const captureRoot = process.env.E2E_CAPTURE_DIR;

function shotPath(name: string): string {
  if (!captureRoot) {
    throw new Error("Set E2E_CAPTURE_DIR to capture branch comparison screenshots.");
  }
  mkdirSync(captureRoot, { recursive: true });
  return join(captureRoot, name);
}

test.describe("visual capture (base vs head)", () => {
  test.describe.configure({ mode: "serial" });

  test("calendar", async ({ page }) => {
    await page.goto("/calendar");
    await expect(page.getByRole("main")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: shotPath("calendar.png"), fullPage: false });
  });

  test("budget", async ({ page }) => {
    await page.goto("/budget");
    await expect(page.getByRole("heading", { name: "Budget" })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: shotPath("budget.png"), fullPage: false });
  });

  test("notes", async ({ page }) => {
    await page.goto("/notes");
    await expect(page.getByRole("heading", { name: "Notes" })).toBeVisible();
    await expect(page.getByText("Loading notes…")).toBeHidden({ timeout: 20_000 });
    await page.screenshot({ path: shotPath("notes.png"), fullPage: false });
  });
});
