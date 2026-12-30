import { describe, expect, it } from "vitest";

import type { Note } from "../types";
import {
  buildNoteMarkdown,
  filterNotes,
  formatNoteDate,
  getNoteDisplayTitle,
  getNotePreview,
  isSafeLinkHref,
  slugifyNoteFilename,
  sortNotes,
} from "./note-helpers";

function makeNote(overrides: Partial<Note> = {}): Note {
  return {
    id: "n1",
    title: "Meeting notes",
    content: "# Agenda\n- Ship v0.2",
    pinned: false,
    createdAt: "2026-12-30T00:00:00Z",
    updatedAt: "2026-12-30T00:00:00Z",
    ...overrides,
  };
}

describe("note-helpers", () => {
  it("sorts pinned notes first and newest updatedAt first within each group", () => {
    const sorted = sortNotes([
      makeNote({ id: "old", updatedAt: "2026-12-28T00:00:00Z" }),
      makeNote({ id: "pinned-old", pinned: true, updatedAt: "2026-12-27T00:00:00Z" }),
      makeNote({ id: "new", updatedAt: "2026-12-30T00:00:00Z" }),
      makeNote({ id: "pinned-new", pinned: true, updatedAt: "2026-12-29T00:00:00Z" }),
    ]);

    expect(sorted.map((n) => n.id)).toEqual([
      "pinned-new",
      "pinned-old",
      "new",
      "old",
    ]);
  });

  it("filters notes by title or content", () => {
    const list = [
      makeNote({ id: "1", title: "Dashain Plan", content: "Buy gifts" }),
      makeNote({ id: "2", title: "Sprint", content: "Fix SQLite sync" }),
    ];

    expect(filterNotes(list, "dashain").map((n) => n.id)).toEqual(["1"]);
    expect(filterNotes(list, "sqlite").map((n) => n.id)).toEqual(["2"]);
    expect(filterNotes(list, "  ")).toHaveLength(2);
  });

  it("formats display title, markdown preview, dates, filename, and safe links", () => {
    expect(getNoteDisplayTitle(makeNote({ title: "  " }))).toBe("Untitled");
    expect(getNotePreview("\n## Heading\nBody")).toBe("Heading");
    expect(getNotePreview("- [x] Done task")).toBe("Done task");
    expect(getNotePreview("   ")).toBe("No additional text");

    expect(formatNoteDate("2026-12-30T06:00:00Z", "ad")).toBe("2026-12-30");
    expect(formatNoteDate("2026-12-30T06:00:00Z", "bs")).toBe("2083-09-15");

    expect(buildNoteMarkdown({ title: "Spec", content: "Body" })).toBe(
      "# Spec\n\nBody",
    );
    expect(slugifyNoteFilename({ title: "Q1 Planning!" })).toBe(
      "q1-planning.md",
    );
    expect(slugifyNoteFilename({ title: "" })).toBe("note.md");

    expect(isSafeLinkHref("https://example.com")).toBe(true);
    expect(isSafeLinkHref("mailto:test@example.com")).toBe(true);
    expect(isSafeLinkHref("javascript:alert(1)")).toBe(false);
    expect(isSafeLinkHref("data:text/html,<script>")).toBe(false);
  });
});
