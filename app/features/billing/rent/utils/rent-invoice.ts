import type { InvoiceRepository } from "../../invoicing/data/invoice-repository";
import type { InvoiceSenderProfileRepository } from "../../invoicing/data/invoice-sender-profile-repository";
import {
  emptyInvoiceSenderProfile,
  type InvoiceSenderProfile,
} from "../../invoicing/data/invoice-sender-profile-schema";
import { createSqliteInvoiceRepository } from "../../invoicing/data/sqlite-invoice-repository";
import { createSqliteInvoiceSenderProfileRepository } from "../../invoicing/data/sqlite-invoice-sender-profile-repository";
import {
  EMPTY_INVOICE_PARTY,
  type BusinessDocCreateInput,
  type BusinessDocument,
  type InvoiceLineItem,
} from "../../invoicing/types";
import { suggestDefaultDueDate } from "../../invoicing/utils/invoice-doc-dates";
import { suggestNextDocNumber } from "../../invoicing/utils/invoice-math";
import type { RentCharge, RentMonthBalance, RentTenancy } from "../types";
import {
  formatRentPeriodLabel,
  toCalendarRentPeriod,
  type RentCalendarSystem,
} from "./rent-summary";

function makeLineItem(description: string, unit: string, unitPrice: number): InvoiceLineItem {
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `item-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  return {
    id,
    description,
    quantity: 1,
    unit,
    unitPrice,
  };
}

export function buildRentMonthInvoiceInput(params: {
  tenancy: RentTenancy;
  month: RentMonthBalance;
  monthLabel: string;
  issueDate: string;
  docNumber: string;
  sender: InvoiceSenderProfile;
}): BusinessDocCreateInput {
  const { tenancy, month, monthLabel, issueDate, docNumber, sender } = params;
  const items: InvoiceLineItem[] = [makeLineItem(`Rent — ${monthLabel}`, "month", month.rent)];

  if (month.electricity > 0) {
    items.push(makeLineItem(`Electricity — ${monthLabel}`, "bill", month.electricity));
  }
  if (month.water > 0) {
    items.push(makeLineItem(`Water — ${monthLabel}`, "bill", month.water));
  }
  if (month.other > 0) {
    items.push(makeLineItem(`Other charges — ${monthLabel}`, "bill", month.other));
  }

  const notes = [tenancy.note, month.chargeNote].filter(Boolean).join(" · ");

  return {
    type: "invoice",
    docNumber,
    status: month.due > 0 && month.paid >= month.due ? "paid" : "draft",
    issueDate,
    dueDate: suggestDefaultDueDate("invoice", issueDate),
    from: sender.from,
    to: {
      ...EMPTY_INVOICE_PARTY,
      name: tenancy.partyName,
    },
    items,
    discountAmount: 0,
    taxMode: "none",
    paymentInfo: sender.paymentInfo,
    notes,
    qrDataUrl: sender.qrDataUrl,
  };
}

export function indexRentInvoicesByPeriod(params: {
  tenancy: RentTenancy;
  months: readonly RentMonthBalance[];
  calendarSystem: RentCalendarSystem;
  invoices: readonly BusinessDocument[];
  charges?: readonly RentCharge[];
}): Map<string, BusinessDocument> {
  const { tenancy, months, calendarSystem, invoices, charges = [] } = params;
  const result = new Map<string, BusinessDocument>();
  if (invoices.length === 0 || months.length === 0) {
    return result;
  }

  const invoiceById = new Map<string, BusinessDocument>();
  const normalizedParty = tenancy.partyName.trim().toLowerCase();
  const invoiceByDescription = new Map<string, BusinessDocument>();

  for (const doc of invoices) {
    invoiceById.set(doc.id, doc);
    if (doc.type !== "invoice" || doc.to.name.trim().toLowerCase() !== normalizedParty) {
      continue;
    }
    for (const item of doc.items) {
      const key = item.description.trim();
      if (key.startsWith("Rent — ") && !invoiceByDescription.has(key)) {
        invoiceByDescription.set(key, doc);
      }
    }
  }

  const linkedInvoiceIdByPeriod = new Map<string, string>();
  for (const charge of charges) {
    if (charge.tenancyId !== tenancy.id || !charge.invoiceId) {
      continue;
    }
    const normalized = toCalendarRentPeriod(charge.period, calendarSystem);
    if (normalized) {
      linkedInvoiceIdByPeriod.set(normalized, charge.invoiceId);
    }
  }

  for (const month of months) {
    const targetPeriod = toCalendarRentPeriod(month.period, calendarSystem) || month.period;
    const linkedId = linkedInvoiceIdByPeriod.get(targetPeriod);
    const linkedDoc = linkedId ? invoiceById.get(linkedId) : undefined;
    if (linkedDoc) {
      result.set(month.period, linkedDoc);
      continue;
    }
    const matched =
      invoiceByDescription.get(`Rent — ${formatRentPeriodLabel(targetPeriod, calendarSystem)}`) ??
      invoiceByDescription.get(
        `Rent — ${formatRentPeriodLabel(targetPeriod, calendarSystem === "bs" ? "ad" : "bs")}`,
      );
    if (matched) {
      result.set(month.period, matched);
    }
  }

  return result;
}

function findExistingRentMonthInvoice(params: {
  tenancy: RentTenancy;
  period: string;
  calendarSystem: RentCalendarSystem;
  invoices: readonly BusinessDocument[];
  charges?: readonly RentCharge[];
}): BusinessDocument | null {
  const { tenancy, period, calendarSystem, invoices, charges = [] } = params;
  const targetPeriod = toCalendarRentPeriod(period, calendarSystem) || period;
  const charge = charges.find(
    (item) =>
      item.tenancyId === tenancy.id &&
      toCalendarRentPeriod(item.period, calendarSystem) === targetPeriod &&
      Boolean(item.invoiceId),
  );
  if (charge?.invoiceId) {
    const linked = invoices.find((doc) => doc.id === charge.invoiceId);
    if (linked) {
      return linked;
    }
  }

  const normalizedParty = tenancy.partyName.trim().toLowerCase();
  const rentDescriptions = new Set<string>([
    `Rent — ${formatRentPeriodLabel(targetPeriod, "ad")}`,
    `Rent — ${formatRentPeriodLabel(targetPeriod, "bs")}`,
  ]);
  return (
    invoices.find((doc) => {
      if (doc.type !== "invoice") {
        return false;
      }
      if (doc.to.name.trim().toLowerCase() !== normalizedParty) {
        return false;
      }
      return doc.items.some((item) => rentDescriptions.has(item.description.trim()));
    }) ?? null
  );
}

export async function createRentMonthInvoice(params: {
  tenancy: RentTenancy;
  month: RentMonthBalance;
  calendarSystem: RentCalendarSystem;
  issueDate: string;
  charges?: readonly RentCharge[];
  invoiceRepository?: InvoiceRepository;
  senderProfileRepository?: InvoiceSenderProfileRepository;
}): Promise<BusinessDocument> {
  const invoiceRepository = params.invoiceRepository ?? createSqliteInvoiceRepository();
  const senderProfileRepository =
    params.senderProfileRepository ?? createSqliteInvoiceSenderProfileRepository();

  const existingDocuments = await invoiceRepository.list();
  const existing = findExistingRentMonthInvoice({
    tenancy: params.tenancy,
    period: params.month.period,
    calendarSystem: params.calendarSystem,
    invoices: existingDocuments,
    charges: params.charges,
  });
  if (existing) {
    return existing;
  }

  let sender = emptyInvoiceSenderProfile();
  try {
    sender = await senderProfileRepository.get();
  } catch (err) {
    console.warn("Could not load sender profile for rent invoice; using defaults.", err);
  }

  const docNumber = suggestNextDocNumber("invoice", existingDocuments, params.issueDate);
  const monthLabel = formatRentPeriodLabel(params.month.period, params.calendarSystem);
  const input = buildRentMonthInvoiceInput({
    tenancy: params.tenancy,
    month: params.month,
    monthLabel,
    issueDate: params.issueDate,
    docNumber,
    sender,
  });

  return invoiceRepository.create(input);
}
