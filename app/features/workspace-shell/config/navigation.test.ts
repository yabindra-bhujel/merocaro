import { describe, expect, it } from "vitest";

import {
  filterVisibleNavItems,
  findNavItemByPath,
  SYSTEM_NAV_ITEMS,
  WORKSPACE_NAV_ITEMS,
} from "./navigation";

describe("navigation config", () => {
  it("contains workspace apps with Date Tools and Finance parents and unique ids/routes", () => {
    const all = [...WORKSPACE_NAV_ITEMS, ...SYSTEM_NAV_ITEMS];
    const allIds = all.flatMap((item) => [
      item.id,
      ...(item.children?.map((child) => child.id) ?? []),
    ]);
    expect(new Set(allIds).size).toBe(allIds.length);
    expect(WORKSPACE_NAV_ITEMS.map((item) => item.id)).toEqual([
      "date-tools",
      "finance",
      "invoices",
      "notes",
    ]);
    expect(WORKSPACE_NAV_ITEMS[0]?.children?.map((item) => item.id)).toEqual([
      "calendar",
      "date-converter",
      "date-calculator",
    ]);
    expect(WORKSPACE_NAV_ITEMS[1]?.children?.map((item) => item.id)).toEqual([
      "budget",
      "salary-tax",
      "vat-tds",
      "loan-emi",
    ]);
    expect(SYSTEM_NAV_ITEMS.map((item) => item.id)).toEqual(["settings", "about"]);
  });

  it("finds navigation items for exact and nested paths, preferring children", () => {
    expect(findNavItemByPath("/calendar")?.id).toBe("calendar");
    expect(findNavItemByPath("/calendar/2026/12")?.id).toBe("calendar");
    expect(findNavItemByPath("/date-tools/converter")?.id).toBe("date-converter");
    expect(findNavItemByPath("/date-tools/calculator")?.id).toBe("date-calculator");
    expect(findNavItemByPath("/budget")?.id).toBe("budget");
    expect(findNavItemByPath("/budget/recurring")?.id).toBe("budget");
    expect(findNavItemByPath("/budget/hisab")?.id).toBe("budget");
    expect(findNavItemByPath("/finance/salary-tax")?.id).toBe("salary-tax");
    expect(findNavItemByPath("/finance/vat-tds")?.id).toBe("vat-tds");
    expect(findNavItemByPath("/finance/emi")?.id).toBe("loan-emi");
    expect(findNavItemByPath("/finance/emi/interest")?.id).toBe("loan-emi");
    expect(findNavItemByPath("/finance/invoices")?.id).toBe("invoices");
    expect(findNavItemByPath("/finance/invoices/abc")?.id).toBe("invoices");
    expect(findNavItemByPath("/settings")?.id).toBe("settings");
    expect(findNavItemByPath("/about")?.id).toBe("about");
    expect(findNavItemByPath("/unknown")).toBeUndefined();
    expect(findNavItemByPath("/")).toBeUndefined();
  });

  it("filters hidden parents, children, and empties out parents with no visible children", () => {
    const hideOneChild = filterVisibleNavItems(WORKSPACE_NAV_ITEMS, new Set(["vat-tds"]));
    const finance = hideOneChild.find((item) => item.id === "finance");
    expect(finance?.children?.map((child) => child.id)).toEqual([
      "budget",
      "salary-tax",
      "loan-emi",
    ]);

    const hideAllFinanceChildren = filterVisibleNavItems(
      WORKSPACE_NAV_ITEMS,
      new Set(["budget", "salary-tax", "vat-tds", "loan-emi"]),
    );
    expect(hideAllFinanceChildren.find((item) => item.id === "finance")).toBeUndefined();

    const hideParent = filterVisibleNavItems(
      WORKSPACE_NAV_ITEMS,
      new Set(["date-tools", "invoices", "notes"]),
    );
    expect(hideParent.map((item) => item.id)).toEqual(["finance"]);
  });
});
