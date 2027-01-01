import { describe, expect, it } from "vitest";

import type { RentCharge, RentPayment, RentTenancy } from "../types";
import {
  calculateRentTotals,
  calculateTenancyBalance,
  formatRentPeriodLabel,
  isRentPeriodDue,
  listAdvancePeriods,
  listDuePeriods,
  remainingRentForPeriod,
  rentPeriodFromAdDate,
} from "./rent-summary";

function makeTenancy(overrides: Partial<RentTenancy> = {}): RentTenancy {
  return {
    id: "t-1",
    partyName: "Sita",
    monthlyRent: 15000,
    startDate: "2026-11-01",
    dueDay: 5,
    note: "",
    status: "active",
    endedOn: null,
    createdAt: "2026-11-01T00:00:00.000Z",
    updatedAt: "2026-11-01T00:00:00.000Z",
    ...overrides,
  };
}

function makePayment(overrides: Partial<RentPayment> = {}): RentPayment {
  return {
    id: "p-1",
    tenancyId: "t-1",
    period: "2026-11",
    amount: 15000,
    date: "2026-11-03",
    note: "",
    createdAt: "2026-11-03T00:00:00.000Z",
    updatedAt: "2026-11-03T00:00:00.000Z",
    ...overrides,
  };
}

describe("rent summary", () => {
  it("formats AD rent periods for display", () => {
    expect(formatRentPeriodLabel("2027-01")).toBe("Jan 2027");
  });

  it("formats BS rent periods and maps stored AD months onto BS months", () => {
    expect(rentPeriodFromAdDate("2027-01-01", "bs")).toBe("2083-09");
    expect(formatRentPeriodLabel("2083-09", "bs")).toBe("Poush 2083");
    expect(formatRentPeriodLabel("2027-01", "bs")).toBe("Poush 2083");
  });

  it("treats the start month as due and later months as due on the due day", () => {
    expect(isRentPeriodDue("2026-11", "2026-11-01", "2026-11-01", 5)).toBe(true);
    expect(isRentPeriodDue("2026-12", "2026-11-01", "2026-12-04", 5)).toBe(false);
    expect(isRentPeriodDue("2026-12", "2026-11-01", "2026-12-05", 5)).toBe(true);
    expect(isRentPeriodDue("2027-01", "2026-11-01", "2026-12-31", 5)).toBe(false);
  });

  it("lists due periods through today and stops after a tenancy ends", () => {
    const active = makeTenancy();
    expect(listDuePeriods(active, "2027-01-01")).toEqual(["2026-11", "2026-12"]);

    const ended = makeTenancy({ status: "ended", endedOn: "2026-12-10" });
    expect(listDuePeriods(ended, "2027-01-20")).toEqual(["2026-11", "2026-12"]);
  });

  it("subtracts recorded payments from due rent and ignores future periods", () => {
    const balance = calculateTenancyBalance(
      makeTenancy(),
      [
        makePayment(),
        makePayment({ id: "p-2", period: "2026-12", amount: 5000, date: "2026-12-06" }),
        makePayment({ id: "p-3", period: "2027-01", amount: 15000, date: "2027-01-02" }),
      ],
      "2027-01-01",
    );

    expect(balance.expected).toBe(30000);
    expect(balance.paid).toBe(20000);
    expect(balance.received).toBe(35000);
    expect(balance.unpaid).toBe(10000);
    expect(balance.advance).toBe(15000);
    expect(balance.months.map((month) => month.unpaid)).toEqual([0, 10000, 0]);
    expect(balance.months.at(-1)).toMatchObject({ period: "2027-01", kind: "advance" });
  });

  it("turns a prepaid month into a paid due month when that month becomes due", () => {
    const payments = [
      makePayment({ id: "p-3", period: "2027-01", amount: 15000, date: "2026-12-20" }),
    ];
    const beforeDue = calculateTenancyBalance(makeTenancy(), payments, "2027-01-01");
    expect(beforeDue.months.at(-1)).toMatchObject({ period: "2027-01", kind: "advance" });
    expect(beforeDue.advance).toBe(15000);

    const onDueDay = calculateTenancyBalance(makeTenancy(), payments, "2027-01-05");
    expect(onDueDay.months.find((month) => month.period === "2027-01")).toMatchObject({
      kind: "due",
      paid: 15000,
      unpaid: 0,
    });
    expect(onDueDay.advance).toBe(0);
    expect(onDueDay.received).toBe(15000);
  });

  it("lists BS due months and upcoming months for advance rent", () => {
    const tenancy = makeTenancy({ startDate: "2027-01-01", dueDay: 17 });
    expect(listDuePeriods(tenancy, "2027-01-01", "bs")).toEqual(["2083-09"]);
    expect(listAdvancePeriods(tenancy, "2027-01-01", "bs", 2)).toEqual(["2083-10", "2083-11"]);
  });

  it("caps remaining rent for a month and can ignore the payment being edited", () => {
    const payments = [
      makePayment({ amount: 5000 }),
      makePayment({ id: "p-2", amount: 4000, date: "2026-11-10" }),
    ];
    expect(remainingRentForPeriod(makeTenancy(), payments, "2026-11")).toBe(6000);
    expect(remainingRentForPeriod(makeTenancy(), payments, "2026-11", "p-2")).toBe(10000);
    expect(remainingRentForPeriod(makeTenancy(), [makePayment()], "2026-11")).toBe(0);
  });

  it("adds electricity, water, and other bills to monthly due and remaining cap", () => {
    const charges: RentCharge[] = [
      {
        id: "c-1",
        tenancyId: "t-1",
        period: "2026-11",
        electricity: 800,
        water: 500,
        other: 200,
        note: "40 units",
        createdAt: "2026-11-03T00:00:00.000Z",
        updatedAt: "2026-11-03T00:00:00.000Z",
      },
    ];
    const balance = calculateTenancyBalance(
      makeTenancy(),
      [makePayment({ amount: 15000 })],
      "2026-11-10",
      "ad",
      charges,
    );

    expect(balance.expected).toBe(16500);
    expect(balance.unpaid).toBe(1500);
    expect(balance.months[0]).toMatchObject({
      rent: 15000,
      electricity: 800,
      water: 500,
      other: 200,
      due: 16500,
      paid: 15000,
      unpaid: 1500,
      chargeNote: "40 units",
    });
    expect(
      remainingRentForPeriod(makeTenancy(), [makePayment()], "2026-11", undefined, "ad", charges),
    ).toBe(1500);
  });

  it("shows a saved rent-only bill for a future month as unpaid", () => {
    const balance = calculateTenancyBalance(
      makeTenancy({ startDate: "2026-11-01" }),
      [makePayment({ period: "2026-11", amount: 15000 })],
      "2026-11-10",
      "ad",
      [
        {
          id: "c-next",
          tenancyId: "t-1",
          period: "2026-12",
          electricity: 0,
          water: 0,
          other: 0,
          note: "",
          createdAt: "2026-11-10T00:00:00.000Z",
          updatedAt: "2026-11-10T00:00:00.000Z",
        },
      ],
    );

    expect(balance.unpaid).toBe(15000);
    expect(balance.months.find((month) => month.period === "2026-12")).toMatchObject({
      due: 15000,
      paid: 0,
      unpaid: 15000,
      kind: "due",
    });
  });

  it("totals unpaid rent across tenancies", () => {
    const unpaid = calculateTenancyBalance(makeTenancy(), [], "2026-11-01");
    const paid = calculateTenancyBalance(
      makeTenancy({ id: "t-2", partyName: "Ram" }),
      [makePayment({ tenancyId: "t-2" })],
      "2026-11-01",
    );

    expect(calculateRentTotals([unpaid, paid])).toEqual({
      unpaid: 15000,
      activeCount: 2,
      unpaidCount: 1,
    });
  });
});
