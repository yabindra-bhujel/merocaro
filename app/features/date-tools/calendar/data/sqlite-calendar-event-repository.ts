import { createSchemaInitializer, type SqlDatabase } from "~/lib/db/database";
import { getLocalDatabase } from "~/lib/db/sqlite-client";
import { recordTombstone } from "~/lib/db/tombstones";

import type { CalendarEvent, CalendarEventInput } from "../types";
import type { CalendarEventRepository } from "./calendar-event-repository";
import {
  CALENDAR_EVENT_COLUMNS_SQL,
  CREATE_CALENDAR_EVENTS_TABLE_SQL,
  clampEventDay,
  clampEventMonth,
  clampEventYear,
  mapCalendarEventRow,
  normalizeEventCalendarSystem,
  normalizeEventKind,
  normalizeEventRecurrence,
  type CalendarEventRow,
} from "./calendar-event-schema";

function normalizeInput(input: CalendarEventInput): CalendarEventInput {
  const calendarSystem = normalizeEventCalendarSystem(input.calendarSystem);
  return {
    title: input.title.trim(),
    kind: normalizeEventKind(input.kind),
    calendarSystem,
    year: clampEventYear(input.year, calendarSystem),
    month: clampEventMonth(input.month),
    day: clampEventDay(input.day, calendarSystem),
    recurrence: normalizeEventRecurrence(input.recurrence),
    note: input.note.trim(),
  };
}

export function createSqliteCalendarEventRepository(
  database: SqlDatabase = getLocalDatabase(),
): CalendarEventRepository {
  const ensureSchema = createSchemaInitializer(() =>
    database.exec(CREATE_CALENDAR_EVENTS_TABLE_SQL),
  );

  async function getById(id: string): Promise<CalendarEvent> {
    const rows = await database.query<CalendarEventRow>(
      `SELECT ${CALENDAR_EVENT_COLUMNS_SQL} FROM calendar_personal_events WHERE id = ?`,
      [id],
    );
    if (rows.length === 0) {
      throw new Error("Calendar event not found");
    }
    return mapCalendarEventRow(rows[0]);
  }

  return {
    async listEvents(): Promise<CalendarEvent[]> {
      await ensureSchema();
      const rows = await database.query<CalendarEventRow>(
        `SELECT ${CALENDAR_EVENT_COLUMNS_SQL}
         FROM calendar_personal_events
         ORDER BY event_month ASC, event_day ASC, title ASC`,
      );
      return rows.map(mapCalendarEventRow);
    },

    async createEvent(input: CalendarEventInput): Promise<CalendarEvent> {
      await ensureSchema();
      const now = new Date().toISOString();
      const normalized = normalizeInput(input);
      const event: CalendarEvent = {
        id: crypto.randomUUID(),
        ...normalized,
        createdAt: now,
        updatedAt: now,
      };

      await database.exec(
        `INSERT INTO calendar_personal_events (${CALENDAR_EVENT_COLUMNS_SQL})
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          event.id,
          event.title,
          event.kind,
          event.calendarSystem,
          event.year,
          event.month,
          event.day,
          event.recurrence,
          event.note,
          event.createdAt,
          event.updatedAt,
        ],
      );

      return event;
    },

    async updateEvent(id: string, input: CalendarEventInput): Promise<CalendarEvent> {
      await ensureSchema();
      const normalized = normalizeInput(input);
      await database.exec(
        `UPDATE calendar_personal_events
         SET title = ?, kind = ?, calendar_system = ?, event_year = ?, event_month = ?, event_day = ?, recurrence = ?, note = ?, updated_at = ?
         WHERE id = ?`,
        [
          normalized.title,
          normalized.kind,
          normalized.calendarSystem,
          normalized.year,
          normalized.month,
          normalized.day,
          normalized.recurrence,
          normalized.note,
          new Date().toISOString(),
          id,
        ],
      );
      return getById(id);
    },

    async removeEvent(id: string): Promise<void> {
      await ensureSchema();
      await database.exec(`DELETE FROM calendar_personal_events WHERE id = ?`, [id]);
      await recordTombstone(database, "calendar_personal_events", [id]);
    },
  };
}
