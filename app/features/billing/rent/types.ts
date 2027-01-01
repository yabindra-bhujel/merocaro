export const RENT_STATUSES = ["active", "ended"] as const;

export type RentTenancyStatus = (typeof RENT_STATUSES)[number];

export interface RentTenancy {
  id: string;
  partyName: string;
  monthlyRent: number;
  startDate: string; // canonical AD YYYY-MM-DD
  dueDay: number; // 1–28
  note: string;
  status: RentTenancyStatus;
  endedOn: string | null; // canonical AD YYYY-MM-DD
  createdAt: string;
  updatedAt: string;
}

export interface RentTenancyInput {
  partyName: string;
  monthlyRent: number;
  startDate: string;
  dueDay: number;
  note: string;
}

export interface RentPayment {
  id: string;
  tenancyId: string;
  period: string; // calendar YYYY-MM (AD or BS, matching the saved period)
  amount: number;
  date: string; // canonical AD YYYY-MM-DD
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface RentPaymentInput {
  tenancyId: string;
  period: string;
  amount: number;
  date: string;
  note: string;
}

export interface RentCharge {
  id: string;
  tenancyId: string;
  period: string; // calendar YYYY-MM (AD or BS, matching the saved period)
  electricity: number;
  water: number;
  other: number;
  note: string;
  invoiceId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RentChargeInput {
  tenancyId: string;
  period: string;
  electricity: number;
  water: number;
  other: number;
  note: string;
  invoiceId?: string;
}

export interface RentMonthBalance {
  period: string;
  rent: number;
  electricity: number;
  water: number;
  other: number;
  chargeNote: string;
  due: number;
  paid: number;
  unpaid: number;
  kind: "due" | "advance";
}

export interface RentTenancyBalance {
  tenancy: RentTenancy;
  duePeriods: string[];
  expected: number;
  paid: number;
  received: number;
  unpaid: number;
  advance: number;
  months: RentMonthBalance[];
}

export interface RentTotals {
  unpaid: number;
  activeCount: number;
  unpaidCount: number;
}
