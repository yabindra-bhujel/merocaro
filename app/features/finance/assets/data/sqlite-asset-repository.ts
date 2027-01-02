import { createSchemaInitializer, type SqlDatabase } from "~/lib/db/database";
import { getLocalDatabase } from "~/lib/db/sqlite-client";
import { recordTombstone } from "~/lib/db/tombstones";

import { normalizeNonNegativeAmount } from "~/lib/currency";
import type { Asset, AssetInput } from "../types";
import type { AssetRepository } from "./asset-repository";
import {
  ASSET_COLUMNS_SQL,
  CREATE_ASSETS_TABLE_SQL,
  type AssetRow,
  mapAssetRow,
  normalizeAssetCategory,
  normalizeAssetKind,
} from "./asset-schema";

interface TableInfoRow extends Record<string, unknown> {
  name: string;
}

export function createSqliteAssetRepository(
  database: SqlDatabase = getLocalDatabase(),
): AssetRepository {
  const ensureSchema = createSchemaInitializer(async () => {
    await database.exec(CREATE_ASSETS_TABLE_SQL);
    const columns = await database.query<TableInfoRow>(`PRAGMA table_info(assets)`);
    if (columns.length > 0 && !columns.some((col) => col.name === "kind")) {
      await database.exec(`ALTER TABLE assets ADD COLUMN kind TEXT NOT NULL DEFAULT 'asset'`);
    }
  });

  return {
    async listAssets(): Promise<Asset[]> {
      await ensureSchema();
      const rows = await database.query<AssetRow>(
        `SELECT ${ASSET_COLUMNS_SQL}
         FROM assets
         ORDER BY value DESC, date DESC, created_at DESC`,
      );
      return rows.map(mapAssetRow);
    },

    async createAsset(input: AssetInput): Promise<Asset> {
      await ensureSchema();
      const now = new Date().toISOString();
      const asset: Asset = {
        id: crypto.randomUUID(),
        kind: normalizeAssetKind(input.kind),
        name: input.name.trim(),
        category: normalizeAssetCategory(input.category),
        value: normalizeNonNegativeAmount(input.value),
        date: input.date,
        note: input.note.trim(),
        createdAt: now,
        updatedAt: now,
      };

      await database.exec(
        `INSERT INTO assets (${ASSET_COLUMNS_SQL})
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          asset.id,
          asset.kind,
          asset.name,
          asset.category,
          asset.value,
          asset.date,
          asset.note,
          asset.createdAt,
          asset.updatedAt,
        ],
      );

      return asset;
    },

    async removeAsset(id: string): Promise<void> {
      await ensureSchema();
      await database.exec(`DELETE FROM assets WHERE id = ?`, [id]);
      await recordTombstone(database, "assets", [id]);
    },
  };
}
