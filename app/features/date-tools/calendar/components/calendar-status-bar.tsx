import { cn } from "~/lib/utils";

import type { CalendarSystem } from "../types";
import {
  formatCompactAdDate,
  formatMinutesAsClock,
  formatShortWeekday,
  getDayOffset,
} from "../utils/date-grid";
import {
  formatCompactBsDateNepali,
  formatFiscalYearLabel,
  formatNepaliWeekday,
  getFiscalYearStartYear,
  getNepalHoliday,
  toBsDate,
} from "../utils/nepali-calendar";

function formatOffsetLabel(offset: number): string {
  if (offset === 0) {
    return "Today";
  }
  const abs = Math.abs(offset);
  return offset > 0 ? `In ${abs}d` : `${abs}d ago`;
}

interface CalendarStatusBarProps {
  selectedDate: string;
  calendarSystem: CalendarSystem;
  nowMinutes: number;
  todayIso?: string;
  showHolidays?: boolean;
  selectedItemCount?: number;
  onOpenAgenda?: () => void;
}

export function CalendarStatusBar({
  selectedDate,
  calendarSystem,
  nowMinutes,
  todayIso,
  showHolidays = true,
  selectedItemCount = 0,
  onOpenAgenda,
}: CalendarStatusBarProps) {
  const weekday = formatShortWeekday(selectedDate);
  const adLabel = formatCompactAdDate(selectedDate);
  const bsNepaliCompact = formatCompactBsDateNepali(selectedDate);
  const bsNepaliLabel = `${bsNepaliCompact} (${formatNepaliWeekday(selectedDate)})`;
  const timeLabel = formatMinutesAsClock(nowMinutes);
  const holiday = showHolidays ? getNepalHoliday(selectedDate) : null;

  let bsParts: { year: number; month: number; day: number } | null;
  try {
    bsParts = toBsDate(selectedDate);
  } catch {
    bsParts = null;
  }

  const primaryLabel = calendarSystem === "bs" ? bsNepaliLabel : `${adLabel} (${weekday})`;
  const secondaryLabel = calendarSystem === "bs" ? adLabel : bsNepaliCompact;
  const offset = todayIso ? getDayOffset(selectedDate, todayIso) : null;
  const fiscalYear =
    calendarSystem === "bs" && bsParts
      ? formatFiscalYearLabel(getFiscalYearStartYear(bsParts.year, bsParts.month))
      : null;

  return (
    <div className="flex shrink-0 flex-col gap-2 border-t border-border bg-muted/20 px-3 py-2 text-xs text-muted-foreground sm:h-10 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:py-0 sm:px-4">
      <div className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1 tabular-nums sm:gap-2.5">
        <span className="truncate font-semibold text-foreground">{primaryLabel}</span>

        <span aria-hidden="true" className="text-muted-foreground/50">
          ·
        </span>

        <span className="truncate">{secondaryLabel}</span>

        {offset !== null && offset !== 0 ? (
          <span className="inline-flex shrink-0 rounded-full bg-background px-2 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-border">
            {formatOffsetLabel(offset)}
          </span>
        ) : null}

        {holiday ? (
          <span className="inline-flex max-w-full truncate rounded-md bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-600 sm:max-w-64 dark:text-rose-400">
            {holiday}
          </span>
        ) : null}
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 tabular-nums sm:justify-end">
        {onOpenAgenda ? (
          <button
            type="button"
            onClick={onOpenAgenda}
            className="inline-flex h-6 items-center gap-1 rounded-md border border-border bg-background px-2 text-[11px] font-medium text-foreground transition-colors hover:bg-muted lg:hidden"
          >
            Agenda
            {selectedItemCount > 0 ? (
              <span className="rounded-full bg-muted px-1.5 text-[10px] font-semibold">
                {selectedItemCount}
              </span>
            ) : null}
          </button>
        ) : null}

        {fiscalYear ? (
          <span className="hidden text-[11px] font-medium text-muted-foreground sm:inline">
            {fiscalYear}
          </span>
        ) : null}

        <span
          suppressHydrationWarning
          className={cn(
            "font-medium text-foreground/80",
            fiscalYear && "sm:border-l sm:border-border sm:pl-3",
          )}
        >
          {timeLabel}
          {calendarSystem === "bs" ? " NPT" : ""}
        </span>
      </div>
    </div>
  );
}
