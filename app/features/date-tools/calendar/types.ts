export type CalendarViewMode = "month" | "week" | "year";
export type CalendarSystem = "ad" | "bs";

export interface CalendarMonth {
  year: number;
  month: number; // 1-12
}

export interface CalendarDayCell {
  date: string; // YYYY-MM-DD (canonical AD date)
  day: number; // Display day number in the active calendar system
  weekday: number; // 0 = Sun ... 6 = Sat
  secondaryLabel?: string; // Subtle cross-calendar hint (AD day when in BS mode)
  holiday?: string; // Public holiday label (Nepal holidays in BS mode)
  inCurrentMonth: boolean;
  isToday: boolean;
}
