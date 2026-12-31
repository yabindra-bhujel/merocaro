import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  applyTheme,
  HIDDEN_NAV_STORAGE_KEY,
  NUMBER_FORMAT_STORAGE_KEY,
  PREFERENCES_CHANGE_EVENT,
  readHiddenNavIds,
  readSavedTheme,
  resetPreferences,
  saveHiddenNavIds,
  saveTheme,
  THEME_STORAGE_KEY,
} from "./preferences";

describe("preferences", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  afterEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  it("reads, saves, and applies theme preferences and notifies listeners", () => {
    const listener = vi.fn();
    window.addEventListener(PREFERENCES_CHANGE_EVENT, listener);

    expect(readSavedTheme()).toBe("system");

    saveTheme("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    saveTheme("light");
    expect(document.documentElement.classList.contains("dark")).toBe(false);

    window.localStorage.setItem(THEME_STORAGE_KEY, "neon");
    expect(readSavedTheme()).toBe("system");

    applyTheme("dark");
    expect(document.documentElement.classList.contains("dark")).toBe(true);

    window.removeEventListener(PREFERENCES_CHANGE_EVENT, listener);
  });

  it("persists deduplicated hidden nav IDs and ignores malformed JSON", () => {
    expect(readHiddenNavIds()).toEqual([]);

    saveHiddenNavIds(["notes", "vat-tds", "notes"]);
    expect(readHiddenNavIds()).toEqual(["notes", "vat-tds"]);

    saveHiddenNavIds([]);
    expect(window.localStorage.getItem(HIDDEN_NAV_STORAGE_KEY)).toBeNull();

    window.localStorage.setItem(HIDDEN_NAV_STORAGE_KEY, "{broken");
    expect(readHiddenNavIds()).toEqual([]);

    window.localStorage.setItem(
      HIDDEN_NAV_STORAGE_KEY,
      JSON.stringify(["notes", 42, null]),
    );
    expect(readHiddenNavIds()).toEqual(["notes"]);
  });

  it("resets only preference keys while leaving unrelated storage untouched", () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, "dark");
    window.localStorage.setItem(NUMBER_FORMAT_STORAGE_KEY, "intl");
    window.localStorage.setItem(HIDDEN_NAV_STORAGE_KEY, '["notes"]');
    window.localStorage.setItem("slate.calendar.system", "bs");
    window.localStorage.setItem("unrelated.key", "keep");
    document.documentElement.classList.add("dark");

    resetPreferences();

    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem(NUMBER_FORMAT_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem(HIDDEN_NAV_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem("slate.calendar.system")).toBeNull();
    expect(window.localStorage.getItem("unrelated.key")).toBe("keep");
    expect(document.documentElement.classList.contains("dark")).toBe(false);
  });
});
