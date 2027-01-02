import { useCallback, useEffect, useMemo, useState } from "react";

import type { InvoiceRepository } from "~/features/billing/invoicing/data/invoice-repository";
import { createSqliteInvoiceRepository } from "~/features/billing/invoicing/data/sqlite-invoice-repository";
import type { BusinessDocument } from "~/features/billing/invoicing/types";
import type { RentRepository } from "~/features/billing/rent/data/rent-repository";
import { createSqliteRentRepository } from "~/features/billing/rent/data/sqlite-rent-repository";
import type { RentCharge, RentPayment, RentTenancy } from "~/features/billing/rent/types";
import type { CalendarEventRepository } from "~/features/date-tools/calendar/data/calendar-event-repository";
import { createSqliteCalendarEventRepository } from "~/features/date-tools/calendar/data/sqlite-calendar-event-repository";
import type { CalendarEvent } from "~/features/date-tools/calendar/types";
import type { AssetRepository } from "~/features/finance/assets/data/asset-repository";
import { createSqliteAssetRepository } from "~/features/finance/assets/data/sqlite-asset-repository";
import type { Asset } from "~/features/finance/assets/types";
import type { BudgetRepository } from "~/features/finance/budget/data/budget-repository";
import { createSqliteBudgetRepository } from "~/features/finance/budget/data/sqlite-budget-repository";
import type { HisabRepository } from "~/features/finance/budget/hisab/data/hisab-repository";
import { createSqliteHisabRepository } from "~/features/finance/budget/hisab/data/sqlite-hisab-repository";
import type { HisabEntry } from "~/features/finance/budget/hisab/types";
import type { RecurringRepository } from "~/features/finance/budget/recurring/data/recurring-repository";
import { createSqliteRecurringRepository } from "~/features/finance/budget/recurring/data/sqlite-recurring-repository";
import type { RecurringItem } from "~/features/finance/budget/recurring/types";
import type { BudgetEntry } from "~/features/finance/budget/types";
import {
  formatPeriodKey,
  getPeriodForDate,
  shiftPeriod,
} from "~/features/finance/budget/utils/budget-date";
import { readSavedNumberFormat, type CurrencyNumberFormat } from "~/lib/currency";
import {
  getLocalTodayIso,
  readSavedCalendarSystem,
  type CalendarSystemPreference,
} from "~/lib/nepali-date";
import { subscribeToPreferences } from "~/lib/preferences";
import { subscribeToWorkspaceDataChanges } from "~/lib/workspace-events";

import { buildHomeSnapshot } from "../utils/home-snapshot";

export interface HomeSnapshotRepositories {
  invoiceRepository?: InvoiceRepository;
  budgetRepository?: BudgetRepository;
  hisabRepository?: HisabRepository;
  assetRepository?: AssetRepository;
  rentRepository?: RentRepository;
  recurringRepository?: RecurringRepository;
  calendarEventRepository?: CalendarEventRepository;
}

let cachedInvoiceRepository: InvoiceRepository | null = null;
let cachedBudgetRepository: BudgetRepository | null = null;
let cachedHisabRepository: HisabRepository | null = null;
let cachedAssetRepository: AssetRepository | null = null;
let cachedRentRepository: RentRepository | null = null;
let cachedRecurringRepository: RecurringRepository | null = null;
let cachedCalendarEventRepository: CalendarEventRepository | null = null;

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

function getDefaultAssetRepository(): AssetRepository {
  if (!cachedAssetRepository) {
    cachedAssetRepository = createSqliteAssetRepository();
  }
  return cachedAssetRepository;
}

function getDefaultRentRepository(): RentRepository {
  if (!cachedRentRepository) {
    cachedRentRepository = createSqliteRentRepository();
  }
  return cachedRentRepository;
}

function getDefaultRecurringRepository(): RecurringRepository {
  if (!cachedRecurringRepository) {
    cachedRecurringRepository = createSqliteRecurringRepository();
  }
  return cachedRecurringRepository;
}

function getDefaultCalendarEventRepository(): CalendarEventRepository {
  if (!cachedCalendarEventRepository) {
    cachedCalendarEventRepository = createSqliteCalendarEventRepository();
  }
  return cachedCalendarEventRepository;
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
  const assetRepository = useMemo(
    () => repositories.assetRepository ?? getDefaultAssetRepository(),
    [repositories.assetRepository],
  );
  const rentRepository = useMemo(
    () => repositories.rentRepository ?? getDefaultRentRepository(),
    [repositories.rentRepository],
  );
  const recurringRepository = useMemo(
    () => repositories.recurringRepository ?? getDefaultRecurringRepository(),
    [repositories.recurringRepository],
  );
  const calendarEventRepository = useMemo(
    () => repositories.calendarEventRepository ?? getDefaultCalendarEventRepository(),
    [repositories.calendarEventRepository],
  );

  const todayIso = useMemo(() => getLocalTodayIso(), []);
  const [calendarSystem, setCalendarSystem] = useState<CalendarSystemPreference>(() =>
    readSavedCalendarSystem(),
  );
  const [numberFormat, setNumberFormat] = useState<CurrencyNumberFormat>(() =>
    readSavedNumberFormat(),
  );
  const [reloadToken, setReloadToken] = useState(0);
  const [documents, setDocuments] = useState<BusinessDocument[]>([]);
  const [budgetEntries, setBudgetEntries] = useState<BudgetEntry[]>([]);
  const [budgetLimits, setBudgetLimits] = useState<Record<string, number>>({});
  const [hisabEntries, setHisabEntries] = useState<HisabEntry[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [rentTenancies, setRentTenancies] = useState<RentTenancy[]>([]);
  const [rentPayments, setRentPayments] = useState<RentPayment[]>([]);
  const [rentCharges, setRentCharges] = useState<RentCharge[]>([]);
  const [recurringItems, setRecurringItems] = useState<RecurringItem[]>([]);
  const [appliedRecurringIds, setAppliedRecurringIds] = useState<string[]>([]);
  const [nextAppliedRecurringIds, setNextAppliedRecurringIds] = useState<string[]>([]);
  const [personalEvents, setPersonalEvents] = useState<CalendarEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    setReloadToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    return subscribeToPreferences(() => {
      setCalendarSystem(readSavedCalendarSystem());
      setNumberFormat(readSavedNumberFormat());
    });
  }, []);

  useEffect(() => {
    return subscribeToWorkspaceDataChanges(refresh);
  }, [refresh]);

  useEffect(() => {
    let active = true;
    const currentPeriod = getPeriodForDate(todayIso, calendarSystem);
    const currentPeriodKey = formatPeriodKey(currentPeriod, calendarSystem);
    const nextPeriodKey = formatPeriodKey(shiftPeriod(currentPeriod, 1), calendarSystem);

    async function load() {
      const [
        invoiceResult,
        budgetResult,
        hisabResult,
        assetResult,
        rentResult,
        recurringResult,
        calendarEventsResult,
      ] = await Promise.allSettled([
        invoiceRepository.list(),
        Promise.all([budgetRepository.listEntries(), budgetRepository.listBudgetLimits()]),
        hisabRepository.listEntries(),
        assetRepository.listAssets(),
        Promise.all([
          rentRepository.listTenancies(),
          rentRepository.listPayments(),
          rentRepository.listCharges(),
        ]),
        Promise.all([
          recurringRepository.listItems(),
          recurringRepository.listAppliedIds(currentPeriodKey),
          recurringRepository.listAppliedIds(nextPeriodKey),
        ]),
        calendarEventRepository.listEvents(),
      ]);

      if (!active) {
        return;
      }

      setDocuments(invoiceResult.status === "fulfilled" ? invoiceResult.value : []);
      setBudgetEntries(budgetResult.status === "fulfilled" ? budgetResult.value[0] : []);
      setBudgetLimits(budgetResult.status === "fulfilled" ? budgetResult.value[1] : {});
      setHisabEntries(hisabResult.status === "fulfilled" ? hisabResult.value : []);
      setAssets(assetResult.status === "fulfilled" ? assetResult.value : []);
      setRentTenancies(rentResult.status === "fulfilled" ? rentResult.value[0] : []);
      setRentPayments(rentResult.status === "fulfilled" ? rentResult.value[1] : []);
      setRentCharges(rentResult.status === "fulfilled" ? rentResult.value[2] : []);
      setRecurringItems(recurringResult.status === "fulfilled" ? recurringResult.value[0] : []);
      setAppliedRecurringIds(
        recurringResult.status === "fulfilled" ? recurringResult.value[1] : [],
      );
      setNextAppliedRecurringIds(
        recurringResult.status === "fulfilled" ? recurringResult.value[2] : [],
      );
      setPersonalEvents(
        calendarEventsResult.status === "fulfilled" ? calendarEventsResult.value : [],
      );

      // Use allSettled so a single failing table never hides the rest of the overview.
      const allResults = [
        invoiceResult,
        budgetResult,
        hisabResult,
        assetResult,
        rentResult,
        recurringResult,
        calendarEventsResult,
      ];
      const anyRejected = allResults.some((result) => result.status === "rejected");
      const allRejected = allResults.every((result) => result.status === "rejected");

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
  }, [
    invoiceRepository,
    budgetRepository,
    hisabRepository,
    assetRepository,
    rentRepository,
    recurringRepository,
    calendarEventRepository,
    todayIso,
    calendarSystem,
    reloadToken,
  ]);

  const snapshot = useMemo(
    () =>
      buildHomeSnapshot({
        todayIso,
        calendarSystem,
        documents,
        budgetEntries,
        budgetLimits,
        hisabEntries,
        assets,
        rentTenancies,
        rentPayments,
        rentCharges,
        recurringItems,
        appliedRecurringIds,
        nextAppliedRecurringIds,
        personalEvents,
      }),
    [
      todayIso,
      calendarSystem,
      documents,
      budgetEntries,
      budgetLimits,
      hisabEntries,
      assets,
      rentTenancies,
      rentPayments,
      rentCharges,
      recurringItems,
      appliedRecurringIds,
      nextAppliedRecurringIds,
      personalEvents,
    ],
  );

  return { snapshot, calendarSystem, numberFormat, isLoading, error, refresh };
}
