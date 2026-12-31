export interface RecurringItem {
  id: string;
  title: string;
  category: string;
  amount: number;
  dayOfMonth: number; // 1–31; clamped to the month's last valid day when applied
  active: boolean;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface RecurringItemInput {
  title: string;
  category: string;
  amount: number;
  dayOfMonth: number;
  note: string;
}
