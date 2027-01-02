import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { InvoiceRepository } from "~/features/billing/invoicing/data/invoice-repository";
import { EMPTY_INVOICE_PARTY, type BusinessDocument } from "~/features/billing/invoicing/types";
import type { RentRepository } from "~/features/billing/rent/data/rent-repository";
import type { CalendarEventRepository } from "~/features/date-tools/calendar/data/calendar-event-repository";
import type { AssetRepository } from "~/features/finance/assets/data/asset-repository";
import type { BudgetRepository } from "~/features/finance/budget/data/budget-repository";
import type { HisabRepository } from "~/features/finance/budget/hisab/data/hisab-repository";
import type { RecurringRepository } from "~/features/finance/budget/recurring/data/recurring-repository";
import { CALENDAR_SYSTEM_STORAGE_KEY } from "~/lib/nepali-date";
import { notifyPreferencesChanged, NUMBER_FORMAT_STORAGE_KEY } from "~/lib/preferences";

import { useHomeSnapshot } from "./use-home-snapshot";

async function unused(): Promise<never> {
  throw new Error("not used");
}

function makeInvoice(id: string): BusinessDocument {
  return {
    type: "invoice",
    id,
    docNumber: "INV-001",
    status: "sent",
    issueDate: "2026-12-01",
    dueDate: "2026-12-15",
    from: { ...EMPTY_INVOICE_PARTY },
    to: { ...EMPTY_INVOICE_PARTY },
    items: [{ id: "i-1", description: "Work", quantity: 1, unit: "job", unitPrice: 1000 }],
    discountAmount: 0,
    taxMode: "none",
    vatRate: 0.13,
    paymentInfo: "",
    notes: "",
    qrDataUrl: "",
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
  };
}

function makeRepos(
  overrides: {
    listInvoices?: () => Promise<BusinessDocument[]>;
    listBudget?: BudgetRepository["listEntries"];
    listLimits?: BudgetRepository["listBudgetLimits"];
    listHisab?: HisabRepository["listEntries"];
    listAssets?: AssetRepository["listAssets"];
    listTenancies?: RentRepository["listTenancies"];
    listRecurring?: RecurringRepository["listItems"];
    listCalendarEvents?: CalendarEventRepository["listEvents"];
  } = {},
) {
  const invoiceRepository: InvoiceRepository = {
    list: overrides.listInvoices ?? (async () => []),
    create: unused,
    update: unused,
    remove: unused,
  };
  const budgetRepository: BudgetRepository = {
    listEntries: overrides.listBudget ?? (async () => []),
    listBudgetLimits: overrides.listLimits ?? (async () => ({})),
    createEntry: unused,
    updateEntry: unused,
    removeEntry: unused,
    setBudgetLimit: unused,
  };
  const hisabRepository: HisabRepository = {
    listEntries: overrides.listHisab ?? (async () => []),
    createEntry: unused,
    setSettled: unused,
    removeEntry: unused,
  };
  const assetRepository: AssetRepository = {
    listAssets: overrides.listAssets ?? (async () => []),
    createAsset: unused,
    removeAsset: unused,
  };
  const rentRepository: RentRepository = {
    listTenancies: overrides.listTenancies ?? (async () => []),
    listPayments: async () => [],
    listCharges: async () => [],
    createTenancy: unused,
    updateTenancy: unused,
    removeTenancy: unused,
    createPayment: unused,
    updatePayment: unused,
    removePayment: unused,
    upsertCharge: unused,
    removeCharge: unused,
  };
  const recurringRepository: RecurringRepository = {
    listItems: overrides.listRecurring ?? (async () => []),
    createItem: unused,
    setActive: unused,
    removeItem: unused,
    listAppliedIds: async () => [],
    markApplied: unused,
  };
  const calendarEventRepository: CalendarEventRepository = {
    listEvents: overrides.listCalendarEvents ?? (async () => []),
    createEvent: unused,
    updateEvent: unused,
    removeEvent: unused,
  };
  return {
    invoiceRepository,
    budgetRepository,
    hisabRepository,
    assetRepository,
    rentRepository,
    recurringRepository,
    calendarEventRepository,
  };
}

describe("useHomeSnapshot", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2027-01-01T09:00:00.000+09:00"));
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("loads all repositories and clears loading state", async () => {
    const repos = makeRepos({
      listInvoices: async () => [makeInvoice("inv-1")],
      listBudget: async () => [
        {
          id: "b-1",
          date: "2027-01-01",
          title: "Food",
          category: "Food",
          amount: 300,
          note: "",
          createdAt: "2027-01-01T00:00:00.000Z",
          updatedAt: "2027-01-01T00:00:00.000Z",
        },
      ],
      listLimits: async () => ({ "ad-2027-01": 1000 }),
      listHisab: async () => [
        {
          id: "h-1",
          person: "Sita",
          direction: "lent",
          amount: 500,
          date: "2027-01-01",
          note: "",
          settled: false,
          settledAt: null,
          createdAt: "2027-01-01T00:00:00.000Z",
          updatedAt: "2027-01-01T00:00:00.000Z",
        },
      ],
    });

    const { result } = renderHook(() => useHomeSnapshot(repos));
    expect(result.current.isLoading).toBe(true);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBeNull();
    expect(result.current.snapshot.invoices.outstanding).toBe(1000);
    expect(result.current.snapshot.budget.spent).toBe(300);
    expect(result.current.snapshot.hisab.net).toBe(500);
  });

  it("reports a full failure when every repository rejects", async () => {
    const repos = makeRepos({
      listInvoices: async () => {
        throw new Error("invoices failed");
      },
      listBudget: async () => {
        throw new Error("budget failed");
      },
      listHisab: async () => {
        throw new Error("hisab failed");
      },
      listAssets: async () => {
        throw new Error("assets failed");
      },
      listTenancies: async () => {
        throw new Error("rent failed");
      },
      listRecurring: async () => {
        throw new Error("recurring failed");
      },
      listCalendarEvents: async () => {
        throw new Error("calendar failed");
      },
    });

    const { result } = renderHook(() => useHomeSnapshot(repos));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe("Failed to load workspace overview");
  });

  it("reports a partial failure while keeping fulfilled snapshot data", async () => {
    const repos = makeRepos({
      listInvoices: async () => [makeInvoice("inv-1")],
      listHisab: async () => {
        throw new Error("hisab failed");
      },
      listAssets: async () => {
        throw new Error("assets failed");
      },
      listTenancies: async () => {
        throw new Error("rent failed");
      },
      listRecurring: async () => {
        throw new Error("recurring failed");
      },
      listCalendarEvents: async () => {
        throw new Error("calendar failed");
      },
    });

    const { result } = renderHook(() => useHomeSnapshot(repos));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBe("Some workspace data could not be loaded");
    expect(result.current.snapshot.invoices.outstanding).toBe(1000);
  });

  it("reacts to preference changes for calendar system and number format", async () => {
    const { result } = renderHook(() => useHomeSnapshot(makeRepos()));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.snapshot.budget.periodLabel).toBe("January 2027");
    expect(result.current.numberFormat).toBe("nepal");

    act(() => {
      window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "bs");
      window.localStorage.setItem(NUMBER_FORMAT_STORAGE_KEY, "intl");
      notifyPreferencesChanged();
    });

    await waitFor(() => expect(result.current.snapshot.budget.periodLabel).toBe("Poush 2083"));
    expect(result.current.calendarSystem).toBe("bs");
    expect(result.current.numberFormat).toBe("intl");
  });
});
