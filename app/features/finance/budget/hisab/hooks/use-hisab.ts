import { useCallback, useEffect, useMemo, useState } from "react";

import {
  getLocalTodayIso,
  parseBsDateToAdIso,
  readBudgetCalendarSystem,
} from "../../utils/budget-date";
import {
  parseAmountInput,
  readSavedNumberFormat,
} from "../../utils/budget-format";
import type { HisabRepository } from "../data/hisab-repository";
import { createSqliteHisabRepository } from "../data/sqlite-hisab-repository";
import type { HisabDirection, HisabEntry } from "../types";
import { calculateHisabTotals } from "../utils/hisab-summary";

export interface AddHisabDraft {
  person: string;
  direction: HisabDirection;
  amountRaw: string;
  dateRaw: string;
  note: string;
}

let cachedDefaultRepository: HisabRepository | null = null;

function getDefaultRepository(): HisabRepository {
  if (!cachedDefaultRepository) {
    cachedDefaultRepository = createSqliteHisabRepository();
  }
  return cachedDefaultRepository;
}

/**
 * Manages Hisab state, input validation, and persistence behind the
 * `HisabRepository` contract so `HisabView` stays focused on presentation.
 */
export function useHisab(repository?: HisabRepository) {
  const activeRepository = repository ?? getDefaultRepository();
  const todayIso = useMemo(() => getLocalTodayIso(), []);
  const [calendarSystem] = useState(() => readBudgetCalendarSystem());
  const [numberFormat] = useState(() => readSavedNumberFormat());

  const [entries, setEntries] = useState<HisabEntry[]>([]);
  const [showSettled, setShowSettled] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    activeRepository
      .listEntries()
      .then((loaded) => {
        if (active) {
          setEntries(loaded);
        }
      })
      .catch(() => {
        if (active) {
          setError("Could not load Hisab entries.");
        }
      });
    return () => {
      active = false;
    };
  }, [activeRepository]);

  const totals = useMemo(() => calculateHisabTotals(entries), [entries]);

  const visibleEntries = useMemo(
    () => (showSettled ? entries : entries.filter((entry) => !entry.settled)),
    [entries, showSettled],
  );

  const addEntry = useCallback(
    async (draft: AddHisabDraft): Promise<boolean> => {
      const person = draft.person.trim();
      if (!person) {
        setError("Enter a person's name.");
        return false;
      }

      const amount = parseAmountInput(draft.amountRaw);
      if (amount === null || amount <= 0) {
        setError("Enter a positive amount.");
        return false;
      }

      const adDate =
        calendarSystem === "bs"
          ? parseBsDateToAdIso(draft.dateRaw)
          : draft.dateRaw.trim();
      if (!adDate || !/^\d{4}-\d{2}-\d{2}$/.test(adDate)) {
        setError(
          `Enter a valid ${calendarSystem.toUpperCase()} date (YYYY-MM-DD).`,
        );
        return false;
      }

      try {
        setError(null);
        const created = await activeRepository.createEntry({
          person,
          direction: draft.direction,
          amount,
          date: adDate,
          note: draft.note.trim(),
        });
        setEntries((prev) => [created, ...prev]);
        return true;
      } catch {
        setError("Could not save entry.");
        return false;
      }
    },
    [activeRepository, calendarSystem],
  );

  const toggleSettled = useCallback(
    async (entry: HisabEntry): Promise<void> => {
      try {
        setError(null);
        const updated = await activeRepository.setSettled(
          entry.id,
          !entry.settled,
        );
        setEntries((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item)),
        );
      } catch {
        setError("Could not update settlement status.");
      }
    },
    [activeRepository],
  );

  const removeEntry = useCallback(
    async (id: string): Promise<void> => {
      try {
        setError(null);
        await activeRepository.removeEntry(id);
        setEntries((prev) => prev.filter((item) => item.id !== id));
      } catch {
        setError("Could not delete entry.");
      }
    },
    [activeRepository],
  );

  return {
    todayIso,
    calendarSystem,
    numberFormat,
    totals,
    visibleEntries,
    showSettled,
    setShowSettled,
    error,
    addEntry,
    toggleSettled,
    removeEntry,
  };
}
