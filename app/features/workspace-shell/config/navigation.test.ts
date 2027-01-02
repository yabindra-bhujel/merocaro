import { describe, expect, it } from "vitest";

import {
  filterVisibleNavItems,
  findNavItemByPath,
  HOME_NAV_ITEM,
  listVisibleWorkspaceLeaves,
  SYSTEM_NAV_ITEMS,
  WORKSPACE_NAV_ITEMS,
} from "./navigation";

describe("navigation config", () => {
  it("contains workspace apps with Date Tools, Finance, and Billing parents and unique ids/routes", () => {
    const all = [...WORKSPACE_NAV_ITEMS, ...SYSTEM_NAV_ITEMS];
    const allIds = all.flatMap((item) => [
      item.id,
      ...(item.children?.map((child) => child.id) ?? []),
    ]);
    expect(new Set(allIds).size).toBe(allIds.length);
    expect(WORKSPACE_NAV_ITEMS.map((item) => item.id)).toEqual([
      "finance",
      "billing",
      "notes",
      "date-tools",
      "text-tools",
    ]);
    expect(WORKSPACE_NAV_ITEMS[0]?.children?.map((item) => item.id)).toEqual([
      "budget",
      "assets",
      "salary-tax",
      "vat-tds",
      "loan-emi",
    ]);
    expect(WORKSPACE_NAV_ITEMS[1]?.children?.map((item) => item.id)).toEqual(["invoices", "rent"]);
    expect(WORKSPACE_NAV_ITEMS[3]?.children?.map((item) => item.id)).toEqual([
      "calendar",
      "date-converter",
      "date-calculator",
    ]);
    expect(WORKSPACE_NAV_ITEMS[4]?.children?.map((item) => item.id)).toEqual([
      "preeti-unicode",
      "number-to-words",
    ]);
    expect(SYSTEM_NAV_ITEMS.map((item) => item.id)).toEqual(["settings", "about"]);
    expect(HOME_NAV_ITEM).toMatchObject({ id: "home", to: "/" });
  });

  it("finds navigation items for exact and nested paths, preferring children", () => {
    expect(findNavItemByPath("/calendar")?.id).toBe("calendar");
    expect(findNavItemByPath("/calendar/2026/12")?.id).toBe("calendar");
    expect(findNavItemByPath("/date-tools/converter")?.id).toBe("date-converter");
    expect(findNavItemByPath("/date-tools/calculator")?.id).toBe("date-calculator");
    expect(findNavItemByPath("/budget")?.id).toBe("budget");
    expect(findNavItemByPath("/finance/assets")?.id).toBe("assets");
    expect(findNavItemByPath("/rent")?.id).toBe("rent");
    expect(findNavItemByPath("/budget/recurring")?.id).toBe("budget");
    expect(findNavItemByPath("/budget/hisab")?.id).toBe("budget");
    expect(findNavItemByPath("/finance/salary-tax")?.id).toBe("salary-tax");
    expect(findNavItemByPath("/finance/vat-tds")?.id).toBe("vat-tds");
    expect(findNavItemByPath("/finance/emi")?.id).toBe("loan-emi");
    expect(findNavItemByPath("/finance/emi/interest")?.id).toBe("loan-emi");
    expect(findNavItemByPath("/invoices")?.id).toBe("invoices");
    expect(findNavItemByPath("/invoices/abc")?.id).toBe("invoices");
    expect(findNavItemByPath("/tools/preeti-unicode")?.id).toBe("preeti-unicode");
    expect(findNavItemByPath("/tools/number-to-words")?.id).toBe("number-to-words");
    expect(findNavItemByPath("/settings")?.id).toBe("settings");
    expect(findNavItemByPath("/about")?.id).toBe("about");
    expect(findNavItemByPath("/unknown")).toBeUndefined();
    expect(findNavItemByPath("/")?.id).toBe("home");
  });

  it("filters hidden parents, children, and empties out parents with no visible children", () => {
    const hideOneChild = filterVisibleNavItems(WORKSPACE_NAV_ITEMS, new Set(["vat-tds"]));
    const finance = hideOneChild.find((item) => item.id === "finance");
    expect(finance?.children?.map((child) => child.id)).toEqual([
      "budget",
      "assets",
      "salary-tax",
      "loan-emi",
    ]);

    const hideAllFinanceChildren = filterVisibleNavItems(
      WORKSPACE_NAV_ITEMS,
      new Set(["budget", "assets", "salary-tax", "vat-tds", "loan-emi"]),
    );
    expect(hideAllFinanceChildren.find((item) => item.id === "finance")).toBeUndefined();

    const hideAllBillingChildren = filterVisibleNavItems(
      WORKSPACE_NAV_ITEMS,
      new Set(["invoices", "rent"]),
    );
    expect(hideAllBillingChildren.find((item) => item.id === "billing")).toBeUndefined();

    const hideParent = filterVisibleNavItems(
      WORKSPACE_NAV_ITEMS,
      new Set(["date-tools", "billing", "notes", "text-tools"]),
    );
    expect(hideParent.map((item) => item.id)).toEqual(["finance"]);
  });

  it("lists visible leaf apps with sidebar labels, omitting hidden items", () => {
    const all = listVisibleWorkspaceLeaves(new Set());
    expect(all.map((item) => item.label)).toEqual([
      "Budget",
      "Assets",
      "Salary & Tax",
      "VAT & TDS",
      "Loan & Interest",
      "Invoices",
      "Rent",
      "Notes",
      "Calendar",
      "Converter",
      "Age & Duration",
      "Preeti ↔ Unicode",
      "Number to Words",
    ]);

    const hidden = listVisibleWorkspaceLeaves(
      new Set(["vat-tds", "notes", "date-tools", "text-tools"]),
    );
    expect(hidden.map((item) => item.id)).toEqual([
      "budget",
      "assets",
      "salary-tax",
      "loan-emi",
      "invoices",
      "rent",
    ]);
  });

  it("gives every workspace leaf a shared description and icon tone", () => {
    for (const item of listVisibleWorkspaceLeaves(new Set())) {
      expect(item.description, item.id).toBeTruthy();
      expect(item.tone, item.id).toBeTruthy();
    }
  });
});
