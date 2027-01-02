import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { HisabRepository } from "../../budget/hisab/data/hisab-repository";
import type { HisabEntry, HisabEntryInput } from "../../budget/hisab/types";
import * as exportCsv from "~/lib/export-csv";
import type { AssetRepository } from "../data/asset-repository";
import type { Asset, AssetInput } from "../types";
import { AssetsView } from "./assets-view";

function createMemoryAssetRepository(initial: Asset[] = []): AssetRepository {
  const store = new Map<string, Asset>(initial.map((asset) => [asset.id, asset]));
  let seq = initial.length + 1;

  return {
    async listAssets() {
      return [...store.values()];
    },
    async createAsset(input: AssetInput) {
      const now = `2027-01-01T00:00:0${seq}Z`;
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
      const now = `2027-01-01T00:00:0${seq}Z`;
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

function renderAssetsView(assetRepo: AssetRepository, hisabRepo: HisabRepository) {
  return render(
    <MemoryRouter>
      <AssetsView repository={assetRepo} hisabRepository={hisabRepo} />
    </MemoryRouter>,
  );
}

describe("AssetsView", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date("2027-01-01T09:00:00.000+09:00"));
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("adds, filters, and deletes assets from the ledger", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderAssetsView(createMemoryAssetRepository(), createMemoryHisabRepository());

    expect(await screen.findByText("No assets or liabilities yet.")).toBeVisible();
    expect(screen.getByRole("heading", { name: "Assets" })).toBeVisible();

    await user.type(screen.getByLabelText("Name"), "Nabil savings");
    await user.clear(screen.getByLabelText("Value (NPR)"));
    await user.type(screen.getByLabelText("Value (NPR)"), "25000");
    await user.click(screen.getByRole("button", { name: "Add" }));

    expect(await screen.findByText("Nabil savings")).toBeVisible();
    expect(screen.getAllByText("Rs. 25,000").length).toBeGreaterThan(0);
    expect(screen.getByTitle("Net worth allocation")).toBeVisible();
    expect(screen.getByRole("img", { name: /Bank 100%/ })).toBeVisible();
    expect(screen.queryByRole("tab", { name: /Other/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Cash/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Gold/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: /^Bank/ }));
    expect(screen.getByText("Nabil savings")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Delete Nabil savings" }));
    expect(await screen.findByText("No assets or liabilities yet.")).toBeVisible();
  });

  it("shows open Hisab receivables and payables in True net worth", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    renderAssetsView(
      createMemoryAssetRepository([
        {
          id: "a-1",
          kind: "asset",
          name: "Nabil savings",
          category: "bank",
          value: 25000,
          date: "2027-01-01",
          note: "",
          createdAt: "2027-01-01T00:00:00.000Z",
          updatedAt: "2027-01-01T00:00:00.000Z",
        },
      ]),
      createMemoryHisabRepository([
        makeHisab({ id: "h-1", person: "Sita", direction: "lent", amount: 700 }),
        makeHisab({ id: "h-2", person: "Ram", direction: "borrowed", amount: 200 }),
        makeHisab({ id: "h-3", person: "Hari", direction: "lent", amount: 300 }),
      ]),
    );

    expect(await screen.findByText("Nabil savings")).toBeVisible();
    expect(screen.getByText("Sita")).toBeVisible();
    expect(screen.getByText("Hari")).toBeVisible();
    expect(screen.getByText("Ram")).toBeVisible();
    expect(screen.getAllByText("To receive").length).toBeGreaterThan(0);
    expect(screen.getAllByText("To pay").length).toBeGreaterThan(0);
    expect(screen.getAllByText("+ Rs. 700").length).toBeGreaterThan(0);
    expect(screen.getAllByText("+ Rs. 300").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Rs. 25,800").length).toBeGreaterThan(0);
    expect(screen.getByText("1 asset · 3 open Hisab")).toBeVisible();
    expect(screen.getByRole("link", { name: "Open Hisab for Sita" })).toHaveAttribute(
      "href",
      "/budget/hisab",
    );
    expect(screen.getByRole("tab", { name: "All (4)" })).toBeVisible();
    expect(screen.getByRole("tab", { name: "Liabilities (1)" })).toBeVisible();
    expect(screen.getByTitle("Net worth allocation")).toBeVisible();
    expect(screen.getByRole("img", { name: /Bank 96.2%/ })).toBeVisible();
    expect(screen.queryByRole("tab", { name: /Other/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Cash/ })).not.toBeInTheDocument();

    await user.hover(screen.getByRole("img", { name: /Bank 96.2%/ }));
    expect(screen.getByRole("tooltip")).toHaveTextContent("Bank");
    expect(screen.getByRole("tooltip")).toHaveTextContent("Rs. 25,000");

    await user.hover(screen.getByRole("link", { name: /Hisab 3.8%/ }));
    expect(screen.getByRole("tooltip")).toHaveTextContent("Hisab");
    expect(screen.getByRole("tooltip")).toHaveTextContent("+ Rs. 1,000");

    await user.click(screen.getByRole("tab", { name: /^Bank/ }));
    expect(screen.queryByText("Sita")).not.toBeInTheDocument();
    expect(screen.queryByText("Hari")).not.toBeInTheDocument();
    expect(screen.queryByText("Ram")).not.toBeInTheDocument();
    expect(screen.getByText("Nabil savings")).toBeVisible();
    expect(screen.getByRole("tab", { name: "Bank (1)" })).toHaveAttribute("aria-selected", "true");

    await user.click(screen.getByRole("tab", { name: "Liabilities (1)" }));
    expect(screen.getByText("Ram")).toBeVisible();
    expect(screen.queryByText("Nabil savings")).not.toBeInTheDocument();
  });

  it("supports filtering unknown 'other' rows, legend focus tooltips, validation errors, and CSV export", async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    const exportSpy = vi.spyOn(exportCsv, "downloadCsv").mockImplementation(() => {});

    renderAssetsView(
      createMemoryAssetRepository([
        {
          id: "a-other",
          kind: "asset",
          name: "Vintage watch",
          category: "other",
          value: 40000,
          date: "2027-01-01",
          note: "Gift",
          createdAt: "2027-01-01T00:00:00.000Z",
          updatedAt: "2027-01-01T00:00:00.000Z",
        },
        {
          id: "a-bank",
          kind: "asset",
          name: "Nabil savings",
          category: "bank",
          value: 60000,
          date: "2027-01-01",
          note: "",
          createdAt: "2027-01-01T00:00:00.000Z",
          updatedAt: "2027-01-01T00:00:00.000Z",
        },
      ]),
      createMemoryHisabRepository(),
    );

    expect(await screen.findByText("Vintage watch")).toBeVisible();

    const otherLegend = screen.getByRole("button", { name: /Other 40\.0%/ });
    act(() => {
      otherLegend.focus();
    });
    expect(screen.getByRole("tooltip")).toHaveTextContent("Other");
    expect(screen.getByRole("tooltip")).toHaveTextContent("Rs. 40,000");

    act(() => {
      otherLegend.blur();
    });
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();

    await user.click(screen.getByRole("img", { name: /Other 40\.0%/ }));
    expect(screen.getByRole("tab", { name: "Other (1)" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Vintage watch")).toBeVisible();
    expect(screen.queryByText("Nabil savings")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add" }));
    expect(screen.getByText("Enter an asset name.")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Export CSV" }));
    expect(exportSpy).toHaveBeenCalledWith("merocaro-assets.csv", expect.any(Array));

    await user.click(screen.getByRole("button", { name: "Delete Vintage watch" }));
    expect(await screen.findByText("Nabil savings")).toBeVisible();
    expect(screen.getByRole("tab", { name: "All (1)" })).toHaveAttribute("aria-selected", "true");
    expect(screen.queryByRole("tab", { name: /Other/ })).not.toBeInTheDocument();

    exportSpy.mockRestore();
  });
});
