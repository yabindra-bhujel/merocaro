import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import * as exportCsv from "~/lib/export-csv";

import type { InvoiceRepository } from "../../invoicing/data/invoice-repository";
import type { InvoiceSenderProfileRepository } from "../../invoicing/data/invoice-sender-profile-repository";
import { emptyInvoiceSenderProfile } from "../../invoicing/data/invoice-sender-profile-schema";
import {
  EMPTY_INVOICE_PARTY,
  type BusinessDocCreateInput,
  type BusinessDocument,
} from "../../invoicing/types";
import type { RentPaymentUpdate, RentRepository, RentTenancyUpdate } from "../data/rent-repository";
import type {
  RentCharge,
  RentChargeInput,
  RentPayment,
  RentPaymentInput,
  RentTenancy,
  RentTenancyInput,
} from "../types";
import { RentKhataView } from "./rent-khata-view";

function createMemoryRentRepository(): RentRepository {
  const tenancies = new Map<string, RentTenancy>();
  const payments = new Map<string, RentPayment>();
  const charges = new Map<string, RentCharge>();
  let tenancySeq = 1;
  let paymentSeq = 1;
  let chargeSeq = 1;

  return {
    async listTenancies() {
      return [...tenancies.values()];
    },
    async listPayments() {
      return [...payments.values()];
    },
    async listCharges() {
      return [...charges.values()];
    },
    async createTenancy(input: RentTenancyInput) {
      const now = `2027-01-01T00:00:0${tenancySeq}Z`;
      const tenancy: RentTenancy = {
        id: `t-${tenancySeq++}`,
        ...input,
        status: "active",
        endedOn: null,
        createdAt: now,
        updatedAt: now,
      };
      tenancies.set(tenancy.id, tenancy);
      return tenancy;
    },
    async updateTenancy(id: string, update: RentTenancyUpdate) {
      const current = tenancies.get(id);
      if (!current) {
        throw new Error("missing");
      }
      const updated = {
        ...current,
        ...update,
        endedOn: update.status === "active" ? null : (update.endedOn ?? current.endedOn),
      };
      tenancies.set(id, updated);
      return updated;
    },
    async removeTenancy(id: string) {
      tenancies.delete(id);
      for (const payment of [...payments.values()]) {
        if (payment.tenancyId === id) {
          payments.delete(payment.id);
        }
      }
      for (const charge of [...charges.values()]) {
        if (charge.tenancyId === id) {
          charges.delete(charge.id);
        }
      }
    },
    async createPayment(input: RentPaymentInput) {
      const now = `2027-01-01T00:00:1${paymentSeq}Z`;
      const payment: RentPayment = {
        id: `p-${paymentSeq++}`,
        ...input,
        createdAt: now,
        updatedAt: now,
      };
      payments.set(payment.id, payment);
      return payment;
    },
    async updatePayment(id: string, update: RentPaymentUpdate) {
      const current = payments.get(id);
      if (!current) {
        throw new Error("missing");
      }
      const updated = { ...current, ...update };
      payments.set(id, updated);
      return updated;
    },
    async removePayment(id: string) {
      payments.delete(id);
    },
    async upsertCharge(input: RentChargeInput) {
      const existing = [...charges.values()].find(
        (item) => item.tenancyId === input.tenancyId && item.period === input.period,
      );
      const now = `2027-01-01T00:00:2${chargeSeq}Z`;
      const charge: RentCharge = existing
        ? { ...existing, ...input, updatedAt: now }
        : { id: `c-${chargeSeq++}`, ...input, createdAt: now, updatedAt: now };
      charges.set(charge.id, charge);
      return charge;
    },
    async removeCharge(id: string) {
      charges.delete(id);
    },
  };
}

function createMemoryInvoiceRepositories() {
  const created: BusinessDocument[] = [];
  const invoiceRepository: InvoiceRepository = {
    async list() {
      return [...created];
    },
    async create(input: BusinessDocCreateInput = {}) {
      const doc: BusinessDocument = {
        id: `inv-${created.length + 1}`,
        type: input.type ?? "invoice",
        docNumber: input.docNumber ?? "",
        status: input.status ?? "draft",
        issueDate: input.issueDate ?? "2027-01-01",
        dueDate: input.dueDate ?? "",
        from: input.from ?? EMPTY_INVOICE_PARTY,
        to: input.to ?? EMPTY_INVOICE_PARTY,
        items: input.items ?? [],
        discountAmount: input.discountAmount ?? 0,
        taxMode: input.taxMode ?? "none",
        vatRate: input.vatRate ?? 0.13,
        paymentInfo: input.paymentInfo ?? "",
        notes: input.notes ?? "",
        qrDataUrl: input.qrDataUrl ?? "",
        createdAt: "2027-01-01T00:00:00.000Z",
        updatedAt: "2027-01-01T00:00:00.000Z",
      };
      created.push(doc);
      return doc;
    },
    async update() {
      throw new Error("not used");
    },
    async remove() {
      throw new Error("not used");
    },
  };
  const senderProfileRepository: InvoiceSenderProfileRepository = {
    async get() {
      return emptyInvoiceSenderProfile();
    },
    async save() {
      return emptyInvoiceSenderProfile();
    },
  };
  return { created, invoiceRepository, senderProfileRepository };
}

describe("RentKhataView", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2027-01-01T09:00:00.000+09:00"));
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("adds a tenant with a start date, opens monthly details, and exports the khata", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const exportSpy = vi.spyOn(exportCsv, "downloadCsv").mockImplementation(() => {});
    render(
      <MemoryRouter>
        <RentKhataView repository={createMemoryRentRepository()} />
      </MemoryRouter>,
    );

    expect(await screen.findByText("No tenants yet.")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Rent khata" })).toBeVisible();
    expect(screen.getByLabelText("Start (AD)")).toHaveValue("2027-01-01");

    await user.type(screen.getByLabelText("Tenant"), "Sita");
    await user.type(screen.getByLabelText("Rent (NPR)"), "15000");
    await user.click(screen.getByRole("button", { name: "Add" }));

    expect(await screen.findByText("Sita")).toBeVisible();
    expect(screen.getByText("2027-01-01")).toBeVisible();

    await user.click(screen.getByText("Sita"));
    const sheet = await screen.findByRole("dialog", { name: "Sita" });
    expect(
      within(sheet).getByText(
        "Started 2027-01-01 · Rs. 15,000 / month · Received Rs. 0 · Rs. 15,000 unpaid",
      ),
    ).toBeVisible();
    expect(within(sheet).getByText("Ledger")).toBeVisible();
    expect(within(sheet).queryByText("Payments")).not.toBeInTheDocument();
    expect(within(sheet).getByLabelText("Paid (NPR, optional)")).toHaveValue("");

    await user.click(within(sheet).getByRole("button", { name: "Save bill" }));
    expect(within(sheet).getByText(/Rs\. 15,000 unpaid/)).toBeVisible();

    await user.type(within(sheet).getByLabelText("Paid (NPR, optional)"), "15000");
    await user.click(within(sheet).getByRole("button", { name: "Save bill" }));
    expect((await screen.findAllByText("Jan 2027")).length).toBeGreaterThan(0);
    expect(screen.getByText("1 tenant · All caught up")).toBeVisible();
    expect(within(sheet).getByText(/Received Rs\. 15,000/)).toBeVisible();
    expect(within(sheet).getAllByText("Feb 2027").length).toBeGreaterThan(0);
    await user.type(within(sheet).getByLabelText("Paid (NPR, optional)"), "15000");
    await user.click(within(sheet).getByRole("button", { name: "Save bill" }));
    expect(await within(sheet).findByText("Advance")).toBeVisible();
    expect(within(sheet).getByText(/Received Rs\. 30,000/)).toBeVisible();
    expect(within(sheet).getByText(/Rs\. 15,000 advance/)).toBeVisible();
    expect(
      within(sheet).getByRole("button", { name: "Edit payment for Jan 2027 on 2027-01-01" }),
    ).toBeVisible();
    expect(
      within(sheet).getByRole("button", { name: "Edit payment for Feb 2027 on 2027-01-01" }),
    ).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Close" }));
    await user.click(screen.getByText("Sita"));
    const reopened = await screen.findByRole("dialog", { name: "Sita" });
    expect(within(reopened).getByRole("combobox", { name: "Month" })).toHaveTextContent("Mar 2027");
    expect(within(reopened).getByRole("button", { name: "Save bill" })).toBeEnabled();

    await user.click(within(reopened).getByRole("button", { name: "Edit" }));
    const nameField = within(reopened).getByLabelText("Tenant");
    await user.clear(nameField);
    await user.type(nameField, "Sita Rai");
    await user.click(within(reopened).getByRole("button", { name: "Save" }));
    expect(await screen.findByRole("heading", { name: "Sita Rai" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Close" }));
    await user.click(screen.getByRole("button", { name: "Export CSV" }));
    expect(exportSpy).toHaveBeenCalledWith("merocaro-rent-khata.csv", expect.any(Array));
  });

  it("asks for confirmation before deleting a tenant", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <MemoryRouter>
        <RentKhataView repository={createMemoryRentRepository()} />
      </MemoryRouter>,
    );

    expect(await screen.findByText("No tenants yet.")).toBeVisible();
    await user.type(screen.getByLabelText("Tenant"), "Sita");
    await user.type(screen.getByLabelText("Rent (NPR)"), "15000");
    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(await screen.findByText("Sita")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Delete Sita" }));
    const cancelDialog = await screen.findByRole("dialog", { name: "Delete this tenant?" });
    await user.click(within(cancelDialog).getByRole("button", { name: "Cancel" }));
    expect(screen.getByText("Sita")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Delete Sita" }));
    const confirmDialog = await screen.findByRole("dialog", { name: "Delete this tenant?" });
    await user.click(within(confirmDialog).getByRole("button", { name: "Delete" }));
    expect(await screen.findByText("No tenants yet.")).toBeVisible();
  });

  it("shows payment validation inside the sheet", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <MemoryRouter>
        <RentKhataView repository={createMemoryRentRepository()} />
      </MemoryRouter>,
    );

    expect(await screen.findByText("No tenants yet.")).toBeVisible();
    await user.type(screen.getByLabelText("Tenant"), "Sita");
    await user.type(screen.getByLabelText("Rent (NPR)"), "15000");
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(await screen.findByText("Sita"));

    const sheet = await screen.findByRole("dialog", { name: "Sita" });
    const amount = within(sheet).getByLabelText("Paid (NPR, optional)");
    await user.type(amount, "20000");
    await user.click(within(sheet).getByRole("button", { name: "Save bill" }));

    expect(
      await within(sheet).findByText("Payment cannot exceed the unpaid amount for this month."),
    ).toBeVisible();
    expect(within(sheet).getByRole("heading", { name: "Sita" })).toBeVisible();
  });

  it("adds electricity and water bills as unpaid and creates an invoice in one click", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const invoices = createMemoryInvoiceRepositories();
    render(
      <MemoryRouter initialEntries={["/rent"]}>
        <Routes>
          <Route
            path="/rent"
            element={
              <RentKhataView
                repository={createMemoryRentRepository()}
                invoiceRepository={invoices.invoiceRepository}
                senderProfileRepository={invoices.senderProfileRepository}
              />
            }
          />
          <Route path="/invoices/:docId" element={<div>Invoice opened</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText("No tenants yet.")).toBeVisible();
    await user.type(screen.getByLabelText("Tenant"), "Sita");
    await user.type(screen.getByLabelText("Rent (NPR)"), "15000");
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(await screen.findByText("Sita"));

    const sheet = await screen.findByRole("dialog", { name: "Sita" });
    await user.type(within(sheet).getByLabelText("Electricity"), "850");
    await user.type(within(sheet).getByLabelText("Water"), "500");
    await user.click(within(sheet).getByRole("button", { name: "Save bill" }));

    expect(await within(sheet).findByText(/Rs\. 16,350 unpaid/)).toBeVisible();
    expect(within(sheet).getByText(/Received Rs\. 0/)).toBeVisible();
    expect(within(sheet).getAllByText("Elec Rs. 850 · Water Rs. 500").length).toBeGreaterThan(0);

    await user.click(within(sheet).getByRole("button", { name: "Create invoice for Jan 2027" }));
    expect(await screen.findByText("Invoice opened")).toBeVisible();
    expect(invoices.created).toHaveLength(1);
    expect(invoices.created[0]?.status).toBe("draft");
    expect(invoices.created[0]?.items.map((item) => [item.description, item.unitPrice])).toEqual([
      ["Rent — Jan 2027", 15000],
      ["Electricity — Jan 2027", 850],
      ["Water — Jan 2027", 500],
    ]);
  });

  it("saves electricity and water bills together with payment when paid amount is entered", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(
      <MemoryRouter>
        <RentKhataView repository={createMemoryRentRepository()} />
      </MemoryRouter>,
    );

    expect(await screen.findByText("No tenants yet.")).toBeVisible();
    await user.type(screen.getByLabelText("Tenant"), "Sita");
    await user.type(screen.getByLabelText("Rent (NPR)"), "15000");
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(await screen.findByText("Sita"));

    const sheet = await screen.findByRole("dialog", { name: "Sita" });
    await user.type(within(sheet).getByLabelText("Electricity"), "850");
    await user.type(within(sheet).getByLabelText("Water"), "500");
    await user.type(within(sheet).getByLabelText("Paid (NPR, optional)"), "16350");

    await user.click(within(sheet).getByRole("button", { name: "Save bill" }));
    expect(await within(sheet).findByText(/Received Rs\. 16,350/)).toBeVisible();
    expect(within(sheet).getByText(/Paid up/)).toBeVisible();
  });

  it("opens an existing invoice instead of creating a duplicate", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const invoices = createMemoryInvoiceRepositories();
    await invoices.invoiceRepository.create({
      type: "invoice",
      docNumber: "INV-8384-001",
      status: "draft",
      issueDate: "2027-01-01",
      dueDate: "2027-01-16",
      to: { ...EMPTY_INVOICE_PARTY, name: "Sita" },
      items: [
        { id: "i-1", description: "Rent — Jan 2027", quantity: 1, unit: "month", unitPrice: 15000 },
      ],
    });

    render(
      <MemoryRouter initialEntries={["/rent"]}>
        <Routes>
          <Route
            path="/rent"
            element={
              <RentKhataView
                repository={createMemoryRentRepository()}
                invoiceRepository={invoices.invoiceRepository}
                senderProfileRepository={invoices.senderProfileRepository}
              />
            }
          />
          <Route path="/invoices/:docId" element={<div>Existing invoice opened</div>} />
        </Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByText("No tenants yet.")).toBeVisible();
    await user.type(screen.getByLabelText("Tenant"), "Sita");
    await user.type(screen.getByLabelText("Rent (NPR)"), "15000");
    await user.click(screen.getByRole("button", { name: "Add" }));
    await user.click(await screen.findByText("Sita"));

    const sheet = await screen.findByRole("dialog", { name: "Sita" });
    const openButton = await within(sheet).findByRole("button", {
      name: "Open invoice for Jan 2027",
    });
    await user.click(openButton);

    expect(await screen.findByText("Existing invoice opened")).toBeVisible();
    expect(invoices.created).toHaveLength(1);
  });
});
