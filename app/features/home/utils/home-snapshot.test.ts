import { describe, expect, it } from "vitest";

import type { HisabEntry } from "~/features/finance/budget/hisab/types";
import type { BudgetEntry } from "~/features/finance/budget/types";
import { EMPTY_INVOICE_PARTY, type BusinessDocument } from "~/features/billing/invoicing/types";

import { buildHomeSnapshot, formatTodayAdLabel, formatTodayBsLabel } from "./home-snapshot";

function stubDoc(
  partial: Partial<BusinessDocument> & Pick<BusinessDocument, "id">,
): BusinessDocument {
  return {
    type: "invoice",
    docNumber: "INV-001",
    status: "draft",
    issueDate: "2027-01-01",
    dueDate: "",
    from: { ...EMPTY_INVOICE_PARTY },
    to: { ...EMPTY_INVOICE_PARTY },
    items: [{ id: "i-1", description: "Work", quantity: 1, unit: "job", unitPrice: 1000 }],
    discountAmount: 0,
    taxMode: "none",
    vatRate: 0.13,
    paymentInfo: "",
    notes: "",
    qrDataUrl: "",
    createdAt: "2027-01-01T00:00:00.000Z",
    updatedAt: "2027-01-01T00:00:00.000Z",
    ...partial,
  };
}

function stubBudget(
  partial: Partial<BudgetEntry> & Pick<BudgetEntry, "id" | "date" | "amount">,
): BudgetEntry {
  return {
    title: "Expense",
    category: "Food",
    note: "",
    createdAt: "2027-01-01T00:00:00.000Z",
    updatedAt: "2027-01-01T00:00:00.000Z",
    ...partial,
  };
}

function stubHisab(partial: Partial<HisabEntry> & Pick<HisabEntry, "id">): HisabEntry {
  return {
    person: "Ramesh",
    direction: "lent",
    amount: 500,
    date: "2027-01-01",
    note: "",
    settled: false,
    settledAt: null,
    createdAt: "2027-01-01T00:00:00.000Z",
    updatedAt: "2027-01-01T00:00:00.000Z",
    ...partial,
  };
}

describe("home snapshot", () => {
  it("formats today as AD weekday text and a BS month label", () => {
    expect(formatTodayAdLabel("2027-01-01")).toBe("Friday, Jan 1, 2027");
    expect(formatTodayBsLabel("2027-01-01")).toMatch(/^Poush \d+, 2083$/);
  });

  it("summarizes unpaid invoices, this month's spend, and open hisab", () => {
    const snapshot = buildHomeSnapshot({
      todayIso: "2027-01-01",
      calendarSystem: "ad",
      documents: [
        stubDoc({
          id: "paid",
          status: "paid",
          items: [{ id: "i", description: "x", quantity: 1, unit: "job", unitPrice: 9000 }],
        }),
        stubDoc({
          id: "overdue",
          status: "sent",
          dueDate: "2026-12-15",
          items: [{ id: "i", description: "x", quantity: 1, unit: "job", unitPrice: 2500 }],
        }),
        stubDoc({
          id: "draft",
          status: "draft",
          items: [{ id: "i", description: "x", quantity: 2, unit: "hr", unitPrice: 500 }],
        }),
        stubDoc({
          id: "quote",
          type: "quotation",
          status: "sent",
          items: [{ id: "i", description: "x", quantity: 1, unit: "job", unitPrice: 8000 }],
        }),
      ],
      budgetEntries: [
        stubBudget({ id: "this-month", date: "2027-01-01", amount: 400 }),
        stubBudget({ id: "last-month", date: "2026-12-31", amount: 9000 }),
      ],
      budgetLimits: { "ad-2027-01": 1000 },
      hisabEntries: [
        stubHisab({ id: "open-lent", direction: "lent", amount: 700 }),
        stubHisab({ id: "open-borrowed", direction: "borrowed", amount: 200 }),
        stubHisab({ id: "settled", amount: 3000, settled: true }),
      ],
    });

    expect(snapshot.todayAd).toBe("Friday, Jan 1, 2027");
    expect(snapshot.invoices).toEqual({
      unpaidCount: 2,
      overdueCount: 1,
      outstanding: 3500,
    });
    expect(snapshot.budget).toEqual({
      periodLabel: "January 2027",
      spent: 400,
      remaining: 600,
      budgetLimit: 1000,
      entryCount: 1,
    });
    expect(snapshot.hisab).toEqual({
      openCount: 2,
      toReceive: 700,
      toPay: 200,
      net: 500,
    });
  });

  it("handles empty records and applies invoice discounts and VAT to outstanding totals", () => {
    const empty = buildHomeSnapshot({
      todayIso: "2027-01-01",
      calendarSystem: "bs",
      documents: [],
      budgetEntries: [],
      budgetLimits: {},
      hisabEntries: [],
    });

    expect(empty.invoices).toEqual({ unpaidCount: 0, overdueCount: 0, outstanding: 0 });
    expect(empty.budget.periodLabel).toMatch(/^Poush 2083$/);
    expect(empty.budget.remaining).toBeNull();
    expect(empty.budget.budgetLimit).toBeNull();
    expect(empty.hisab).toEqual({ openCount: 0, toReceive: 0, toPay: 0, net: 0 });

    const withVat = buildHomeSnapshot({
      todayIso: "2027-01-01",
      calendarSystem: "ad",
      documents: [
        stubDoc({
          id: "vat-inv",
          status: "sent",
          discountAmount: 200,
          taxMode: "add",
          vatRate: 0.13,
          items: [{ id: "i", description: "Service", quantity: 1, unit: "job", unitPrice: 1200 }],
        }),
      ],
      budgetEntries: [],
      budgetLimits: {},
      hisabEntries: [],
    });

    expect(withVat.invoices.outstanding).toBe(1130);
  });

  it("summarizes assets true net worth, rent khata unpaid, and 7-day upcoming items", () => {
    const snapshot = buildHomeSnapshot({
      todayIso: "2027-01-01",
      calendarSystem: "ad",
      documents: [
        stubDoc({
          id: "due-soon",
          docNumber: "INV-010",
          status: "sent",
          dueDate: "2027-01-04",
          to: { ...EMPTY_INVOICE_PARTY, name: "Ktm Labs" },
          items: [{ id: "i", description: "Work", quantity: 1, unit: "job", unitPrice: 5000 }],
        }),
        stubDoc({
          id: "due-later",
          docNumber: "INV-011",
          status: "sent",
          dueDate: "2027-01-20",
          items: [{ id: "i", description: "Work", quantity: 1, unit: "job", unitPrice: 9000 }],
        }),
      ],
      budgetEntries: [],
      budgetLimits: {},
      hisabEntries: [
        stubHisab({ id: "h-lent", direction: "lent", amount: 1000 }),
        stubHisab({ id: "h-borrowed", direction: "borrowed", amount: 400 }),
      ],
      assets: [
        {
          id: "a-1",
          kind: "asset",
          name: "Bank",
          category: "bank",
          value: 50000,
          date: "2027-01-01",
          note: "",
          createdAt: "2027-01-01T00:00:00.000Z",
          updatedAt: "2027-01-01T00:00:00.000Z",
        },
        {
          id: "l-1",
          kind: "liability",
          name: "Loan",
          category: "loan",
          value: 15000,
          date: "2027-01-01",
          note: "",
          createdAt: "2027-01-01T00:00:00.000Z",
          updatedAt: "2027-01-01T00:00:00.000Z",
        },
      ],
      rentTenancies: [
        {
          id: "t-1",
          partyName: "Room 2A",
          monthlyRent: 12000,
          startDate: "2026-12-01",
          dueDay: 5,
          note: "",
          status: "active",
          endedOn: null,
          createdAt: "2026-12-01T00:00:00.000Z",
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
      ],
      rentPayments: [
        {
          id: "p-1",
          tenancyId: "t-1",
          period: "2026-12",
          amount: 12000,
          date: "2026-12-05",
          note: "",
          createdAt: "2026-12-05T00:00:00.000Z",
          updatedAt: "2026-12-05T00:00:00.000Z",
        },
      ],
      rentCharges: [],
      recurringItems: [
        {
          id: "r-1",
          title: "Internet",
          category: "Bills",
          amount: 1500,
          dayOfMonth: 3,
          note: "",
          active: true,
          createdAt: "2026-12-01T00:00:00.000Z",
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
      ],
      appliedRecurringIds: [],
      nextAppliedRecurringIds: [],
    });

    expect(snapshot.assets).toEqual({
      netWorth: 35600,
      totalAssets: 51000,
      totalLiabilities: 15400,
      assetCount: 1,
      liabilityCount: 1,
    });
    expect(snapshot.rent.activeCount).toBe(1);
    expect(snapshot.upcoming.items.map((item) => item.id)).toEqual([
      "recurring-r-1-ad-2027-01",
      "invoice-due-soon",
      "rent-t-1-2027-01",
    ]);
    expect(snapshot.upcoming.totalToPay).toBe(1500);
    expect(snapshot.upcoming.totalToReceive).toBe(17000);
  });

  it("includes AD, BS, and recurring personal calendar events within 7 days without affecting money totals", () => {
    // 2027-01-01 AD = 2083-09-17 BS; 2027-01-04 AD = 2083-09-20 BS
    const snapshot = buildHomeSnapshot({
      todayIso: "2027-01-01",
      calendarSystem: "ad",
      documents: [],
      budgetEntries: [],
      budgetLimits: {},
      hisabEntries: [],
      personalEvents: [
        {
          id: "ev-bday",
          title: "Asha Birthday",
          kind: "birthday",
          calendarSystem: "ad",
          year: 1997,
          month: 1,
          day: 3,
          recurrence: "yearly",
          note: "Cake",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        {
          id: "ev-bs",
          title: "BS Tax Filing",
          kind: "deadline",
          calendarSystem: "bs",
          year: 2083,
          month: 9,
          day: 20,
          recurrence: "none",
          note: "",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
        {
          id: "ev-outside",
          title: "Next Month",
          kind: "deadline",
          calendarSystem: "ad",
          year: 2027,
          month: 1,
          day: 20,
          recurrence: "none",
          note: "",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
    });

    expect(snapshot.upcoming.items).toEqual([
      {
        id: "personal:ev-bday:2027-01-03",
        date: "2027-01-03",
        title: "Asha Birthday",
        kind: "event",
        source: "calendar",
        detail: "Turns 30 · AD · Yearly · Cake",
        badge: "Birthday",
        to: "/calendar",
      },
      {
        id: "personal:ev-bs:2027-01-04",
        date: "2027-01-04",
        title: "BS Tax Filing",
        kind: "event",
        source: "calendar",
        detail: "BS",
        badge: "Memo",
        to: "/calendar",
      },
    ]);
    expect(snapshot.upcoming.totalToPay).toBe(0);
    expect(snapshot.upcoming.totalToReceive).toBe(0);
  });
});
