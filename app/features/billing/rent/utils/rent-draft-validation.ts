import { parseAmountInput } from "~/lib/currency";
import { parseBsDateToAdIso } from "~/lib/nepali-date";
import { normalizeDueDay, normalizeRentPeriod } from "../data/rent-schema";
import type { RentCharge, RentPayment, RentTenancy } from "../types";
import {
  dueDayFromStartDate,
  remainingRentForPeriod,
  rentPeriodFromAdDate,
  type RentCalendarSystem,
} from "./rent-summary";

export interface AddRentTenancyDraft {
  partyName: string;
  monthlyRentRaw: string;
  startDateRaw: string;
  dueDayRaw?: string;
  note: string;
}

export interface AddRentPaymentDraft {
  periodRaw: string;
  amountRaw: string;
  dateRaw: string;
  note: string;
}

export interface SaveRentChargeDraft {
  periodRaw: string;
  electricityRaw: string;
  waterRaw: string;
  otherRaw: string;
  note: string;
  invoiceId?: string;
}

export type ValidationResult<T> = { ok: true; value: T } | { ok: false; error: string };

export interface ParsedTenancyDraft {
  partyName: string;
  monthlyRent: number;
  startDate: string;
  dueDay: number;
  note: string;
}

export interface ParsedPaymentDraft {
  period: string;
  amount: number;
  date: string;
  note: string;
}

export interface ParsedChargeDraft {
  period: string;
  electricity: number;
  water: number;
  other: number;
  note: string;
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(iso: string): boolean {
  if (!ISO_DATE_RE.test(iso)) {
    return false;
  }
  const [year, month, day] = iso.split("-").map(Number);
  const parsed = new Date(year, month - 1, day);
  return (
    parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day
  );
}

function parseDraftDate(dateRaw: string, calendarSystem: RentCalendarSystem): string | null {
  const adDate = calendarSystem === "bs" ? parseBsDateToAdIso(dateRaw) : dateRaw.trim();
  if (!adDate || !isValidIsoDate(adDate)) {
    return null;
  }
  return adDate;
}

function parseOptionalBillAmount(raw: string): number | null {
  if (!raw.trim()) {
    return 0;
  }
  const parsed = parseAmountInput(raw);
  if (parsed === null || parsed < 0) {
    return null;
  }
  return parsed;
}

function validateTenancyPeriod(
  periodRaw: string,
  tenancy: RentTenancy,
  calendarSystem: RentCalendarSystem,
): ValidationResult<string> {
  const period = normalizeRentPeriod(periodRaw);
  if (!period) {
    return { ok: false, error: "Select a valid rent month." };
  }
  if (period < rentPeriodFromAdDate(tenancy.startDate, calendarSystem)) {
    return { ok: false, error: "This month is before the start date." };
  }
  if (tenancy.status === "ended" && tenancy.endedOn) {
    const endedPeriod = rentPeriodFromAdDate(tenancy.endedOn, calendarSystem);
    if (period > endedPeriod) {
      return { ok: false, error: "This month is after the tenancy ended." };
    }
  }
  return { ok: true, value: period };
}

export function parseTenancyDraft(
  draft: AddRentTenancyDraft,
  calendarSystem: RentCalendarSystem,
): ValidationResult<ParsedTenancyDraft> {
  const partyName = draft.partyName.trim();
  if (!partyName) {
    return { ok: false, error: "Enter a tenant name." };
  }

  const monthlyRent = parseAmountInput(draft.monthlyRentRaw);
  if (monthlyRent === null || monthlyRent <= 0) {
    return { ok: false, error: "Enter a positive monthly rent." };
  }

  const startDate = parseDraftDate(draft.startDateRaw, calendarSystem);
  if (!startDate) {
    return { ok: false, error: `Enter a valid ${calendarSystem.toUpperCase()} date (YYYY-MM-DD).` };
  }

  const dueDayRaw = draft.dueDayRaw?.trim() ?? "";
  const dueDay = dueDayRaw ? Number(dueDayRaw) : dueDayFromStartDate(startDate, calendarSystem);
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 28) {
    return { ok: false, error: "Enter a due day from 1 to 28." };
  }

  return {
    ok: true,
    value: {
      partyName,
      monthlyRent,
      startDate,
      dueDay: normalizeDueDay(dueDay),
      note: draft.note.trim(),
    },
  };
}

export function parsePaymentDraft(
  draft: AddRentPaymentDraft,
  calendarSystem: RentCalendarSystem,
  tenancy: RentTenancy,
  payments: readonly RentPayment[],
  charges: readonly RentCharge[],
  excludePaymentId?: string,
): ValidationResult<ParsedPaymentDraft> {
  const periodResult = validateTenancyPeriod(draft.periodRaw, tenancy, calendarSystem);
  if (!periodResult.ok) {
    return periodResult;
  }

  const amount = parseAmountInput(draft.amountRaw);
  if (amount === null || amount <= 0) {
    return { ok: false, error: "Enter a positive payment amount." };
  }

  const remaining = remainingRentForPeriod(
    tenancy,
    payments,
    periodResult.value,
    excludePaymentId,
    calendarSystem,
    charges,
  );
  if (remaining <= 0) {
    return { ok: false, error: "This month is already paid." };
  }
  if (amount > remaining) {
    return { ok: false, error: "Payment cannot exceed the unpaid amount for this month." };
  }

  const date = parseDraftDate(draft.dateRaw, calendarSystem);
  if (!date) {
    return { ok: false, error: `Enter a valid ${calendarSystem.toUpperCase()} date (YYYY-MM-DD).` };
  }

  return {
    ok: true,
    value: {
      period: periodResult.value,
      amount,
      date,
      note: draft.note.trim(),
    },
  };
}

export function parseChargeDraft(
  draft: SaveRentChargeDraft,
  calendarSystem: RentCalendarSystem,
  tenancy: RentTenancy,
): ValidationResult<ParsedChargeDraft> {
  const periodResult = validateTenancyPeriod(draft.periodRaw, tenancy, calendarSystem);
  if (!periodResult.ok) {
    return periodResult;
  }

  const electricity = parseOptionalBillAmount(draft.electricityRaw);
  const water = parseOptionalBillAmount(draft.waterRaw);
  const other = parseOptionalBillAmount(draft.otherRaw);
  if (electricity === null || water === null || other === null) {
    return { ok: false, error: "Enter valid non-negative bill amounts." };
  }

  return {
    ok: true,
    value: {
      period: periodResult.value,
      electricity,
      water,
      other,
      note: draft.note.trim(),
    },
  };
}
