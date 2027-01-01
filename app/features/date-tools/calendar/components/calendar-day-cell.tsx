import { cn } from "~/lib/utils";

import type { CalendarDayCell as DayCellData, CalendarSystem } from "../types";
import { getCellTone } from "../utils/day-tone";

interface CalendarDayCellProps {
  cell: DayCellData;
  calendarSystem: CalendarSystem;
  isSelected: boolean;
  onSelectDate: (date: string) => void;
}

export function CalendarDayCell({
  cell,
  calendarSystem,
  isSelected,
  onSelectDate,
}: CalendarDayCellProps) {
  const tone = getCellTone(cell.weekday, cell.holiday, calendarSystem);
  const isHolidayTone = tone === "holiday";
  const isWeekend = tone === "weekend";

  const numberToneClass = cell.isToday
    ? isHolidayTone
      ? "bg-rose-600 text-white dark:bg-rose-500"
      : "bg-foreground text-background"
    : isSelected
      ? isHolidayTone
        ? "bg-rose-50 text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:ring-rose-800"
        : "bg-accent text-foreground ring-1 ring-border"
      : isHolidayTone
        ? cell.inCurrentMonth
          ? "text-rose-600 dark:text-rose-400"
          : "text-rose-400/60 dark:text-rose-500/45"
        : isWeekend
          ? cell.inCurrentMonth
            ? "text-muted-foreground"
            : "text-muted-foreground/45"
          : cell.inCurrentMonth
            ? "text-foreground"
            : "text-muted-foreground/45";

  return (
    <button
      type="button"
      data-date={cell.date}
      aria-pressed={isSelected}
      aria-label={cell.holiday ? `${cell.date}, ${cell.holiday}` : cell.date}
      onClick={() => onSelectDate(cell.date)}
      className={cn(
        "group relative flex min-h-16 flex-col justify-between border-r border-b border-border p-0.5 text-left transition-colors last:border-r-0 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring max-md:min-h-20 sm:min-h-24 sm:p-2.5",
        cell.inCurrentMonth
          ? isSelected && !cell.isToday
            ? "bg-muted/35 hover:bg-muted/50"
            : "bg-background hover:bg-muted/35"
          : "bg-muted/20 hover:bg-muted/35",
      )}
    >
      <div className="flex w-full flex-col items-start gap-0.5 sm:flex-row sm:items-center sm:justify-between">
        <span
          className={cn(
            "inline-flex size-6 items-center justify-center rounded-full text-xs font-bold tabular-nums sm:size-8 sm:text-base",
            numberToneClass,
          )}
        >
          {cell.day}
        </span>

        {cell.secondaryLabel ? (
          <span
            className={cn(
              "text-[10px] font-medium tabular-nums sm:text-xs",
              cell.inCurrentMonth ? "text-muted-foreground/75" : "text-muted-foreground/35",
            )}
          >
            {cell.secondaryLabel}
          </span>
        ) : null}
      </div>

      {cell.holiday ? (
        <span
          className={cn(
            "mt-0.5 line-clamp-2 w-full text-[9px] font-semibold leading-tight sm:mt-1 sm:text-xs sm:leading-snug",
            cell.inCurrentMonth
              ? "text-rose-600/90 dark:text-rose-400/90"
              : "text-rose-500/50 dark:text-rose-400/45",
          )}
        >
          {cell.holiday}
        </span>
      ) : null}
    </button>
  );
}
