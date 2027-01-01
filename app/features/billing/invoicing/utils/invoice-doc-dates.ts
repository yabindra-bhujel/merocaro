import type { BusinessDocType } from "../types";

const DEFAULT_DUE_DAYS: Record<BusinessDocType, number> = {
  invoice: 15,
  quotation: 30,
  proforma: 30,
};

/** Adds calendar days to an AD `YYYY-MM-DD` date (local calendar arithmetic). */
export function addDaysToIsoDate(isoDate: string, days: number): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) {
    return "";
  }
  const [year, month, day] = isoDate.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function suggestDefaultDueDate(type: BusinessDocType, issueIso: string): string {
  return addDaysToIsoDate(issueIso, DEFAULT_DUE_DAYS[type]);
}
