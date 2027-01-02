import { describe, expect, it } from "vitest";

import type { SqlDatabase, SqlParam } from "~/lib/db/database";

import {
  clampEventDay,
  clampEventMonth,
  clampEventYear,
  mapCalendarEventRow,
} from "./calendar-event-schema";
import { createSqliteCalendarEventRepository } from "./sqlite-calendar-event-repository";

function createFakeDb() {
  const execCalls: { sql: string; bind?: SqlParam[] }[] = [];
  const queryCalls: { sql: string; bind?: SqlParam[] }[] = [];
  let queryHandler: (
    sql: string,
    bind?: SqlParam[],
  ) => Promise<Record<string, unknown>[]> = async () => [];

  const db: SqlDatabase = {
    async exec(sql, bind) {
      execCalls.push({ sql, bind });
    },
    query: (async (sql: string, bind?: SqlParam[]) => {
      queryCalls.push({ sql, bind });
      return queryHandler(sql, bind);
    }) as unknown as SqlDatabase["query"],
  };

  return {
    db,
    execCalls,
    queryCalls,
    setQueryHandler(fn: typeof queryHandler) {
      queryHandler = fn;
    },
  };
}

describe("calendar-event-schema helpers", () => {
  it("clamps year, month, and day safely for AD and BS", () => {
    expect(clampEventYear(Number.NaN, "ad")).toBe(2025);
    expect(clampEventYear(Number.NaN, "bs")).toBe(2080);
    expect(clampEventMonth(0)).toBe(1);
    expect(clampEventMonth(15)).toBe(12);
    expect(clampEventDay(35, "ad")).toBe(31);
    expect(clampEventDay(35, "bs")).toBe(32);
    expect(clampEventDay(-3, "bs")).toBe(1);
  });

  it("maps database rows with safe defaults for invalid values", () => {
    const mapped = mapCalendarEventRow({
      id: "ev-1",
      title: "  Mom's Birthday  ",
      kind: "unknown",
      calendar_system: "bs",
      event_year: 2040,
      event_month: 9,
      event_day: 15,
      recurrence: "invalid",
      note: null as unknown as string,
      created_at: "2026-12-01T00:00:00.000Z",
      updated_at: "2026-12-01T00:00:00.000Z",
    });

    expect(mapped).toEqual({
      id: "ev-1",
      title: "Mom's Birthday",
      kind: "deadline",
      calendarSystem: "bs",
      year: 2040,
      month: 9,
      day: 15,
      recurrence: "none",
      note: "",
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    });
  });
});

describe("createSqliteCalendarEventRepository", () => {
  it("initializes table once and supports create, update, list, and delete", async () => {
    const fake = createFakeDb();
    const repo = createSqliteCalendarEventRepository(fake.db);

    const created = await repo.createEvent({
      title: "  Anniversary  ",
      kind: "anniversary",
      calendarSystem: "bs",
      year: 2075,
      month: 1,
      day: 5,
      recurrence: "yearly",
      note: "  Dinner reservation  ",
    });

    expect(created.title).toBe("Anniversary");
    expect(created.calendarSystem).toBe("bs");
    expect(created.note).toBe("Dinner reservation");
    expect(fake.execCalls[0].sql).toContain("CREATE TABLE IF NOT EXISTS calendar_personal_events");
    expect(fake.execCalls[1].sql).toContain("INSERT INTO calendar_personal_events");

    fake.setQueryHandler(async () => [
      {
        id: created.id,
        title: "Wedding Anniversary",
        kind: "anniversary",
        calendar_system: "bs",
        event_year: 2075,
        event_month: 1,
        event_day: 5,
        recurrence: "yearly",
        note: "Updated note",
        created_at: created.createdAt,
        updated_at: "2026-12-30T00:00:00.000Z",
      },
    ]);

    const updated = await repo.updateEvent(created.id, {
      title: "Wedding Anniversary",
      kind: "anniversary",
      calendarSystem: "bs",
      year: 2075,
      month: 1,
      day: 5,
      recurrence: "yearly",
      note: "Updated note",
    });
    expect(updated.title).toBe("Wedding Anniversary");
    expect(fake.execCalls.at(-1)?.sql).toContain("UPDATE calendar_personal_events");

    const listed = await repo.listEvents();
    expect(listed).toHaveLength(1);
    expect(listed[0].id).toBe(created.id);

    await repo.removeEvent(created.id);
    const deleteCall = fake.execCalls.find((call) =>
      call.sql.includes("DELETE FROM calendar_personal_events"),
    );
    expect(deleteCall?.bind).toEqual([created.id]);
    expect(fake.execCalls.at(-1)?.sql).toContain("INSERT OR REPLACE INTO sync_tombstones");
    expect(fake.execCalls.at(-1)?.bind?.slice(0, 2)).toEqual([
      "calendar_personal_events",
      JSON.stringify([created.id]),
    ]);

    expect(
      fake.execCalls.filter((call) =>
        call.sql.includes("CREATE TABLE IF NOT EXISTS calendar_personal_events"),
      ),
    ).toHaveLength(1);
  });

  it("throws when updating a non-existent event", async () => {
    const fake = createFakeDb();
    const repo = createSqliteCalendarEventRepository(fake.db);

    await expect(
      repo.updateEvent("missing-id", {
        title: "Test",
        kind: "deadline",
        calendarSystem: "ad",
        year: 2026,
        month: 12,
        day: 10,
        recurrence: "none",
        note: "",
      }),
    ).rejects.toThrow("Calendar event not found");
  });
});
