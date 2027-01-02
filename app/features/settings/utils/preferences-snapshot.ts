import { CALENDAR_SYSTEM_STORAGE_KEY } from "~/lib/nepali-date";
import {
  CALENDAR_LAYERS_STORAGE_KEY,
  CALENDAR_VIEW_STORAGE_KEY,
  HIDDEN_NAV_STORAGE_KEY,
  notifyPreferencesChanged,
  NUMBER_FORMAT_STORAGE_KEY,
  THEME_STORAGE_KEY,
} from "~/lib/preferences";

const ALLOWED_PREFERENCE_KEYS = [
  THEME_STORAGE_KEY,
  HIDDEN_NAV_STORAGE_KEY,
  NUMBER_FORMAT_STORAGE_KEY,
  CALENDAR_SYSTEM_STORAGE_KEY,
  CALENDAR_VIEW_STORAGE_KEY,
  CALENDAR_LAYERS_STORAGE_KEY,
] as const;

export function readPreferencesSnapshot(): Record<string, string> {
  const snapshot: Record<string, string> = {};
  if (typeof window === "undefined") {
    return snapshot;
  }

  for (const key of ALLOWED_PREFERENCE_KEYS) {
    try {
      const value = window.localStorage.getItem(key);
      if (value !== null) {
        snapshot[key] = value;
      }
    } catch {
      // Ignore storage read errors.
    }
  }
  return snapshot;
}

export function restorePreferencesSnapshot(preferences: Record<string, string> | undefined): void {
  if (!preferences || typeof window === "undefined") {
    return;
  }

  let changed = false;
  for (const key of ALLOWED_PREFERENCE_KEYS) {
    const value = preferences[key];
    if (typeof value !== "string") {
      continue;
    }
    try {
      window.localStorage.setItem(key, value);
      changed = true;
    } catch {
      // Ignore storage write errors.
    }
  }

  if (changed) {
    notifyPreferencesChanged();
  }
}
