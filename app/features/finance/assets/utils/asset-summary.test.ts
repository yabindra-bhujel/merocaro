import { describe, expect, it } from "vitest";

import type { Asset } from "../types";
import {
  calculateAssetTotals,
  calculateDonutSlicePaths,
  calculateNetWorthAllocation,
  combineAssetNetWorth,
  formatSharePercent,
  sharePercent,
} from "./asset-summary";

function stubAsset(partial: Partial<Asset> & Pick<Asset, "id" | "category" | "value">): Asset {
  return {
    kind: "asset",
    name: "Holding",
    date: "2027-01-01",
    note: "",
    createdAt: "2027-01-01T00:00:00.000Z",
    updatedAt: "2027-01-01T00:00:00.000Z",
    ...partial,
  };
}

describe("calculateAssetTotals", () => {
  it("sums net worth and groups by category descending", () => {
    const totals = calculateAssetTotals([
      stubAsset({ id: "1", name: "Cash", category: "cash", value: 5000 }),
      stubAsset({ id: "2", name: "Gold", category: "gold", value: 80000 }),
      stubAsset({ id: "3", name: "Nabil", category: "bank", value: 20000 }),
      stubAsset({ id: "4", name: "NIC", category: "bank", value: 10000 }),
    ]);

    expect(totals.netWorth).toBe(115000);
    expect(totals.count).toBe(4);
    expect(totals.byCategory).toEqual([
      { category: "gold", value: 80000, count: 1 },
      { category: "bank", value: 30000, count: 2 },
      { category: "cash", value: 5000, count: 1 },
    ]);
  });

  it("returns zeros for an empty ledger", () => {
    expect(calculateAssetTotals([])).toEqual({
      totalAssets: 0,
      totalLiabilities: 0,
      netWorth: 0,
      count: 0,
      assetCount: 0,
      liabilityCount: 0,
      byCategory: [],
      liabilitiesByCategory: [],
    });
  });

  it("subtracts liabilities from assets for net worth", () => {
    const totals = calculateAssetTotals([
      stubAsset({ id: "1", kind: "asset", category: "bank", value: 100000 }),
      stubAsset({ id: "2", kind: "liability", category: "loan", value: 40000 }),
    ]);

    expect(totals.totalAssets).toBe(100000);
    expect(totals.totalLiabilities).toBe(40000);
    expect(totals.netWorth).toBe(60000);
    expect(totals.assetCount).toBe(1);
    expect(totals.liabilityCount).toBe(1);
    expect(totals.byCategory).toEqual([{ category: "bank", value: 100000, count: 1 }]);
    expect(totals.liabilitiesByCategory).toEqual([{ category: "loan", value: 40000, count: 1 }]);
  });

  it("rounds floating-point sums and sorts equal values by category name", () => {
    const totals = calculateAssetTotals([
      stubAsset({ id: "1", category: "land", value: 0.1 }),
      stubAsset({ id: "2", category: "land", value: 0.2 }),
      stubAsset({ id: "3", category: "cash", value: 0.3 }),
    ]);

    expect(totals.netWorth).toBe(0.6);
    expect(totals.byCategory).toEqual([
      { category: "cash", value: 0.3, count: 1 },
      { category: "land", value: 0.3, count: 2 },
    ]);
  });
});

describe("sharePercent", () => {
  it("returns 0 when total or value is non-positive", () => {
    expect(sharePercent(0, 100)).toBe(0);
    expect(sharePercent(-10, 100)).toBe(0);
    expect(sharePercent(50, 0)).toBe(0);
    expect(sharePercent(50, -100)).toBe(0);
    expect(sharePercent(25, 100)).toBe(25);
  });
});

describe("combineAssetNetWorth", () => {
  it("adds Hisab receivables and subtracts liabilities and Hisab payables", () => {
    expect(combineAssetNetWorth(25000, 700)).toBe(25700);
    expect(combineAssetNetWorth(25000, 700, 5000, 200)).toBe(20500);
    expect(combineAssetNetWorth(25000, 0)).toBe(25000);
    expect(combineAssetNetWorth(0, 0)).toBe(0);
  });
});

describe("calculateNetWorthAllocation", () => {
  it("shares categories and Hisab receivables of combined net worth", () => {
    const slices = calculateNetWorthAllocation(
      [
        { category: "land", value: 30_000_000, count: 1 },
        { category: "bank", value: 6_300_000, count: 1 },
        { category: "gold", value: 1_000_000, count: 1 },
      ],
      10_000,
      37_310_000,
    );

    expect(slices.map((slice) => slice.key)).toEqual(["land", "bank", "gold", "hisab"]);
    expect(formatSharePercent(slices[0]?.percent ?? 0, 1)).toBe("80.4%");
    expect(formatSharePercent(slices[3]?.percent ?? 0, 1)).toBe("< 0.1%");
  });

  it("drops zero-value categories and sorts ties alphabetically by label", () => {
    const slices = calculateNetWorthAllocation(
      [
        { category: "gold", value: 1000, count: 1 },
        { category: "cash", value: 0, count: 1 },
        { category: "bank", value: 1000, count: 1 },
      ],
      1000,
      3000,
    );

    expect(slices.map((slice) => slice.key)).toEqual(["bank", "gold", "hisab"]);
  });

  it("returns an empty array when there are no positive holdings or receivables", () => {
    expect(calculateNetWorthAllocation([], 0, 0)).toEqual([]);
  });
});

describe("formatSharePercent", () => {
  it("does not round a near-total share up to 100%", () => {
    expect(formatSharePercent(99.997, 2)).toBe("99.99%");
    expect(formatSharePercent(99.97, 1)).toBe("99.9%");
    expect(formatSharePercent(100, 2)).toBe("100%");
    expect(formatSharePercent(0, 1)).toBe("0%");
    expect(formatSharePercent(-5, 1)).toBe("0%");
    expect(formatSharePercent(0.05, 1)).toBe("< 0.1%");
  });
});

describe("calculateDonutSlicePaths", () => {
  it("builds hoverable annular paths for each slice", () => {
    const paths = calculateDonutSlicePaths(
      [
        { key: "land", label: "Land", value: 75, percent: 75 },
        { key: "bank", label: "Bank", value: 25, percent: 25 },
      ],
      56,
      56,
      52,
      36,
    );

    expect(paths).toHaveLength(2);
    expect(paths[0]?.key).toBe("land");
    expect(paths[0]?.d.startsWith("M ")).toBe(true);
    expect(paths[0]?.d).toContain(" A ");
    expect(paths[1]?.key).toBe("bank");
    expect(paths[1]?.d).toContain("Z");
  });

  it("renders a full closed ring for a 100% slice and skips zero-percent slices", () => {
    const full = calculateDonutSlicePaths(
      [
        { key: "bank", label: "Bank", value: 100, percent: 100 },
        { key: "cash", label: "Cash", value: 0, percent: 0 },
      ],
      56,
      56,
      52,
      36,
    );

    expect(full).toHaveLength(1);
    expect(full[0]?.key).toBe("bank");
    expect(full[0]?.d.match(/A /g)).toHaveLength(4);
    expect(full[0]?.d).not.toContain("Z");
    expect(calculateDonutSlicePaths([], 56, 56, 52, 36)).toEqual([]);
  });
});
