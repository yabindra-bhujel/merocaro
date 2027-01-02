import { useCallback, useEffect, useMemo, useState } from "react";

import { subscribeToPreferences } from "~/lib/preferences";

import type { HisabRepository } from "../../budget/hisab/data/hisab-repository";
import { createSqliteHisabRepository } from "../../budget/hisab/data/sqlite-hisab-repository";
import type { HisabEntry, HisabTotals } from "../../budget/hisab/types";
import { calculateHisabTotals } from "../../budget/hisab/utils/hisab-summary";
import {
  getLocalTodayIso,
  parseBsDateToAdIso,
  readBudgetCalendarSystem,
} from "../../budget/utils/budget-date";
import { parseAmountInput, readSavedNumberFormat } from "~/lib/currency";
import type { AssetRepository } from "../data/asset-repository";
import { createSqliteAssetRepository } from "../data/sqlite-asset-repository";
import type { Asset, AssetCategory, AssetKind } from "../types";
import {
  calculateAssetTotals,
  combineAssetNetWorth,
  EMPTY_HISAB_TOTALS,
} from "../utils/asset-summary";

export interface AddAssetDraft {
  kind?: AssetKind;
  name: string;
  category: AssetCategory;
  valueRaw: string;
  dateRaw: string;
  note: string;
}

export type AssetFilter = "all" | "liabilities" | AssetCategory;

export interface UseAssetsOptions {
  assetRepository?: AssetRepository;
  hisabRepository?: HisabRepository;
}

let cachedDefaultAssetRepository: AssetRepository | null = null;
let cachedDefaultHisabRepository: HisabRepository | null = null;

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function isValidIsoDate(iso: string): boolean {
  if (!ISO_DATE_RE.test(iso)) {
    return false;
  }
  const [year, month, day] = iso.split("-").map(Number);
  const parsed = new Date(year, month - 1, day);
  return (
    parsed.getFullYear() === year && parsed.getMonth() === month - 1 && parsed.getDate() === day
  );
}

function getDefaultAssetRepository(): AssetRepository {
  if (!cachedDefaultAssetRepository) {
    cachedDefaultAssetRepository = createSqliteAssetRepository();
  }
  return cachedDefaultAssetRepository;
}

function getDefaultHisabRepository(): HisabRepository {
  if (!cachedDefaultHisabRepository) {
    cachedDefaultHisabRepository = createSqliteHisabRepository();
  }
  return cachedDefaultHisabRepository;
}

export function useAssets(options: UseAssetsOptions = {}) {
  const assetRepository = useMemo(
    () => options.assetRepository ?? getDefaultAssetRepository(),
    [options.assetRepository],
  );
  const hisabRepository = useMemo(
    () => options.hisabRepository ?? getDefaultHisabRepository(),
    [options.hisabRepository],
  );
  const todayIso = useMemo(() => getLocalTodayIso(), []);
  const [calendarSystem, setCalendarSystem] = useState(() => readBudgetCalendarSystem());
  const [numberFormat, setNumberFormat] = useState(() => readSavedNumberFormat());
  const [assets, setAssets] = useState<Asset[]>([]);
  const [hisab, setHisab] = useState<HisabTotals>(EMPTY_HISAB_TOTALS);
  const [hisabReceivables, setHisabReceivables] = useState<HisabEntry[]>([]);
  const [hisabPayables, setHisabPayables] = useState<HisabEntry[]>([]);
  const [filter, setFilter] = useState<AssetFilter>("all");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return subscribeToPreferences(() => {
      setCalendarSystem(readBudgetCalendarSystem());
      setNumberFormat(readSavedNumberFormat());
    });
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      const [assetResult, hisabResult] = await Promise.allSettled([
        assetRepository.listAssets(),
        hisabRepository.listEntries(),
      ]);

      if (!active) {
        return;
      }

      if (assetResult.status === "fulfilled") {
        setAssets(assetResult.value);
      }

      if (hisabResult.status === "fulfilled") {
        const receivables = hisabResult.value.filter(
          (entry) => !entry.settled && entry.direction === "lent",
        );
        const payables = hisabResult.value.filter(
          (entry) => !entry.settled && entry.direction === "borrowed",
        );
        setHisab(calculateHisabTotals(hisabResult.value));
        setHisabReceivables(receivables);
        setHisabPayables(payables);
      }

      if (assetResult.status === "rejected" && hisabResult.status === "rejected") {
        setError("Could not load assets and Hisab balances.");
      } else if (assetResult.status === "rejected") {
        setError("Could not load assets.");
      } else if (hisabResult.status === "rejected") {
        setError("Could not load Hisab receivables.");
      } else {
        setError(null);
      }
    }

    function refreshIfVisible() {
      if (typeof document !== "undefined" && document.visibilityState === "hidden") {
        return;
      }
      void load();
    }

    void load();

    if (typeof window === "undefined") {
      return () => {
        active = false;
      };
    }

    window.addEventListener("focus", refreshIfVisible);
    document.addEventListener("visibilitychange", refreshIfVisible);
    return () => {
      active = false;
      window.removeEventListener("focus", refreshIfVisible);
      document.removeEventListener("visibilitychange", refreshIfVisible);
    };
  }, [assetRepository, hisabRepository]);

  const totals = useMemo(() => calculateAssetTotals(assets), [assets]);
  const grossAssetsTotal = useMemo(
    () => combineAssetNetWorth(totals.totalAssets, hisab.toReceive),
    [totals.totalAssets, hisab.toReceive],
  );
  const totalLiabilitiesWithHisab = useMemo(
    () => totals.totalLiabilities + hisab.toPay,
    [totals.totalLiabilities, hisab.toPay],
  );
  const combinedNetWorth = useMemo(
    () =>
      combineAssetNetWorth(
        totals.totalAssets,
        hisab.toReceive,
        totals.totalLiabilities,
        hisab.toPay,
      ),
    [totals.totalAssets, hisab.toReceive, totals.totalLiabilities, hisab.toPay],
  );

  const effectiveFilter = useMemo<AssetFilter>(() => {
    if (filter === "all") {
      return "all";
    }
    if (filter === "liabilities") {
      return totals.liabilityCount + hisabPayables.length > 0 ? "liabilities" : "all";
    }
    return totals.byCategory.some((item) => item.category === filter && item.count > 0)
      ? filter
      : "all";
  }, [filter, totals.byCategory, totals.liabilityCount, hisabPayables.length]);

  const visibleAssets = useMemo(() => {
    if (effectiveFilter === "all") {
      return assets;
    }
    if (effectiveFilter === "liabilities") {
      return assets.filter((asset) => asset.kind === "liability");
    }
    return assets.filter(
      (asset) => asset.kind !== "liability" && asset.category === effectiveFilter,
    );
  }, [assets, effectiveFilter]);

  const visibleTotals = useMemo(() => calculateAssetTotals(visibleAssets), [visibleAssets]);

  const addAsset = useCallback(
    async (draft: AddAssetDraft): Promise<boolean> => {
      const name = draft.name.trim();
      if (!name) {
        setError("Enter an asset name.");
        return false;
      }

      const value = parseAmountInput(draft.valueRaw);
      if (value === null) {
        setError("Enter a valid amount.");
        return false;
      }

      const adDate =
        calendarSystem === "bs" ? parseBsDateToAdIso(draft.dateRaw) : draft.dateRaw.trim();
      if (!adDate || !isValidIsoDate(adDate)) {
        setError(`Enter a valid ${calendarSystem.toUpperCase()} date (YYYY-MM-DD).`);
        return false;
      }

      try {
        setError(null);
        const created = await assetRepository.createAsset({
          kind: draft.kind ?? "asset",
          name,
          category: draft.category,
          value,
          date: adDate,
          note: draft.note.trim(),
        });
        setAssets((prev) =>
          [...prev, created].sort((a, b) => b.value - a.value || b.date.localeCompare(a.date)),
        );
        return true;
      } catch {
        setError("Could not save asset.");
        return false;
      }
    },
    [assetRepository, calendarSystem],
  );

  const removeAsset = useCallback(
    async (id: string): Promise<void> => {
      try {
        setError(null);
        await assetRepository.removeAsset(id);
        setAssets((prev) => prev.filter((asset) => asset.id !== id));
      } catch {
        setError("Could not delete asset.");
      }
    },
    [assetRepository],
  );

  return {
    todayIso,
    calendarSystem,
    numberFormat,
    totals,
    visibleTotals,
    grossAssetsTotal,
    totalLiabilitiesWithHisab,
    combinedNetWorth,
    hisab,
    hisabReceivables,
    hisabPayables,
    hisabReceiveCount: hisabReceivables.length,
    hisabPayCount: hisabPayables.length,
    assets,
    visibleAssets,
    filter: effectiveFilter,
    setFilter,
    error,
    addAsset,
    removeAsset,
  };
}
