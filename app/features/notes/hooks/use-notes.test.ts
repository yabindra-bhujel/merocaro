import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CALENDAR_SYSTEM_STORAGE_KEY } from "~/lib/nepali-date";

import type { NoteRepository } from "../data/note-repository";
import type { Note, NoteCreateInput, NoteUpdateInput } from "../types";
import { useNotes } from "./use-notes";

function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: "n-1",
    title: "Note",
    content: "Body",
    pinned: false,
    createdAt: "2026-12-30T00:00:00.000Z",
    updatedAt: "2026-12-30T00:00:00.000Z",
    ...overrides,
  };
}

function createMemoryNoteRepository(initialNotes: Note[] = []) {
  const store = new Map<string, Note>(initialNotes.map((n) => [n.id, n]));
  let seq = initialNotes.length + 1;

  const repository: NoteRepository = {
    list: vi.fn(async () => [...store.values()]),
    create: vi.fn(async (input: NoteCreateInput = {}) => {
      const now = new Date(Date.UTC(2026, 11, 30, 1, 0, seq)).toISOString();
      const note: Note = {
        id: `n-${seq++}`,
        title: input.title ?? "",
        content: input.content ?? "",
        pinned: Boolean(input.pinned),
        createdAt: now,
        updatedAt: now,
      };
      store.set(note.id, note);
      return note;
    }),
    update: vi.fn(async (id: string, input: NoteUpdateInput) => {
      const existing = store.get(id);
      if (!existing) {
        throw new Error("Note not found");
      }
      const updated: Note = {
        ...existing,
        ...input,
        updatedAt: new Date(Date.UTC(2026, 11, 30, 2, 0, seq++)).toISOString(),
      };
      store.set(id, updated);
      return updated;
    }),
    remove: vi.fn(async (id: string) => {
      store.delete(id);
    }),
  };

  return { repository, store };
}

describe("useNotes", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("loads and sorts notes, selects the first note, and clears isLoading", async () => {
    const { repository } = createMemoryNoteRepository([
      makeNote({ id: "old", updatedAt: "2026-12-28T00:00:00.000Z" }),
      makeNote({ id: "pinned", pinned: true, updatedAt: "2026-12-27T00:00:00.000Z" }),
      makeNote({ id: "new", updatedAt: "2026-12-29T00:00:00.000Z" }),
    ]);

    const { result } = renderHook(() => useNotes(repository));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.notes.map((n) => n.id)).toEqual([
      "pinned",
      "new",
      "old",
    ]);
    expect(result.current.activeNoteId).toBe("pinned");
    expect(result.current.activeNote?.id).toBe("pinned");
    expect(result.current.error).toBeNull();
  });

  it("reports an error when loading notes fails", async () => {
    const { repository } = createMemoryNoteRepository();
    vi.mocked(repository.list).mockRejectedValueOnce(new Error("DB offline"));

    const { result } = renderHook(() => useNotes(repository));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe("DB offline");
  });

  it("creates a note, switches from preview to split mode, and handles create errors", async () => {
    const { repository } = createMemoryNoteRepository();
    const { result } = renderHook(() => useNotes(repository));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      result.current.setMode("preview");
    });

    let created: Note | null = null;
    await act(async () => {
      created = await result.current.createNote();
    });

    expect(created).not.toBeNull();
    expect(result.current.activeNoteId).toBe(created!.id);
    expect(result.current.mode).toBe("split");
    expect(result.current.notes).toHaveLength(1);

    vi.mocked(repository.create).mockRejectedValueOnce(new Error("Write failed"));
    let failed: Note | null = null;
    await act(async () => {
      failed = await result.current.createNote();
    });
    expect(failed).toBeNull();
    expect(result.current.error).toBe("Write failed");
  });

  it("debounces autosave and flushes pending edits before switching notes", async () => {
    vi.useFakeTimers();
    const { repository } = createMemoryNoteRepository([
      makeNote({ id: "a", title: "A", updatedAt: "2026-12-30T00:00:02.000Z" }),
      makeNote({ id: "b", title: "B", updatedAt: "2026-12-30T00:00:01.000Z" }),
    ]);

    const { result } = renderHook(() => useNotes(repository));
    await act(async () => {
      await Promise.resolve();
    });
    expect(result.current.isLoading).toBe(false);

    act(() => {
      result.current.updateNoteDraft("a", { title: "A updated" });
    });
    expect(result.current.saveState).toBe("saving");
    expect(repository.update).not.toHaveBeenCalled();

    // Selecting another note flushes the pending save immediately.
    await act(async () => {
      await result.current.selectNote("b");
    });
    expect(repository.update).toHaveBeenCalledTimes(1);
    expect(repository.update).toHaveBeenCalledWith("a", {
      title: "A updated",
      content: "Body",
      pinned: false,
    });
    expect(result.current.activeNoteId).toBe("b");
    expect(result.current.saveState).toBe("idle");

    // Normal debounced autosave after 300ms.
    act(() => {
      result.current.updateNoteDraft("b", { content: "New content" });
    });
    expect(result.current.saveState).toBe("saving");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(repository.update).toHaveBeenCalledTimes(2);
    expect(result.current.saveState).toBe("saved");
  });

  it("persists the previous draft immediately when editing a different note id", async () => {
    vi.useFakeTimers();
    const { repository } = createMemoryNoteRepository([
      makeNote({ id: "a", title: "A" }),
      makeNote({ id: "b", title: "B" }),
    ]);

    const { result } = renderHook(() => useNotes(repository));
    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      result.current.updateNoteDraft("a", { title: "A1" });
      result.current.updateNoteDraft("b", { title: "B1" });
    });
    expect(repository.update).toHaveBeenCalledWith("a", {
      title: "A1",
      content: "Body",
      pinned: false,
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(repository.update).toHaveBeenCalledWith("b", {
      title: "B1",
      content: "Body",
      pinned: false,
    });
  });

  it("ignores draft updates and checklist toggles for unknown note ids", async () => {
    const { repository } = createMemoryNoteRepository([
      makeNote({ id: "a", content: "- [ ] One" }),
    ]);
    const { result } = renderHook(() => useNotes(repository));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      result.current.updateNoteDraft("missing", { title: "X" });
      result.current.toggleChecklist("missing", 0);
      result.current.toggleChecklist("a", 99);
    });

    expect(result.current.saveState).toBe("idle");
    expect(repository.update).not.toHaveBeenCalled();
  });

  it("toggles pin immediately and cancels pending autosave for the same note", async () => {
    vi.useFakeTimers();
    const { repository } = createMemoryNoteRepository([
      makeNote({ id: "a", title: "Draft" }),
    ]);
    const { result } = renderHook(() => useNotes(repository));
    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      result.current.updateNoteDraft("a", { title: "Draft v2" });
    });

    await act(async () => {
      await result.current.togglePin("a");
    });

    expect(result.current.notes[0].pinned).toBe(true);
    expect(repository.update).toHaveBeenCalledTimes(1);
    expect(repository.update).toHaveBeenCalledWith("a", {
      title: "Draft v2",
      content: "Body",
      pinned: true,
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(500);
    });
    expect(repository.update).toHaveBeenCalledTimes(1);
  });

  it("toggles checklist items and triggers autosave", async () => {
    vi.useFakeTimers();
    const { repository } = createMemoryNoteRepository([
      makeNote({ id: "a", content: "- [ ] First\n- [x] Second" }),
    ]);
    const { result } = renderHook(() => useNotes(repository));
    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      result.current.toggleChecklist("a", 0);
    });
    expect(result.current.notes[0].content).toBe("- [x] First\n- [x] Second");
    expect(result.current.saveState).toBe("saving");

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });
    expect(result.current.saveState).toBe("saved");
    expect(repository.update).toHaveBeenCalledWith("a", {
      title: "Note",
      content: "- [x] First\n- [x] Second",
      pinned: false,
    });
  });

  it("removes notes, updates activeNoteId, and handles delete failures", async () => {
    const { repository } = createMemoryNoteRepository([
      makeNote({ id: "a", updatedAt: "2026-12-30T00:00:02.000Z" }),
      makeNote({ id: "b", updatedAt: "2026-12-30T00:00:01.000Z" }),
    ]);
    const { result } = renderHook(() => useNotes(repository));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.activeNoteId).toBe("a");

    let ok = false;
    await act(async () => {
      ok = await result.current.removeNote("a");
    });
    expect(ok).toBe(true);
    expect(result.current.notes.map((n) => n.id)).toEqual(["b"]);
    expect(result.current.activeNoteId).toBe("b");

    vi.mocked(repository.remove).mockRejectedValueOnce(new Error("Delete failed"));
    let failed = true;
    await act(async () => {
      failed = await result.current.removeNote("b");
    });
    expect(failed).toBe(false);
    expect(result.current.error).toBe("Delete failed");
  });

  it("filters notes by query and filter tab", async () => {
    const { repository } = createMemoryNoteRepository([
      makeNote({ id: "1", title: "Roadmap", content: "v0.2", pinned: true }),
      makeNote({ id: "2", title: "Packing", content: "- [ ] Bus tickets" }),
      makeNote({ id: "3", title: "Misc", content: "Random thoughts" }),
    ]);
    const { result } = renderHook(() => useNotes(repository));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      result.current.setFilter("pinned");
    });
    expect(result.current.filteredNotes.map((n) => n.id)).toEqual(["1"]);

    act(() => {
      result.current.setFilter("checklists");
    });
    expect(result.current.filteredNotes.map((n) => n.id)).toEqual(["2"]);

    act(() => {
      result.current.setFilter("all");
      result.current.setQuery("bus");
    });
    await waitFor(() => {
      expect(result.current.filteredNotes.map((n) => n.id)).toEqual(["2"]);
    });
  });

  it("syncs calendarSystem when storage or focus events fire", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
    const { repository } = createMemoryNoteRepository();
    const { result } = renderHook(() => useNotes(repository));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.calendarSystem).toBe("ad");

    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "bs");
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: CALENDAR_SYSTEM_STORAGE_KEY }),
      );
    });
    expect(result.current.calendarSystem).toBe("bs");

    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    expect(result.current.calendarSystem).toBe("ad");
  });

  it("flushes a pending autosave on unmount", async () => {
    vi.useFakeTimers();
    const { repository } = createMemoryNoteRepository([makeNote({ id: "a" })]);
    const { result, unmount } = renderHook(() => useNotes(repository));
    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      result.current.updateNoteDraft("a", { title: "Saved on unmount" });
    });
    expect(repository.update).not.toHaveBeenCalled();

    unmount();
    expect(repository.update).toHaveBeenCalledWith("a", {
      title: "Saved on unmount",
      content: "Body",
      pinned: false,
    });
  });

  it("sets an error when saving fails", async () => {
    vi.useFakeTimers();
    const { repository } = createMemoryNoteRepository([makeNote({ id: "a" })]);
    vi.mocked(repository.update).mockRejectedValueOnce(new Error("Disk full"));

    const { result } = renderHook(() => useNotes(repository));
    await act(async () => {
      await Promise.resolve();
    });

    act(() => {
      result.current.updateNoteDraft("a", { title: "Oops" });
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300);
    });

    expect(result.current.error).toBe("Disk full");
    expect(result.current.saveState).toBe("idle");
  });
});
