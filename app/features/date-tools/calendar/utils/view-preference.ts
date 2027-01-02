import { CALENDAR_LAYERS_STORAGE_KEY } from "~/lib/preferences";

import type {
  CalendarLayerKey,
  CalendarLayerVisibility,
  CalendarSystem,
  CalendarViewMode,
} from "../types";

const VIEW_STORAGE_KEY = "slate.calendar.view";
const SYSTEM_STORAGE_KEY = "slate.calendar.system";

const DEFAULT_VIEW: CalendarViewMode = "month";
const DEFAULT_SYSTEM: CalendarSystem = "ad";

export const DEFAULT_CALENDAR_LAYERS: CalendarLayerVisibility = {
  holidays: true,
  recurring: true,
  invoices: true,
  rent: true,
  personal: true,
};

const LAYER_KEYS: readonly CalendarLayerKey[] = [
  "holidays",
  "recurring",
  "invoices",
  "rent",
  "personal",
];

const VALID_VIEWS = new Set<CalendarViewMode>(["month", "week", "year"]);
const VALID_SYSTEMS = new Set<CalendarSystem>(["ad", "bs"]);

export function readSavedCalendarView(): CalendarViewMode {
  if (typeof window === "undefined") {
    return DEFAULT_VIEW;
  }

  try {
    const saved = window.localStorage.getItem(VIEW_STORAGE_KEY);
    if (saved && VALID_VIEWS.has(saved as CalendarViewMode)) {
      return saved as CalendarViewMode;
    }
  } catch {
    // Ignore storage access errors (e.g., restricted browser contexts).
  }

  return DEFAULT_VIEW;
}

export function saveCalendarView(view: CalendarViewMode): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(VIEW_STORAGE_KEY, view);
  } catch {
    // Ignore storage write errors.
  }
}

export function readSavedCalendarSystem(): CalendarSystem {
  if (typeof window === "undefined") {
    return DEFAULT_SYSTEM;
  }

  try {
    const saved = window.localStorage.getItem(SYSTEM_STORAGE_KEY);
    if (saved && VALID_SYSTEMS.has(saved as CalendarSystem)) {
      return saved as CalendarSystem;
    }
  } catch {
    // Ignore storage access errors.
  }

  return DEFAULT_SYSTEM;
}

export function saveCalendarSystem(system: CalendarSystem): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(SYSTEM_STORAGE_KEY, system);
  } catch {
    // Ignore storage write errors.
  }
}

export function readSavedCalendarLayers(): CalendarLayerVisibility {
  if (typeof window === "undefined") {
    return { ...DEFAULT_CALENDAR_LAYERS };
  }

  try {
    const raw = window.localStorage.getItem(CALENDAR_LAYERS_STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_CALENDAR_LAYERS };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return { ...DEFAULT_CALENDAR_LAYERS };
    }
    const record = parsed as Record<string, unknown>;
    const result: CalendarLayerVisibility = { ...DEFAULT_CALENDAR_LAYERS };
    for (const key of LAYER_KEYS) {
      if (typeof record[key] === "boolean") {
        result[key] = record[key];
      }
    }
    return result;
  } catch {
    return { ...DEFAULT_CALENDAR_LAYERS };
  }
}

export function saveCalendarLayers(layers: CalendarLayerVisibility): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(CALENDAR_LAYERS_STORAGE_KEY, JSON.stringify(layers));
  } catch {
    // Ignore storage write errors.
  }
}
