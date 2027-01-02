export const ASSET_KINDS = ["asset", "liability"] as const;

export type AssetKind = (typeof ASSET_KINDS)[number];

export const ASSET_CATEGORIES = [
  "cash",
  "bank",
  "gold",
  "land",
  "vehicle",
  "investment",
  "other",
] as const;

export const LIABILITY_CATEGORIES = ["loan", "credit_card", "borrowed", "tax", "other"] as const;

export type AssetOnlyCategory = (typeof ASSET_CATEGORIES)[number];
export type LiabilityCategory = (typeof LIABILITY_CATEGORIES)[number];
export type AssetCategory = AssetOnlyCategory | LiabilityCategory;

/** Categories shown in the add form for assets. `other` is a fallback for unknown rows. */
export const ASSET_PICKER_CATEGORIES = ASSET_CATEGORIES.filter(
  (category): category is Exclude<AssetOnlyCategory, "other"> => category !== "other",
);

export const ASSET_CATEGORY_LABELS: Record<AssetCategory, string> = {
  cash: "Cash",
  bank: "Bank",
  gold: "Gold",
  land: "Land",
  vehicle: "Vehicle",
  investment: "Investment",
  loan: "Loan",
  credit_card: "Credit Card",
  borrowed: "Borrowed",
  tax: "Tax",
  other: "Other",
};

export interface Asset {
  id: string;
  kind: AssetKind;
  name: string;
  category: AssetCategory;
  value: number;
  date: string; // canonical AD YYYY-MM-DD (as-of)
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssetInput {
  kind?: AssetKind;
  name: string;
  category: AssetCategory;
  value: number;
  date: string;
  note: string;
}

export interface AssetCategoryTotal {
  category: AssetCategory;
  value: number;
  count: number;
}

export interface AssetTotals {
  totalAssets: number;
  totalLiabilities: number;
  netWorth: number;
  count: number;
  assetCount: number;
  liabilityCount: number;
  byCategory: AssetCategoryTotal[];
  liabilitiesByCategory: AssetCategoryTotal[];
}
