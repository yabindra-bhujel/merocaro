import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { BudgetRepository } from "../data/budget-repository";
import { createSqliteBudgetRepository } from "../data/sqlite-budget-repository";
import type {
  BudgetCalendarSystem,
  BudgetEntry,
  BudgetEntryInput,
  BudgetFilters,
  BudgetNumberFormat,
  BudgetPeriod,
} from "../types";
import {
  CALENDAR_SYSTEM_STORAGE_KEY,
  formatPeriodKey,
  getDefaultDateForPeriod,
  getLocalTodayIso,
  getPeriodForDate,
  isDateInPeriod,
  readBudgetCalendarSystem,
  shiftPeriod,
} from "../utils/budget-date";
import {
  calculateSummary,
  filterBudgetEntries,
} from "../utils/budget-format";

const NUMBER_FORMAT_STORAGE_KEY = "slate.budget.numberFormat";

const DEFAULT_FILTERS: BudgetFilters = {
  query: "",
  category: "all",
};

function sortEntries(entries: readonly BudgetEntry[]): BudgetEntry[] {
  return [...entries].sort(
    (a, b) =>
      a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt),
  );
}

let cachedDefaultRepository: BudgetRepository | null = null;

function getDefaultRepository(): BudgetRepository {
  if (!cachedDefaultRepository) {
    cachedDefaultRepository = createSqliteBudgetRepository();
  }
  return cachedDefaultRepository;
}

function readSavedNumberFormat(): BudgetNumberFormat {
  if (typeof window === "undefined") {
    return "nepal";
  }

  try {
    return window.localStorage.getItem(NUMBER_FORMAT_STORAGE_KEY) === "intl"
      ? "intl"
      : "nepal";
  } catch {
    return "nepal";
  }
}

function saveNumberFormat(format: BudgetNumberFormat): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(NUMBER_FORMAT_STORAGE_KEY, format);
  } catch {
    // Ignore storage write errors.
  }
}

export function useBudget(repository?: BudgetRepository) {
  const activeRepository = repository ?? getDefaultRepository();
  const todayIso = useMemo(() => getLocalTodayIso(), []);

  const [calendarSystem, setCalendarSystem] = useState<BudgetCalendarSystem>(
    () => readBudgetCalendarSystem(),
  );
  const [period, setPeriod] = useState<BudgetPeriod>(() =>
    getPeriodForDate(todayIso, readBudgetCalendarSystem()),
  );
  const [numberFormat, setNumberFormat] = useState<BudgetNumberFormat>(() =>
    readSavedNumberFormat(),
  );
  const [entries, setEntries] = useState<BudgetEntry[]>([]);
  const [budgetLimits, setBudgetLimits] = useState<Record<string, number>>({});
  const [filters, setFilters] = useState<BudgetFilters>(DEFAULT_FILTERS);
  const deferredFilters = useDeferredValue(filters);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    saveNumberFormat(numberFormat);
  }, [numberFormat]);

  useEffect(() => {
    function syncCalendarSystem() {
      const next = readBudgetCalendarSystem();
      if (next !== calendarSystem) {
        setCalendarSystem(next);
        setPeriod(getPeriodForDate(todayIso, next));
      }
    }

    function handleStorage(event: StorageEvent) {
      if (event.key === null || event.key === CALENDAR_SYSTEM_STORAGE_KEY) {
        syncCalendarSystem();
      }
    }

    window.addEventListener("focus", syncCalendarSystem);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener("focus", syncCalendarSystem);
      window.removeEventListener("storage", handleStorage);
    };
  }, [todayIso, calendarSystem]);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        setError(null);
        const [loadedEntries, loadedLimits] = await Promise.all([
          activeRepository.listEntries(),
          activeRepository.listBudgetLimits(),
        ]);
        if (active) {
          setEntries(loadedEntries);
          setBudgetLimits(loadedLimits);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load budget data",
          );
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [activeRepository]);

  const periodKey = useMemo(
    () => formatPeriodKey(period, calendarSystem),
    [period, calendarSystem],
  );

  const currentPeriod = useMemo(
    () => getPeriodForDate(todayIso, calendarSystem),
    [todayIso, calendarSystem],
  );

  const isCurrentPeriod =
    period.year === currentPeriod.year && period.month === currentPeriod.month;

  const periodEntries = useMemo(
    () =>
      entries.filter((entry) =>
        isDateInPeriod(entry.date, period, calendarSystem),
      ),
    [entries, period, calendarSystem],
  );

  const filteredEntries = useMemo(
    () => filterBudgetEntries(periodEntries, deferredFilters),
    [periodEntries, deferredFilters],
  );

  const summary = useMemo(
    () => calculateSummary(periodEntries, budgetLimits[periodKey] ?? null),
    [periodEntries, budgetLimits, periodKey],
  );

  const filteredSummary = useMemo(
    () => calculateSummary(filteredEntries, null),
    [filteredEntries],
  );

  const previousPeriodKey = useMemo(
    () => formatPeriodKey(shiftPeriod(period, -1), calendarSystem),
    [period, calendarSystem],
  );

  const previousBudgetLimit = budgetLimits[previousPeriodKey] ?? null;

  const defaultDate = useMemo(
    () => getDefaultDateForPeriod(period, calendarSystem, todayIso),
    [period, calendarSystem, todayIso],
  );

  const hasActiveFilters =
    filters.query.trim().length > 0 || filters.category !== "all";

  const clearFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const goToPreviousMonth = useCallback(() => {
    setPeriod((prev) => shiftPeriod(prev, -1));
  }, []);

  const goToNextMonth = useCallback(() => {
    setPeriod((prev) => shiftPeriod(prev, 1));
  }, []);

  const goToCurrentMonth = useCallback(() => {
    setPeriod(getPeriodForDate(todayIso, calendarSystem));
  }, [todayIso, calendarSystem]);

  const addEntry = useCallback(
    async (input: BudgetEntryInput): Promise<boolean> => {
      const title = input.title.trim();
      if (!title || !Number.isFinite(input.amount) || input.amount < 0) {
        return false;
      }

      try {
        setError(null);
        const created = await activeRepository.createEntry({
          ...input,
          title,
          note: input.note.trim(),
        });
        setEntries((prev) => sortEntries([...prev, created]));
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to add entry");
        return false;
      }
    },
    [activeRepository],
  );

  const updateEntry = useCallback(
    async (id: string, input: BudgetEntryInput): Promise<boolean> => {
      const title = input.title.trim();
      if (!title || !Number.isFinite(input.amount) || input.amount < 0) {
        return false;
      }

      try {
        setError(null);
        const updated = await activeRepository.updateEntry(id, {
          ...input,
          title,
          note: input.note.trim(),
        });
        setEntries((prev) =>
          sortEntries(prev.map((entry) => (entry.id === id ? updated : entry))),
        );
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to update entry");
        return false;
      }
    },
    [activeRepository],
  );

  const removeEntry = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        setError(null);
        await activeRepository.removeEntry(id);
        setEntries((prev) => prev.filter((entry) => entry.id !== id));
        return true;
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to delete entry");
        return false;
      }
    },
    [activeRepository],
  );

  const saveBudgetLimit = useCallback(
    async (amount: number | null): Promise<boolean> => {
      try {
        setError(null);
        await activeRepository.setBudgetLimit(periodKey, amount);
        setBudgetLimits((prev) => {
          const next = { ...prev };
          if (amount === null || !Number.isFinite(amount) || amount <= 0) {
            delete next[periodKey];
          } else {
            next[periodKey] = Math.round(amount * 100) / 100;
          }
          return next;
        });
        return true;
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to save budget limit",
        );
        return false;
      }
    },
    [activeRepository, periodKey],
  );

  return {
    period,
    periodKey,
    periodEntries,
    filteredEntries,
    summary,
    filteredSummary,
    previousBudgetLimit,
    calendarSystem,
    numberFormat,
    setNumberFormat,
    filters,
    setFilters,
    hasActiveFilters,
    clearFilters,
    defaultDate,
    isCurrentPeriod,
    isLoading,
    error,
    goToPreviousMonth,
    goToNextMonth,
    goToCurrentMonth,
    addEntry,
    updateEntry,
    removeEntry,
    saveBudgetLimit,
  };
}
