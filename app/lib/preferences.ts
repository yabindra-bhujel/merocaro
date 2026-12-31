import { CALENDAR_SYSTEM_STORAGE_KEY } from "./nepali-date";

export type ThemePreference = "light" | "dark" | "system";

export const THEME_STORAGE_KEY = "slate.theme";
export const HIDDEN_NAV_STORAGE_KEY = "slate.sidebar.hidden";
export const NUMBER_FORMAT_STORAGE_KEY = "slate.budget.numberFormat";
export const CALENDAR_VIEW_STORAGE_KEY = "slate.calendar.view";

/** Custom event fired on same-tab preference writes (storage events only fire cross-tab). */
export const PREFERENCES_CHANGE_EVENT = "slate:preferences-change";

const RESETTABLE_KEYS = [
  THEME_STORAGE_KEY,
  HIDDEN_NAV_STORAGE_KEY,
  NUMBER_FORMAT_STORAGE_KEY,
  CALENDAR_SYSTEM_STORAGE_KEY,
  CALENDAR_VIEW_STORAGE_KEY,
] as const;

export function notifyPreferencesChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(PREFERENCES_CHANGE_EVENT));
  }
}

export function subscribeToPreferences(listener: () => void): () => void {
  if (typeof window === "undefined") {
    return () => {};
  }

  function handleStorage(event: StorageEvent) {
    if (
      event.key === null ||
      (RESETTABLE_KEYS as readonly string[]).includes(event.key)
    ) {
      listener();
    }
  }

  window.addEventListener(PREFERENCES_CHANGE_EVENT, listener);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(PREFERENCES_CHANGE_EVENT, listener);
    window.removeEventListener("storage", handleStorage);
  };
}

export function readSavedTheme(): ThemePreference {
  if (typeof window === "undefined") {
    return "system";
  }

  try {
    const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === "light" || saved === "dark" || saved === "system") {
      return saved;
    }
    return "system";
  } catch {
    return "system";
  }
}

export function saveTheme(theme: ThemePreference): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage write errors.
  }
  applyTheme(theme);
  notifyPreferencesChanged();
}

export function applyTheme(theme: ThemePreference): void {
  if (typeof document === "undefined") {
    return;
  }

  const prefersDark =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;

  const isDark = theme === "dark" || (theme === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", isDark);
}

/**
 * Stores hidden nav IDs rather than visible IDs so newly added tools appear
 * by default for existing users.
 */
export function readHiddenNavIds(): string[] {
  if (typeof window === "undefined") {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(HIDDEN_NAV_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter((item): item is string => typeof item === "string");
  } catch {
    return [];
  }
}

export function saveHiddenNavIds(ids: readonly string[]): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const unique = [...new Set(ids)];
    if (unique.length === 0) {
      window.localStorage.removeItem(HIDDEN_NAV_STORAGE_KEY);
    } else {
      window.localStorage.setItem(
        HIDDEN_NAV_STORAGE_KEY,
        JSON.stringify(unique),
      );
    }
  } catch {
    // Ignore storage write errors.
  }
  notifyPreferencesChanged();
}

/**
 * Clears workspace preferences while leaving persisted SQLite data intact.
 */
export function resetPreferences(): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    for (const key of RESETTABLE_KEYS) {
      window.localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors.
  }
  applyTheme("system");
  notifyPreferencesChanged();
}
