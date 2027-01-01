export interface HomeInvoiceSnapshot {
  unpaidCount: number;
  overdueCount: number;
  outstanding: number;
}

export interface HomeBudgetSnapshot {
  periodLabel: string;
  spent: number;
  remaining: number | null;
  budgetLimit: number | null;
  entryCount: number;
}

export interface HomeHisabSnapshot {
  openCount: number;
  toReceive: number;
  toPay: number;
  net: number;
}

export interface HomeSnapshot {
  todayAd: string;
  todayBs: string;
  invoices: HomeInvoiceSnapshot;
  budget: HomeBudgetSnapshot;
  hisab: HomeHisabSnapshot;
}
