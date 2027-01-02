import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { CalendarEventRepository } from "~/features/date-tools/calendar/data/calendar-event-repository";
import type { BudgetRepository } from "~/features/finance/budget/data/budget-repository";
import type { HisabRepository } from "~/features/finance/budget/hisab/data/hisab-repository";
import type { InvoiceRepository } from "~/features/billing/invoicing/data/invoice-repository";
import { EMPTY_INVOICE_PARTY, type BusinessDocument } from "~/features/billing/invoicing/types";
import { HIDDEN_NAV_STORAGE_KEY } from "~/lib/preferences";

import { HomeView } from "./home-view";

async function unused(): Promise<never> {
  throw new Error("not used");
}

function stubInvoice(
  partial: Partial<BusinessDocument> & Pick<BusinessDocument, "id">,
): BusinessDocument {
  return {
    type: "invoice",
    docNumber: "INV-001",
    status: "sent",
    issueDate: "2026-12-01",
    dueDate: "2026-12-15",
    from: { ...EMPTY_INVOICE_PARTY },
    to: { ...EMPTY_INVOICE_PARTY, name: "Acme" },
    items: [{ id: "i-1", description: "Work", quantity: 1, unit: "job", unitPrice: 2500 }],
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

function createInvoiceRepository(documents: BusinessDocument[]): InvoiceRepository {
  return {
    list: async () => documents,
    create: unused,
    update: unused,
    remove: unused,
  };
}

function createBudgetRepository(): BudgetRepository {
  return {
    listEntries: async () => [
      {
        id: "b-1",
        date: "2027-01-01",
        title: "Lunch",
        category: "Food",
        amount: 400,
        note: "",
        createdAt: "2027-01-01T00:00:00.000Z",
        updatedAt: "2027-01-01T00:00:00.000Z",
      },
    ],
    listBudgetLimits: async () => ({ "ad-2027-01": 1000 }),
    createEntry: unused,
    updateEntry: unused,
    removeEntry: unused,
    setBudgetLimit: unused,
  };
}

function createHisabRepository(): HisabRepository {
  return {
    listEntries: async () => [
      {
        id: "h-1",
        person: "Ramesh",
        direction: "lent",
        amount: 700,
        date: "2027-01-01",
        note: "",
        settled: false,
        settledAt: null,
        createdAt: "2027-01-01T00:00:00.000Z",
        updatedAt: "2027-01-01T00:00:00.000Z",
      },
    ],
    createEntry: unused,
    setSettled: unused,
    removeEntry: unused,
  };
}

function renderHome() {
  return render(
    <MemoryRouter>
      <HomeView
        invoiceRepository={createInvoiceRepository([stubInvoice({ id: "overdue" })])}
        budgetRepository={createBudgetRepository()}
        hisabRepository={createHisabRepository()}
      />
    </MemoryRouter>,
  );
}

describe("HomeView", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2027-01-01T09:00:00.000+09:00"));
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("shows a workspace overview without the calendar grid", async () => {
    renderHome();

    expect(screen.getByRole("heading", { level: 1, name: "Home" })).toBeVisible();
    expect(screen.getByText(/Friday, Jan 1, 2027/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "Today" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "BS" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("heading", { name: /December 2026|January 2027/ }),
    ).not.toBeInTheDocument();

    expect(await screen.findByText("1 overdue")).toBeVisible();
    expect(screen.getByText(/1 unpaid/)).toBeVisible();
    expect(screen.getByText("Rs. 600 left")).toBeVisible();
    expect(screen.getByText("1 open entry · To receive")).toBeVisible();
    expect(screen.getByText("+ Rs. 700")).toBeVisible();
    expect(screen.getByRole("progressbar", { name: "Budget used" })).toHaveAttribute(
      "aria-valuenow",
      "40",
    );

    expect(screen.getByRole("link", { name: /Calendar/ })).toHaveAttribute("href", "/calendar");
    expect(screen.getByRole("link", { name: /^Invoices/ })).toHaveAttribute("href", "/invoices");
    expect(screen.getByRole("link", { name: /^Hisab/ })).toHaveAttribute("href", "/budget/hisab");
    expect(screen.getByRole("link", { name: /^Assets/ })).toHaveAttribute(
      "href",
      "/finance/assets",
    );
    expect(screen.getByRole("link", { name: /^Rent/ })).toHaveAttribute("href", "/rent");
    expect(screen.getByRole("button", { name: "Add expense" })).toBeVisible();
    expect(screen.getByRole("button", { name: "New note" })).toBeVisible();
    expect(screen.getByRole("button", { name: "BS ↔ AD" })).toBeVisible();
    expect(screen.getByRole("link", { name: /Age & Duration/ })).toHaveAttribute(
      "href",
      "/date-tools/calculator",
    );
    expect(screen.getByRole("link", { name: /Loan & Interest/ })).toHaveAttribute(
      "href",
      "/finance/emi",
    );
  });

  it("hides apps that are turned off in Settings and uses sidebar tab names", async () => {
    window.localStorage.setItem(
      HIDDEN_NAV_STORAGE_KEY,
      JSON.stringify(["vat-tds", "notes", "date-calculator", "invoices"]),
    );
    renderHome();

    expect(await screen.findByRole("link", { name: /Loan & Interest/ })).toBeVisible();
    expect(screen.getByRole("link", { name: /Calendar/ })).toBeVisible();
    expect(screen.queryByRole("link", { name: /VAT & TDS/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^Notes/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Age & Duration/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^Invoices/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Hisab/ })).toBeVisible();
  });

  it("shows remaining as over when this month exceeds the budget", async () => {
    render(
      <MemoryRouter>
        <HomeView
          invoiceRepository={createInvoiceRepository([])}
          budgetRepository={{
            ...createBudgetRepository(),
            listEntries: async () => [
              {
                id: "b-over",
                date: "2027-01-01",
                title: "Rent",
                category: "Rent",
                amount: 1500,
                note: "",
                createdAt: "2027-01-01T00:00:00.000Z",
                updatedAt: "2027-01-01T00:00:00.000Z",
              },
            ],
          }}
          hisabRepository={createHisabRepository()}
        />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Rs. 500 over")).toBeVisible();
    expect(screen.queryByText(/-Rs\./)).not.toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Budget used" })).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
  });

  it("surfaces a partial load error without hiding fulfilled overview cards", async () => {
    render(
      <MemoryRouter>
        <HomeView
          invoiceRepository={{
            ...createInvoiceRepository([]),
            list: async () => {
              throw new Error("read failed");
            },
          }}
          budgetRepository={createBudgetRepository()}
          hisabRepository={createHisabRepository()}
        />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Some workspace data could not be loaded")).toBeVisible();
    expect(screen.getByText("Rs. 600 left")).toBeVisible();
  });

  it("renders upcoming personal calendar events and hides them when Calendar is hidden", async () => {
    const calendarEventRepository: CalendarEventRepository = {
      listEvents: async () => [
        {
          id: "ev-1",
          title: "Mom Birthday",
          kind: "birthday",
          calendarSystem: "ad",
          year: 1970,
          month: 1,
          day: 4,
          recurrence: "yearly",
          note: "",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      createEvent: unused,
      updateEvent: unused,
      removeEvent: unused,
    };

    const { unmount } = render(
      <MemoryRouter>
        <HomeView
          invoiceRepository={createInvoiceRepository([])}
          budgetRepository={createBudgetRepository()}
          hisabRepository={createHisabRepository()}
          calendarEventRepository={calendarEventRepository}
        />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Mom Birthday")).toBeVisible();
    expect(screen.getByText("Birthday")).toBeVisible();
    expect(screen.getByRole("link", { name: /Mom Birthday/ })).toHaveAttribute("href", "/calendar");

    unmount();

    window.localStorage.setItem(HIDDEN_NAV_STORAGE_KEY, JSON.stringify(["calendar"]));
    render(
      <MemoryRouter>
        <HomeView
          invoiceRepository={createInvoiceRepository([])}
          budgetRepository={createBudgetRepository()}
          hisabRepository={createHisabRepository()}
          calendarEventRepository={calendarEventRepository}
        />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Rs. 600 left")).toBeVisible();
    expect(screen.queryByText("Mom Birthday")).not.toBeInTheDocument();
  });
});
