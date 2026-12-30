import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NotesView } from "./notes-view";

const mockState = vi.hoisted(() => ({
  notes: new Map<
    string,
    {
      id: string;
      title: string;
      content: string;
      pinned: boolean;
      createdAt: string;
      updatedAt: string;
    }
  >(),
  seq: 1,
}));

vi.mock("../data/sqlite-note-repository", () => ({
  createSqliteNoteRepository: () => ({
    async list() {
      return [...mockState.notes.values()];
    },
    async create(input: { title?: string; content?: string; pinned?: boolean } = {}) {
      const now = `2026-12-30T06:00:0${mockState.seq}Z`;
      const note = {
        id: `n-${mockState.seq++}`,
        title: input.title ?? "",
        content: input.content ?? "",
        pinned: Boolean(input.pinned),
        createdAt: now,
        updatedAt: now,
      };
      mockState.notes.set(note.id, note);
      return note;
    },
    async update(
      id: string,
      input: { title: string; content: string; pinned: boolean },
    ) {
      const existing = mockState.notes.get(id)!;
      const updated = {
        ...existing,
        ...input,
        updatedAt: new Date(Date.parse(existing.updatedAt) + 1000).toISOString(),
      };
      mockState.notes.set(id, updated);
      return updated;
    },
    async remove(id: string) {
      mockState.notes.delete(id);
    },
  }),
}));

describe("NotesView", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockState.notes.clear();
    mockState.seq = 1;
  });

  it("creates, auto-saves, previews safe Markdown, pins, searches, and confirms delete", async () => {
    const user = userEvent.setup();
    render(<NotesView />);

    expect(await screen.findByText("No note selected")).toBeVisible();

    // Create first note via sidebar + button
    const sidebar = screen.getByRole("complementary", { name: "Notes list" });
    await user.click(within(sidebar).getByRole("button", { name: "New note" }));
    const titleInput = await screen.findByRole("textbox", {
      name: "Note title",
    });
    const contentInput = screen.getByRole("textbox", { name: "Note content" });

    await user.type(titleInput, "Release Plan");
    await user.type(
      contentInput,
      "## Goals\n- **Ship** cleanly\n[[bad](javascript:alert(1))",
    );

    // Wait for debounced auto-save
    await waitFor(
      () => {
        expect(screen.getByText("Saved")).toBeVisible();
      },
      { timeout: 1500 },
    );

    // Realtime split preview is active by default
    expect(screen.getByRole("button", { name: "Split" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    const preview = screen.getByLabelText("Markdown preview");
    expect(within(preview).getByRole("heading", { level: 2, name: "Goals" })).toBeVisible();
    expect(within(preview).getByText("Ship").tagName).toBe("STRONG");
    expect(within(preview).queryByRole("link", { name: "bad" })).not.toBeInTheDocument();
    expect(within(preview).getByText(/bad/)).toBeVisible();

    // Switch to full Preview mode
    await user.click(screen.getByRole("button", { name: "Preview" }));
    expect(
      screen.queryByRole("textbox", { name: "Note content" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Goals" })).toBeVisible();

    // Pin note
    await user.click(screen.getByRole("button", { name: "Pin note" }));
    expect(screen.getByRole("button", { name: "Unpin note" })).toBeVisible();

    // Search filters list
    await user.type(
      screen.getByRole("searchbox", { name: "Search notes" }),
      "nomatch",
    );
    expect(screen.getByText("No matching notes")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Clear search" }));

    // Delete with confirmation dialog (cancel keeps note, confirm deletes it)
    await user.click(screen.getByRole("button", { name: "Delete note" }));
    const cancelDialog = await screen.findByRole("dialog");
    await user.click(within(cancelDialog).getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("textbox", { name: "Note title" })).toHaveValue(
      "Release Plan",
    );

    await user.click(screen.getByRole("button", { name: "Delete note" }));
    const confirmDialog = await screen.findByRole("dialog");
    await user.click(within(confirmDialog).getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("No note selected")).toBeVisible();
  });

  it("displays BS YYYY-MM-DD dates when calendar system is BS", async () => {
    window.localStorage.setItem("slate.calendar.system", "bs");
    mockState.notes.set("n-1", {
      id: "n-1",
      title: "BS Note",
      content: "Hello",
      pinned: false,
      createdAt: "2026-12-30T06:00:00Z",
      updatedAt: "2026-12-30T06:00:00Z",
    });

    const user = userEvent.setup();
    render(<NotesView />);

    expect(await screen.findByText("Created 2083-09-15")).toBeVisible();
    expect(screen.getByText("2083-09-15")).toBeVisible();

    // Secondary sidebar resize via keyboard and double-click reset
    const resizer = screen.getByRole("separator", {
      name: "Resize notes sidebar",
    });
    expect(resizer).toHaveAttribute("aria-valuenow", "288");
    resizer.focus();
    await user.keyboard("{ArrowRight}");
    expect(resizer).toHaveAttribute("aria-valuenow", "304");
    expect(window.localStorage.getItem("slate.notes.sidebarWidth")).toBe("304");
    await user.dblClick(resizer);
    expect(resizer).toHaveAttribute("aria-valuenow", "288");
  });
});
