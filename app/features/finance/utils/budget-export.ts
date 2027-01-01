import type { BudgetCalendarSystem, BudgetEntry, BudgetPeriod } from "../budget/types";
import { formatPeriodKey } from "../budget/utils/budget-date";
import type { EmiScheduleRow } from "../loan-interest/types";
import type { HisabEntry } from "../budget/hisab/types";
import { downloadCsv } from "~/lib/export-csv";

export function exportBudgetEntriesCsv(
  entries: readonly BudgetEntry[],
  period: BudgetPeriod,
  calendarSystem: BudgetCalendarSystem,
): void {
  const rows: string[][] = [["Date", "Title", "Category", "Amount", "Note"]];
  for (const entry of entries) {
    rows.push([entry.date, entry.title, entry.category, String(entry.amount), entry.note]);
  }
  downloadCsv(`merocaro-budget-${formatPeriodKey(period, calendarSystem)}.csv`, rows);
}

export function exportHisabEntriesCsv(entries: readonly HisabEntry[]): void {
  const rows: string[][] = [["Date", "Person", "Direction", "Amount", "Settled", "Note"]];
  for (const entry of entries) {
    rows.push([
      entry.date,
      entry.person,
      entry.direction,
      String(entry.amount),
      entry.settled ? "yes" : "no",
      entry.note,
    ]);
  }
  downloadCsv("merocaro-hisab.csv", rows);
}

export function exportEmiScheduleCsv(
  rows: readonly EmiScheduleRow[],
  view: "monthly" | "yearly",
): void {
  const header = ["Period", "Principal", "Interest", "Total Payment", "Ending Balance"];
  const data: string[][] = [header];
  for (const row of rows) {
    data.push([
      String(row.period),
      String(row.principalPaid),
      String(row.interestPaid),
      String(row.totalPayment),
      String(row.endingBalance),
    ]);
  }
  downloadCsv(`merocaro-emi-schedule-${view}.csv`, data);
}
