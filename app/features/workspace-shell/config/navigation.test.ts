import { describe, expect, it } from "vitest";

import {
  findNavItemByPath,
  SYSTEM_NAV_ITEMS,
  WORKSPACE_NAV_ITEMS,
} from "./navigation";

describe("navigation config", () => {
  it("contains workspace apps with Date Tools parent and unique ids/routes", () => {
    const all = [...WORKSPACE_NAV_ITEMS, ...SYSTEM_NAV_ITEMS];
    const allIds = all.flatMap((item) => [
      item.id,
      ...(item.children?.map((child) => child.id) ?? []),
    ]);
    expect(new Set(allIds).size).toBe(allIds.length);
    expect(WORKSPACE_NAV_ITEMS.map((item) => item.id)).toEqual([
      "date-tools",
      "tasks",
      "budget",
      "notes",
    ]);
    expect(WORKSPACE_NAV_ITEMS[0]?.children?.map((item) => item.id)).toEqual([
      "calendar",
      "date-converter",
      "date-calculator",
    ]);
    expect(SYSTEM_NAV_ITEMS.map((item) => item.id)).toEqual(["settings"]);
  });

  it("finds navigation items for exact and nested paths, preferring children", () => {
    expect(findNavItemByPath("/calendar")?.id).toBe("calendar");
    expect(findNavItemByPath("/calendar/2026/12")?.id).toBe("calendar");
    expect(findNavItemByPath("/date-tools/converter")?.id).toBe(
      "date-converter",
    );
    expect(findNavItemByPath("/date-tools/calculator")?.id).toBe(
      "date-calculator",
    );
    expect(findNavItemByPath("/settings")?.id).toBe("settings");
    expect(findNavItemByPath("/unknown")).toBeUndefined();
    expect(findNavItemByPath("/")).toBeUndefined();
  });
});
