import {
  formatIsoParts,
  getBsDaysInMonth,
  toAdIso,
} from "~/lib/nepali-date";

import type { BudgetCalendarSystem, BudgetPeriod } from "../../types";

/**
 * Resolves a recurring template's `dayOfMonth` to a canonical AD ISO date inside
 * the target period, clamping to the last valid day of that month.
 */
export function resolveRecurringDateAdIso(
  dayOfMonth: number,
  period: BudgetPeriod,
  system: BudgetCalendarSystem,
): string {
  const safeDay = Math.max(1, Math.trunc(dayOfMonth));
  if (system === "bs") {
    const maxDay = getBsDaysInMonth(period.year, period.month);
    return toAdIso(period.year, period.month, Math.min(safeDay, maxDay));
  }
  const maxDay = new Date(Date.UTC(period.year, period.month, 0)).getUTCDate();
  return formatIsoParts(period.year, period.month, Math.min(safeDay, maxDay));
}
