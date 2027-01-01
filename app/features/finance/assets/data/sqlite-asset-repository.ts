import { createSchemaInitializer, type SqlDatabase } from "~/lib/db/database";
import { getLocalDatabase } from "~/lib/db/sqlite-client";

import { normalizeNonNegativeAmount } from "../../utils/currency";
import type { Asset, AssetInput } from "../types";
import type { AssetRepository } from "./asset-repository";
import {
  ASSET_COLUMNS_SQL,
  CREATE_ASSETS_TABLE_SQL,
  type AssetRow,
  mapAssetRow,
  normalizeAssetCategory,
} from "./asset-schema";

export function createSqliteAssetRepository(
  database: SqlDatabase = getLocalDatabase(),
): AssetRepository {
  const ensureSchema = createSchemaInitializer(() => database.exec(CREATE_ASSETS_TABLE_SQL));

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
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          asset.id,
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
    },
  };
}
