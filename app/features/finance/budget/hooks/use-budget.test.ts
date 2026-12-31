import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { BudgetRepository } from "../data/budget-repository";
import type { BudgetEntry, BudgetEntryInput } from "../types";
import { CALENDAR_SYSTEM_STORAGE_KEY } from "../utils/budget-date";
import { NUMBER_FORMAT_STORAGE_KEY } from "../utils/budget-format";
import { useBudget } from "./use-budget";

function createMemoryBudgetRepository(
  initialEntries: BudgetEntry[] = [],
  initialLimits: Record<string, number> = {},
): BudgetRepository {
  const store = new Map<string, BudgetEntry>(
    initialEntries.map((entry) => [entry.id, entry]),
  );
  const limits = { ...initialLimits };
  let seq = initialEntries.length + 1;

  return {
    async listEntries() {
      return [...store.values()];
    },
    async createEntry(input: BudgetEntryInput) {
      const now = new Date(Date.UTC(2026, 11, 31, 0, 0, seq)).toISOString();
      const entry: BudgetEntry = {
        id: `b-${seq++}`,
        date: input.date,
        title: input.title,
        category: input.category,
        amount: input.amount,
        note: input.note,
        createdAt: now,
        updatedAt: now,
      };
      store.set(entry.id, entry);
      return entry;
    },
    async updateEntry(id, input) {
      const current = store.get(id);
      if (!current) {
        throw new Error("Entry not found");
      }
      const updated: BudgetEntry = {
        ...current,
        ...input,
        updatedAt: new Date(Date.UTC(2026, 11, 31, 1, 0, seq++)).toISOString(),
      };
      store.set(id, updated);
      return updated;
    },
    async removeEntry(id) {
      store.delete(id);
    },
    async listBudgetLimits() {
      return { ...limits };
    },
    async setBudgetLimit(periodKey, amount) {
      if (amount === null || !Number.isFinite(amount) || amount <= 0) {
        delete limits[periodKey];
      } else {
        limits[periodKey] = Math.round(amount * 100) / 100;
      }
    },
  };
}

function makeEntry(overrides: Partial<BudgetEntry> = {}): BudgetEntry {
  return {
    id: "b-1",
    date: "2026-12-15",
    title: "Groceries",
    category: "Food",
    amount: 1200,
    note: "Weekly vegetables",
    createdAt: "2026-12-15T00:00:00.000Z",
    updatedAt: "2026-12-15T00:00:00.000Z",
    ...overrides,
  };
}

describe("useBudget", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 11, 31, 12, 0, 0));
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("loads entries and limits, computes period summaries, and persists numberFormat", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
    const repo = createMemoryBudgetRepository(
      [
        makeEntry({ id: "b-1", date: "2026-12-10", amount: 1200 }),
        makeEntry({ id: "b-2", date: "2026-12-20", amount: 800 }),
        makeEntry({ id: "b-3", date: "2026-11-25", amount: 5000 }),
      ],
      { "ad-2026-12": 10000, "ad-2026-11": 9000 },
    );

    const { result } = renderHook(() => useBudget(repo));

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.calendarSystem).toBe("ad");
    expect(result.current.periodKey).toBe("ad-2026-12");
    expect(result.current.isCurrentPeriod).toBe(true);
    expect(result.current.defaultDate).toBe("2026-12-31");
    expect(result.current.periodEntries).toHaveLength(2);
    expect(result.current.summary).toEqual({
      spent: 2000,
      budgetLimit: 10000,
      remaining: 8000,
    });
    expect(result.current.previousBudgetLimit).toBe(9000);

    act(() => {
      result.current.setNumberFormat("intl");
    });
    expect(window.localStorage.getItem(NUMBER_FORMAT_STORAGE_KEY)).toBe("intl");
  });

  it("navigates periods across year boundaries and updates defaultDate and previousBudgetLimit", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
    const repo = createMemoryBudgetRepository([], { "ad-2026-12": 50000 });

    const { result } = renderHook(() => useBudget(repo));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    act(() => {
      result.current.goToNextMonth();
    });
    expect(result.current.period).toEqual({ year: 2027, month: 1 });
    expect(result.current.periodKey).toBe("ad-2027-01");
    expect(result.current.isCurrentPeriod).toBe(false);
    expect(result.current.defaultDate).toBe("2027-01-01");
    expect(result.current.previousBudgetLimit).toBe(50000);

    act(() => {
      result.current.goToPreviousMonth();
      result.current.goToPreviousMonth();
    });
    expect(result.current.period).toEqual({ year: 2026, month: 11 });
    expect(result.current.defaultDate).toBe("2026-11-01");

    act(() => {
      result.current.goToCurrentMonth();
    });
    expect(result.current.periodKey).toBe("ad-2026-12");
    expect(result.current.isCurrentPeriod).toBe(true);
    expect(result.current.defaultDate).toBe("2026-12-31");
  });

  it("syncs calendar system changes from localStorage on storage and focus events", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
    const repo = createMemoryBudgetRepository();

    const { result } = renderHook(() => useBudget(repo));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.periodKey).toBe("ad-2026-12");

    act(() => {
      window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "bs");
      window.dispatchEvent(
        new StorageEvent("storage", { key: CALENDAR_SYSTEM_STORAGE_KEY }),
      );
    });
    expect(result.current.calendarSystem).toBe("bs");
    expect(result.current.periodKey).toBe("bs-2083-09");

    act(() => {
      window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
      window.dispatchEvent(new Event("focus"));
    });
    expect(result.current.calendarSystem).toBe("ad");
    expect(result.current.periodKey).toBe("ad-2026-12");
  });

  it("validates inputs, sorts created/updated entries, and supports entry deletion", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
    const repo = createMemoryBudgetRepository();
    const createSpy = vi.spyOn(repo, "createEntry");

    const { result } = renderHook(() => useBudget(repo));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let ok = true;
    await act(async () => {
      ok = await result.current.addEntry({
        date: "2026-12-10",
        title: "   ",
        category: "Food",
        amount: 100,
        note: "",
      });
    });
    expect(ok).toBe(false);

    await act(async () => {
      ok = await result.current.addEntry({
        date: "2026-12-10",
        title: "Coffee",
        category: "Food",
        amount: -10,
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(createSpy).not.toHaveBeenCalled();

    await act(async () => {
      await result.current.addEntry({
        date: "2026-12-20",
        title: "  Dinner  ",
        category: "Food",
        amount: 800,
        note: "  With team  ",
      });
      await result.current.addEntry({
        date: "2026-12-05",
        title: "Bus",
        category: "Transport",
        amount: 50,
        note: "",
      });
    });

    expect(result.current.periodEntries.map((e) => e.title)).toEqual([
      "Bus",
      "Dinner",
    ]);
    expect(result.current.periodEntries[1].note).toBe("With team");

    const dinnerId = result.current.periodEntries[1].id;
    await act(async () => {
      // Moving Dinner's date earlier should re-sort it to the front.
      ok = await result.current.updateEntry(dinnerId, {
        date: "2026-12-01",
        title: "  Team Dinner  ",
        category: "Food",
        amount: 950,
        note: "  Updated  ",
      });
    });
    expect(ok).toBe(true);
    expect(result.current.periodEntries.map((e) => e.title)).toEqual([
      "Team Dinner",
      "Bus",
    ]);

    await act(async () => {
      ok = await result.current.updateEntry(dinnerId, {
        date: "2026-12-01",
        title: "",
        category: "Food",
        amount: 100,
        note: "",
      });
    });
    expect(ok).toBe(false);

    await act(async () => {
      ok = await result.current.removeEntry(dinnerId);
    });
    expect(ok).toBe(true);
    expect(result.current.periodEntries).toHaveLength(1);
  });

  it("filters entries by query and category and clears filters", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
    const repo = createMemoryBudgetRepository([
      makeEntry({
        id: "b-1",
        title: "Groceries",
        category: "Food",
        amount: 1200,
        note: "Bhatbhateni",
      }),
      makeEntry({
        id: "b-2",
        title: "Internet",
        category: "Bills",
        amount: 1450,
        note: "WorldLink",
      }),
      makeEntry({
        id: "b-3",
        title: "Lunch",
        category: "Food",
        amount: 350,
        note: "Momo",
      }),
    ]);

    const { result } = renderHook(() => useBudget(repo));
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.hasActiveFilters).toBe(false);

    act(() => {
      result.current.setFilters({ query: "momo", category: "Food" });
    });

    await waitFor(() => expect(result.current.filteredEntries).toHaveLength(1));
    expect(result.current.hasActiveFilters).toBe(true);
    expect(result.current.filteredEntries[0].title).toBe("Lunch");
    expect(result.current.filteredSummary.spent).toBe(350);
    expect(result.current.summary.spent).toBe(3000);

    act(() => {
      result.current.clearFilters();
    });
    await waitFor(() => expect(result.current.filteredEntries).toHaveLength(3));
    expect(result.current.hasActiveFilters).toBe(false);
  });

  it("saves, rounds, and clears budget limits", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
    const repo = createMemoryBudgetRepository([
      makeEntry({ id: "b-1", amount: 1000 }),
    ]);

    const { result } = renderHook(() => useBudget(repo));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    await act(async () => {
      await result.current.saveBudgetLimit(12345.678);
    });
    expect(result.current.summary.budgetLimit).toBe(12345.68);
    expect(result.current.summary.remaining).toBe(11345.68);

    await act(async () => {
      await result.current.saveBudgetLimit(0);
    });
    expect(result.current.summary.budgetLimit).toBeNull();
    expect(result.current.summary.remaining).toBeNull();

    await act(async () => {
      await result.current.saveBudgetLimit(5000);
    });
    expect(result.current.summary.budgetLimit).toBe(5000);

    await act(async () => {
      await result.current.saveBudgetLimit(null);
    });
    expect(result.current.summary.budgetLimit).toBeNull();
  });

  it("captures error messages for failing repository operations including non-Error rejections", async () => {
    const failingLoadRepo: BudgetRepository = {
      async listEntries() {
        throw "raw failure";
      },
      async createEntry() {
        throw new Error("add failed");
      },
      async updateEntry() {
        throw new Error("update failed");
      },
      async removeEntry() {
        throw new Error("delete failed");
      },
      async listBudgetLimits() {
        return {};
      },
      async setBudgetLimit() {
        throw new Error("limit failed");
      },
    };

    const { result: loadResult } = renderHook(() => useBudget(failingLoadRepo));
    await waitFor(() => expect(loadResult.current.isLoading).toBe(false));
    expect(loadResult.current.error).toBe("Failed to load budget data");

    const repo = createMemoryBudgetRepository([makeEntry({ id: "b-1" })]);
    vi.spyOn(repo, "createEntry").mockRejectedValueOnce(new Error("add boom"));
    vi.spyOn(repo, "updateEntry").mockRejectedValueOnce("raw update");
    vi.spyOn(repo, "removeEntry").mockRejectedValueOnce(new Error("del boom"));
    vi.spyOn(repo, "setBudgetLimit").mockRejectedValueOnce("raw limit");

    const { result } = renderHook(() => useBudget(repo));
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    let ok = true;
    await act(async () => {
      ok = await result.current.addEntry({
        date: "2026-12-10",
        title: "Tea",
        category: "Food",
        amount: 30,
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("add boom");

    await act(async () => {
      ok = await result.current.updateEntry("b-1", {
        date: "2026-12-10",
        title: "Tea",
        category: "Food",
        amount: 40,
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("Failed to update entry");

    await act(async () => {
      ok = await result.current.removeEntry("b-1");
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("del boom");

    await act(async () => {
      ok = await result.current.saveBudgetLimit(1000);
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("Failed to save budget limit");
  });
});
