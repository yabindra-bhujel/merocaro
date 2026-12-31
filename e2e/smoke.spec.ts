import { expect, test } from "@playwright/test";

test.describe("merocaro smoke flows", () => {
  test("calendar route loads with month grid", async ({ page }) => {
    await page.goto("/calendar");
    await expect(page.getByRole("main")).toBeVisible();
  });

  test("opens command palette", async ({ page }) => {
    await page.goto("/calendar");
    await page.getByRole("button", { name: /command palette/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByLabel("Command palette search")).toBeVisible();
  });

  test("notes workspace initializes sqlite storage", async ({ page }) => {
    await page.goto("/notes");
    await expect(page.getByRole("heading", { name: "Notes" })).toBeVisible();
    await expect(page.getByText("Loading notes…")).toBeHidden({ timeout: 20_000 });
    await expect(page.getByRole("button", { name: /^new note$/i }).first()).toBeEnabled();
  });

  test("settings data backup section loads", async ({ page }) => {
    await page.goto("/settings");
    await expect(page.getByText(/export or restore all local data/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /^export$/i })).toBeEnabled();
  });
});
