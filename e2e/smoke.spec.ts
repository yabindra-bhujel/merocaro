import { expect, test } from "@playwright/test";

test.describe("merocaro E2E", () => {
  test("notes persist across reload via SQLite WASM + OPFS", async ({ page }) => {
    const title = "E2E Persistence Note";
    const body = "Saved in SQLite WASM and restored after reload.";

    await page.goto("/notes", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { name: "Notes" })).toBeVisible();
    await expect(page.getByText("Loading notes…")).toBeHidden({ timeout: 20_000 });

    await page
      .getByRole("button", { name: /^new note$/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/notes\/[0-9a-f-]+/i);

    const titleInput = page.getByLabel("Note title");
    const contentInput = page.getByLabel("Note content");
    await titleInput.fill(title);
    await contentInput.fill(body);
    await expect(titleInput).toHaveValue(title);
    await expect(contentInput).toHaveValue(body);
    await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 10_000 });

    await page.goto("/notes", { waitUntil: "networkidle" });
    await expect(page.getByText("Loading notes…")).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText(title)).toBeVisible();

    await page.getByText(title).first().click();
    await expect(page.getByText(body)).toBeVisible();
  });

  test("settings backup exports and restores local data", async ({ page }) => {
    const title = "E2E Backup Note";
    const body = "Included in JSON backup export and restore.";

    await page.goto("/notes", { waitUntil: "networkidle" });
    await expect(page.getByText("Loading notes…")).toBeHidden({ timeout: 20_000 });

    await page
      .getByRole("button", { name: /^new note$/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/notes\/[0-9a-f-]+/i);

    await page.getByLabel("Note title").fill(title);
    await page.getByLabel("Note content").fill(body);
    await expect(page.getByText("Saved", { exact: true })).toBeVisible({ timeout: 10_000 });

    await page.goto("/settings", { waitUntil: "networkidle" });
    await expect(page.getByText(/export or restore all local data/i)).toBeVisible();

    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: /^export$/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toMatch(/\.json$/);
    await expect(page.getByRole("status")).toContainText(/Exported [1-9]\d* records?\./);

    const backupPath = await download.path();
    expect(backupPath).toBeTruthy();

    await page.getByLabel("Import backup file").setInputFiles(backupPath!);
    await expect(page.getByRole("status")).toContainText(/Restored [1-9]\d* records?\./);

    await page.goto("/notes", { waitUntil: "networkidle" });
    await expect(page.getByText("Loading notes…")).toBeHidden({ timeout: 20_000 });
    await expect(page.getByText(title)).toBeVisible();
  });

  test("command palette opens from workspace header", async ({ page }) => {
    await page.goto("/calendar", { waitUntil: "networkidle" });
    await expect(page.getByRole("main")).toBeVisible();
    await page.getByRole("button", { name: /command palette/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.getByLabel("Command palette search")).toBeVisible();
  });
});
