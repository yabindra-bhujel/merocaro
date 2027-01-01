import { cn } from "~/lib/utils";

import type { CalendarDayCell as DayCellData, CalendarSystem } from "../types";
import { formatCompactAdDate, formatShortWeekday, WEEKDAY_LABELS } from "../utils/date-grid";
import { getCellTone } from "../utils/day-tone";
import { formatCompactBsDateNepali } from "../utils/nepali-calendar";

interface CalendarWeekListProps {
  cells: readonly DayCellData[];
  calendarSystem: CalendarSystem;
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export function CalendarWeekList({
  cells,
  calendarSystem,
  selectedDate,
  onSelectDate,
}: CalendarWeekListProps) {
  return (
    <ul className="divide-y divide-border border-b border-border">
      {cells.map((cell) => {
        const isSelected = cell.date === selectedDate;
        const tone = getCellTone(cell.weekday, cell.holiday, calendarSystem);
        const isHolidayTone = tone === "holiday";
        const weekdayLabel = WEEKDAY_LABELS[cell.weekday] ?? formatShortWeekday(cell.date);
        const crossCalendarLabel =
          calendarSystem === "bs"
            ? formatCompactAdDate(cell.date)
            : formatCompactBsDateNepali(cell.date);

        const dayBadgeClass = cell.isToday
          ? isHolidayTone
            ? "bg-rose-600 text-white dark:bg-rose-500"
            : "bg-foreground text-background"
          : isSelected
            ? isHolidayTone
              ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:ring-rose-800"
              : "bg-accent text-foreground ring-1 ring-border"
            : isHolidayTone
              ? "text-rose-600 dark:text-rose-400"
              : tone === "weekend"
                ? "text-muted-foreground"
                : "text-foreground";

        return (
          <li key={cell.date}>
            <button
              type="button"
              data-date={cell.date}
              aria-pressed={isSelected}
              aria-label={cell.holiday ? `${cell.date}, ${cell.holiday}` : cell.date}
              onClick={() => onSelectDate(cell.date)}
              className={cn(
                "flex w-full items-center gap-3 border-l-2 py-3.5 pr-4 pl-3 text-left transition-colors hover:bg-muted/35 focus-visible:outline-2 focus-visible:outline-ring",
                isSelected ? "border-foreground bg-muted/25" : "border-transparent",
                !cell.inCurrentMonth && "opacity-75",
              )}
            >
              <div className="w-10 shrink-0 text-center">
                <div
                  className={cn(
                    "text-[10px] font-semibold tracking-wide uppercase",
                    isHolidayTone ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground",
                  )}
                >
                  {weekdayLabel}
                </div>
              </div>

              <div className="flex min-w-0 flex-1 items-center gap-3">
                <span
                  className={cn(
                    "inline-flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums",
                    dayBadgeClass,
                  )}
                >
                  {cell.day}
                </span>

                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-xs text-muted-foreground tabular-nums">{crossCalendarLabel}</p>
                  {cell.holiday ? (
                    <p className="line-clamp-2 text-sm leading-snug font-medium text-rose-600 dark:text-rose-400">
                      {cell.holiday}
                    </p>
                  ) : cell.isToday ? (
                    <p className="text-xs font-medium text-muted-foreground">Today</p>
                  ) : null}
                </div>
              </div>

              {isSelected ? <span className="sr-only">Selected</span> : null}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
