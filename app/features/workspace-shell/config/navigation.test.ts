import { describe, expect, it } from "vitest";

import {
  findNavItemByPath,
  SYSTEM_NAV_ITEMS,
  WORKSPACE_NAV_ITEMS,
} from "./navigation";

describe("navigation config", () => {
  it("contains workspace apps and system items with unique ids and routes", () => {
    const all = [...WORKSPACE_NAV_ITEMS, ...SYSTEM_NAV_ITEMS];
    expect(new Set(all.map((item) => item.id)).size).toBe(all.length);
    expect(new Set(all.map((item) => item.to)).size).toBe(all.length);
    expect(WORKSPACE_NAV_ITEMS.map((item) => item.id)).toEqual([
      "calendar",
      "tasks",
      "budget",
      "notes",
    ]);
    expect(SYSTEM_NAV_ITEMS.map((item) => item.id)).toEqual(["settings"]);
  });

  it("finds navigation items for exact and nested paths", () => {
    expect(findNavItemByPath("/calendar")?.id).toBe("calendar");
    expect(findNavItemByPath("/calendar/2026/12")?.id).toBe("calendar");
    expect(findNavItemByPath("/settings")?.id).toBe("settings");
    expect(findNavItemByPath("/unknown")).toBeUndefined();
    expect(findNavItemByPath("/")).toBeUndefined();
  });
});
