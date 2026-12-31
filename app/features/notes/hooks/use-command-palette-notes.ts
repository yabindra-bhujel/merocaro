import { useEffect, useState } from "react";

import { COMMAND_PALETTE_ROUTES } from "~/shared/command-palette/commands";
import type { CommandPaletteNoteItem } from "~/shared/command-palette/commands";

import { createSqliteNoteRepository } from "../data/sqlite-note-repository";
import { getNoteDisplayTitle, getNotePreview } from "../utils/note-helpers";

const NOTE_ICON = COMMAND_PALETTE_ROUTES.find((route) => route.id === "notes")!.icon;

export function useCommandPaletteNotes(enabled: boolean): CommandPaletteNoteItem[] {
  const [items, setItems] = useState<CommandPaletteNoteItem[]>([]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    let active = true;
    void createSqliteNoteRepository()
      .list()
      .then((notes) => {
        if (!active) {
          return;
        }
        setItems(
          notes.map((note) => ({
            id: `note:${note.id}`,
            kind: "note" as const,
            label: getNoteDisplayTitle(note),
            description: getNotePreview(note.content),
            to: `/notes/${note.id}`,
            keywords: `${note.title} ${note.content}`.toLowerCase(),
            icon: NOTE_ICON,
          })),
        );
      })
      .catch(() => {
        if (active) {
          setItems([]);
        }
      });

    return () => {
      active = false;
    };
  }, [enabled]);

  return items;
}
