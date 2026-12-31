import type {
  BudgetCalendarSystem,
  BudgetEntry,
  BudgetFilters,
  BudgetNumberFormat,
  BudgetSummary,
} from "../types";
import { formatShortEntryDate } from "./budget-date";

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

// `en-IN` uses the South Asian lakh/crore grouping (e.g., 1,23,456.78) standard in Nepal.
const NEPAL_NUMBER_FORMATTER = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

const INTL_NUMBER_FORMATTER = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

export function formatAmount(
  amount: number,
  format: BudgetNumberFormat,
): string {
  const formatter =
    format === "nepal" ? NEPAL_NUMBER_FORMATTER : INTL_NUMBER_FORMATTER;
  return formatter.format(Number.isFinite(amount) ? amount : 0);
}

export function formatCurrency(
  amount: number,
  format: BudgetNumberFormat,
): string {
  const abs = Math.abs(Number.isFinite(amount) ? amount : 0);
  const formatted = formatAmount(abs, format);
  return amount < 0 ? `-Rs. ${formatted}` : `Rs. ${formatted}`;
}

/**
 * Parses a plain non-negative amount input (supports commas and optional "Rs." / "NPR").
 */
export function parseAmountInput(raw: string): number | null {
  const cleaned = raw
    .replace(/rs\.?/gi, "")
    .replace(/npr/gi, "")
    .replace(/,/g, "")
    .trim();

  if (!cleaned || !/^\d+(?:\.\d+)?$/.test(cleaned)) {
    return null;
  }

  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) {
    return null;
  }

  return Math.round(num * 100) / 100;
}

export function calculateSummary(
  entries: readonly BudgetEntry[],
  budgetLimit: number | null,
): BudgetSummary {
  let spent = 0;

  for (const entry of entries) {
    spent += entry.amount;
  }

  const roundedSpent = Math.round(spent * 100) / 100;
  const normalizedLimit =
    budgetLimit !== null && Number.isFinite(budgetLimit) && budgetLimit > 0
      ? Math.round(budgetLimit * 100) / 100
      : null;
  const remaining =
    normalizedLimit !== null
      ? Math.round((normalizedLimit - roundedSpent) * 100) / 100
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
