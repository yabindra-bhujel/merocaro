import { roundRupees } from "../../utils/currency";
import type {
  BudgetCalendarSystem,
  BudgetEntry,
  BudgetFilters,
} from "../types";
import type { BudgetSummary } from "../types";
import { formatShortEntryDate } from "./budget-date";

export {
  formatAmount,
  formatAmountInput,
  formatCurrency,
  isInvalidAmountInput,
  normalizeNonNegativeAmount,
  NUMBER_FORMAT_STORAGE_KEY,
  parseAmountInput,
  readSavedNumberFormat,
  roundRupees,
  saveNumberFormat,
} from "../../utils/currency";

export const DEFAULT_BUDGET_CATEGORIES = [
  "Food",
  "Rent",
  "Bills",
  "Transport",
  "Shopping",
  "Health",
  "Business",
  "Other",
] as const;

export function calculateSummary(
  entries: readonly BudgetEntry[],
  budgetLimit: number | null,
): BudgetSummary {
  let spent = 0;

  for (const entry of entries) {
    spent += entry.amount;
  }

  const roundedSpent = roundRupees(spent);
  const normalizedLimit =
    budgetLimit !== null && Number.isFinite(budgetLimit) && budgetLimit > 0
      ? roundRupees(budgetLimit)
      : null;
  const remaining =
    normalizedLimit !== null
      ? roundRupees(normalizedLimit - roundedSpent)
      : null;

  return {
    spent: roundedSpent,
    budgetLimit: normalizedLimit,
    remaining,
  };
}

export function filterBudgetEntries(
  entries: readonly BudgetEntry[],
  filters: BudgetFilters,
): BudgetEntry[] {
  const query = filters.query.trim().toLowerCase();

  return entries.filter((entry) => {
    if (filters.category !== "all" && entry.category !== filters.category) {
      return false;
    }

    if (!query) {
      return true;
    }

    return (
      entry.title.toLowerCase().includes(query) ||
      entry.category.toLowerCase().includes(query) ||
      entry.note.toLowerCase().includes(query)
    );
  });
}

function escapeCsvCell(raw: string): string {
  // Prefix formula triggers with a single quote to mitigate CSV injection in Excel/Sheets.
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function buildEntriesCsv(
  entries: readonly BudgetEntry[],
  calendarSystem: BudgetCalendarSystem,
): string {
  const headers = [
    "Date (AD)",
    "Date (Display)",
    "Item",
    "Category",
    "Amount (NPR)",
    "Note",
  ];

  const lines = [headers.join(",")];
  for (const entry of entries) {
    const row = [
      entry.date,
      formatShortEntryDate(entry.date, calendarSystem),
      entry.title,
      entry.category,
      String(entry.amount),
      entry.note,
    ];
    lines.push(row.map(escapeCsvCell).join(","));
  }

  return lines.join("\n");
}
