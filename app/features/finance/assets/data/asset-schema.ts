import { normalizeNonNegativeAmount } from "../../utils/currency";
import { ASSET_CATEGORIES, type Asset, type AssetCategory } from "../types";

export interface AssetRow extends Record<string, unknown> {
  id: string;
  name: string;
  category: string;
  value: number;
  date: string;
  note: string;
  created_at: string;
  updated_at: string;
}

export const ASSET_COLUMNS_SQL = "id, name, category, value, date, note, created_at, updated_at";

export const CREATE_ASSETS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS assets (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'other',
    value REAL NOT NULL DEFAULT 0,
    date TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`;

const CATEGORY_SET = new Set<string>(ASSET_CATEGORIES);

export function normalizeAssetCategory(raw: string): AssetCategory {
  return CATEGORY_SET.has(raw) ? (raw as AssetCategory) : "other";
}

export function mapAssetRow(row: AssetRow): Asset {
  return {
    id: row.id,
    name: row.name.trim(),
    category: normalizeAssetCategory(row.category),
    value: normalizeNonNegativeAmount(Number(row.value)),
    date: row.date,
    note: row.note ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
