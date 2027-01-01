import { describe, expect, it } from "vitest";

import type { InvoiceRepository } from "../../invoicing/data/invoice-repository";
import type { InvoiceSenderProfileRepository } from "../../invoicing/data/invoice-sender-profile-repository";
import { emptyInvoiceSenderProfile } from "../../invoicing/data/invoice-sender-profile-schema";
import {
  EMPTY_INVOICE_PARTY,
  type BusinessDocCreateInput,
  type BusinessDocument,
} from "../../invoicing/types";

import type { RentCharge, RentMonthBalance, RentTenancy } from "../types";
import {
  buildRentMonthInvoiceInput,
  createRentMonthInvoice,
  indexRentInvoicesByPeriod,
} from "./rent-invoice";

const TENANCY: RentTenancy = {
  id: "t-1",
  partyName: "Sita",
  monthlyRent: 15000,
  startDate: "2027-01-01",
  dueDay: 1,
  note: "2nd floor",
  status: "active",
  endedOn: null,
  createdAt: "2027-01-01T00:00:00.000Z",
  updatedAt: "2027-01-01T00:00:00.000Z",
};

describe("rent invoice builder", () => {
  it("builds invoice line items for rent, electricity, water, and other bills", () => {
    const month: RentMonthBalance = {
      period: "2083-09",
      rent: 15000,
      electricity: 850,
      water: 500,
      other: 200,
      chargeNote: "45 units",
      due: 16550,
      paid: 0,
      unpaid: 16550,
      kind: "due",
    };

    const sender = {
      ...emptyInvoiceSenderProfile(),
      from: { ...EMPTY_INVOICE_PARTY, name: "Owner House" },
      paymentInfo: "eSewa 9800000000",
    };

    const input = buildRentMonthInvoiceInput({
      tenancy: TENANCY,
      month,
      monthLabel: "Poush 2083",
      issueDate: "2027-01-01",
      docNumber: "INV-2027-001",
      sender,
    });

    expect(input.type).toBe("invoice");
    expect(input.status).toBe("draft");
    expect(input.taxMode).toBe("none");
    expect(input.from?.name).toBe("Owner House");
    expect(input.to?.name).toBe("Sita");
    expect(input.paymentInfo).toBe("eSewa 9800000000");
    expect(input.notes).toBe("2nd floor · 45 units");
    expect(input.items?.map((item) => [item.description, item.unitPrice])).toEqual([
      ["Rent — Poush 2083", 15000],
      ["Electricity — Poush 2083", 850],
      ["Water — Poush 2083", 500],
      ["Other charges — Poush 2083", 200],
    ]);
  });

  it("creates a paid invoice in the existing invoice repository when a month is already paid", async () => {
    const createdInputs: BusinessDocCreateInput[] = [];
    const invoiceRepository: InvoiceRepository = {
      async list() {
        return [];
      },
      async create(input = {}) {
        createdInputs.push(input);
        return {
          id: "inv-1",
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
        } satisfies BusinessDocument;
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

    const doc = await createRentMonthInvoice({
      tenancy: TENANCY,
      month: {
        period: "2083-09",
        rent: 15000,
        electricity: 800,
        water: 0,
        other: 0,
        chargeNote: "",
        due: 15800,
        paid: 15800,
        unpaid: 0,
        kind: "due",
      },
      calendarSystem: "bs",
      issueDate: "2027-01-01",
      invoiceRepository,
      senderProfileRepository,
    });

    expect(doc.id).toBe("inv-1");
    expect(createdInputs[0]?.status).toBe("paid");
    expect(createdInputs[0]?.items).toHaveLength(2);

    const existingDoc = await createRentMonthInvoice({
      tenancy: TENANCY,
      month: {
        period: "2083-09",
        rent: 15000,
        electricity: 800,
        water: 0,
        other: 0,
        chargeNote: "",
        due: 15800,
        paid: 15800,
        unpaid: 0,
        kind: "due",
      },
      calendarSystem: "bs",
      issueDate: "2027-01-01",
      invoiceRepository: {
        ...invoiceRepository,
        async list() {
          return [doc];
        },
      },
      senderProfileRepository,
    });

    expect(existingDoc.id).toBe("inv-1");
    expect(createdInputs).toHaveLength(1);
  });

  it("indexes existing invoices by linked charge id and description fallback", () => {
    const months: RentMonthBalance[] = [
      {
        period: "2083-08",
        rent: 15000,
        electricity: 0,
        water: 0,
        other: 0,
        chargeNote: "",
        due: 15000,
        paid: 15000,
        unpaid: 0,
        kind: "due",
      },
      {
        period: "2083-09",
        rent: 15000,
        electricity: 800,
        water: 0,
        other: 0,
        chargeNote: "",
        due: 15800,
        paid: 0,
        unpaid: 15800,
        kind: "due",
      },
    ];
    const charges: RentCharge[] = [
      {
        id: "c-1",
        tenancyId: "t-1",
        period: "2083-09",
        electricity: 800,
        water: 0,
        other: 0,
        note: "",
        invoiceId: "inv-linked",
        createdAt: "2027-01-01T00:00:00.000Z",
        updatedAt: "2027-01-01T00:00:00.000Z",
      },
    ];
    const baseDoc: BusinessDocument = {
      id: "inv-base",
      type: "invoice",
      docNumber: "INV-2083/84-001",
      status: "draft",
      issueDate: "2027-01-01",
      dueDate: "",
      from: EMPTY_INVOICE_PARTY,
      to: { ...EMPTY_INVOICE_PARTY, name: "Sita" },
      items: [],
      discountAmount: 0,
      taxMode: "none",
      vatRate: 0.13,
      paymentInfo: "",
      notes: "",
      qrDataUrl: "",
      createdAt: "2027-01-01T00:00:00.000Z",
      updatedAt: "2027-01-01T00:00:00.000Z",
    };

    const invoices: BusinessDocument[] = [
      {
        ...baseDoc,
        id: "inv-linked",
        docNumber: "INV-2083/84-002",
        items: [{ id: "1", description: "Custom title", unit: "", quantity: 1, unitPrice: 15800 }],
      },
      {
        ...baseDoc,
        id: "inv-desc",
        docNumber: "INV-2083/84-001",
        items: [
          { id: "2", description: "Rent — Mangsir 2083", unit: "", quantity: 1, unitPrice: 15000 },
        ],
      },
      {
        ...baseDoc,
        id: "inv-other-tenant",
        to: { ...EMPTY_INVOICE_PARTY, name: "Ram" },
        items: [
          { id: "3", description: "Rent — Mangsir 2083", unit: "", quantity: 1, unitPrice: 15000 },
        ],
      },
    ];

    const indexed = indexRentInvoicesByPeriod({
      tenancy: TENANCY,
      months,
      calendarSystem: "bs",
      invoices,
      charges,
    });

    expect(indexed.get("2083-08")?.id).toBe("inv-desc");
    expect(indexed.get("2083-09")?.id).toBe("inv-linked");
    expect(indexed.size).toBe(2);
  });
});
