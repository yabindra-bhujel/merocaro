import { describe, expect, it } from "vitest";

import type { BudgetEntry } from "../types";
import {
  buildEntriesCsv,
  calculateSummary,
  filterBudgetEntries,
  formatAmount,
  formatCurrency,
  parseAmountInput,
} from "./budget-format";

function makeEntry(overrides: Partial<BudgetEntry> = {}): BudgetEntry {
  return {
    id: "e1",
    date: "2026-12-30",
    title: "Lunch",
    category: "Food",
    amount: 500,
    note: "",
    createdAt: "2026-12-30T00:00:00Z",
    updatedAt: "2026-12-30T00:00:00Z",
    ...overrides,
  };
}

describe("budget-format", () => {
  it("formats NPR amounts in Nepal (Lakh/Crore) and international styles", () => {
    expect(formatAmount(125000, "nepal")).toBe("1,25,000");
    expect(formatAmount(12500000, "nepal")).toBe("1,25,00,000");
    expect(formatAmount(125000, "intl")).toBe("125,000");
    expect(formatCurrency(1500, "nepal")).toBe("Rs. 1,500");
    expect(formatCurrency(-1500, "nepal")).toBe("-Rs. 1,500");
  });

  it("parses plain non-negative amounts and rejects invalid inputs or expressions", () => {
    expect(parseAmountInput("1,250")).toBe(1250);
    expect(parseAmountInput("Rs. 500")).toBe(500);
    expect(parseAmountInput("333.339")).toBe(333.34);
    expect(parseAmountInput("0")).toBe(0);
    expect(parseAmountInput("100+50")).toBeNull();
    expect(parseAmountInput("-50")).toBeNull();
    expect(parseAmountInput("abc")).toBeNull();
    expect(parseAmountInput("")).toBeNull();
  });

  it("calculates monthly spent total and remaining budget", () => {
    const summary = calculateSummary(
      [makeEntry({ id: "1", amount: 12000 }), makeEntry({ id: "2", amount: 3500.5 })],
      15000,
    );

    expect(summary).toEqual({
      spent: 15500.5,
      budgetLimit: 15000,
      remaining: -500.5,
    });
  });

  it("filters entries and exports safe escaped CSV", () => {
    const entries = [
      makeEntry({ id: "1", title: "Internet bill", category: "Bills", note: "WorldLink" }),
      makeEntry({
        id: "2",
        title: "=SUM(A1)",
        category: "Other",
        amount: 1000,
        note: 'Has, "quotes"',
      }),
    ];

    expect(
      filterBudgetEntries(entries, { query: "world", category: "all" }).map((e) => e.id),
    ).toEqual(["1"]);
    expect(filterBudgetEntries(entries, { query: "", category: "Other" }).map((e) => e.id)).toEqual(
      ["2"],
    );

    const csv = buildEntriesCsv(entries, "ad");
    expect(csv).not.toContain("Type");
    expect(csv).toContain("'=SUM(A1)");
    expect(csv).toContain('"Has, ""quotes"""');
  });
});
