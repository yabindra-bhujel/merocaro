import { describe, expect, it } from "vitest";

import {
  CREATE_NOTES_TABLE_SQL,
  mapNoteRow,
  NOTE_COLUMNS_SQL,
  type NoteRow,
} from "./note-schema";

describe("note-schema", () => {
  it("defines expected SQL columns and table creation DDL", () => {
    const columns = NOTE_COLUMNS_SQL.split(",").map((col) => col.trim());
    expect(columns).toEqual([
      "id",
      "title",
      "content",
      "pinned",
      "created_at",
      "updated_at",
    ]);

    expect(CREATE_NOTES_TABLE_SQL).toContain("CREATE TABLE IF NOT EXISTS notes");
    for (const column of columns) {
      expect(CREATE_NOTES_TABLE_SQL).toContain(column);
    }
    expect(CREATE_NOTES_TABLE_SQL).toContain("id TEXT PRIMARY KEY");
    expect(CREATE_NOTES_TABLE_SQL).toContain("pinned INTEGER NOT NULL DEFAULT 0");
  });

  it("maps a pinned SQLite row into a Note domain object", () => {
    const row: NoteRow = {
      id: "note-1",
      title: "Architecture",
      content: "## Overview\nDetails",
      pinned: 1,
      created_at: "2026-12-30T01:00:00Z",
      updated_at: "2026-12-30T02:00:00Z",
    };

    expect(mapNoteRow(row)).toEqual({
      id: "note-1",
      title: "Architecture",
      content: "## Overview\nDetails",
      pinned: true,
      createdAt: "2026-12-30T01:00:00Z",
      updatedAt: "2026-12-30T02:00:00Z",
    });
  });

  it("normalizes unpinned and nullish text fields when mapping rows", () => {
    const row = {
      id: "note-2",
      title: null,
      content: undefined,
      pinned: 0,
      created_at: "2026-12-30T01:00:00Z",
      updated_at: "2026-12-30T01:00:00Z",
    } as unknown as NoteRow;

    expect(mapNoteRow(row)).toEqual({
      id: "note-2",
      title: "",
      content: "",
      pinned: false,
      createdAt: "2026-12-30T01:00:00Z",
      updatedAt: "2026-12-30T01:00:00Z",
    });
  });

  it("treats non-1 numeric pinned values as false", () => {
    const row: NoteRow = {
      id: "note-3",
      title: "Check",
      content: "",
      pinned: 2,
      created_at: "2026-12-30T01:00:00Z",
      updated_at: "2026-12-30T01:00:00Z",
    };

    expect(mapNoteRow(row).pinned).toBe(false);
  });
});
