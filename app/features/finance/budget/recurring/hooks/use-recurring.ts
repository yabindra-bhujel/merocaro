import { useCallback, useEffect, useMemo, useState } from "react";

import type { BudgetRepository } from "../../data/budget-repository";
import { createSqliteBudgetRepository } from "../../data/sqlite-budget-repository";
import {
  formatPeriodKey,
  formatPeriodLabel,
  getLocalTodayIso,
  getPeriodForDate,
  readBudgetCalendarSystem,
} from "../../utils/budget-date";
import {
  parseAmountInput,
  readSavedNumberFormat,
} from "../../utils/budget-format";
import type { RecurringRepository } from "../data/recurring-repository";
import { createSqliteRecurringRepository } from "../data/sqlite-recurring-repository";
import type { RecurringItem } from "../types";
import { resolveRecurringDateAdIso } from "../utils/recurring-date";

export interface AddRecurringDraft {
  title: string;
  category: string;
  amountRaw: string;
  note: string;
}

type ExpenseWriter = Pick<BudgetRepository, "createEntry">;

let cachedRecurringRepo: RecurringRepository | null = null;
let cachedExpenseWriter: ExpenseWriter | null = null;

function getDefaultRecurringRepo(): RecurringRepository {
  if (!cachedRecurringRepo) {
    cachedRecurringRepo = createSqliteRecurringRepository();
  }
  return cachedRecurringRepo;
}

function getDefaultExpenseWriter(): ExpenseWriter {
  if (!cachedExpenseWriter) {
    cachedExpenseWriter = createSqliteBudgetRepository();
  }
  return cachedExpenseWriter;
}

/**
 * Manages recurring templates, per-period apply tracking, and copying items
 * into monthly Expenses through narrow injected repository contracts.
 */
export function useRecurring(
  recurringRepository?: RecurringRepository,
  expenseWriter?: ExpenseWriter,
) {
  const activeRecurringRepo = recurringRepository ?? getDefaultRecurringRepo();
  const activeExpenseWriter = expenseWriter ?? getDefaultExpenseWriter();
  const todayIso = useMemo(() => getLocalTodayIso(), []);
  const [calendarSystem] = useState(() => readBudgetCalendarSystem());
  const [numberFormat] = useState(() => readSavedNumberFormat());

  const currentPeriod = useMemo(
    () => getPeriodForDate(todayIso, calendarSystem),
    [todayIso, calendarSystem],
  );
  const currentPeriodKey = formatPeriodKey(currentPeriod, calendarSystem);
  const currentPeriodLabel = formatPeriodLabel(currentPeriod, calendarSystem);

  const [items, setItems] = useState<RecurringItem[]>([]);
  const [appliedIds, setAppliedIds] = useState<Set<string>>(new Set());
  const [applyingId, setApplyingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([
      activeRecurringRepo.listItems(),
      activeRecurringRepo.listAppliedIds(currentPeriodKey),
    ])
      .then(([loadedItems, loadedApplied]) => {
        if (active) {
          setItems(loadedItems);
          setAppliedIds(new Set(loadedApplied));
        }
      })
      .catch(() => {
        if (active) {
          setError("Could not load recurring expenses.");
        }
      });
    return () => {
      active = false;
    };
  }, [activeRecurringRepo, currentPeriodKey]);

  const activeMonthlyTotal = useMemo(
    () =>
      items
        .filter((item) => item.active)
        .reduce((sum, item) => sum + item.amount, 0),
    [items],
  );

  const pendingCount = useMemo(
    () =>
      items.filter((item) => item.active && !appliedIds.has(item.id)).length,
    [items, appliedIds],
  );

  const addItem = useCallback(
    async (draft: AddRecurringDraft): Promise<boolean> => {
      const title = draft.title.trim();
      if (!title) {
        setError("Enter a title.");
        return false;
      }

      const amount = parseAmountInput(draft.amountRaw);
      if (amount === null || amount <= 0) {
        setError("Enter a positive amount.");
        return false;
      }

      try {
        setError(null);
        const created = await activeRecurringRepo.createItem({
          title,
          category: draft.category,
          amount,
          dayOfMonth: 1,
          note: draft.note.trim(),
        });
        setItems((prev) => [created, ...prev]);
        return true;
      } catch {
        setError("Could not save recurring expense.");
        return false;
      }
    },
    [activeRecurringRepo],
  );

  const applyOne = useCallback(
    async (item: RecurringItem): Promise<void> => {
      if (appliedIds.has(item.id) || applyingId) {
        return;
      }
      try {
        setError(null);
        setApplyingId(item.id);
        const date = resolveRecurringDateAdIso(
          item.dayOfMonth,
          currentPeriod,
          calendarSystem,
        );
        await activeExpenseWriter.createEntry({
          date,
          title: item.title,
          category: item.category,
          amount: item.amount,
          note: item.note || "Recurring expense",
        });
        await activeRecurringRepo.markApplied(item.id, currentPeriodKey);
        setAppliedIds((prev) => new Set(prev).add(item.id));
      } catch {
        setError("Could not apply recurring expense to Expenses.");
      } finally {
        setApplyingId(null);
      }
    },
    [
      activeExpenseWriter,
      activeRecurringRepo,
      appliedIds,
      applyingId,
      calendarSystem,
      currentPeriod,
      currentPeriodKey,
    ],
  );

  const applyAllPending = useCallback(async (): Promise<void> => {
    const pending = items.filter(
      (item) => item.active && !appliedIds.has(item.id),
    );
    for (const item of pending) {
      // Sequential writes keep OPFS SQLite operations ordered and predictable.
      await applyOne(item);
    }
  }, [items, appliedIds, applyOne]);

  const toggleActive = useCallback(
    async (item: RecurringItem): Promise<void> => {
      try {
        setError(null);
        const updated = await activeRecurringRepo.setActive(
          item.id,
          !item.active,
        );
        setItems((prev) =>
          prev.map((current) =>
            current.id === updated.id ? updated : current,
          ),
        );
      } catch {
        setError("Could not update item status.");
      }
    },
    [activeRecurringRepo],
  );

  const removeItem = useCallback(
    async (id: string): Promise<void> => {
      try {
        setError(null);
        await activeRecurringRepo.removeItem(id);
        setItems((prev) => prev.filter((item) => item.id !== id));
        setAppliedIds((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      } catch {
        setError("Could not delete recurring expense.");
      }
    },
    [activeRecurringRepo],
  );

  return {
    numberFormat,
    currentPeriodLabel,
    items,
    appliedIds,
    applyingId,
    activeMonthlyTotal,
    pendingCount,
    error,
    addItem,
    applyOne,
    applyAllPending,
    toggleActive,
    removeItem,
  };
}
