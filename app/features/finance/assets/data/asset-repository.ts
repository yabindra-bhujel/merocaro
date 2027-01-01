import type { Asset, AssetInput } from "../types";

/**
 * Persistence contract for personal asset holdings (cash, bank, gold, land, etc.).
 *
 * Dates stored on assets are always canonical AD ISO strings (`YYYY-MM-DD`).
 */
export interface AssetRepository {
  /** Returns all assets ordered by value desc, then date desc. */
  listAssets(): Promise<Asset[]>;

  createAsset(input: AssetInput): Promise<Asset>;

  removeAsset(id: string): Promise<void>;
}
