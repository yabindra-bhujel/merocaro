import { describe, expect, it } from "vitest";

import type { SqlDatabase, SqlParam } from "~/lib/db/database";

import {
  mapRentChargeRow,
  mapRentPaymentRow,
  mapRentTenancyRow,
  normalizeDueDay,
  normalizeRentPeriod,
} from "./rent-schema";
import { createSqliteRentRepository } from "./sqlite-rent-repository";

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

describe("rent-schema helpers", () => {
  it("normalizes due days, periods, and maps rows safely", () => {
    expect(normalizeDueDay(0)).toBe(1);
    expect(normalizeDueDay(31)).toBe(28);
    expect(normalizeRentPeriod("2027-01")).toBe("2027-01");
    expect(normalizeRentPeriod("2027-13")).toBe("");

    expect(
      mapRentTenancyRow({
        id: "t-1",
        party_name: "  Sita  ",
        monthly_rent: -10,
        start_date: "2026-11-01",
        due_day: 40,
        note: null as unknown as string,
        status: "ended",
        ended_on: "2026-12-31",
        created_at: "2026-11-01T00:00:00.000Z",
        updated_at: "2026-12-31T00:00:00.000Z",
      }),
    ).toMatchObject({
      partyName: "Sita",
      monthlyRent: 0,
      dueDay: 28,
      note: "",
      status: "ended",
    });

    expect(
      mapRentPaymentRow({
        id: "p-1",
        tenancy_id: "t-1",
        period: "2026-11",
        amount: 15000.555,
        date: "2026-11-03",
        note: null as unknown as string,
        created_at: "2026-11-03T00:00:00.000Z",
        updated_at: "2026-11-03T00:00:00.000Z",
      }),
    ).toMatchObject({
      amount: 15000.56,
      note: "",
    });

    expect(
      mapRentChargeRow({
        id: "c-1",
        tenancy_id: "t-1",
        period: "2026-11",
        electricity: 800.456,
        water: -50,
        other: 100,
        note: null as unknown as string,
        invoice_id: "inv-1",
        created_at: "2026-11-03T00:00:00.000Z",
        updated_at: "2026-11-03T00:00:00.000Z",
      }),
    ).toMatchObject({
      electricity: 800.46,
      water: 0,
      other: 100,
      note: "",
      invoiceId: "inv-1",
    });
  });
});

describe("createSqliteRentRepository", () => {
  it("creates tenancies and payments, then deletes a tenancy with its payments", async () => {
    const fake = createFakeDb();
    const repo = createSqliteRentRepository(fake.db);

    const tenancy = await repo.createTenancy({
      partyName: "  Sita  ",
      monthlyRent: 15000.4,
      startDate: "2026-11-01",
      dueDay: 5,
      note: "  Ground floor  ",
    });

    expect(tenancy.partyName).toBe("Sita");
    expect(tenancy.note).toBe("Ground floor");
    expect(fake.execCalls[0].sql).toContain("CREATE TABLE IF NOT EXISTS rent_tenancies");
    expect(fake.execCalls[1].sql).toContain("INSERT INTO rent_tenancies");

    const payment = await repo.createPayment({
      tenancyId: tenancy.id,
      period: "2026-11",
      amount: 15000,
      date: "2026-11-03",
      note: "  Cash  ",
    });
    expect(payment.note).toBe("Cash");
    expect(fake.execCalls.at(-1)?.sql).toContain("INSERT INTO rent_payments");

    fake.setQueryHandler(async () => [
      {
        id: tenancy.id,
        party_name: tenancy.partyName,
        monthly_rent: tenancy.monthlyRent,
        start_date: tenancy.startDate,
        due_day: tenancy.dueDay,
        note: tenancy.note,
        status: "ended",
        ended_on: "2027-01-01",
        created_at: tenancy.createdAt,
        updated_at: tenancy.updatedAt,
      },
    ]);

    const updated = await repo.updateTenancy(tenancy.id, {
      status: "ended",
      endedOn: "2027-01-01",
    });
    expect(updated.status).toBe("ended");

    fake.setQueryHandler(async () => [
      {
        id: payment.id,
        tenancy_id: tenancy.id,
        period: "2026-11",
        amount: 12000,
        date: "2026-11-04",
        note: "Bank",
        created_at: payment.createdAt,
        updated_at: payment.updatedAt,
      },
    ]);
    const updatedPayment = await repo.updatePayment(payment.id, {
      period: "2026-11",
      amount: 12000,
      date: "2026-11-04",
      note: "Bank",
    });
    expect(updatedPayment.amount).toBe(12000);
    expect(fake.execCalls.at(-1)?.sql).toContain("UPDATE rent_payments");

    fake.setQueryHandler(async () => []);
    const charge = await repo.upsertCharge({
      tenancyId: tenancy.id,
      period: "2026-11",
      electricity: 900,
      water: 500,
      other: 0,
      note: "  Meter  ",
    });
    expect(charge.electricity).toBe(900);
    expect(charge.note).toBe("Meter");
    expect(fake.execCalls.at(-1)?.sql).toContain("INSERT INTO rent_charges");

    fake.setQueryHandler(async () => [
      {
        id: charge.id,
        tenancy_id: tenancy.id,
        period: "2026-11",
        electricity: 900,
        water: 500,
        other: 0,
        note: "Meter",
        invoice_id: "inv-99",
        created_at: charge.createdAt,
        updated_at: charge.updatedAt,
      },
    ]);
    const updatedCharge = await repo.upsertCharge({
      tenancyId: tenancy.id,
      period: "2026-11",
      electricity: 1000,
      water: 500,
      other: 0,
      note: "Revised",
    });
    expect(updatedCharge.invoiceId).toBe("inv-99");
    expect(fake.execCalls.at(-1)?.sql).toContain("UPDATE rent_charges");

    fake.setQueryHandler(async (sql) => {
      if (sql.includes("FROM rent_charges")) {
        return [{ id: charge.id }];
      }
      if (sql.includes("FROM rent_payments")) {
        return [{ id: payment.id }];
      }
      return [];
    });
    const beforeRemoveIndex = fake.execCalls.length;
    await repo.removeTenancy(tenancy.id);
    const removeCalls = fake.execCalls.slice(beforeRemoveIndex);
    expect(removeCalls[0]?.sql).toBe("BEGIN");
    expect(removeCalls[1]?.sql).toContain("DELETE FROM rent_charges");
    expect(removeCalls[2]?.sql).toContain("DELETE FROM rent_payments");
    expect(removeCalls[3]?.sql).toContain("DELETE FROM rent_tenancies");
    expect(removeCalls.at(-1)?.sql).toBe("COMMIT");
    const tombstoneInserts = removeCalls.filter((c) =>
      c.sql.includes("INSERT OR REPLACE INTO sync_tombstones"),
    );
    expect(tombstoneInserts.map((c) => c.bind?.slice(0, 2))).toEqual([
      ["rent_charges", JSON.stringify([charge.id])],
      ["rent_payments", JSON.stringify([payment.id])],
      ["rent_tenancies", JSON.stringify([tenancy.id])],
    ]);

    await expect(
      repo.createPayment({
        tenancyId: tenancy.id,
        period: "2026-13",
        amount: 1000,
        date: "2026-11-03",
        note: "",
      }),
    ).rejects.toThrow("Invalid rent period");
  });
});
