import type { SqlDatabase } from "~/lib/db/database";
import { getLocalDatabase } from "~/lib/db/sqlite-client";

import type { Note, NoteCreateInput, NoteUpdateInput } from "../types";
import type { NoteRepository } from "./note-repository";

interface NoteRow extends Record<string, unknown> {
  id: string;
  title: string;
  content: string;
  pinned: number;
  created_at: string;
  updated_at: string;
}

const NOTE_COLUMNS_SQL = "id, title, content, pinned, created_at, updated_at";

const CREATE_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    pinned INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`;

function mapNoteRow(row: NoteRow): Note {
  return {
    id: row.id,
    title: row.title ?? "",
    content: row.content ?? "",
    pinned: Number(row.pinned) === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function createSqliteNoteRepository(
  database: SqlDatabase = getLocalDatabase(),
): NoteRepository {
  let schemaReady: Promise<void> | null = null;

  function ensureSchema(): Promise<void> {
    if (!schemaReady) {
      schemaReady = database.exec(CREATE_TABLE_SQL).catch((error) => {
        schemaReady = null;
        throw error;
      });
    }

    return schemaReady;
  }

  async function getById(id: string): Promise<Note> {
    const rows = await database.query<NoteRow>(
      `SELECT ${NOTE_COLUMNS_SQL} FROM notes WHERE id = ?`,
      [id],
    );

    if (rows.length === 0) {
      throw new Error("Note not found");
    }

    return mapNoteRow(rows[0]);
  }

  return {
    async list(): Promise<Note[]> {
      await ensureSchema();
      const rows = await database.query<NoteRow>(
        `SELECT ${NOTE_COLUMNS_SQL}
         FROM notes
         ORDER BY pinned DESC, updated_at DESC`,
      );
      return rows.map(mapNoteRow);
    },

    async create(input: NoteCreateInput = {}): Promise<Note> {
      await ensureSchema();
      const now = new Date().toISOString();
      const note: Note = {
        id: crypto.randomUUID(),
        title: input.title ?? "",
        content: input.content ?? "",
        pinned: Boolean(input.pinned),
        createdAt: now,
        updatedAt: now,
      };

      await database.exec(
        `INSERT INTO notes (${NOTE_COLUMNS_SQL}) VALUES (?, ?, ?, ?, ?, ?)`,
        [
          note.id,
          note.title,
          note.content,
          note.pinned ? 1 : 0,
          note.createdAt,
          note.updatedAt,
        ],
      );

      return note;
    },

    async update(id: string, input: NoteUpdateInput): Promise<Note> {
      await ensureSchema();
      await database.exec(
        `UPDATE notes
         SET title = ?, content = ?, pinned = ?, updated_at = ?
         WHERE id = ?`,
        [
          input.title,
          input.content,
          input.pinned ? 1 : 0,
          new Date().toISOString(),
          id,
        ],
      );

      return getById(id);
    },

    async remove(id: string): Promise<void> {
      await ensureSchema();
      await database.exec(`DELETE FROM notes WHERE id = ?`, [id]);
    },
  };
}
