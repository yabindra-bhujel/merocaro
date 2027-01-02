import { formatCurrency, type CurrencyNumberFormat } from "~/lib/currency";
import { cn } from "~/lib/utils";

import type {
  CalendarDayCell as DayCellData,
  CalendarOverlayItem,
  CalendarOverlayTone,
  CalendarSystem,
} from "../types";
import { formatCompactAdDate, formatShortWeekday, WEEKDAY_LABELS } from "../utils/date-grid";
import { getCellTone } from "../utils/day-tone";
import { formatCompactBsDateNepali } from "../utils/nepali-calendar";

const PILL_TONE_CLASS: Record<CalendarOverlayTone, string> = {
  rose: "bg-rose-500/12 text-rose-700 dark:text-rose-300",
  amber: "bg-amber-500/12 text-amber-800 dark:text-amber-300",
  sky: "bg-sky-500/12 text-sky-800 dark:text-sky-300",
  violet: "bg-violet-500/12 text-violet-800 dark:text-violet-300",
  emerald: "bg-emerald-500/12 text-emerald-800 dark:text-emerald-300",
  muted: "bg-muted text-muted-foreground",
};

interface CalendarWeekListProps {
  cells: readonly DayCellData[];
  calendarSystem: CalendarSystem;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  itemsByDate?: Readonly<Record<string, readonly CalendarOverlayItem[]>>;
  showHolidays?: boolean;
  numberFormat?: CurrencyNumberFormat;
}

export function CalendarWeekList({
  cells,
  calendarSystem,
  selectedDate,
  onSelectDate,
  itemsByDate,
  showHolidays = true,
  numberFormat = "nepal",
}: CalendarWeekListProps) {
  return (
    <ul className="flex flex-1 flex-col divide-y divide-border">
      {cells.map((cell) => {
        const isSelected = cell.date === selectedDate;
        const activeHoliday = showHolidays ? cell.holiday : undefined;
        const dayItems = itemsByDate?.[cell.date] ?? [];
        const tone = getCellTone(cell.weekday, activeHoliday, calendarSystem);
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
          <li key={cell.date} className="flex flex-1">
            <button
              type="button"
              data-date={cell.date}
              aria-pressed={isSelected}
              aria-label={activeHoliday ? `${cell.date}, ${activeHoliday}` : cell.date}
              onClick={() => onSelectDate(cell.date)}
              className={cn(
                "flex min-h-16 w-full flex-1 items-center gap-3 border-l-2 py-3 pr-4 pl-3 text-left transition-colors hover:bg-muted/35 focus-visible:outline-2 focus-visible:outline-ring",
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

                <div className="min-w-0 flex-1 space-y-1">
                  <p className="text-xs text-muted-foreground tabular-nums">{crossCalendarLabel}</p>
                  {activeHoliday ? (
                    <p className="line-clamp-2 text-sm leading-snug font-medium text-rose-600 dark:text-rose-400">
                      {activeHoliday}
                    </p>
                  ) : cell.isToday && dayItems.length === 0 ? (
                    <p className="text-xs font-medium text-muted-foreground">Today</p>
                  ) : null}

                  {dayItems.length > 0 ? (
                    <div className="flex flex-wrap gap-1 pt-0.5">
                      {dayItems.map((item) => (
                        <span
                          key={item.id}
                          className={cn(
                            "inline-flex max-w-full items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium",
                            PILL_TONE_CLASS[item.tone],
                          )}
                        >
                          <span className="truncate">{item.title}</span>
                          {typeof item.amount === "number" ? (
                            <span className="shrink-0 opacity-85 tabular-nums">
                              · {item.flow === "in" ? "+" : item.flow === "out" ? "-" : ""}
                              {formatCurrency(item.amount, numberFormat)}
                            </span>
                          ) : null}
                        </span>
                      ))}
                    </div>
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
