import { describe, expect, it, vi } from "vitest";

import type { Note } from "../types";
import {
  buildNoteMarkdown,
  collectNoteTags,
  exportNoteAsMarkdown,
  extractNoteTags,
  filterNotes,
  parseMarkdownImport,
  splitSearchHighlight,
  formatNoteDate,
  getChecklistLineToIndexMap,
  getChecklistStats,
  getNoteDisplayTitle,
  getNoteKind,
  getNotePreview,
  getNoteWordCount,
  isSafeLinkHref,
  slugifyNoteFilename,
  sortNotes,
  stripInlineMarkdown,
  toggleChecklistItem,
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

    expect(sorted.map((n) => n.id)).toEqual(["pinned-new", "pinned-old", "new", "old"]);
  });

  it("extracts hashtags for tag filters", () => {
    expect(extractNoteTags({ title: "Plan #work", content: "detail #finance" })).toEqual([
      "finance",
      "work",
    ]);
    expect(
      collectNoteTags([makeNote({ title: "A #x" }), makeNote({ content: "#y task" })]),
    ).toEqual(["x", "y"]);
    expect(
      filterNotes([makeNote({ title: "A", content: "#alpha" })], "", "all", "alpha"),
    ).toHaveLength(1);
    expect(
      filterNotes([makeNote({ title: "A", content: "#alpha" })], "", "all", "beta"),
    ).toHaveLength(0);
  });

  it("parses markdown imports and highlights search terms", () => {
    expect(parseMarkdownImport("meeting.md", "# Standup\n\n- [ ] Ship")).toEqual({
      title: "Standup",
      content: "- [ ] Ship",
    });
    expect(splitSearchHighlight("Dashain plan", "plan")).toEqual([
      { text: "Dashain ", match: false },
      { text: "plan", match: true },
    ]);
  });

  it("filters notes by query, pinned state, and checklists", () => {
    const list = [
      makeNote({ id: "1", title: "Dashain Plan", content: "Buy gifts", pinned: true }),
      makeNote({
        id: "2",
        title: "Sprint",
        content: "- [ ] Fix SQLite sync\n- [x] Release",
      }),
    ];

    expect(filterNotes(list, "dashain").map((n) => n.id)).toEqual(["1"]);
    expect(filterNotes(list, "sqlite").map((n) => n.id)).toEqual(["2"]);
    expect(filterNotes(list, "  ")).toHaveLength(2);
    expect(filterNotes(list, "", "pinned").map((n) => n.id)).toEqual(["1"]);
    expect(filterNotes(list, "", "checklists").map((n) => n.id)).toEqual(["2"]);
    expect(filterNotes(list, "dashain", "checklists")).toHaveLength(0);
  });

  it("counts and toggles checklist items while ignoring fenced code blocks and preserving format", () => {
    const content = [
      "## Packing",
      "```md",
      "- [ ] Not a real task",
      "```",
      "  * [X] Book hotel",
      "- [ ] Buy tickets",
    ].join("\r\n");

    expect(getChecklistStats(content)).toEqual({ total: 2, checked: 1 });
    expect([...getChecklistLineToIndexMap(content).entries()]).toEqual([
      [5, 0],
      [6, 1],
    ]);

    const toggled = toggleChecklistItem(content, 1);
    expect(toggled).toContain("\r\n");
    expect(toggled).toContain("- [ ] Not a real task");
    expect(toggled).toContain("  * [X] Book hotel");
    expect(toggled).toContain("- [x] Buy tickets");
    expect(getChecklistStats(toggled)).toEqual({ total: 2, checked: 2 });

    const untoggled = toggleChecklistItem(toggled, 0);
    expect(untoggled).toContain("  * [ ] Book hotel");
    expect(getChecklistStats(untoggled)).toEqual({ total: 2, checked: 1 });

    // Out-of-range index leaves content unchanged.
    expect(toggleChecklistItem(untoggled, 5)).toBe(untoggled);
  });

  it("detects note kind in checklist > code > note priority order", () => {
    expect(getNoteKind("- [ ] Task\n```ts\nconst x = 1\n```")).toBe("checklist");
    expect(getNoteKind("```ts\nconst x = 1\n```")).toBe("code");
    expect(getNoteKind("Just plain text")).toBe("note");
  });

  it("strips inline markdown and builds clean previews", () => {
    expect(getNoteDisplayTitle(makeNote({ title: "  " }))).toBe("Untitled");
    expect(getNotePreview("\n## Heading\nBody")).toBe("Heading");
    expect(getNotePreview("```\ncode\n```\nAfter fence")).toBe("code");
    expect(getNotePreview("> Quote text")).toBe("Quote text");
    expect(getNotePreview("1. First item")).toBe("First item");
    expect(getNotePreview("- [x] Done task")).toBe("Done task");
    expect(getNotePreview("**Monochrome first** — color on hover")).toBe(
      "Monochrome first — color on hover",
    );
    expect(
      stripInlineMarkdown("Use `code`, __strong__, _em_, ~~old~~, and [docs](https://example.com)"),
    ).toBe("Use code, strong, em, old, and docs");
    expect(getNotePreview("   ")).toBe("No additional text");
    expect(getNotePreview("```")).toBe("No additional text");
    expect(getNoteWordCount("one two  three\nfour")).toBe(4);
    expect(getNoteWordCount("   ")).toBe(0);
  });

  it("formats AD, BS, invalid, and out-of-range dates safely", () => {
    expect(formatNoteDate("2026-12-30T06:00:00Z", "ad")).toBe("2026-12-30");
    expect(formatNoteDate("2026-12-30T06:00:00Z", "bs")).toBe("2083-09-15");
    expect(formatNoteDate("not-a-date", "ad")).toBe("not-a-date");
    expect(formatNoteDate("1900-01-01T00:00:00Z", "bs")).toBe("1900-01-01");
  });

  it("builds markdown export text, filenames, and validates safe links", () => {
    expect(buildNoteMarkdown({ title: "Spec", content: "Body" })).toBe("# Spec\n\nBody");
    expect(buildNoteMarkdown({ title: "Only Title", content: "" })).toBe("# Only Title\n");
    expect(buildNoteMarkdown({ title: "  ", content: "Line 1\r\nLine 2" })).toBe("Line 1\nLine 2");

    expect(slugifyNoteFilename({ title: "Q1 Planning!" })).toBe("q1-planning.md");
    expect(slugifyNoteFilename({ title: "会議メモ 2026" })).toBe("会議メモ-2026.md");
    expect(slugifyNoteFilename({ title: "" })).toBe("note.md");
    expect(slugifyNoteFilename({ title: "!!!" })).toBe("note.md");

    expect(isSafeLinkHref("https://example.com")).toBe(true);
    expect(isSafeLinkHref("http://example.com")).toBe(true);
    expect(isSafeLinkHref("mailto:test@example.com")).toBe(true);
    expect(isSafeLinkHref("javascript:alert(1)")).toBe(false);
    expect(isSafeLinkHref("data:text/html,<script>")).toBe(false);
    expect(isSafeLinkHref("   ")).toBe(false);
    expect(isSafeLinkHref("relative/path")).toBe(false);
  });

  it("exports a note as a downloadable markdown file and revokes the object URL", () => {
    const createObjectURL = vi.fn<(obj: Blob | MediaSource) => string>(() => "blob:mock-note");
    const revokeObjectURL = vi.fn();
    Object.defineProperty(URL, "createObjectURL", {
      value: createObjectURL,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: revokeObjectURL,
      configurable: true,
      writable: true,
    });

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(() => {});

    let capturedAnchor: HTMLAnchorElement | null = null;
    const appendSpy = vi.spyOn(document.body, "appendChild").mockImplementation((node) => {
      capturedAnchor = node as HTMLAnchorElement;
      return node;
    });
    const removeSpy = vi.spyOn(document.body, "removeChild").mockImplementation((node) => node);

    exportNoteAsMarkdown(makeNote({ title: "Offsite Plan!", content: "- [ ] Bus" }));

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(createObjectURL.mock.calls[0][0]).toBeInstanceOf(Blob);
    expect(capturedAnchor).not.toBeNull();
    expect(capturedAnchor!.href).toBe("blob:mock-note");
    expect(capturedAnchor!.download).toBe("offsite-plan.md");
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(removeSpy).toHaveBeenCalledWith(capturedAnchor);
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-note");

    clickSpy.mockRestore();
    appendSpy.mockRestore();
    removeSpy.mockRestore();
  });
});
