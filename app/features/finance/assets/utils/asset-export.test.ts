import { beforeEach, describe, expect, it, vi } from "vitest";

import * as exportCsv from "../../utils/export-csv";
import type { Asset } from "../types";
import { exportAssetsCsv } from "./asset-export";

function makeAsset(overrides: Partial<Asset> = {}): Asset {
  return {
    id: "a-1",
    name: "Nabil savings",
    category: "bank",
    value: 25000,
    date: "2027-01-01",
    note: "Emergency fund",
    createdAt: "2027-01-01T00:00:00.000Z",
    updatedAt: "2027-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("exportAssetsCsv", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("exports header and formatted rows with category labels", () => {
    const spy = vi.spyOn(exportCsv, "downloadCsv").mockImplementation(() => {});

    exportAssetsCsv([
      makeAsset(),
      makeAsset({
        id: "a-2",
        name: "Family gold",
        category: "gold",
        value: 150000.5,
        date: "2026-12-15",
        note: "",
      }),
    ]);

    expect(spy).toHaveBeenCalledWith("merocaro-assets.csv", [
      ["Date", "Name", "Category", "Value", "Note"],
      ["2027-01-01", "Nabil savings", "Bank", "25000", "Emergency fund"],
      ["2026-12-15", "Family gold", "Gold", "150000.5", ""],
    ]);
  });

  it("exports only the header row when there are no assets", () => {
    const spy = vi.spyOn(exportCsv, "downloadCsv").mockImplementation(() => {});

    exportAssetsCsv([]);

    expect(spy).toHaveBeenCalledWith("merocaro-assets.csv", [
      ["Date", "Name", "Category", "Value", "Note"],
    ]);
  });
});
