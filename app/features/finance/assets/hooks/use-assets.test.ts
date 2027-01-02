import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { notifyPreferencesChanged, NUMBER_FORMAT_STORAGE_KEY } from "~/lib/preferences";

import type { HisabRepository } from "../../budget/hisab/data/hisab-repository";
import type { HisabEntry, HisabEntryInput } from "../../budget/hisab/types";
import { CALENDAR_SYSTEM_STORAGE_KEY } from "../../budget/utils/budget-date";
import type { AssetRepository } from "../data/asset-repository";
import type { Asset, AssetInput } from "../types";
import { useAssets } from "./use-assets";

function createMemoryAssetRepository(initialAssets: Asset[] = []): AssetRepository {
  const store = new Map<string, Asset>(initialAssets.map((asset) => [asset.id, asset]));
  let seq = initialAssets.length + 1;

  return {
    async listAssets() {
      return [...store.values()];
    },
    async createAsset(input: AssetInput) {
      const now = new Date(Date.UTC(2027, 0, 1, 0, 0, seq)).toISOString();
      const asset: Asset = {
        id: `a-${seq++}`,
        kind: input.kind ?? "asset",
        name: input.name,
        category: input.category,
        value: input.value,
        date: input.date,
        note: input.note,
        createdAt: now,
        updatedAt: now,
      };
      store.set(asset.id, asset);
      return asset;
    },
    async removeAsset(id) {
      store.delete(id);
    },
  };
}

function createMemoryHisabRepository(initialEntries: HisabEntry[] = []): HisabRepository {
  const store = new Map<string, HisabEntry>(initialEntries.map((entry) => [entry.id, entry]));
  let seq = initialEntries.length + 1;

  return {
    async listEntries() {
      return [...store.values()];
    },
    async createEntry(input: HisabEntryInput) {
      const now = new Date(Date.UTC(2027, 0, 1, 0, 0, seq)).toISOString();
      const entry: HisabEntry = {
        id: `h-${seq++}`,
        person: input.person,
        direction: input.direction,
        amount: input.amount,
        date: input.date,
        note: input.note,
        settled: false,
        settledAt: null,
        createdAt: now,
        updatedAt: now,
      };
      store.set(entry.id, entry);
      return entry;
    },
    async setSettled(id, settled) {
      const current = store.get(id);
      if (!current) {
        throw new Error("Entry not found");
      }
      const updated: HisabEntry = {
        ...current,
        settled,
        settledAt: settled ? "2027-01-01T00:00:00.000Z" : null,
      };
      store.set(id, updated);
      return updated;
    },
    async removeEntry(id) {
      store.delete(id);
    },
  };
}

function makeAsset(overrides: Partial<Asset> = {}): Asset {
  return {
    id: "a-1",
    kind: "asset",
    name: "Cash on hand",
    category: "cash",
    value: 5000,
    date: "2027-01-01",
    note: "",
    createdAt: "2027-01-01T00:00:00.000Z",
    updatedAt: "2027-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeHisab(overrides: Partial<HisabEntry> = {}): HisabEntry {
  return {
    id: "h-1",
    person: "Sita",
    direction: "lent",
    amount: 700,
    date: "2026-12-20",
    note: "",
    settled: false,
    settledAt: null,
    createdAt: "2026-12-20T00:00:00.000Z",
    updatedAt: "2026-12-20T00:00:00.000Z",
    ...overrides,
  };
}

function renderAssetsHook(assets: Asset[] = [], hisab: HisabEntry[] = []) {
  const assetRepository = createMemoryAssetRepository(assets);
  const hisabRepository = createMemoryHisabRepository(hisab);
  return renderHook(() => useAssets({ assetRepository, hisabRepository }));
}

describe("useAssets", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2027, 0, 1, 12, 0, 0));
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("loads assets, totals net worth, and filters by category", async () => {
    const { result } = renderAssetsHook([
      makeAsset({ id: "a-1", name: "Cash", category: "cash", value: 4000 }),
      makeAsset({ id: "a-2", name: "Gold", category: "gold", value: 80000 }),
    ]);

    await waitFor(() => expect(result.current.assets).toHaveLength(2));
    expect(result.current.totals.netWorth).toBe(84000);
    expect(result.current.combinedNetWorth).toBe(84000);

    act(() => {
      result.current.setFilter("gold");
    });
    expect(result.current.visibleAssets).toHaveLength(1);
    expect(result.current.visibleTotals.netWorth).toBe(80000);
  });

  it("subtracts recorded liabilities and Hisab payables for True Net Worth", async () => {
    const { result } = renderAssetsHook(
      [
        makeAsset({ value: 25000 }),
        makeAsset({
          id: "a-2",
          kind: "liability",
          name: "Car loan",
          category: "loan",
          value: 10000,
        }),
      ],
      [
        makeHisab({ id: "h-1", direction: "lent", amount: 700 }),
        makeHisab({ id: "h-2", person: "Ram", direction: "borrowed", amount: 200 }),
        makeHisab({ id: "h-3", person: "Maya", direction: "lent", amount: 50, settled: true }),
      ],
    );

    await waitFor(() => expect(result.current.assets).toHaveLength(2));
    expect(result.current.totals.totalAssets).toBe(25000);
    expect(result.current.totals.totalLiabilities).toBe(10000);
    expect(result.current.totals.netWorth).toBe(15000);
    expect(result.current.hisab.toReceive).toBe(700);
    expect(result.current.hisab.toPay).toBe(200);
    expect(result.current.hisabReceiveCount).toBe(1);
    expect(result.current.hisabPayCount).toBe(1);
    expect(result.current.combinedNetWorth).toBe(15500);
  });

  it("reloads Hisab receivables when the window is focused", async () => {
    const hisabRepository = createMemoryHisabRepository();
    const { result } = renderHook(() =>
      useAssets({
        assetRepository: createMemoryAssetRepository(),
        hisabRepository,
      }),
    );

    await waitFor(() => expect(result.current.hisabReceiveCount).toBe(0));

    await hisabRepository.createEntry({
      person: "Sita",
      direction: "lent",
      amount: 900,
      date: "2027-01-01",
      note: "",
    });

    act(() => {
      window.dispatchEvent(new Event("focus"));
    });

    await waitFor(() => expect(result.current.hisabReceiveCount).toBe(1));
    expect(result.current.hisabReceivables[0]?.person).toBe("Sita");
    expect(result.current.hisab.toReceive).toBe(900);
  });

  it("validates name, amount, and date before creating assets", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
    const repo = createMemoryAssetRepository();
    const hisabRepository = createMemoryHisabRepository();
    const createSpy = vi.spyOn(repo, "createAsset");
    const { result } = renderHook(() =>
      useAssets({
        assetRepository: repo,
        hisabRepository,
      }),
    );
    await waitFor(() => expect(result.current.error).toBeNull());

    let ok = true;
    await act(async () => {
      ok = await result.current.addAsset({
        name: "   ",
        category: "cash",
        valueRaw: "500",
        dateRaw: "2027-01-01",
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("Enter an asset name.");

    await act(async () => {
      ok = await result.current.addAsset({
        name: "Cash",
        category: "cash",
        valueRaw: "abc",
        dateRaw: "2027-01-01",
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("Enter a valid amount.");

    await act(async () => {
      ok = await result.current.addAsset({
        name: "Cash",
        category: "cash",
        valueRaw: "500",
        dateRaw: "not-a-date",
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("Enter a valid AD date (YYYY-MM-DD).");
    expect(createSpy).not.toHaveBeenCalled();

    await act(async () => {
      ok = await result.current.addAsset({
        name: "Cash",
        category: "cash",
        valueRaw: "500",
        dateRaw: "2027-01-01",
        note: "Wallet",
      });
    });
    expect(ok).toBe(true);
    expect(result.current.assets).toHaveLength(1);
    expect(result.current.assets[0]?.name).toBe("Cash");
  });

  it("removes an asset from the ledger and resets filter when its category becomes empty", async () => {
    const { result } = renderAssetsHook([makeAsset({ category: "gold" })]);
    await waitFor(() => expect(result.current.assets).toHaveLength(1));

    act(() => {
      result.current.setFilter("gold");
    });
    expect(result.current.filter).toBe("gold");

    await act(async () => {
      await result.current.removeAsset("a-1");
    });
    expect(result.current.assets).toHaveLength(0);
    expect(result.current.filter).toBe("all");
  });

  it("rejects impossible AD calendar dates like 2027-02-31", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
    const { result } = renderAssetsHook();
    await waitFor(() => expect(result.current.error).toBeNull());

    let ok = true;
    await act(async () => {
      ok = await result.current.addAsset({
        name: "Cash",
        category: "cash",
        valueRaw: "500",
        dateRaw: "2027-02-31",
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("Enter a valid AD date (YYYY-MM-DD).");
  });

  it("keeps loaded assets when a focus refresh fails", async () => {
    const assetRepository = createMemoryAssetRepository([makeAsset()]);
    const hisabRepository = createMemoryHisabRepository();
    const listSpy = vi.spyOn(assetRepository, "listAssets");

    const { result } = renderHook(() => useAssets({ assetRepository, hisabRepository }));
    await waitFor(() => expect(result.current.assets).toHaveLength(1));

    listSpy.mockRejectedValueOnce(new Error("OPFS read error"));
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });

    await waitFor(() => expect(result.current.error).toBe("Could not load assets."));
    expect(result.current.assets).toHaveLength(1);
  });

  it("handles Hisab failure, combined failure, and keeps previous Hisab on refresh error", async () => {
    const assetRepository = createMemoryAssetRepository([makeAsset()]);
    const hisabRepository = createMemoryHisabRepository([makeHisab({ amount: 700 })]);
    const listAssetsSpy = vi.spyOn(assetRepository, "listAssets");
    const listHisabSpy = vi.spyOn(hisabRepository, "listEntries");

    const { result } = renderHook(() => useAssets({ assetRepository, hisabRepository }));
    await waitFor(() => expect(result.current.hisab.toReceive).toBe(700));

    listHisabSpy.mockRejectedValueOnce(new Error("hisab down"));
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    await waitFor(() => expect(result.current.error).toBe("Could not load Hisab receivables."));
    expect(result.current.hisab.toReceive).toBe(700);
    expect(result.current.assets).toHaveLength(1);

    listAssetsSpy.mockRejectedValueOnce(new Error("assets down"));
    listHisabSpy.mockRejectedValueOnce(new Error("hisab down"));
    act(() => {
      window.dispatchEvent(new Event("focus"));
    });
    await waitFor(() =>
      expect(result.current.error).toBe("Could not load assets and Hisab balances."),
    );
  });

  it("skips refresh when document is hidden and refreshes when visible again", async () => {
    const assetRepository = createMemoryAssetRepository();
    const hisabRepository = createMemoryHisabRepository();
    const listHisabSpy = vi.spyOn(hisabRepository, "listEntries");
    const visibilityDescriptor = Object.getOwnPropertyDescriptor(document, "visibilityState");

    const { result } = renderHook(() => useAssets({ assetRepository, hisabRepository }));
    await waitFor(() => expect(listHisabSpy).toHaveBeenCalledTimes(1));

    Object.defineProperty(document, "visibilityState", { value: "hidden", configurable: true });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(listHisabSpy).toHaveBeenCalledTimes(1);

    await hisabRepository.createEntry({
      person: "Maya",
      direction: "lent",
      amount: 450,
      date: "2027-01-01",
      note: "",
    });

    Object.defineProperty(document, "visibilityState", { value: "visible", configurable: true });
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    await waitFor(() => expect(result.current.hisab.toReceive).toBe(450));

    if (visibilityDescriptor) {
      Object.defineProperty(document, "visibilityState", visibilityDescriptor);
    }
  });

  it("updates calendar system and number format when preferences change", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
    const { result } = renderAssetsHook();
    await waitFor(() => expect(result.current.error).toBeNull());
    expect(result.current.calendarSystem).toBe("ad");
    expect(result.current.numberFormat).toBe("nepal");

    act(() => {
      window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "bs");
      window.localStorage.setItem(NUMBER_FORMAT_STORAGE_KEY, "intl");
      notifyPreferencesChanged();
    });

    await waitFor(() => expect(result.current.calendarSystem).toBe("bs"));
    expect(result.current.numberFormat).toBe("intl");
  });

  it("converts valid BS dates to AD ISO and reports save/delete errors", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "bs");
    const assetRepository = createMemoryAssetRepository();
    const hisabRepository = createMemoryHisabRepository();
    const createSpy = vi.spyOn(assetRepository, "createAsset");
    const removeSpy = vi.spyOn(assetRepository, "removeAsset");

    const { result } = renderHook(() => useAssets({ assetRepository, hisabRepository }));
    await waitFor(() => expect(result.current.error).toBeNull());

    let ok = false;
    await act(async () => {
      ok = await result.current.addAsset({
        name: "Land plot",
        category: "land",
        valueRaw: "100000",
        dateRaw: "2083-09-17",
        note: "Kathmandu",
      });
    });
    expect(ok).toBe(true);
    expect(result.current.assets[0]?.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    createSpy.mockRejectedValueOnce(new Error("write failed"));
    await act(async () => {
      ok = await result.current.addAsset({
        name: "Fail item",
        category: "cash",
        valueRaw: "100",
        dateRaw: "2083-09-17",
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("Could not save asset.");

    const existingId = result.current.assets[0]?.id ?? "";
    removeSpy.mockRejectedValueOnce(new Error("delete failed"));
    await act(async () => {
      await result.current.removeAsset(existingId);
    });
    expect(result.current.error).toBe("Could not delete asset.");
    expect(result.current.assets).toHaveLength(1);
  });
});
