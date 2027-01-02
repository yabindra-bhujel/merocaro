export type CalendarViewMode = "month" | "week" | "year";
export type CalendarSystem = "ad" | "bs";

export type PersonalEventKind = "birthday" | "anniversary" | "deadline";
export type PersonalEventRecurrence = "none" | "yearly" | "monthly";

export type CalendarLayerKey = "holidays" | "recurring" | "invoices" | "rent" | "personal";
export type CalendarLayerVisibility = Record<CalendarLayerKey, boolean>;

export type CalendarOverlayLayer = "recurring" | "invoices" | "rent" | "personal";
export type CalendarOverlayTone = "rose" | "amber" | "emerald" | "sky" | "violet" | "muted";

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

export interface CalendarEvent {
  id: string;
  title: string;
  kind: PersonalEventKind;
  calendarSystem: CalendarSystem;
  year: number;
  month: number; // 1-12 in `calendarSystem`
  day: number; // 1-32 in `calendarSystem`
  recurrence: PersonalEventRecurrence;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface CalendarEventInput {
  title: string;
  kind: PersonalEventKind;
  calendarSystem: CalendarSystem;
  year: number;
  month: number;
  day: number;
  recurrence: PersonalEventRecurrence;
  note: string;
}

export interface CalendarOverlayItem {
  id: string;
  date: string; // canonical AD ISO YYYY-MM-DD
  layer: CalendarOverlayLayer;
  title: string;
  subtitle?: string;
  amount?: number;
  flow?: "in" | "out";
  statusLabel?: string;
  tone: CalendarOverlayTone;
  href?: string;
  personalEvent?: CalendarEvent;
}

export interface CalendarDayCashFlow {
  inflow: number;
  outflow: number;
  net: number;
}

export interface CalendarMonthMoneySummary {
  recurringTotal: number;
  recurringDueTotal: number;
  recurringCount: number;
  invoiceDueTotal: number;
  invoiceDueCount: number;
  invoiceOverdueCount: number;
  rentUnpaidTotal: number;
  rentDueCount: number;
  rentOverdueCount: number;
  expectedInTotal: number;
  expectedOutTotal: number;
  netCashFlow: number;
  totalInflow: number;
  totalOutflow: number;
  totalNetCashFlow: number;
  moneyItemCount: number;
  overdueCount: number;
  personalCount: number;
}
