export const ASSET_CATEGORIES = [
  "cash",
  "bank",
  "gold",
  "land",
  "vehicle",
  "investment",
  "other",
] as const;

export type AssetCategory = (typeof ASSET_CATEGORIES)[number];

/** Categories shown in the add form and default filters. `other` is a fallback for unknown rows. */
export const ASSET_PICKER_CATEGORIES = ASSET_CATEGORIES.filter(
  (category): category is Exclude<AssetCategory, "other"> => category !== "other",
);

export const ASSET_CATEGORY_LABELS: Record<AssetCategory, string> = {
  cash: "Cash",
  bank: "Bank",
  gold: "Gold",
  land: "Land",
  vehicle: "Vehicle",
  investment: "Investment",
  other: "Other",
};

export interface Asset {
  id: string;
  name: string;
  category: AssetCategory;
  value: number;
  date: string; // canonical AD YYYY-MM-DD (as-of)
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface AssetInput {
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
  netWorth: number;
  count: number;
  byCategory: AssetCategoryTotal[];
}
