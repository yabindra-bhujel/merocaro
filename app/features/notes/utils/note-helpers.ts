import { downloadTextFile } from "~/lib/download";
import {
  formatIsoParts,
  getLocalTodayIso,
  toBsDate,
  type CalendarSystemPreference,
} from "~/lib/nepali-date";

import type { ChecklistStats, Note, NoteFilter, NoteKind } from "../types";

const CHECKLIST_LINE_RE = /^(\s*[-*]\s+\[)([ xX])(\]\s+.*)$/;
const NOTE_TAG_RE = /(?:^|[\s(,])#([\p{L}\p{N}_-]+)/gu;

function normalizeTag(tag: string): string {
  return tag.toLowerCase();
}

export function sortNotes(notes: readonly Note[]): Note[] {
  return [...notes].sort((a, b) => {
    if (a.pinned !== b.pinned) {
      return a.pinned ? -1 : 1;
    }

    return b.updatedAt.localeCompare(a.updatedAt);
  });
}

export function getChecklistStats(content: string): ChecklistStats {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  let inCodeBlock = false;
  let total = 0;
  let checked = 0;

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) {
      continue;
    }

    const match = CHECKLIST_LINE_RE.exec(line);
    if (match) {
      total++;
      if (match[2].toLowerCase() === "x") {
        checked++;
      }
    }
  }

  return { total, checked };
}

export function getChecklistLineToIndexMap(content: string): Map<number, number> {
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  const map = new Map<number, number>();
  let inCodeBlock = false;
  let checklistIndex = 0;

  for (let i = 0; i < lines.length; i++) {
    if (lines[i].trim().startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      continue;
    }
    if (inCodeBlock) {
      continue;
    }

    if (CHECKLIST_LINE_RE.test(lines[i])) {
      map.set(i + 1, checklistIndex++);
    }
  }

  return map;
}

export function toggleChecklistItem(content: string, targetIndex: number): string {
  const usesCrlf = content.includes("\r\n");
  const lines = content.replace(/\r\n/g, "\n").split("\n");
  let inCodeBlock = false;
  let checklistIndex = 0;

  const updatedLines = lines.map((line) => {
    if (line.trim().startsWith("```")) {
      inCodeBlock = !inCodeBlock;
      return line;
    }
    if (inCodeBlock) {
      return line;
    }

    const match = CHECKLIST_LINE_RE.exec(line);
    if (!match) {
      return line;
    }

    const currentIndex = checklistIndex++;
    if (currentIndex !== targetIndex) {
      return line;
    }

    const nextState = match[2].toLowerCase() === "x" ? " " : "x";
    return `${match[1]}${nextState}${match[3]}`;
  });

  return updatedLines.join(usesCrlf ? "\r\n" : "\n");
}

export function getNoteKind(content: string): NoteKind {
  if (getChecklistStats(content).total > 0) {
    return "checklist";
  }
  if (/^\s*```/m.test(content)) {
    return "code";
  }
  return "note";
}

export function extractNoteTags(note: Pick<Note, "title" | "content">): string[] {
  const haystack = `${note.title}\n${note.content}`;
  const tags = new Set<string>();
  for (const match of haystack.matchAll(NOTE_TAG_RE)) {
    const tag = match[1]?.trim();
    if (tag) {
      tags.add(normalizeTag(tag));
    }
  }
  return [...tags].sort((a, b) => a.localeCompare(b));
}

export function collectNoteTags(notes: readonly Note[]): string[] {
  const tags = new Set<string>();
  for (const note of notes) {
    for (const tag of extractNoteTags(note)) {
      tags.add(tag);
    }
  }
  return [...tags].sort((a, b) => a.localeCompare(b));
}

export function filterNotes(
  notes: readonly Note[],
  query: string,
  filter: NoteFilter = "all",
  tag: string | null = null,
): Note[] {
  const normalized = query.trim().toLowerCase();
  const normalizedTag = tag ? normalizeTag(tag) : null;

  return notes.filter((note) => {
    if (filter === "pinned" && !note.pinned) {
      return false;
    }
    if (filter === "checklists" && getChecklistStats(note.content).total === 0) {
      return false;
    }
    if (normalizedTag && !extractNoteTags(note).includes(normalizedTag)) {
      return false;
    }
    if (!normalized) {
      return true;
    }

    return (
      note.title.toLowerCase().includes(normalized) ||
      note.content.toLowerCase().includes(normalized)
    );
  });
}

export interface ParsedMarkdownImport {
  title: string;
  content: string;
}

export function parseMarkdownImport(filename: string, raw: string): ParsedMarkdownImport {
  let content = raw.replace(/\r\n/g, "\n");
  let title = filename.replace(/\.md$/i, "").trim();

  const leadingH1 = /^#\s+(.+?)\s*(?:\n|$)/.exec(content);
  if (leadingH1) {
    title = leadingH1[1].trim() || title;
    content = content.slice(leadingH1[0].length).replace(/^\n+/, "");
  }

  return { title, content };
}

export function getNoteDisplayTitle(note: Pick<Note, "title">): string {
  return note.title.trim() || "Untitled";
}

export function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1")
    .trim();
}

export function getNotePreview(content: string): string {
  const firstLine = content
    .split("\n")
    .map((line) => line.trim())
    .find((line) => line.length > 0 && !line.startsWith("```"));

  if (!firstLine) {
    return "No additional text";
  }

  const blockStripped = firstLine
    .replace(/^#{1,6}\s+/, "")
    .replace(/^>\s+/, "")
    .replace(/^[-*]\s+\[[ xX]\]\s+/, "")
    .replace(/^[-*+]\s+/, "")
    .replace(/^\d+\.\s+/, "")
    .trim();

  return stripInlineMarkdown(blockStripped) || "No additional text";
}

export function getNoteWordCount(content: string): number {
  const trimmed = content.trim();
  if (!trimmed) {
    return 0;
  }

  return trimmed.split(/\s+/).length;
}

export function formatNoteDate(isoTimestamp: string, system: CalendarSystemPreference): string {
  const date = new Date(isoTimestamp);
  const adIso = Number.isNaN(date.getTime()) ? isoTimestamp.slice(0, 10) : getLocalTodayIso(date);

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
      parsed.protocol === "http:" || parsed.protocol === "https:" || parsed.protocol === "mailto:"
    );
  } catch {
    return false;
  }
}

export function isSafeImageSrc(rawUrl: string): boolean {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return false;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function exportNoteAsMarkdown(note: Note): void {
  const markdown = buildNoteMarkdown(note);
  downloadTextFile(markdown, slugifyNoteFilename(note), "text/markdown;charset=utf-8;");
}

export function splitSearchHighlight(
  text: string,
  query: string,
): { text: string; match: boolean }[] {
  const needle = query.trim();
  if (!needle) {
    return [{ text, match: false }];
  }

  const lower = text.toLowerCase();
  const lowerNeedle = needle.toLowerCase();
  const parts: { text: string; match: boolean }[] = [];
  let start = 0;

  while (start < text.length) {
    const index = lower.indexOf(lowerNeedle, start);
    if (index === -1) {
      parts.push({ text: text.slice(start), match: false });
      break;
    }
    if (index > start) {
      parts.push({ text: text.slice(start, index), match: false });
    }
    parts.push({ text: text.slice(index, index + needle.length), match: true });
    start = index + needle.length;
  }

  return parts.length > 0 ? parts : [{ text, match: false }];
}
