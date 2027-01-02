import type {
  CalendarEvent,
  CalendarSystem,
  PersonalEventKind,
  PersonalEventRecurrence,
} from "../types";

export interface CalendarEventRow extends Record<string, unknown> {
  id: string;
  title: string;
  kind: string;
  calendar_system: string;
  event_year: number;
  event_month: number;
  event_day: number;
  recurrence: string;
  note: string;
  created_at: string;
  updated_at: string;
}

export const CALENDAR_EVENT_COLUMNS_SQL =
  "id, title, kind, calendar_system, event_year, event_month, event_day, recurrence, note, created_at, updated_at";

export const CREATE_CALENDAR_EVENTS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS calendar_personal_events (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    kind TEXT NOT NULL DEFAULT 'deadline',
    calendar_system TEXT NOT NULL DEFAULT 'ad',
    event_year INTEGER NOT NULL,
    event_month INTEGER NOT NULL,
    event_day INTEGER NOT NULL,
    recurrence TEXT NOT NULL DEFAULT 'none',
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`;

const VALID_KINDS = new Set<PersonalEventKind>(["birthday", "anniversary", "deadline"]);
const VALID_RECURRENCES = new Set<PersonalEventRecurrence>(["none", "yearly", "monthly"]);

export function normalizeEventKind(raw: string): PersonalEventKind {
  return VALID_KINDS.has(raw as PersonalEventKind) ? (raw as PersonalEventKind) : "deadline";
}

export function normalizeEventCalendarSystem(raw: string): CalendarSystem {
  return raw === "bs" ? "bs" : "ad";
}

export function normalizeEventRecurrence(raw: string): PersonalEventRecurrence {
  return VALID_RECURRENCES.has(raw as PersonalEventRecurrence)
    ? (raw as PersonalEventRecurrence)
    : "none";
}

export function clampEventYear(raw: number, system: CalendarSystem): number {
  const fallback = system === "bs" ? 2080 : 2025;
  if (!Number.isFinite(raw)) {
    return fallback;
  }
  const min = system === "bs" ? 1970 : 1900;
  const max = system === "bs" ? 2150 : 2150;
  return Math.max(min, Math.min(max, Math.trunc(raw)));
}

export function clampEventMonth(raw: number): number {
  if (!Number.isFinite(raw)) {
    return 1;
  }
  return Math.max(1, Math.min(12, Math.trunc(raw)));
}

export function clampEventDay(raw: number, system: CalendarSystem): number {
  if (!Number.isFinite(raw)) {
    return 1;
  }
  const max = system === "bs" ? 32 : 31;
  return Math.max(1, Math.min(max, Math.trunc(raw)));
}

export function mapCalendarEventRow(row: CalendarEventRow): CalendarEvent {
  const calendarSystem = normalizeEventCalendarSystem(row.calendar_system);
  return {
    id: row.id,
    title: (row.title ?? "").trim(),
    kind: normalizeEventKind(row.kind),
    calendarSystem,
    year: clampEventYear(Number(row.event_year), calendarSystem),
    month: clampEventMonth(Number(row.event_month)),
    day: clampEventDay(Number(row.event_day), calendarSystem),
    recurrence: normalizeEventRecurrence(row.recurrence),
    note: row.note ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
