import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BACKUP_FORMAT, BACKUP_VERSION } from "~/lib/db/backup";
import { THEME_STORAGE_KEY } from "~/lib/preferences";
import { WORKSPACE_DATA_CHANGE_EVENT } from "~/lib/workspace-events";

import { FOLDER_URL_STORAGE_KEY, LAST_SYNC_STORAGE_KEY } from "../utils/google-drive-sync";
import { DataBackupSection } from "./data-backup-section";

const mockDb = vi.hoisted(() => ({
  exec: vi.fn(async () => {}),
  query: vi.fn(async () => []),
}));

const mockPersistence = vi.hoisted(() => ({
  getState: vi.fn<() => Promise<"granted" | "prompt" | "denied" | "unsupported">>(
    async () => "prompt",
  ),
  request: vi.fn<() => Promise<"granted" | "prompt" | "denied" | "unsupported">>(
    async () => "granted",
  ),
}));

vi.mock("~/lib/db/sqlite-client", () => ({
  getLocalDatabase: () => mockDb,
}));

vi.mock("~/lib/db/storage-persistence", () => ({
  getStoragePersistenceState: mockPersistence.getState,
  requestPersistentStorage: mockPersistence.request,
}));

describe("DataBackupSection", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockDb.exec.mockClear();
    mockDb.query.mockReset();
    mockDb.query.mockResolvedValue([]);
    mockPersistence.getState.mockReset();
    mockPersistence.getState.mockResolvedValue("prompt");
    mockPersistence.request.mockReset();
    mockPersistence.request.mockResolvedValue("granted");
  });

  it("requests persistent storage and displays Protected when granted", async () => {
    const user = userEvent.setup();
    render(<DataBackupSection />);

    expect(await screen.findByText("Off")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Enable" }));

    expect(mockPersistence.request).toHaveBeenCalledTimes(1);
    expect(await screen.findByText("Protected")).toBeVisible();
    expect(screen.getByText(/won't auto-delete/i)).toBeVisible();
  });

  it("exports backup JSON and reports record count", async () => {
    const createObjectURL = vi.fn(() => "blob:backup");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", { value: createObjectURL, configurable: true });
    Object.defineProperty(URL, "revokeObjectURL", { value: revokeObjectURL, configurable: true });
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    mockDb.query.mockImplementation(async (sql?: unknown) => {
      const text = String(sql ?? "");
      if (text.includes("sqlite_master")) {
        return [{ name: "notes" }] as never;
      }
      if (text.includes("FROM notes")) {
        return [
          {
            id: "n-1",
            title: "Hello",
            content: "World",
            pinned: 0,
            created_at: "2026-12-31T00:00:00Z",
            updated_at: "2026-12-31T00:00:00Z",
          },
        ] as never;
      }
      return [] as never;
    });

    const user = userEvent.setup();
    render(<DataBackupSection />);

    await user.click(screen.getByRole("button", { name: "Export" }));

    expect(await screen.findByText("Exported 1 record.")).toBeVisible();
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:backup");

    clickSpy.mockRestore();
  });

  it("imports valid backup JSON, restores preferences, and reports errors on invalid JSON", async () => {
    const user = userEvent.setup();
    render(<DataBackupSection />);

    const input = screen.getByLabelText("Import backup file");

    const invalidFile = new File(["{bad json"], "broken.json", { type: "application/json" });
    await user.upload(input, invalidFile);
    expect(await screen.findByRole("alert")).toHaveTextContent("valid JSON");

    const validPayload = JSON.stringify({
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: "2026-12-31T00:00:00Z",
      tables: {
        budget_limits: [{ period_key: "ad-2026-12", amount: 50000 }],
      },
      preferences: {
        [THEME_STORAGE_KEY]: "dark",
      },
    });
    const validFile = new File([validPayload], "merocaro-backup.json", {
      type: "application/json",
    });
    await user.upload(input, validFile);

    await waitFor(() => {
      expect(screen.getByText("Restored 1 record.")).toBeVisible();
    });
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });

  it("shows Clear local data on desktop and requires dialog confirmation before deleting", async () => {
    window.localStorage.setItem(LAST_SYNC_STORAGE_KEY, "2027-01-01T00:00:00.000Z");
    window.localStorage.setItem(FOLDER_URL_STORAGE_KEY, "https://drive.google.com/drive/folders/1");
    mockDb.query.mockImplementation(async (sql?: unknown) => {
      const text = String(sql ?? "");
      if (text.includes("sqlite_master")) {
        return [{ name: "notes" }] as never;
      }
      return [] as never;
    });

    const changeListener = vi.fn();
    window.addEventListener(WORKSPACE_DATA_CHANGE_EVENT, changeListener);

    const user = userEvent.setup();
    render(<DataBackupSection />);

    // Open and cancel first — nothing deleted.
    await user.click(screen.getByRole("button", { name: "Delete all" }));
    expect(await screen.findByText("Delete all local data?")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(mockDb.exec).not.toHaveBeenCalled();

    // Open and confirm — tables cleared, sync keys cleared, workspace notified.
    await user.click(screen.getByRole("button", { name: "Delete all" }));
    const confirmButtons = screen.getAllByRole("button", { name: "Delete all" });
    await user.click(confirmButtons[confirmButtons.length - 1]);

    expect(await screen.findByText("All local data deleted on this device.")).toBeVisible();
    expect(mockDb.exec).toHaveBeenCalledWith("DELETE FROM notes");
    expect(window.localStorage.getItem(LAST_SYNC_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem(FOLDER_URL_STORAGE_KEY)).toBeNull();
    expect(changeListener).toHaveBeenCalledTimes(1);

    window.removeEventListener(WORKSPACE_DATA_CHANGE_EVENT, changeListener);
  });
});
