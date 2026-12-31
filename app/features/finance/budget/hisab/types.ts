export type HisabDirection = "lent" | "borrowed";

export interface HisabEntry {
  id: string;
  person: string;
  direction: HisabDirection;
  amount: number;
  date: string; // canonical AD YYYY-MM-DD
  note: string;
  settled: boolean;
  settledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface HisabEntryInput {
  person: string;
  direction: HisabDirection;
  amount: number;
  date: string;
  note: string;
}

export interface HisabPersonBalance {
  person: string;
  netBalance: number; // positive = they owe you, negative = you owe them
  openCount: number;
}

export interface HisabTotals {
  toReceive: number;
  toPay: number;
  net: number;
  openCount: number;
}
