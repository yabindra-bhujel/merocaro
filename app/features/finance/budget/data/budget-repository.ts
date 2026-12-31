import type { BudgetEntry, BudgetEntryInput } from "../types";

/**
 * Persistence contract for monthly budget entries and per-period spending limits.
 *
 * Dates stored on entries are always canonical AD ISO strings (`YYYY-MM-DD`);
 * callers handle BS display conversion at the UI boundary.
 */
export interface BudgetRepository {
  /** Returns all expense entries ordered by date and creation time (ascending). */
  listEntries(): Promise<BudgetEntry[]>;

  createEntry(input: BudgetEntryInput): Promise<BudgetEntry>;

  /** Updates an existing entry and throws if `id` does not exist. */
  updateEntry(id: string, input: BudgetEntryInput): Promise<BudgetEntry>;

  removeEntry(id: string): Promise<void>;

  /** Returns stored limits keyed by `periodKey` (e.g., `bs-2083-09`). */
  listBudgetLimits(): Promise<Record<string, number>>;

  /**
   * Upserts a spending limit for `periodKey`. Passing `null` or a non-positive
   * amount deletes the stored limit for that period.
   */
  setBudgetLimit(periodKey: string, amount: number | null): Promise<void>;
}
