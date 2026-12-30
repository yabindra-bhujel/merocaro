import {
  formatIsoParts,
  getLocalTodayIso,
  toBsDate,
  type CalendarSystemPreference,
} from "~/lib/nepali-date";

import type { Note } from "../types";

export function sortNotes(notes: readonly Note[]): Note[] {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }

    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export function filterNotes(notes: readonly Note[], query: string): Note[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) {
    return [...notes];
  }

  return notes.filter(
    (note) =>
      note.title.toLowerCase().includes(normalized) ||
      note.content.toLowerCase().includes(normalized),
  );
}

export function getNoteDisplayTitle(note: Pick<Note, "title">): string {
  return note.title.trim() || "Untitled";
}

export function getNotePreview(content: string): string {
  const firstLine = content
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.length > 0);

  if (!firstLine) {
    return "No additional text";
  }

  const cleaned = firstLine
    .replace(/^#{1,6}\s+/, "")
    .replace(/^>\s+/, "")
    .replace(/^[-*]\s+\[[ xX]\]\s+/, "")
    .replace(/^[-*+]\s+/, "")
    .replace(/^\d+\.\s+/, "")
    .trim();

  return cleaned || "No additional text";
}

export function formatNoteDate(
  isoTimestamp: string,
  system: CalendarSystemPreference,
): string {
  const date = new Date(isoTimestamp);
  const adIso = Number.isNaN(date.getTime())
    ? isoTimestamp.slice(0, 10)
    : getLocalTodayIso(date);

  if (system === "bs") {
    try {
      const bs = toBsDate(adIso);
      return formatIsoParts(bs.year, bs.month, bs.day);
    } catch {
      // Fallback to AD ISO outside supported BS range.
    }
  }

  return adIso;
}

export function buildNoteMarkdown(note: Pick<Note, "title" | "content">): string {
  const title = note.title.trim();
  const body = note.content.replace(/\r\n/g, "\n");
  if (!title) {
    return body;
  }

  return body ? `# ${title}\n\n${body}` : `# ${title}\n`;
}

export function slugifyNoteFilename(note: Pick<Note, "title">): string {
  const base = note.title
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

  return `${base || "note"}.md`;
}

export function isSafeLinkHref(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === "http:" ||
      parsed.protocol === "https:" ||
      parsed.protocol === "mailto:"
    );
  } catch {
    return false;
  }
}
