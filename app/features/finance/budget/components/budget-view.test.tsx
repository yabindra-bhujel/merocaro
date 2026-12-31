import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { BudgetView } from "./budget-view";

const mockState = vi.hoisted(() => ({
  entries: new Map<
    string,
    {
      id: string;
      date: string;
      title: string;
      category: string;
      amount: number;
      note: string;
      createdAt: string;
      updatedAt: string;
    }
  >(),
  limits: new Map<string, number>(),
  seq: 1,
}));

vi.mock("../data/sqlite-budget-repository", () => ({
  createSqliteBudgetRepository: () => ({
    async listEntries() {
      return [...mockState.entries.values()];
    },
    async createEntry(input: {
      date: string;
      title: string;
      category: string;
      amount: number;
      note: string;
    }) {
      const now = `2026-12-30T00:00:0${mockState.seq}Z`;
      const entry = {
        id: `b-${mockState.seq++}`,
        ...input,
        createdAt: now,
        updatedAt: now,
      };
      mockState.entries.set(entry.id, entry);
      return entry;
    },
    async updateEntry(
      id: string,
      input: {
        date: string;
        title: string;
        category: string;
        amount: number;
        note: string;
      },
    ) {
      const existing = mockState.entries.get(id)!;
      const updated = {
        ...existing,
        ...input,
        updatedAt: `${existing.updatedAt}-u`,
      };
      mockState.entries.set(id, updated);
      return updated;
    },
    async removeEntry(id: string) {
      mockState.entries.delete(id);
    },
    async listBudgetLimits() {
      return Object.fromEntries(mockState.limits.entries());
    },
    async setBudgetLimit(periodKey: string, amount: number | null) {
      if (amount === null || amount <= 0) {
        mockState.limits.delete(periodKey);
      } else {
        mockState.limits.set(periodKey, amount);
      }
    },
  }),
}));

describe("BudgetView", () => {
  beforeEach(() => {
    window.localStorage.clear();
    mockState.entries.clear();
    mockState.limits.clear();
    mockState.seq = 1;
  });

  it("supports inline row creation, budget limit, filtering, and confirmed delete dialog", async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter initialEntries={["/budget"]}>
        <BudgetView />
      </MemoryRouter>,
    );

    expect(
      screen.queryByRole("button", { name: "Add row" }),
    ).not.toBeInTheDocument();
    expect(await screen.findByText(/No entries yet/)).toBeVisible();

    // Add an expense with a plain numeric amount
    await user.type(
      screen.getByRole("textbox", { name: "New entry item" }),
      "Lunch",
    );
    await user.type(
      screen.getByRole("textbox", { name: "New entry amount" }),
      "200{Enter}",
    );

    const amountButton = await screen.findByRole("button", {
      name: "Edit amount for Lunch",
    });
    expect(amountButton).toHaveTextContent("200");

    // Set monthly budget
    await user.click(screen.getByRole("button", { name: "Edit monthly budget" }));
    await user.type(
      screen.getByRole("textbox", { name: "Monthly budget limit" }),
      "1500{Enter}",
    );
    expect(await screen.findByText("Rs. 1,300 left")).toBeVisible();

    // Inline edit amount
    await user.click(amountButton);
    const editAmountInput = screen.getByRole("textbox", {
      name: "Amount for Lunch",
    });
    await user.clear(editAmountInput);
    await user.type(editAmountInput, "500{Enter}");
    expect(await screen.findByText("Rs. 1,000 left")).toBeVisible();

    // Search filter
    await user.type(
      screen.getByRole("searchbox", { name: "Search entries" }),
      "missing",
    );
    expect(screen.getByText("No matching entries")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Reset" }));

    // Delete row opens confirmation dialog; cancel keeps row, confirm removes it
    const table = screen.getByRole("table");
    await user.click(within(table).getByRole("button", { name: "Delete Lunch" }));
    const cancelDialog = await screen.findByRole("dialog");
    expect(cancelDialog).toHaveTextContent('Remove "Lunch"');
    await user.click(within(cancelDialog).getByRole("button", { name: "Cancel" }));
    expect(screen.getByRole("button", { name: "Edit amount for Lunch" })).toBeVisible();

    await user.click(within(table).getByRole("button", { name: "Delete Lunch" }));
    const confirmDialog = await screen.findByRole("dialog");
    await user.click(within(confirmDialog).getByRole("button", { name: "Delete" }));
    expect(
      screen.queryByRole("button", { name: "Add row" }),
    ).not.toBeInTheDocument();
    expect(await screen.findByText(/No entries yet/)).toBeVisible();
  });

  it("displays BS period heading and BS YYYY-MM-DD date input when calendar system is BS", async () => {
    window.localStorage.setItem("slate.calendar.system", "bs");
    render(
      <MemoryRouter initialEntries={["/budget"]}>
        <BudgetView />
      </MemoryRouter>,
    );

    expect(
      await screen.findByRole("columnheader", { name: /Date \(BS\)/i }),
    ).toBeVisible();
    const newDateInput = screen.getByRole("textbox", { name: "New entry date" });
    expect((newDateInput as HTMLInputElement).value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
