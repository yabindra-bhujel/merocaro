import { describe, expect, it } from "vitest";

import type { HisabEntry } from "../types";
import {
  calculateHisabTotals,
  calculatePersonBalances,
} from "./hisab-summary";

function makeEntry(overrides: Partial<HisabEntry>): HisabEntry {
  return {
    id: overrides.id ?? "h-1",
    person: overrides.person ?? "Ramesh",
    direction: overrides.direction ?? "lent",
    amount: overrides.amount ?? 100,
    date: overrides.date ?? "2026-12-30",
    note: overrides.note ?? "",
    settled: overrides.settled ?? false,
    settledAt: overrides.settledAt ?? null,
    createdAt: "2026-12-30T00:00:00Z",
    updatedAt: "2026-12-30T00:00:00Z",
  };
}

describe("hisab-summary", () => {
  it("computes totals excluding settled entries", () => {
    const totals = calculateHisabTotals([
      makeEntry({ id: "1", direction: "lent", amount: 1500 }),
      makeEntry({ id: "2", direction: "borrowed", amount: 500 }),
      makeEntry({ id: "3", direction: "lent", amount: 900, settled: true }),
    ]);

    expect(totals).toEqual({
      toReceive: 1500,
      toPay: 500,
      net: 1000,
      openCount: 2,
    });
  });

  it("groups unsettled entries by person case-insensitively and sorts by magnitude", () => {
    const balances = calculatePersonBalances([
      makeEntry({ id: "1", person: "Ramesh", direction: "lent", amount: 1000 }),
      makeEntry({ id: "2", person: "ramesh", direction: "borrowed", amount: 300 }),
      makeEntry({ id: "3", person: "Sita", direction: "borrowed", amount: 1200 }),
      makeEntry({ id: "4", person: "Hari", direction: "lent", amount: 500, settled: true }),
    ]);

    expect(balances).toEqual([
      { person: "Sita", netBalance: -1200, openCount: 1 },
      { person: "Ramesh", netBalance: 700, openCount: 2 },
    ]);
  });
});
