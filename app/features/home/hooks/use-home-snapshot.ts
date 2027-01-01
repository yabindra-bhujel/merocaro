import { useEffect, useMemo, useState } from "react";

import type { BudgetRepository } from "~/features/finance/budget/data/budget-repository";
import { createSqliteBudgetRepository } from "~/features/finance/budget/data/sqlite-budget-repository";
import type { HisabRepository } from "~/features/finance/budget/hisab/data/hisab-repository";
import { createSqliteHisabRepository } from "~/features/finance/budget/hisab/data/sqlite-hisab-repository";
import type { HisabEntry } from "~/features/finance/budget/hisab/types";
import type { BudgetEntry } from "~/features/finance/budget/types";
import { readSavedNumberFormat, type CurrencyNumberFormat } from "~/lib/currency";
import type { InvoiceRepository } from "~/features/billing/invoicing/data/invoice-repository";
import { createSqliteInvoiceRepository } from "~/features/billing/invoicing/data/sqlite-invoice-repository";
import type { BusinessDocument } from "~/features/billing/invoicing/types";
import {
  getLocalTodayIso,
  readSavedCalendarSystem,
  type CalendarSystemPreference,
} from "~/lib/nepali-date";
import { subscribeToPreferences } from "~/lib/preferences";

import { buildHomeSnapshot } from "../utils/home-snapshot";

export interface HomeSnapshotRepositories {
  invoiceRepository?: InvoiceRepository;
  budgetRepository?: BudgetRepository;
  hisabRepository?: HisabRepository;
}

let cachedInvoiceRepository: InvoiceRepository | null = null;
let cachedBudgetRepository: BudgetRepository | null = null;
let cachedHisabRepository: HisabRepository | null = null;

function getDefaultInvoiceRepository(): InvoiceRepository {
  if (!cachedInvoiceRepository) {
    cachedInvoiceRepository = createSqliteInvoiceRepository();
  }
  return cachedInvoiceRepository;
}

function getDefaultBudgetRepository(): BudgetRepository {
  if (!cachedBudgetRepository) {
    cachedBudgetRepository = createSqliteBudgetRepository();
  }
  return cachedBudgetRepository;
}

function getDefaultHisabRepository(): HisabRepository {
  if (!cachedHisabRepository) {
    cachedHisabRepository = createSqliteHisabRepository();
  }
  return cachedHisabRepository;
}

export function useHomeSnapshot(repositories: HomeSnapshotRepositories = {}) {
  const invoiceRepository = useMemo(
    () => repositories.invoiceRepository ?? getDefaultInvoiceRepository(),
    [repositories.invoiceRepository],
  );
  const budgetRepository = useMemo(
    () => repositories.budgetRepository ?? getDefaultBudgetRepository(),
    [repositories.budgetRepository],
  );
  const hisabRepository = useMemo(
    () => repositories.hisabRepository ?? getDefaultHisabRepository(),
    [repositories.hisabRepository],
  );

  const todayIso = useMemo(() => getLocalTodayIso(), []);
  const [calendarSystem, setCalendarSystem] = useState<CalendarSystemPreference>(() =>
    readSavedCalendarSystem(),
  );
  const [numberFormat, setNumberFormat] = useState<CurrencyNumberFormat>(() =>
    readSavedNumberFormat(),
  );
  const [documents, setDocuments] = useState<BusinessDocument[]>([]);
  const [budgetEntries, setBudgetEntries] = useState<BudgetEntry[]>([]);
  const [budgetLimits, setBudgetLimits] = useState<Record<string, number>>({});
  const [hisabEntries, setHisabEntries] = useState<HisabEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return subscribeToPreferences(() => {
      setCalendarSystem(readSavedCalendarSystem());
      setNumberFormat(readSavedNumberFormat());
    });
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      const [invoiceResult, budgetResult, hisabResult] = await Promise.allSettled([
        invoiceRepository.list(),
        Promise.all([budgetRepository.listEntries(), budgetRepository.listBudgetLimits()]),
        hisabRepository.listEntries(),
      ]);

      if (!active) {
        return;
      }

      setDocuments(invoiceResult.status === "fulfilled" ? invoiceResult.value : []);
      setBudgetEntries(budgetResult.status === "fulfilled" ? budgetResult.value[0] : []);
      setBudgetLimits(budgetResult.status === "fulfilled" ? budgetResult.value[1] : {});
      setHisabEntries(hisabResult.status === "fulfilled" ? hisabResult.value : []);
      const anyRejected =
        invoiceResult.status === "rejected" ||
        budgetResult.status === "rejected" ||
        hisabResult.status === "rejected";
      const allRejected =
        invoiceResult.status === "rejected" &&
        budgetResult.status === "rejected" &&
        hisabResult.status === "rejected";

      if (allRejected) {
        setError("Failed to load workspace overview");
      } else if (anyRejected) {
        setError("Some workspace data could not be loaded");
      } else {
        setError(null);
      }
      setIsLoading(false);
    }

    void load();

    return () => {
      active = false;
    };
  }, [invoiceRepository, budgetRepository, hisabRepository]);

  const snapshot = useMemo(
    () =>
      buildHomeSnapshot({
        todayIso,
        calendarSystem,
        documents,
        budgetEntries,
        budgetLimits,
        hisabEntries,
      }),
    [todayIso, calendarSystem, documents, budgetEntries, budgetLimits, hisabEntries],
  );

  return { snapshot, numberFormat, isLoading, error };
}
