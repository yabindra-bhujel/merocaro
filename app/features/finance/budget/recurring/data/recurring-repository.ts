import type { RecurringItem, RecurringItemInput } from "../types";

/**
 * Persistence contract for recurring monthly expense templates and their
 * per-period application log (prevents double-adding to `budget_entries`).
 */
export interface RecurringRepository {
  listItems(): Promise<RecurringItem[]>;

  createItem(input: RecurringItemInput): Promise<RecurringItem>;

  setActive(id: string, active: boolean): Promise<RecurringItem>;

  removeItem(id: string): Promise<void>;

  /** Returns recurring item IDs already applied for the given `periodKey`. */
  listAppliedIds(periodKey: string): Promise<string[]>;

  markApplied(recurringId: string, periodKey: string): Promise<void>;
}
