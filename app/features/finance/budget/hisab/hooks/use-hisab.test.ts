import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CALENDAR_SYSTEM_STORAGE_KEY } from "../../utils/budget-date";
import type { HisabRepository } from "../data/hisab-repository";
import type { HisabEntry, HisabEntryInput } from "../types";
import { useHisab } from "./use-hisab";

function createMemoryHisabRepository(
  initialEntries: HisabEntry[] = [],
): HisabRepository {
  const store = new Map<string, HisabEntry>(
    initialEntries.map((entry) => [entry.id, entry]),
  );
  let seq = initialEntries.length + 1;

  return {
    async listEntries() {
      return [...store.values()];
    },
    async createEntry(input: HisabEntryInput) {
      const now = new Date(Date.UTC(2026, 11, 31, 0, 0, seq)).toISOString();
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
        settledAt: settled ? "2026-12-31T00:00:00.000Z" : null,
      };
      store.set(id, updated);
      return updated;
    },
    async removeEntry(id) {
      store.delete(id);
    },
  };
}

function makeEntry(overrides: Partial<HisabEntry> = {}): HisabEntry {
  return {
    id: "h-1",
    person: "Sita",
    direction: "lent",
    amount: 1000,
    date: "2026-12-20",
    note: "Lunch split",
    settled: false,
    settledAt: null,
    createdAt: "2026-12-20T00:00:00.000Z",
    updatedAt: "2026-12-20T00:00:00.000Z",
    ...overrides,
  };
}

describe("useHisab", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2026, 11, 31, 12, 0, 0));
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("loads entries, computes totals, and hides settled items until toggled", async () => {
    const repo = createMemoryHisabRepository([
      makeEntry({ id: "h-1", person: "Sita", direction: "lent", amount: 1500 }),
      makeEntry({
        id: "h-2",
        person: "Ram",
        direction: "borrowed",
        amount: 400,
      }),
      makeEntry({
        id: "h-3",
        person: "Hari",
        direction: "lent",
        amount: 900,
        settled: true,
        settledAt: "2026-12-25T00:00:00.000Z",
      }),
    ]);

    const { result } = renderHook(() => useHisab(repo));

    await waitFor(() => expect(result.current.visibleEntries).toHaveLength(2));
    expect(result.current.totals).toEqual({
      toReceive: 1500,
      toPay: 400,
      net: 1100,
      openCount: 2,
    });

    act(() => {
      result.current.setShowSettled(true);
    });
    expect(result.current.visibleEntries).toHaveLength(3);
  });

  it("validates person, amount, and date before creating entries", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "bs");
    const repo = createMemoryHisabRepository();
    const createSpy = vi.spyOn(repo, "createEntry");

    const { result } = renderHook(() => useHisab(repo));
    await waitFor(() => expect(result.current.error).toBeNull());

    let ok = true;
    await act(async () => {
      ok = await result.current.addEntry({
        person: "   ",
        direction: "lent",
        amountRaw: "500",
        dateRaw: "2083-09-16",
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("Enter a person's name.");

    await act(async () => {
      ok = await result.current.addEntry({
        person: "Gita",
        direction: "lent",
        amountRaw: "0",
        dateRaw: "2083-09-16",
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("Enter a positive amount.");

    await act(async () => {
      ok = await result.current.addEntry({
        person: "Gita",
        direction: "lent",
        amountRaw: "-200",
        dateRaw: "2083-09-16",
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("Enter a positive amount.");

    await act(async () => {
      // Poush 2083 has 30 days, so day 32 must be rejected instead of overflowing.
      ok = await result.current.addEntry({
        person: "Gita",
        direction: "lent",
        amountRaw: "500",
        dateRaw: "2083-09-32",
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe(
      "Enter a valid BS date (YYYY-MM-DD).",
    );
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("rejects malformed AD dates when calendar system is AD", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "ad");
    const repo = createMemoryHisabRepository();
    const createSpy = vi.spyOn(repo, "createEntry");

    const { result } = renderHook(() => useHisab(repo));

    let ok = true;
    await act(async () => {
      ok = await result.current.addEntry({
        person: "Gita",
        direction: "borrowed",
        amountRaw: "250",
        dateRaw: "2026/12/31",
        note: "",
      });
    });

    expect(ok).toBe(false);
    expect(result.current.error).toBe(
      "Enter a valid AD date (YYYY-MM-DD).",
    );
    expect(createSpy).not.toHaveBeenCalled();
  });

  it("trims fields, parses formatted amounts, converts BS dates to AD, and prepends new entries", async () => {
    window.localStorage.setItem(CALENDAR_SYSTEM_STORAGE_KEY, "bs");
    const existing = makeEntry({ id: "h-existing", person: "Old" });
    const repo = createMemoryHisabRepository([existing]);
    const createSpy = vi.spyOn(repo, "createEntry");

    const { result } = renderHook(() => useHisab(repo));
    await waitFor(() => expect(result.current.visibleEntries).toHaveLength(1));

    // Trigger a validation error first to confirm a successful save clears it.
    await act(async () => {
      await result.current.addEntry({
        person: "",
        direction: "lent",
        amountRaw: "100",
        dateRaw: "2083-09-16",
        note: "",
      });
    });
    expect(result.current.error).not.toBeNull();

    let ok = false;
    await act(async () => {
      ok = await result.current.addEntry({
        person: "  Nabin  ",
        direction: "lent",
        amountRaw: "Rs. 1,250.50",
        dateRaw: "2083-09-16",
        note: "  Taxi fare  ",
      });
    });

    expect(ok).toBe(true);
    expect(result.current.error).toBeNull();
    expect(createSpy).toHaveBeenCalledWith({
      person: "Nabin",
      direction: "lent",
      amount: 1250.5,
      date: "2026-12-31",
      note: "Taxi fare",
    });
    expect(result.current.visibleEntries[0].person).toBe("Nabin");
    expect(result.current.visibleEntries[1].person).toBe("Old");
    expect(result.current.totals.toReceive).toBe(2250.5);
  });

  it("toggles settled state and removes entries cleanly", async () => {
    const repo = createMemoryHisabRepository([
      makeEntry({ id: "h-1", person: "Sita", direction: "lent", amount: 1200 }),
    ]);

    const { result } = renderHook(() => useHisab(repo));
    await waitFor(() => expect(result.current.visibleEntries).toHaveLength(1));

    const target = result.current.visibleEntries[0];
    await act(async () => {
      await result.current.toggleSettled(target);
    });
    expect(result.current.visibleEntries).toHaveLength(0);
    expect(result.current.totals.openCount).toBe(0);

    act(() => {
      result.current.setShowSettled(true);
    });
    expect(result.current.visibleEntries).toHaveLength(1);
    expect(result.current.visibleEntries[0].settled).toBe(true);

    await act(async () => {
      await result.current.toggleSettled(result.current.visibleEntries[0]);
    });
    expect(result.current.totals.openCount).toBe(1);

    await act(async () => {
      await result.current.removeEntry("h-1");
    });
    expect(result.current.visibleEntries).toHaveLength(0);
  });

  it("surfaces readable error messages when repository calls fail", async () => {
    const failingListRepo: HisabRepository = {
      async listEntries() {
        throw new Error("DB down");
      },
      async createEntry() {
        throw new Error("Insert failed");
      },
      async setSettled() {
        throw new Error("Update failed");
      },
      async removeEntry() {
        throw new Error("Delete failed");
      },
    };

    const { result: loadResult } = renderHook(() => useHisab(failingListRepo));
    await waitFor(() =>
      expect(loadResult.current.error).toBe("Could not load Hisab entries."),
    );

    const repo = createMemoryHisabRepository([makeEntry({ id: "h-1" })]);
    vi.spyOn(repo, "createEntry").mockRejectedValueOnce(new Error("boom"));
    vi.spyOn(repo, "setSettled").mockRejectedValueOnce(new Error("boom"));
    vi.spyOn(repo, "removeEntry").mockRejectedValueOnce(new Error("boom"));

    const { result } = renderHook(() => useHisab(repo));
    await waitFor(() => expect(result.current.visibleEntries).toHaveLength(1));

    let ok = true;
    await act(async () => {
      ok = await result.current.addEntry({
        person: "Sita",
        direction: "lent",
        amountRaw: "100",
        dateRaw: "2026-12-31",
        note: "",
      });
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe("Could not save entry.");

    await act(async () => {
      await result.current.toggleSettled(result.current.visibleEntries[0]);
    });
    expect(result.current.error).toBe("Could not update settlement status.");

    await act(async () => {
      await result.current.removeEntry("h-1");
    });
    expect(result.current.error).toBe("Could not delete entry.");
    expect(result.current.visibleEntries).toHaveLength(1);
  });
});
