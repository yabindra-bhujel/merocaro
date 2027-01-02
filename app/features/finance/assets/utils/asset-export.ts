import { downloadCsv } from "~/lib/export-csv";
import { ASSET_CATEGORY_LABELS, type Asset } from "../types";

export function exportAssetsCsv(assets: readonly Asset[]): void {
  const rows: string[][] = [["Date", "Type", "Name", "Category", "Value", "Note"]];
  for (const asset of assets) {
    rows.push([
      asset.date,
      asset.kind === "liability" ? "Liability" : "Asset",
      asset.name,
      ASSET_CATEGORY_LABELS[asset.category],
      String(asset.kind === "liability" ? -asset.value : asset.value),
      asset.note,
    ]);
  }
  downloadCsv("merocaro-assets.csv", rows);
}
