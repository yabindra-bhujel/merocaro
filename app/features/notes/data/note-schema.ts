import type { Note } from "../types";

export interface NoteRow extends Record<string, unknown> {
  id: string;
  title: string;
  content: string;
  pinned: number;
  created_at: string;
  updated_at: string;
}

export const NOTE_COLUMNS_SQL = "id, title, content, pinned, created_at, updated_at";

export const CREATE_NOTES_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS notes (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL DEFAULT '',
    content TEXT NOT NULL DEFAULT '',
    pinned INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`;

export function mapNoteRow(row: NoteRow): Note {
  return {
    id: row.id,
    title: row.title ?? "",
    content: row.content ?? "",
    pinned: Number(row.pinned) === 1,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
