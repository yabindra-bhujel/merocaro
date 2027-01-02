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

export interface HomeAssetsSnapshot {
  netWorth: number;
  totalAssets: number;
  totalLiabilities: number;
  assetCount: number;
  liabilityCount: number;
}

export interface HomeRentSnapshot {
  unpaid: number;
  activeCount: number;
  unpaidCount: number;
}

export type HomeUpcomingKind = "pay" | "receive" | "event";
export type HomeUpcomingSource = "invoice" | "recurring" | "rent" | "calendar";

export interface HomeUpcomingItem {
  id: string;
  date: string; // canonical AD YYYY-MM-DD
  title: string;
  kind: HomeUpcomingKind;
  source: HomeUpcomingSource;
  amount?: number;
  detail?: string;
  badge?: string;
  to: string;
}

export interface HomeUpcomingSnapshot {
  items: HomeUpcomingItem[];
  totalToPay: number;
  totalToReceive: number;
}

export interface HomeSnapshot {
  todayAd: string;
  todayBs: string;
  invoices: HomeInvoiceSnapshot;
  budget: HomeBudgetSnapshot;
  hisab: HomeHisabSnapshot;
  assets: HomeAssetsSnapshot;
  rent: HomeRentSnapshot;
  upcoming: HomeUpcomingSnapshot;
}
