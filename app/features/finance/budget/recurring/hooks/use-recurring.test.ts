import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { BudgetEntryInput } from "../../types";
import { CALENDAR_SYSTEM_STORAGE_KEY } from "../../utils/budget-date";
import type { RecurringRepository } from "../data/recurring-repository";
import type { RecurringItem, RecurringItemInput } from "../types";
import { useRecurring } from "./use-recurring";

function createMemoryRecurringRepository(
  initialItems: RecurringItem[] = [],
  initialApplied: Record<string, string[]> = {},
): RecurringRepository {
  const store = new Map<string, RecurringItem>(
    initialItems.map((item) => [item.id, item]),
  );
  const applied = new Map<string, Set<string>>(
    Object.entries(initialApplied).map(([period, ids]) => [
      period,
      new Set(ids),
    ]),
  );
  let seq = initialItems.length + 1;

  return {
    async listItems() {
      return [...store.values()];
    },
    async createItem(input: RecurringItemInput) {
      const now = new Date(Date.UTC(2026, 11, 31, 0, 0, seq)).toISOString();
      const item: RecurringItem = {
        id: `r-${seq++}`,
        title: input.title,
        category: input.category,
        amount: input.amount,
        dayOfMonth: input.dayOfMonth,
        active: true,
        note: input.note,
        createdAt: now,
        updatedAt: now,
      };
      store.set(item.id, item);
      return item;
    },
    async setActive(id, active) {
      const current = store.get(id);
      if (!current) {
        throw new Error("Item not found");
      }
      const updated = { ...current, active };
      store.set(id, updated);
      return updated;
    },
    async removeItem(id) {
      store.delete(id);
      for (const ids of applied.values()) {
        ids.delete(id);
      }
    },
    async listAppliedIds(periodKey) {
      return [...(applied.get(periodKey) ?? [])];
    },
    async markApplied(recurringId, periodKey) {
      const set = applied.get(periodKey) ?? new Set<string>();
      set.add(recurringId);
      applied.set(periodKey, set);
    },
  };
}

function createMemoryExpenseWriter() {
  const created: BudgetEntryInput[] = [];
  const createEntry = vi.fn(async (input: BudgetEntryInput) => {
    created.push(input);
    return {
      id: `e-${created.length}`,
      ...input,
      createdAt: "2026-12-31T00:00:00.000Z",
      updatedAt: "2026-12-31T00:00:00.000Z",
    };
  });
  return { createEntry, created };
}

function makeItem(overrides: Partial<RecurringItem> = {}): RecurringItem {
  return {
    id: "r-1",
    title: "Internet",
    category: "Bills",
    amount: 1450,
    dayOfMonth: 15,
    active: true,
    note: "WorldLink fiber",
    createdAt: "2026-12-01T00:00:00.000Z",
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("useRecurring", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 11, 31, 12, 0, 0));
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("loads items and applied IDs for the current period and derives totals", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "bs");
    const repo = createMemoryRecurringRepository(
      [
        makeItem({ id: "r-1", title: "Rent", amount: 18000, active: true }),
        makeItem({ id: "r-2", title: "Internet", amount: 1450, active: true }),
        makeItem({ id: "r-3", title: "Gym", amount: 2500, active: false }),
      ],
      { "bs-2083-09": ["r-2"] },
    );
    const writer = createMemoryExpenseWriter();

    const { result } = renderHook(() => useRecurring(repo, writer));

    await waitFor(() => expect(result.current.items).toHaveLength(3));
    expect(result.current.currentPeriodLabel).toBe("Poush 2083");
    expect(result.current.activeMonthlyTotal).toBe(19450);
    expect(result.current.pendingCount).toBe(1);
    expect(result.current.appliedIds.has("r-2")).toBe(true);
  });

  it("validates title and amount before saving a new recurring item", async () => {
    const repo = createMemoryRecurringRepository();
    const writer = createMemoryExpenseWriter();
    const createSpy = vi.spyOn(repo, "createItem");

    const { result } = renderHook(() => useRecurring(repo, writer));
    await waitFor(() => expect(result.current.error).toBeNull());

    let ok = true;
    await act(async () => {
      ok = await result.current.addItem({
        title: "   ",
        category: "Bills",
        amountRaw: "1200",
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("Enter a title.");

    await act(async () => {
      ok = await result.current.addItem({
        title: "Electricity",
        category: "Bills",
        amountRaw: "0",
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("Enter a positive amount.");

    await act(async () => {
      ok = await result.current.addItem({
        title: "Electricity",
        category: "Bills",
        amountRaw: "abc",
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("Enter a positive amount.");
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("adds trimmed recurring items with dayOfMonth 1 and updates derived totals", async () => {
    const repo = createMemoryRecurringRepository([
      makeItem({ id: "r-existing", title: "Rent", amount: 18000 }),
    ]);
    const writer = createMemoryExpenseWriter();
    const createSpy = vi.spyOn(repo, "createItem");

    const { result } = renderHook(() => useRecurring(repo, writer));
    await waitFor(() => expect(result.current.items).toHaveLength(1));

    let ok = false;
    await act(async () => {
      ok = await result.current.addItem({
        title: "  Water  ",
        category: "Bills",
        amountRaw: "Rs. 600",
        note: "  Jar delivery  ",
      });
    });

    expect(ok).toBe(true);
    expect(createSpy).toHaveBeenCalledWith({
      title: "Water",
      category: "Bills",
      amount: 600,
      dayOfMonth: 1,
      note: "Jar delivery",
    });
    expect(result.current.items[0].title).toBe("Water");
    expect(result.current.activeMonthlyTotal).toBe(18600);
    expect(result.current.pendingCount).toBe(2);
  });

  it("applies one item with default note fallback and ignores duplicate calls", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
    const item = makeItem({
      id: "r-1",
      title: "Rent",
      category: "Rent",
      amount: 20000,
      dayOfMonth: 10,
      note: "",
    });
    const repo = createMemoryRecurringRepository([item]);
    const markSpy = vi.spyOn(repo, "markApplied");
    const writer = createMemoryExpenseWriter();

    const { result } = renderHook(() => useRecurring(repo, writer));
    await waitFor(() => expect(result.current.items).toHaveLength(1));

    await act(async () => {
      await result.current.applyOne(result.current.items[0]);
    });

    expect(writer.createEntry).toHaveBeenCalledTimes(1);
    expect(writer.createEntry).toHaveBeenCalledWith({
      date: "2026-12-10",
      title: "Rent",
      category: "Rent",
      amount: 20000,
      note: "Recurring expense",
    });
    expect(markSpy).toHaveBeenCalledWith("r-1", "ad-2026-12");
    expect(result.current.appliedIds.has("r-1")).toBe(true);
    expect(result.current.pendingCount).toBe(0);
    expect(result.current.applyingId).toBeNull();

    // Calling applyOne again after it is marked applied must be a no-op.
    await act(async () => {
      await result.current.applyOne(result.current.items[0]);
    });
    expect(writer.createEntry).toHaveBeenCalledTimes(1);
  });

  it("applies only active unapplied items sequentially when calling applyAllPending", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
    const repo = createMemoryRecurringRepository(
      [
        makeItem({ id: "r-1", title: "Rent", amount: 18000, active: true }),
        makeItem({ id: "r-2", title: "Internet", amount: 1450, active: true }),
        makeItem({ id: "r-3", title: "Paid", amount: 500, active: true }),
        makeItem({ id: "r-4", title: "Paused", amount: 900, active: false }),
      ],
      { "ad-2026-12": ["r-3"] },
    );

    const order: string[] = [];
    const writer = {
      createEntry: vi.fn(async (input: BudgetEntryInput) => {
        order.push(`write:${input.title}`);
        return {
          id: `e-${order.length}`,
          ...input,
          createdAt: "2026-12-31T00:00:00.000Z",
          updatedAt: "2026-12-31T00:00:00.000Z",
        };
      }),
    };
    const origMarkApplied = repo.markApplied.bind(repo);
    vi.spyOn(repo, "markApplied").mockImplementation(async (id, period) => {
      order.push(`mark:${id}`);
      await origMarkApplied(id, period);
    });

    const { result } = renderHook(() => useRecurring(repo, writer));
    await waitFor(() => expect(result.current.items).toHaveLength(4));

    await act(async () => {
      await result.current.applyAllPending();
    });

    expect(order).toEqual([
      "write:Rent",
      "mark:r-1",
      "write:Internet",
      "mark:r-2",
    ]);
    expect(result.current.pendingCount).toBe(0);
    expect(result.current.appliedIds.has("r-1")).toBe(true);
    expect(result.current.appliedIds.has("r-2")).toBe(true);
    expect(result.current.appliedIds.has("r-4")).toBe(false);
  });

  it("toggles active status and removes items from both items and appliedIds", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
    const repo = createMemoryRecurringRepository(
      [makeItem({ id: "r-1", amount: 1500, active: true })],
      { "ad-2026-12": ["r-1"] },
    );
    const writer = createMemoryExpenseWriter();

    const { result } = renderHook(() => useRecurring(repo, writer));
    await waitFor(() => expect(result.current.items).toHaveLength(1));
    expect(result.current.activeMonthlyTotal).toBe(1500);
    expect(result.current.appliedIds.has("r-1")).toBe(true);

    await act(async () => {
      await result.current.toggleActive(result.current.items[0]);
    });
    expect(result.current.items[0].active).toBe(false);
    expect(result.current.activeMonthlyTotal).toBe(0);

    await act(async () => {
      await result.current.toggleActive(result.current.items[0]);
    });
    expect(result.current.items[0].active).toBe(true);
    expect(result.current.activeMonthlyTotal).toBe(1500);

    await act(async () => {
      await result.current.removeItem("r-1");
    });
    expect(result.current.items).toHaveLength(0);
    expect(result.current.appliedIds.has("r-1")).toBe(false);
  });

  it("surfaces error messages and resets applyingId when repository calls fail", async () => {
    const failingLoadRepo: RecurringRepository = {
      async listItems() {
        throw new Error("DB error");
      },
      async createItem() {
        throw new Error("DB error");
      },
      async setActive() {
        throw new Error("DB error");
      },
      async removeItem() {
        throw new Error("DB error");
      },
      async listAppliedIds() {
        throw new Error("DB error");
      },
      async markApplied() {
        throw new Error("DB error");
      },
    };
    const writer = createMemoryExpenseWriter();

    const { result: loadResult } = renderHook(() =>
      useRecurring(failingLoadRepo, writer),
    );
    await waitFor(() =>
      expect(loadResult.current.error).toBe(
        "Could not load recurring expenses.",
      ),
    );

    const repo = createMemoryRecurringRepository([makeItem({ id: "r-1" })]);
    vi.spyOn(repo, "createItem").mockRejectedValueOnce(new Error("boom"));
    vi.spyOn(repo, "setActive").mockRejectedValueOnce(new Error("boom"));
    vi.spyOn(repo, "removeItem").mockRejectedValueOnce(new Error("boom"));
    writer.createEntry.mockRejectedValueOnce(new Error("boom"));

    const { result } = renderHook(() => useRecurring(repo, writer));
    await waitFor(() => expect(result.current.items).toHaveLength(1));

    let ok = true;
    await act(async () => {
      ok = await result.current.addItem({
        title: "Water",
        category: "Bills",
        amountRaw: "500",
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("Could not save recurring expense.");

    await act(async () => {
      await result.current.applyOne(result.current.items[0]);
    });
    expect(result.current.error).toBe(
      "Could not apply recurring expense to Expenses.",
    );
    expect(result.current.applyingId).toBeNull();
    expect(result.current.appliedIds.has("r-1")).toBe(false);

    await act(async () => {
      await result.current.toggleActive(result.current.items[0]);
    });
    expect(result.current.error).toBe("Could not update item status.");

    await act(async () => {
      await result.current.removeItem("r-1");
    });
    expect(result.current.error).toBe("Could not delete recurring expense.");
    expect(result.current.items).toHaveLength(1);
  });
});
