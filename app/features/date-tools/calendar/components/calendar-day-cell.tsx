import type { CurrencyNumberFormat } from "~/lib/currency";
import { cn } from "~/lib/utils";

import type {
  CalendarDayCell as DayCellData,
  CalendarOverlayItem,
  CalendarOverlayTone,
  CalendarSystem,
} from "../types";
import { formatCompactCash, summarizeDayCashFlow } from "../utils/calendar-overlays";
import { getCellTone } from "../utils/day-tone";

const MAX_VISIBLE_CHIPS = 2;
const MAX_VISIBLE_DOTS = 4;

const DOT_TONE_CLASS: Record<CalendarOverlayTone, string> = {
  rose: "bg-rose-500",
  amber: "bg-amber-500",
  sky: "bg-sky-500",
  violet: "bg-violet-500",
  emerald: "bg-emerald-500",
  muted: "bg-muted-foreground/50",
};

const CHIP_TONE_CLASS: Record<CalendarOverlayTone, string> = {
  rose: "bg-rose-500/12 text-rose-700 dark:text-rose-300",
  amber: "bg-amber-500/12 text-amber-800 dark:text-amber-300",
  sky: "bg-sky-500/12 text-sky-800 dark:text-sky-300",
  violet: "bg-violet-500/12 text-violet-800 dark:text-violet-300",
  emerald: "bg-emerald-500/12 text-emerald-800 dark:text-emerald-300",
  muted: "bg-muted text-muted-foreground",
};

interface CalendarDayCellProps {
  cell: DayCellData;
  calendarSystem: CalendarSystem;
  isSelected: boolean;
  onSelectDate: (date: string) => void;
  items?: readonly CalendarOverlayItem[];
  showHolidays?: boolean;
  numberFormat?: CurrencyNumberFormat;
}

export function CalendarDayCell({
  cell,
  calendarSystem,
  isSelected,
  onSelectDate,
  items = [],
  showHolidays = true,
  numberFormat = "nepal",
}: CalendarDayCellProps) {
  const activeHoliday = showHolidays ? cell.holiday : undefined;
  const tone = getCellTone(cell.weekday, activeHoliday, calendarSystem);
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

  const baseAriaLabel = activeHoliday ? `${cell.date}, ${activeHoliday}` : cell.date;
  const ariaLabel =
    items.length > 0
      ? `${baseAriaLabel}, ${items.length} ${items.length === 1 ? "item" : "items"}`
      : baseAriaLabel;

  const visibleChips = items.slice(0, MAX_VISIBLE_CHIPS);
  const overflowCount = Math.max(0, items.length - MAX_VISIBLE_CHIPS);
  const visibleDots = items.slice(0, MAX_VISIBLE_DOTS);
  const dayCash = summarizeDayCashFlow(items);
  const hasDayCash = dayCash.inflow > 0 || dayCash.outflow > 0;

  return (
    <button
      type="button"
      data-date={cell.date}
      aria-pressed={isSelected}
      aria-label={ariaLabel}
      onClick={() => onSelectDate(cell.date)}
      className={cn(
        "group relative flex min-h-16 flex-col justify-between border-r border-b border-border p-0.5 text-left transition-colors last:border-r-0 focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring max-md:min-h-20 sm:min-h-24 sm:p-2",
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
            "inline-flex size-6 items-center justify-center rounded-full text-xs font-bold tabular-nums sm:size-7 sm:text-sm",
            numberToneClass,
          )}
        >
          {cell.day}
        </span>

        {cell.secondaryLabel ? (
          <span
            className={cn(
              "text-[10px] font-medium tabular-nums sm:text-[11px]",
              cell.inCurrentMonth ? "text-muted-foreground/75" : "text-muted-foreground/35",
            )}
          >
            {cell.secondaryLabel}
          </span>
        ) : null}
      </div>

      <div className="mt-1 flex w-full min-w-0 flex-col gap-0.5">
        {activeHoliday ? (
          <span
            className={cn(
              "line-clamp-1 w-full text-[9px] font-semibold leading-tight sm:text-[11px] sm:leading-snug",
              cell.inCurrentMonth
                ? "text-rose-600/90 dark:text-rose-400/90"
                : "text-rose-500/50 dark:text-rose-400/45",
            )}
          >
            {activeHoliday}
          </span>
        ) : null}

        {items.length > 0 ? (
          <>
            <div className="flex items-center gap-0.5 sm:hidden" aria-hidden="true">
              {visibleDots.map((item) => (
                <span
                  key={item.id}
                  className={cn(
                    "size-1.5 rounded-full",
                    DOT_TONE_CLASS[item.tone],
                    !cell.inCurrentMonth && "opacity-50",
                  )}
                />
              ))}
            </div>

            <div className="hidden min-w-0 flex-col gap-0.5 sm:flex">
              {hasDayCash ? (
                <div
                  className={cn(
                    "flex flex-wrap items-center gap-x-1.5 px-0.5 font-mono text-[10px] font-semibold tabular-nums",
                    !cell.inCurrentMonth && "opacity-55",
                  )}
                >
                  {dayCash.inflow > 0 ? (
                    <span className="text-emerald-700 dark:text-emerald-400">
                      {formatCompactCash(dayCash.inflow, "in", numberFormat)}
                    </span>
                  ) : null}
                  {dayCash.outflow > 0 ? (
                    <span className="text-rose-700 dark:text-rose-400">
                      {formatCompactCash(dayCash.outflow, "out", numberFormat)}
                    </span>
                  ) : null}
                </div>
              ) : null}
              {visibleChips.map((item) => (
                <span
                  key={item.id}
                  className={cn(
                    "flex items-center gap-1 rounded px-1 py-0.5 text-[10px] font-medium leading-tight",
                    CHIP_TONE_CLASS[item.tone],
                    !cell.inCurrentMonth && "opacity-55",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn("size-1.5 shrink-0 rounded-full", DOT_TONE_CLASS[item.tone])}
                  />
                  <span className="truncate">{item.title}</span>
                </span>
              ))}
              {overflowCount > 0 ? (
                <span className="px-1 text-[10px] font-medium text-muted-foreground tabular-nums">
                  +{overflowCount} more
                </span>
              ) : null}
            </div>
          </>
        ) : null}
      </div>
    </button>
  );
}
