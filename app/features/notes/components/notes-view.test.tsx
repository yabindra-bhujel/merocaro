import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { NoteDetailView } from "./note-detail-view";
import { NotesIndexView } from "./notes-index-view";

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

function renderNotesRoutes(initialEntry = "/notes") {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/notes" element={<NotesIndexView />} />
        <Route path="/notes/:noteId" element={<NoteDetailView />} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Notes 2-screen flow", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockState.notes.clear();
    mockState.seq = 1;
  });

  it("creates from index, edits and auto-saves on detail page, toggles interactive checklist, switches modes, pins, and deletes back to index", async () => {
    const user = userEvent.setup();
    renderNotesRoutes("/notes");

    expect(await screen.findByText("No notes yet")).toBeVisible();

    // Create note from index -> navigates to detail page in Write mode
    await user.click(screen.getAllByRole("button", { name: "New note" })[0]);

    const titleInput = await screen.findByRole("textbox", {
      name: "Note title",
    });
    expect(screen.getByRole("button", { name: "Write" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    const contentInput = screen.getByRole("textbox", { name: "Note content" });
    await user.type(titleInput, "Release Plan");
    await user.type(
      contentInput,
      "## Goals\n- [[ ] Ship cleanly\n- **Bold** item\n[[bad](javascript:alert(1))",
    );

    // Wait for debounced auto-save
    await waitFor(
      () => {
        expect(screen.getByText("Saved")).toBeVisible();
      },
      { timeout: 1500 },
    );

    // Switch to Preview mode and verify safe Markdown + interactive checklist
    await user.click(screen.getByRole("button", { name: "Preview" }));
    const preview = screen.getByLabelText("Markdown preview");
    expect(
      within(preview).getByRole("heading", { level: 2, name: "Goals" }),
    ).toBeVisible();
    expect(within(preview).getByText("Bold").tagName).toBe("STRONG");
    expect(
      within(preview).queryByRole("link", { name: "bad" }),
    ).not.toBeInTheDocument();

    const checkbox = within(preview).getByRole("checkbox");
    expect(checkbox).not.toBeChecked();
    expect(screen.getByText("0/1 done")).toBeVisible();

    await user.click(checkbox);
    expect(checkbox).toBeChecked();
    expect(screen.getByText("1/1 done")).toBeVisible();

    // Switch to Split mode and confirm both panes render
    await user.click(screen.getByRole("button", { name: "Split" }));
    expect(screen.getByRole("textbox", { name: "Note content" })).toBeVisible();
    expect(screen.getByLabelText("Markdown preview")).toBeVisible();

    // Pin note
    await user.click(screen.getByRole("button", { name: "Pin note" }));
    expect(screen.getByRole("button", { name: "Unpin note" })).toBeVisible();

    // Go back to index and confirm pinned section + clean preview + checklist badge
    await user.click(screen.getByRole("link", { name: "Notes" }));
    expect(
      await screen.findByRole("heading", { level: 2, name: "Pinned" }),
    ).toBeVisible();
    expect(screen.getByText("Release Plan")).toBeVisible();
    expect(screen.getByText("1/1")).toBeVisible();

    // Filter notes by search
    await user.type(
      screen.getByRole("searchbox", { name: "Search notes" }),
      "nomatch",
    );
    expect(screen.getByText("No matching notes")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Clear search" }));

    // Open note again, delete via More actions menu
    await user.click(screen.getByRole("link", { name: /Release Plan/ }));
    expect(await screen.findByRole("textbox", { name: "Note title" })).toHaveValue(
      "Release Plan",
    );

    await user.click(screen.getByRole("button", { name: "More actions" }));
    await user.click(screen.getByRole("button", { name: "Delete note" }));
    const cancelDialog = await screen.findByRole("dialog");
    await user.click(within(cancelDialog).getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("textbox", { name: "Note title" })).toHaveValue(
      "Release Plan",
    );

    await user.click(screen.getByRole("button", { name: "More actions" }));
    await user.click(screen.getByRole("button", { name: "Delete note" }));
    const confirmDialog = await screen.findByRole("dialog");
    await user.click(within(confirmDialog).getByRole("button", { name: "Delete" }));

    expect(await screen.findByText("No notes yet")).toBeVisible();
  });

  it("displays BS updatedAt dates, strips inline markdown in previews, and supports filtering and switcher", async () => {
    window.localStorage.setItem("slate.calendar.system", "bs");
    mockState.notes.set("n-1", {
      id: "n-1",
      title: "Design Principles",
      content: "**Monochrome first** — color only on meaning",
      pinned: true,
      createdAt: "2026-12-20T06:00:00Z",
      updatedAt: "2026-12-30T06:00:00Z",
    });
    mockState.notes.set("n-2", {
      id: "n-2",
      title: "Checklist Note",
      content: "- [x] Confirm\n- [ ] Book bus",
      pinned: false,
      createdAt: "2026-12-25T06:00:00Z",
      updatedAt: "2026-12-29T06:00:00Z",
    });

    const user = userEvent.setup();
    renderNotesRoutes("/notes");

    expect(await screen.findByText("2083-09-15")).toBeVisible();
    expect(screen.getByText("Monochrome first — color only on meaning")).toBeVisible();
    expect(screen.queryByText(/\*\*Monochrome/)).not.toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeVisible();

    // Filter to Checklists
    await user.click(screen.getByRole("button", { name: "Checklists" }));
    expect(screen.getByText("Checklist Note")).toBeVisible();
    expect(screen.queryByText("Design Principles")).not.toBeInTheDocument();

    // Open Checklist Note -> opens in Preview mode by default with interactive checkboxes
    await user.click(screen.getByRole("link", { name: /Checklist Note/ }));
    expect(await screen.findByText("Updated 2083-09-14")).toBeVisible();
    expect(screen.getByRole("button", { name: "Preview" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // Jump to another note via the header switcher
    await user.click(screen.getByRole("button", { name: "Switch note" }));
    await user.click(screen.getByRole("button", { name: /Design Principles/ }));
    expect(await screen.findByRole("textbox", { name: "Note title" })).toHaveValue(
      "Design Principles",
    );
  });
});
