import type { CalendarSystem } from "../types";

export type DayTone = "holiday" | "weekend" | "default";

export function getWeekdayTone(
  weekday: number,
  system: CalendarSystem,
): DayTone {
  if (system === "bs") {
    return weekday === 6 ? "holiday" : "default";
  }

  if (weekday === 0) {
    return "holiday";
  }

  if (weekday === 6) {
    return "weekend";
  }

  return "default";
}

export function getCellTone(
  weekday: number,
  holiday: string | undefined,
  system: CalendarSystem,
): DayTone {
  if (holiday) {
    return "holiday";
  }

  return getWeekdayTone(weekday, system);
}
