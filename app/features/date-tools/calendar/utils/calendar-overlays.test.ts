import { describe, expect, it } from "vitest";

import { EMPTY_INVOICE_PARTY, type BusinessDocument } from "~/features/billing/invoicing/types";
import type { RentCharge, RentPayment, RentTenancy } from "~/features/billing/rent/types";
import type { RecurringItem } from "~/features/finance/budget/recurring/types";

import type { CalendarEvent } from "../types";
import {
  buildCalendarOverlays,
  formatCompactCash,
  summarizeDayCashFlow,
  type CalendarOverlaySources,
} from "./calendar-overlays";
import { buildMonthGrid } from "./date-grid";
import { buildBsMonthGrid } from "./nepali-calendar";
import { DEFAULT_CALENDAR_LAYERS } from "./view-preference";

const EMPTY_SOURCES: CalendarOverlaySources = {
  recurringItems: [],
  recurringAppliedByPeriod: {},
  documents: [],
  rentTenancies: [],
  rentPayments: [],
  rentCharges: [],
  personalEvents: [],
};

function stubInvoice(
  partial: Partial<BusinessDocument> & Pick<BusinessDocument, "id">,
): BusinessDocument {
  return {
    type: "invoice",
    docNumber: "INV-001",
    status: "sent",
    issueDate: "2026-12-01",
    dueDate: "2026-12-10",
    from: { ...EMPTY_INVOICE_PARTY },
    to: { ...EMPTY_INVOICE_PARTY, name: "Acme Pvt Ltd" },
    items: [{ id: "i-1", description: "Design", quantity: 1, unit: "job", unitPrice: 12000 }],
    discountAmount: 0,
    taxMode: "none",
    vatRate: 0.13,
    paymentInfo: "",
    notes: "",
    qrDataUrl: "",
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...partial,
  };
}

describe("buildCalendarOverlays", () => {
  it("projects recurring bills, invoices, rent, and computes current-month summary", () => {
    const cells = buildMonthGrid({ year: 2026, month: 12 }, "2026-12-20");

    const recurringItems: RecurringItem[] = [
      {
        id: "rec-1",
        title: "WorldLink Internet",
        category: "Bills",
        amount: 1500,
        dayOfMonth: 5,
        active: true,
        note: "Fiber",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "rec-2",
        title: "Paused Gym",
        category: "Health",
        amount: 2000,
        dayOfMonth: 10,
        active: false,
        note: "",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ];

    const documents: BusinessDocument[] = [
      stubInvoice({ id: "inv-overdue", dueDate: "2026-12-10", status: "sent" }),
      stubInvoice({
        id: "inv-paid",
        docNumber: "INV-002",
        dueDate: "2026-12-12",
        status: "paid",
      }),
      stubInvoice({
        id: "inv-draft",
        docNumber: "INV-003",
        dueDate: "2026-12-15",
        status: "draft",
      }),
    ];

    const rentTenancies: RentTenancy[] = [
      {
        id: "t-1",
        partyName: "Room 2A (Sita)",
        monthlyRent: 10000,
        startDate: "2026-06-15",
        dueDay: 15,
        note: "",
        status: "active",
        endedOn: null,
        createdAt: "2026-06-15T00:00:00.000Z",
        updatedAt: "2026-06-15T00:00:00.000Z",
      },
    ];
    const rentCharges: RentCharge[] = [
      {
        id: "c-1",
        tenancyId: "t-1",
        period: "2026-12",
        electricity: 500,
        water: 200,
        other: 0,
        note: "",
        createdAt: "2026-12-01T00:00:00.000Z",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
    ];
    const rentPayments: RentPayment[] = [
      {
        id: "p-1",
        tenancyId: "t-1",
        period: "2026-12",
        amount: 5000,
        date: "2026-12-16",
        note: "",
        createdAt: "2026-12-16T00:00:00.000Z",
        updatedAt: "2026-12-16T00:00:00.000Z",
      },
    ];

    const result = buildCalendarOverlays({
      cells,
      calendarSystem: "ad",
      todayIso: "2026-12-20",
      layers: DEFAULT_CALENDAR_LAYERS,
      sources: {
        ...EMPTY_SOURCES,
        recurringItems,
        recurringAppliedByPeriod: {
          "ad-2026-12": new Set(["rec-1"]),
        },
        documents,
        rentTenancies,
        rentPayments,
        rentCharges,
      },
    });

    // Recurring applied item is marked Logged and inactive item is omitted
    const dec5 = result.itemsByDate["2026-12-05"];
    expect(dec5).toHaveLength(1);
    expect(dec5[0]).toMatchObject({
      layer: "recurring",
      title: "WorldLink Internet",
      statusLabel: "Logged",
      tone: "muted",
      amount: 1500,
    });

    // Overdue invoice on Dec 10; paid on Dec 12; draft on Dec 15 excluded
    expect(result.itemsByDate["2026-12-10"]?.[0]).toMatchObject({
      layer: "invoices",
      statusLabel: "Overdue",
      tone: "rose",
      amount: 12000,
      href: "/invoices/inv-overdue",
    });
    expect(result.itemsByDate["2026-12-12"]?.[0]).toMatchObject({
      layer: "invoices",
      statusLabel: "Paid",
      tone: "emerald",
    });

    // Rent on Dec 15 has partial payment (10,700 - 5,000 = 5,700 remaining)
    const dec15 = result.itemsByDate["2026-12-15"];
    expect(dec15).toHaveLength(1);
    expect(dec15[0]).toMatchObject({
      layer: "rent",
      title: "Room 2A (Sita)",
      statusLabel: "Partial",
      tone: "amber",
      amount: 5700,
    });

    // Summary reflects current month only
    expect(result.summary).toEqual({
      recurringTotal: 1500,
      recurringDueTotal: 0,
      recurringCount: 1,
      invoiceDueTotal: 12000,
      invoiceDueCount: 1,
      invoiceOverdueCount: 1,
      rentUnpaidTotal: 5700,
      rentDueCount: 1,
      rentOverdueCount: 0,
      expectedInTotal: 17700,
      expectedOutTotal: 0,
      netCashFlow: 17700,
      totalInflow: 29700,
      totalOutflow: 1500,
      totalNetCashFlow: 28200,
      moneyItemCount: 4,
      overdueCount: 1,
      personalCount: 0,
    });
  });

  it("projects BS-anchored yearly personal events accurately onto both AD and BS grids", () => {
    const bsBirthday: CalendarEvent = {
      id: "ev-bs-bday",
      title: "Mom's Birthday",
      kind: "birthday",
      calendarSystem: "bs",
      year: 2040,
      month: 9, // Poush
      day: 15, // Poush 15, 2083 === 2026-12-30 AD
      recurrence: "yearly",
      note: "Call home",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    const adMonthlyMemo: CalendarEvent = {
      id: "ev-ad-monthly",
      title: "Submit timesheet",
      kind: "deadline",
      calendarSystem: "ad",
      year: 2026,
      month: 1,
      day: 25,
      recurrence: "monthly",
      note: "",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    // Viewed in AD mode (December 2026)
    const adCells = buildMonthGrid({ year: 2026, month: 12 }, "2026-12-30");
    const adResult = buildCalendarOverlays({
      cells: adCells,
      calendarSystem: "ad",
      todayIso: "2026-12-30",
      layers: DEFAULT_CALENDAR_LAYERS,
      sources: {
        ...EMPTY_SOURCES,
        personalEvents: [bsBirthday, adMonthlyMemo],
      },
    });

    expect(adResult.itemsByDate["2026-12-30"]?.[0]).toMatchObject({
      layer: "personal",
      title: "Mom's Birthday",
      subtitle: "Turns 43 · BS · Yearly · Call home",
    });
    expect(adResult.itemsByDate["2026-12-25"]?.[0]).toMatchObject({
      layer: "personal",
      title: "Submit timesheet",
      statusLabel: "Monthly",
    });

    // Viewed in BS mode (Poush 2083)
    const bsCells = buildBsMonthGrid({ year: 2083, month: 9 }, "2026-12-30");
    const bsResult = buildCalendarOverlays({
      cells: bsCells,
      calendarSystem: "bs",
      todayIso: "2026-12-30",
      layers: DEFAULT_CALENDAR_LAYERS,
      sources: {
        ...EMPTY_SOURCES,
        personalEvents: [bsBirthday],
      },
    });

    expect(bsResult.itemsByDate["2026-12-30"]?.[0]).toMatchObject({
      layer: "personal",
      title: "Mom's Birthday",
      subtitle: "Turns 43 · BS · Yearly · Call home",
    });
  });

  it("respects layer visibility flags", () => {
    const cells = buildMonthGrid({ year: 2026, month: 12 }, "2026-12-15");
    const result = buildCalendarOverlays({
      cells,
      calendarSystem: "ad",
      todayIso: "2026-12-15",
      layers: {
        holidays: false,
        recurring: false,
        invoices: false,
        rent: false,
        personal: false,
      },
      sources: {
        ...EMPTY_SOURCES,
        documents: [stubInvoice({ id: "inv-1", dueDate: "2026-12-10" })],
      },
    });

    expect(Object.keys(result.itemsByDate)).toHaveLength(0);
    expect(result.upcomingItems).toHaveLength(0);
    expect(result.summary.invoiceDueCount).toBe(0);
    expect(result.summary.netCashFlow).toBe(0);
  });

  it("computes net cash flow, upcoming open money items in date order, and compact day cash helpers", () => {
    const cells = buildMonthGrid({ year: 2026, month: 12 }, "2026-12-12");
    const recurringItems: RecurringItem[] = [
      {
        id: "rec-due",
        title: "Internet",
        category: "Bills",
        amount: 1500,
        dayOfMonth: 18,
        active: true,
        note: "",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
      {
        id: "rec-logged",
        title: "Gym",
        category: "Health",
        amount: 2000,
        dayOfMonth: 5,
        active: true,
        note: "",
        createdAt: "2026-01-01T00:00:00.000Z",
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    ];

    const result = buildCalendarOverlays({
      cells,
      calendarSystem: "ad",
      todayIso: "2026-12-12",
      layers: DEFAULT_CALENDAR_LAYERS,
      sources: {
        ...EMPTY_SOURCES,
        recurringItems,
        recurringAppliedByPeriod: { "ad-2026-12": new Set(["rec-logged"]) },
        documents: [
          stubInvoice({ id: "inv-due", dueDate: "2026-12-10", status: "sent" }),
          stubInvoice({ id: "inv-paid", dueDate: "2026-12-08", status: "paid" }),
        ],
      },
    });

    expect(result.summary.expectedInTotal).toBe(12000);
    expect(result.summary.expectedOutTotal).toBe(1500);
    expect(result.summary.netCashFlow).toBe(10500);
    expect(result.summary.totalInflow).toBe(24000);
    expect(result.summary.totalOutflow).toBe(3500);
    expect(result.summary.totalNetCashFlow).toBe(20500);
    expect(result.summary.moneyItemCount).toBe(4);
    expect(result.summary.overdueCount).toBe(1);
    expect(result.upcomingItems.map((item) => item.id)).toEqual([
      "invoice:inv-due",
      "recurring:rec-due:ad-2026-12",
    ]);
    expect(result.monthMoneyItems.map((item) => item.id)).toEqual([
      "recurring:rec-logged:ad-2026-12",
      "invoice:inv-paid",
      "invoice:inv-due",
      "recurring:rec-due:ad-2026-12",
    ]);

    const dayCash = summarizeDayCashFlow([
      ...(result.itemsByDate["2026-12-10"] ?? []),
      ...(result.itemsByDate["2026-12-18"] ?? []),
    ]);
    expect(dayCash).toEqual({ inflow: 12000, outflow: 1500, net: 10500 });
    expect(formatCompactCash(12000, "in", "nepal")).toBe("+12k");
    expect(formatCompactCash(1500, "out", "nepal")).toBe("-1.5k");
    expect(formatCompactCash(150000, "in", "nepal")).toBe("+1.5L");
    expect(formatCompactCash(150000, "in", "intl")).toBe("+150k");
  });
});
