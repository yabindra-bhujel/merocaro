import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";

import {
  CALENDAR_SYSTEM_STORAGE_KEY,
  readSavedCalendarSystem,
  type CalendarSystemPreference,
} from "~/lib/nepali-date";

import type { NoteRepository } from "../data/note-repository";
import { createSqliteNoteRepository } from "../data/sqlite-note-repository";
import type { Note, NoteEditorMode, NoteFilter, NoteUpdateInput } from "../types";
import {
  filterNotes,
  parseMarkdownImport,
  sortNotes,
  toggleChecklistItem,
} from "../utils/note-helpers";

const AUTOSAVE_DELAY_MS = 300;

let cachedDefaultRepository: NoteRepository | null = null;

function getDefaultRepository(): NoteRepository {
  if (!cachedDefaultRepository) {
    cachedDefaultRepository = createSqliteNoteRepository();
  }
  return cachedDefaultRepository;
}

export type NoteSaveState = "idle" | "saving" | "saved";

interface PendingSave {
  id: string;
  input: NoteUpdateInput;
  timer: ReturnType<typeof setTimeout>;
}

export function useNotes(repository?: NoteRepository) {
  const activeRepository = repository ?? getDefaultRepository();

  const [notes, setNotes] = useState<Note[]>([]);
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [mode, setMode] = useState<NoteEditorMode>("split");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<NoteFilter>("all");
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const deferredQuery = useDeferredValue(query);
  const [calendarSystem, setCalendarSystem] = useState<CalendarSystemPreference>(() =>
    readSavedCalendarSystem(),
  );
  const [saveState, setSaveState] = useState<NoteSaveState>("idle");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pendingSaveRef = useRef<PendingSave | null>(null);
  const saveSeqRef = useRef(0);
  const notesRef = useRef<Note[]>([]);

  useEffect(() => {
    notesRef.current = notes;
  }, [notes]);

  const persistNote = useCallback(
    async (id: string, input: NoteUpdateInput): Promise<boolean> => {
      const seq = ++saveSeqRef.current;

      try {
        setError(null);
        setSaveState("saving");
        const updated = await activeRepository.update(id, input);
        const next = sortNotes(
          notesRef.current.map((note) =>
            note.id === id
              ? {
                  ...note,
                  updatedAt: updated.updatedAt,
                }
              : note,
          ),
        );
        notesRef.current = next;
        setNotes(next);

        if (seq === saveSeqRef.current && !pendingSaveRef.current) {
          setSaveState("saved");
        }
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to save note");
        if (seq === saveSeqRef.current) {
          setSaveState("idle");
        }
        return false;
      }
    },
    [activeRepository],
  );

  const flushPendingSave = useCallback(async () => {
    const pending = pendingSaveRef.current;
    if (!pending) {
      return;
    }

    clearTimeout(pending.timer);
    pendingSaveRef.current = null;
    await persistNote(pending.id, pending.input);
  }, [persistNote]);

  useEffect(() => {
    function syncCalendarSystem() {
      const next = readSavedCalendarSystem();
      if (next !== calendarSystem) {
        setCalendarSystem(next);
      }
    }

    function handleStorage(event: StorageEvent) {
      if (event.key === null || event.key === CALENDAR_SYSTEM_STORAGE_KEY) {
        syncCalendarSystem();
      }
    }

    window.addEventListener("focus", syncCalendarSystem);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("focus", syncCalendarSystem);
      window.removeEventListener("storage", handleStorage);
    };
  }, [calendarSystem]);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setError(null);
        const list = sortNotes(await activeRepository.list());
        if (active) {
          notesRef.current = list;
          setNotes(list);
          setActiveNoteId((prev) => prev ?? list[0]?.id ?? null);
        }
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load notes");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
      const pending = pendingSaveRef.current;
      if (pending) {
        clearTimeout(pending.timer);
        pendingSaveRef.current = null;
        void activeRepository.update(pending.id, pending.input).catch(() => {});
      }
    };
  }, [activeRepository]);

  const selectNote = useCallback(
    async (id: string) => {
      if (id === activeNoteId) {
        return;
      }

      await flushPendingSave();
      setActiveNoteId(id);
      setSaveState("idle");
    },
    [activeNoteId, flushPendingSave],
  );

  const createNote = useCallback(async (): Promise<Note | null> => {
    await flushPendingSave();

    try {
      setError(null);
      const created = await activeRepository.create();
      const next = sortNotes([created, ...notesRef.current]);
      notesRef.current = next;
      setNotes(next);
      setActiveNoteId(created.id);
      setMode((prev) => (prev === "preview" ? "split" : prev));
      setSaveState("idle");
      return created;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create note");
      return null;
    }
  }, [activeRepository, flushPendingSave]);

  const updateNoteDraft = useCallback(
    (id: string, patch: Partial<NoteUpdateInput>) => {
      const target = notesRef.current.find((note) => note.id === id);
      if (!target) {
        return;
      }

      const nextInput: NoteUpdateInput = {
        title: patch.title ?? target.title,
        content: patch.content ?? target.content,
        pinned: patch.pinned ?? target.pinned,
      };
      const optimisticNow = new Date().toISOString();

      const next = sortNotes(
        notesRef.current.map((note) =>
          note.id === id
            ? {
                ...note,
                ...nextInput,
                updatedAt: optimisticNow,
              }
            : note,
        ),
      );
      notesRef.current = next;
      setNotes(next);
      setSaveState("saving");

      const existing = pendingSaveRef.current;
      if (existing) {
        clearTimeout(existing.timer);
        if (existing.id !== id) {
          pendingSaveRef.current = null;
          void persistNote(existing.id, existing.input);
        }
      }

      const timer = setTimeout(() => {
        pendingSaveRef.current = null;
        void persistNote(id, nextInput);
      }, AUTOSAVE_DELAY_MS);

      pendingSaveRef.current = { id, input: nextInput, timer };
    },
    [persistNote],
  );

  const togglePin = useCallback(
    async (id: string) => {
      const pending = pendingSaveRef.current;
      if (pending && pending.id === id) {
        clearTimeout(pending.timer);
        pendingSaveRef.current = null;
      }

      const target = notesRef.current.find((note) => note.id === id);
      if (!target) {
        return;
      }

      const nextInput: NoteUpdateInput = {
        title: target.title,
        content: target.content,
        pinned: !target.pinned,
      };

      const next = sortNotes(
        notesRef.current.map((note) =>
          note.id === id ? { ...note, pinned: nextInput.pinned } : note,
        ),
      );
      notesRef.current = next;
      setNotes(next);

      await persistNote(id, nextInput);
    },
    [persistNote],
  );

  const toggleChecklist = useCallback(
    (id: string, checklistIndex: number) => {
      const target = notesRef.current.find((note) => note.id === id);
      if (!target) {
        return;
      }

      const nextContent = toggleChecklistItem(target.content, checklistIndex);
      if (nextContent === target.content) {
        return;
      }

      updateNoteDraft(id, { content: nextContent });
    },
    [updateNoteDraft],
  );

  const removeNote = useCallback(
    async (id: string): Promise<boolean> => {
      const pending = pendingSaveRef.current;
      if (pending && pending.id === id) {
        clearTimeout(pending.timer);
        pendingSaveRef.current = null;
      }

      try {
        setError(null);
        await activeRepository.remove(id);
        const remaining = notesRef.current.filter((note) => note.id !== id);
        notesRef.current = remaining;
        setNotes(remaining);
        setActiveNoteId((prev) => (prev === id ? (remaining[0]?.id ?? null) : prev));
        setSaveState("idle");
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to delete note");
        return false;
      }
    },
    [activeRepository],
  );

  const importMarkdownFiles = useCallback(
    async (files: FileList | File[]): Promise<number> => {
      const list = [...files].filter((file) => file.name.toLowerCase().endsWith(".md"));
      if (list.length === 0) {
        return 0;
      }

      await flushPendingSave();

      try {
        setError(null);
        const createdNotes: Note[] = [];
        for (const file of list) {
          const raw = await file.text();
          const parsed = parseMarkdownImport(file.name, raw);
          const created = await activeRepository.create({
            title: parsed.title,
            content: parsed.content,
          });
          createdNotes.push(created);
        }

        const next = sortNotes([...createdNotes, ...notesRef.current]);
        notesRef.current = next;
        setNotes(next);
        if (createdNotes[0]) {
          setActiveNoteId(createdNotes[0].id);
        }
        return createdNotes.length;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to import notes");
        return 0;
      }
    },
    [activeRepository, flushPendingSave],
  );

  const filteredNotes = useMemo(
    () => filterNotes(notes, deferredQuery, filter, tagFilter),
    [notes, deferredQuery, filter, tagFilter],
  );

  const activeNote = useMemo(
    () => notes.find((note) => note.id === activeNoteId) ?? null,
    [notes, activeNoteId],
  );

  return {
    notes,
    filteredNotes,
    activeNote,
    activeNoteId,
    mode,
    setMode,
    query,
    setQuery,
    filter,
    setFilter,
    tagFilter,
    setTagFilter,
    importMarkdownFiles,
    calendarSystem,
    saveState,
    isLoading,
    error,
    selectNote,
    createNote,
    updateNoteDraft,
    togglePin,
    toggleChecklist,
    removeNote,
  };
}
