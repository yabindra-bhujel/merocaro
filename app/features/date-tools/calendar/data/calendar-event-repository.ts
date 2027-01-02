import type { CalendarEvent, CalendarEventInput } from "../types";

/**
 * Persistence contract for personal calendar events (birthdays, anniversaries,
 * and deadline memos) anchored in either AD or BS.
 */
export interface CalendarEventRepository {
  listEvents(): Promise<CalendarEvent[]>;

  createEvent(input: CalendarEventInput): Promise<CalendarEvent>;

  updateEvent(id: string, input: CalendarEventInput): Promise<CalendarEvent>;

  removeEvent(id: string): Promise<void>;
}
