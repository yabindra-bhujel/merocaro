import type { BudgetEntry, BudgetEntryInput } from "../types";

export interface BudgetRepository {
  listEntries(): Promise<BudgetEntry[]>;
  createEntry(input: BudgetEntryInput): Promise<BudgetEntry>;
  updateEntry(id: string, input: BudgetEntryInput): Promise<BudgetEntry>;
  removeEntry(id: string): Promise<void>;
  listBudgetLimits(): Promise<Record<string, number>>;
  setBudgetLimit(periodKey: string, amount: number | null): Promise<void>;
}
