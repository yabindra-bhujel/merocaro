import { normalizeNonNegativeAmount } from "~/lib/currency";
import {
  ASSET_CATEGORIES,
  LIABILITY_CATEGORIES,
  type Asset,
  type AssetCategory,
  type AssetKind,
} from "../types";

export interface AssetRow extends Record<string, unknown> {
  id: string;
  kind?: string;
  name: string;
  category: string;
  value: number;
  date: string;
  note: string;
  created_at: string;
  updated_at: string;
}

export const ASSET_COLUMNS_SQL =
  "id, kind, name, category, value, date, note, created_at, updated_at";

export const CREATE_ASSETS_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS assets (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL DEFAULT 'asset',
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'other',
    value REAL NOT NULL DEFAULT 0,
    date TEXT NOT NULL,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL,
    updated_at TEXT NOT NULL
  );
`;

const CATEGORY_SET = new Set<string>([...ASSET_CATEGORIES, ...LIABILITY_CATEGORIES]);

export function normalizeAssetKind(raw?: string): AssetKind {
  return raw === "liability" ? "liability" : "asset";
}

export function normalizeAssetCategory(raw: string): AssetCategory {
  return CATEGORY_SET.has(raw) ? (raw as AssetCategory) : "other";
}

export function mapAssetRow(row: AssetRow): Asset {
  return {
    id: row.id,
    kind: normalizeAssetKind(row.kind),
    name: row.name.trim(),
    category: normalizeAssetCategory(row.category),
    value: normalizeNonNegativeAmount(Number(row.value)),
    date: row.date,
    note: row.note ?? "",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}
