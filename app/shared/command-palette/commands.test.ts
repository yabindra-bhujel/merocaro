import { describe, expect, it } from "vitest";

import {
  HOME_NAV_ITEM,
  SYSTEM_NAV_ITEMS,
  WORKSPACE_NAV_ITEMS,
  type AppNavItem,
} from "~/features/workspace-shell/config/navigation";

import {
  COMMAND_PALETTE_ACTIONS,
  COMMAND_PALETTE_ROUTES,
  filterActionCommands,
  filterRouteCommands,
} from "./commands";

function collectLeafPaths(items: readonly AppNavItem[]): string[] {
  return items.flatMap((item) =>
    item.children && item.children.length > 0 ? collectLeafPaths(item.children) : [item.to],
  );
}

describe("command palette commands", () => {
  it("covers every sidebar navigation leaf plus secondary workspace routes", () => {
    const palettePaths = new Set(COMMAND_PALETTE_ROUTES.map((item) => item.to));
    const navPaths = collectLeafPaths([HOME_NAV_ITEM, ...WORKSPACE_NAV_ITEMS, ...SYSTEM_NAV_ITEMS]);

    for (const path of navPaths) {
      expect(palettePaths.has(path), `missing route ${path}`).toBe(true);
    }

    expect(palettePaths.has("/budget/recurring")).toBe(true);
    expect(palettePaths.has("/budget/hisab")).toBe(true);
    expect(palettePaths.has("/finance/vat-tds")).toBe(true);
    expect(palettePaths.has("/finance/emi/interest")).toBe(true);
    expect(palettePaths.has("/about")).toBe(true);
  });

  it("has unique command IDs and route paths", () => {
    const ids = [...COMMAND_PALETTE_ACTIONS, ...COMMAND_PALETTE_ROUTES].map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);

    const paths = COMMAND_PALETTE_ROUTES.map((item) => item.to);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it("filters routes and actions case-insensitively by label, description, or keywords", () => {
    expect(filterRouteCommands("")).toHaveLength(COMMAND_PALETTE_ROUTES.length);
    expect(filterActionCommands("   ")).toHaveLength(COMMAND_PALETTE_ACTIONS.length);

    expect(filterRouteCommands("VAT").map((r) => r.to)).toContain("/finance/vat-tds");
    expect(filterRouteCommands("byaj").map((r) => r.to)).toContain("/finance/emi/interest");
    expect(filterRouteCommands("udharo").map((r) => r.to)).toContain("/budget/hisab");
    expect(filterRouteCommands("recurring").map((r) => r.to)).toContain("/budget/recurring");
    expect(filterRouteCommands("license").map((r) => r.to)).toContain("/about");
    expect(filterActionCommands("メモ").map((a) => a.actionId)).toEqual(["quick-note"]);
  });
});
