import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { InvoiceRepository } from "~/features/billing/invoicing/data/invoice-repository";
import { EMPTY_INVOICE_PARTY, type BusinessDocument } from "~/features/billing/invoicing/types";
import type { RentRepository } from "~/features/billing/rent/data/rent-repository";
import type { RecurringRepository } from "~/features/finance/budget/recurring/data/recurring-repository";

import type { CalendarEventRepository } from "../data/calendar-event-repository";
import type { CalendarEvent, CalendarEventInput } from "../types";
import { CalendarView } from "./calendar-view";

async function unused(): Promise<never> {
  throw new Error("not used");
}

function createInMemoryEventRepo(initial: CalendarEvent[] = []): CalendarEventRepository {
  let events = [...initial];
  let seq = 1;
  return {
    async listEvents() {
      return [...events];
    },
    async createEvent(input: CalendarEventInput) {
      const now = "2026-12-30T00:00:00.000Z";
      const created: CalendarEvent = {
        id: `ev-${seq++}`,
        ...input,
        createdAt: now,
        updatedAt: now,
      };
      events = [...events, created];
      return created;
    },
    async updateEvent(id: string, input: CalendarEventInput) {
      const existing = events.find((e) => e.id === id);
      if (!existing) {
        throw new Error("Not found");
      }
      const updated: CalendarEvent = {
        ...existing,
        ...input,
        updatedAt: "2026-12-31T00:00:00.000Z",
      };
      events = events.map((e) => (e.id === id ? updated : e));
      return updated;
    },
    async removeEvent(id: string) {
      events = events.filter((e) => e.id !== id);
    },
  };
}

describe("CalendarView", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2026-12-30T10:50:00.000Z"));
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("switches between AD/BS and Month/Year, selects dates, and handles shortcuts", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<CalendarView />);

    expect(screen.getByRole("heading", { level: 1, name: "December 2026" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "2026-12-15" }));
    expect(screen.getByText("Dec 15, 2026 (Tue)")).toBeVisible();
    expect(screen.getByText("मंसिर २९, २०८३")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "BS" }));
    expect(screen.getByRole("heading", { level: 1, name: "Poush 2083" })).toBeVisible();
    expect(screen.getByText("Dec 2026 – Jan 2027")).toBeVisible();
    expect(screen.getByText("16:35 NPT")).toBeVisible();

    fireEvent.keyDown(window, { key: "y" });
    expect(screen.getByRole("heading", { level: 1, name: "2083" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Baisakh" }));
    expect(screen.getByRole("heading", { level: 1, name: "Baisakh 2083" })).toBeVisible();

    fireEvent.keyDown(window, { key: "t" });
    expect(screen.getByRole("heading", { level: 1, name: "Poush 2083" })).toBeVisible();
  });

  it("renders money overlays, filters layers, and creates personal events", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });

    const recurringRepository: RecurringRepository = {
      listItems: async () => [
        {
          id: "r-1",
          title: "Internet Bill",
          category: "Bills",
          amount: 1400,
          dayOfMonth: 15,
          active: true,
          note: "",
          createdAt: "2026-01-01T00:00:00.000Z",
          updatedAt: "2026-01-01T00:00:00.000Z",
        },
      ],
      listAppliedIds: async () => [],
      createItem: unused,
      setActive: unused,
      removeItem: unused,
      markApplied: unused,
    };

    const invoice: BusinessDocument = {
      id: "inv-1",
      type: "invoice",
      docNumber: "INV-2026-01",
      status: "sent",
      issueDate: "2026-12-01",
      dueDate: "2026-12-15",
      from: { ...EMPTY_INVOICE_PARTY },
      to: { ...EMPTY_INVOICE_PARTY, name: "Himalaya Studio" },
      items: [{ id: "li-1", description: "Consulting", quantity: 1, unit: "job", unitPrice: 8000 }],
      discountAmount: 0,
      taxMode: "none",
      vatRate: 0.13,
      paymentInfo: "",
      notes: "",
      qrDataUrl: "",
      createdAt: "2026-12-01T00:00:00.000Z",
      updatedAt: "2026-12-01T00:00:00.000Z",
    };

    const invoiceRepository: InvoiceRepository = {
      list: async () => [invoice],
      create: unused,
      update: unused,
      remove: unused,
    };

    const rentRepository: RentRepository = {
      listTenancies: async () => [
        {
          id: "t-1",
          partyName: "Flat 3B",
          monthlyRent: 15000,
          startDate: "2026-05-15",
          dueDay: 15,
          note: "",
          status: "active",
          endedOn: null,
          createdAt: "2026-05-15T00:00:00.000Z",
          updatedAt: "2026-05-15T00:00:00.000Z",
        },
      ],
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

    const eventRepository = createInMemoryEventRepo();

    render(
      <MemoryRouter>
        <CalendarView
          repositories={{
            recurringRepository,
            invoiceRepository,
            rentRepository,
            eventRepository,
          }}
        />
      </MemoryRouter>,
    );

    // Wait for Dec 15 cell to show overlays and click it
    const dec15Button = await screen.findByRole("button", { name: "2026-12-15, 3 items" });
    await user.click(dec15Button);

    // Cash strip and side panel display net cash flow summary and This month tab
    expect(screen.getByLabelText("Month cash flow summary")).toBeVisible();
    expect(screen.getByText("Month money overview")).toBeVisible();
    expect(screen.getAllByText("2 overdue").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Net flow")).toBeVisible();
    expect(screen.getAllByText("Himalaya Studio").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Flat 3B").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Internet Bill")).toBeVisible();

    // Switch to This month tab and jump back to a date on click
    await user.click(screen.getByRole("button", { name: "This month (3)" }));
    expect(screen.getByRole("list", { name: "This month money items" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: /Internet Bill/i }));
    expect(screen.getByRole("button", { name: "Selected day" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    // Add a personal event via toolbar button
    await user.click(screen.getByRole("button", { name: "Add personal event" }));
    const titleInput = screen.getByLabelText("Title");
    await user.type(titleInput, "Tax Filing Memo");
    await user.click(screen.getByRole("button", { name: "Add event" }));

    expect(await screen.findByText("Tax Filing Memo")).toBeVisible();

    // Toggle Invoices layer off via Layers popover
    await user.click(screen.getByRole("button", { name: "Filter calendar layers" }));
    await user.click(screen.getByLabelText("Invoices"));
    expect(screen.queryByText("Himalaya Studio")).not.toBeInTheDocument();
  });

  it("renders inline Close button beside Add inside the agenda sheet without floating close overlay", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<CalendarView />);

    await user.click(screen.getByRole("button", { name: "Agenda" }));

    const dialog = screen.getByRole("dialog");
    expect(dialog.querySelector('[data-slot="sheet-close"]')).toBeNull();

    const closeButton = screen.getByRole("button", { name: "Close" });
    expect(closeButton).toBeVisible();
    await user.click(closeButton);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
