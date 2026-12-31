export type BudgetCalendarSystem = "ad" | "bs";
export type BudgetNumberFormat = "nepal" | "intl";

export interface BudgetEntry {
  id: string;
  date: string; // canonical AD YYYY-MM-DD
  title: string;
  category: string;
  amount: number;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface BudgetEntryInput {
  date: string;
  title: string;
  category: string;
  amount: number;
  note: string;
}

export interface BudgetPeriod {
  year: number;
  month: number; // 1-12
}

export interface BudgetFilters {
  query: string;
  category: string; // "all" or category name
}

export interface BudgetSummary {
  spent: number;
  budgetLimit: number | null;
  remaining: number | null;
}
