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
      ? "bg-rose-600 font-semibold text-white dark:bg-rose-500"
      : "bg-foreground font-semibold text-background"
    : isSelected
      ? isHolidayTone
        ? "bg-rose-50 font-semibold text-rose-700 ring-1 ring-rose-200 dark:bg-rose-950 dark:text-rose-200 dark:ring-rose-800"
        : "bg-accent font-semibold text-foreground ring-1 ring-border"
      : isHolidayTone
        ? cell.inCurrentMonth
          ? "font-medium text-rose-600 dark:text-rose-400"
          : "text-rose-400/60 dark:text-rose-500/45"
        : isWeekend
          ? cell.inCurrentMonth
            ? "font-medium text-muted-foreground"
            : "text-muted-foreground/45"
          : cell.inCurrentMonth
            ? "font-medium text-foreground"
            : "text-muted-foreground/45";

  return (
    <button
      type="button"
      data-date={cell.date}
      aria-pressed={isSelected}
      aria-label={cell.holiday ? `${cell.date}, ${cell.holiday}` : cell.date}
      onClick={() => onSelectDate(cell.date)}
      className={cn(
        "group relative flex min-h-24 flex-col justify-between border-r border-b border-border p-2.5 text-left transition-colors last:border-r-0 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
        cell.inCurrentMonth
          ? isSelected && !cell.isToday
            ? "bg-muted/35 hover:bg-muted/50"
            : "bg-background hover:bg-muted/35"
          : "bg-muted/20 hover:bg-muted/35",
      )}
    >
      <div className="flex w-full items-center justify-between">
        <span
          className={cn(
            "inline-flex size-7 items-center justify-center rounded-full text-sm tabular-nums",
            numberToneClass,
          )}
        >
          {cell.day}
        </span>

        {cell.secondaryLabel ? (
          <span
            className={cn(
              "text-xs tabular-nums",
              cell.inCurrentMonth
                ? "text-muted-foreground/65"
                : "text-muted-foreground/35",
            )}
          >
            {cell.secondaryLabel}
          </span>
        ) : null}
      </div>

      {cell.holiday ? (
        <span
          className={cn(
            "mt-1 truncate w-full text-[11px] leading-tight",
            cell.inCurrentMonth
              ? "text-rose-600/85 dark:text-rose-400/90"
              : "text-rose-500/50 dark:text-rose-400/45",
          )}
        >
          {cell.holiday}
        </span>
      ) : null}
    </button>
  );
}
