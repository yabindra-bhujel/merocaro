import type { HisabTotals } from "../../budget/hisab/types";
import { roundRupees } from "~/lib/currency";
import {
  ASSET_CATEGORY_LABELS,
  type Asset,
  type AssetCategory,
  type AssetCategoryTotal,
  type AssetTotals,
} from "../types";

export interface AllocationSlice {
  key: string;
  label: string;
  value: number;
  percent: number;
}

export const EMPTY_HISAB_TOTALS: HisabTotals = {
  toReceive: 0,
  toPay: 0,
  net: 0,
  openCount: 0,
};

/**
 * True net worth: owned holdings plus unsettled Hisab receivables, minus
 * recorded liabilities and unsettled Hisab payables.
 */
export function combineAssetNetWorth(
  owned: number,
  hisabToReceive: number,
  liabilities = 0,
  hisabToPay = 0,
): number {
  return roundRupees(owned + hisabToReceive - liabilities - hisabToPay);
}

export function sharePercent(value: number, total: number): number {
  if (total <= 0 || value <= 0) {
    return 0;
  }
  return (value / total) * 100;
}

export function formatSharePercent(percent: number, decimals: number): string {
  if (percent <= 0) {
    return "0%";
  }
  if (percent < 0.1) {
    return "< 0.1%";
  }
  if (percent >= 100) {
    return "100%";
  }
  const rounded = Number(percent.toFixed(decimals));
  if (rounded >= 100) {
    return decimals >= 2 ? "99.99%" : "99.9%";
  }
  return `${percent.toFixed(decimals)}%`;
}

/** Category + Hisab receivable slices of combined net worth, largest first. */
export function calculateNetWorthAllocation(
  byCategory: readonly AssetCategoryTotal[],
  hisabToReceive: number,
  combinedNetWorth: number,
): AllocationSlice[] {
  const slices: AllocationSlice[] = byCategory
    .filter((item) => item.value > 0)
    .map((item) => ({
      key: item.category,
      label: ASSET_CATEGORY_LABELS[item.category],
      value: item.value,
      percent: sharePercent(item.value, combinedNetWorth),
    }));

  if (hisabToReceive > 0) {
    slices.push({
      key: "hisab",
      label: "Hisab",
      value: hisabToReceive,
      percent: sharePercent(hisabToReceive, combinedNetWorth),
    });
  }

  return slices.sort((a, b) => b.value - a.value || a.label.localeCompare(b.label));
}

export interface DonutSlicePath {
  key: string;
  d: string;
}

function polar(cx: number, cy: number, r: number, angleDeg: number): { x: number; y: number } {
  const rad = (angleDeg * Math.PI) / 180;
  return {
    x: Number((cx + r * Math.cos(rad)).toFixed(4)),
    y: Number((cy + r * Math.sin(rad)).toFixed(4)),
  };
}

function annularSectorPath(
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
  startDeg: number,
  endDeg: number,
): string {
  const sweep = endDeg - startDeg;
  if (sweep <= 0) {
    return "";
  }

  if (sweep >= 359.99) {
    return [
      `M ${cx + outerR} ${cy}`,
      `A ${outerR} ${outerR} 0 1 1 ${cx - outerR} ${cy}`,
      `A ${outerR} ${outerR} 0 1 1 ${cx + outerR} ${cy}`,
      `M ${cx + innerR} ${cy}`,
      `A ${innerR} ${innerR} 0 1 0 ${cx - innerR} ${cy}`,
      `A ${innerR} ${innerR} 0 1 0 ${cx + innerR} ${cy}`,
    ].join(" ");
  }

  const large = sweep > 180 ? 1 : 0;
  const outerStart = polar(cx, cy, outerR, startDeg);
  const outerEnd = polar(cx, cy, outerR, endDeg);
  const innerEnd = polar(cx, cy, innerR, endDeg);
  const innerStart = polar(cx, cy, innerR, startDeg);
  return [
    `M ${outerStart.x} ${outerStart.y}`,
    `A ${outerR} ${outerR} 0 ${large} 1 ${outerEnd.x} ${outerEnd.y}`,
    `L ${innerEnd.x} ${innerEnd.y}`,
    `A ${innerR} ${innerR} 0 ${large} 0 ${innerStart.x} ${innerStart.y}`,
    "Z",
  ].join(" ");
}

/** Annular SVG paths for each slice. 0deg is 3 o'clock; callers start at -90 (12 o'clock). */
export function calculateDonutSlicePaths(
  slices: readonly AllocationSlice[],
  cx: number,
  cy: number,
  outerR: number,
  innerR: number,
): DonutSlicePath[] {
  let cursor = -90;
  const paths: DonutSlicePath[] = [];

  for (const slice of slices) {
    const sweep = (Math.max(slice.percent, 0) / 100) * 360;
    const d = annularSectorPath(cx, cy, outerR, innerR, cursor, cursor + sweep);
    cursor += sweep;
    if (!d) {
      continue;
    }
    paths.push({ key: slice.key, d });
  }

  return paths;
}

function sortCategoryTotals(
  byKey: Map<AssetCategory, { value: number; count: number }>,
): AssetCategoryTotal[] {
  return [...byKey.entries()]
    .map(([category, stats]) => ({
      category,
      value: roundRupees(stats.value),
      count: stats.count,
    }))
    .sort((a, b) => b.value - a.value || a.category.localeCompare(b.category));
}

export function calculateAssetTotals(assets: readonly Asset[]): AssetTotals {
  const assetByKey = new Map<AssetCategory, { value: number; count: number }>();
  const liabilityByKey = new Map<AssetCategory, { value: number; count: number }>();
  let totalAssets = 0;
  let totalLiabilities = 0;
  let assetCount = 0;
  let liabilityCount = 0;

  for (const asset of assets) {
    const isLiability = asset.kind === "liability";
    const targetMap = isLiability ? liabilityByKey : assetByKey;

    if (isLiability) {
      totalLiabilities += asset.value;
      liabilityCount += 1;
    } else {
      totalAssets += asset.value;
      assetCount += 1;
    }

    const existing = targetMap.get(asset.category);
    if (existing) {
      existing.value += asset.value;
      existing.count += 1;
      continue;
    }
    targetMap.set(asset.category, { value: asset.value, count: 1 });
  }

  const roundedAssets = roundRupees(totalAssets);
  const roundedLiabilities = roundRupees(totalLiabilities);

  return {
    totalAssets: roundedAssets,
    totalLiabilities: roundedLiabilities,
    netWorth: roundRupees(roundedAssets - roundedLiabilities),
    count: assets.length,
    assetCount,
    liabilityCount,
    byCategory: sortCategoryTotals(assetByKey),
    liabilitiesByCategory: sortCategoryTotals(liabilityByKey),
  };
}
