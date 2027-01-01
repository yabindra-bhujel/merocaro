import { downloadCsv } from "../../utils/export-csv";
import { ASSET_CATEGORY_LABELS, type Asset } from "../types";

export function exportAssetsCsv(assets: readonly Asset[]): void {
  const rows: string[][] = [["Date", "Name", "Category", "Value", "Note"]];
  for (const asset of assets) {
    rows.push([
      asset.date,
      asset.name,
      ASSET_CATEGORY_LABELS[asset.category],
      String(asset.value),
      asset.note,
    ]);
  }
  downloadCsv("merocaro-assets.csv", rows);
}
