import type { CalendarSystem } from "../types";
import {
  formatCompactAdDate,
  formatMinutesAsClock,
  formatShortWeekday,
} from "../utils/date-grid";
import {
  formatCompactBsDate,
  getNepalHoliday,
} from "../utils/nepali-calendar";

interface CalendarStatusBarProps {
  selectedDate: string;
  calendarSystem: CalendarSystem;
  nowMinutes: number;
}

export function CalendarStatusBar({
  selectedDate,
  calendarSystem,
  nowMinutes,
}: CalendarStatusBarProps) {
  const weekday = formatShortWeekday(selectedDate);
  const adLabel = formatCompactAdDate(selectedDate);
  const bsLabel = formatCompactBsDate(selectedDate);
  const timeLabel = formatMinutesAsClock(nowMinutes);
  const holiday =
    calendarSystem === "bs" ? getNepalHoliday(selectedDate) : null;

  const primaryLabel =
    calendarSystem === "bs" ? `${bsLabel} (${weekday})` : `${adLabel} (${weekday})`;
  const secondaryLabel = calendarSystem === "bs" ? adLabel : bsLabel;

  return (
    <div className="flex h-9 shrink-0 items-center justify-between gap-4 border-t border-border bg-muted/15 px-4 text-xs text-muted-foreground">
      <div className="flex min-w-0 items-center gap-2 truncate tabular-nums">
        <span className="truncate font-medium text-foreground">
          {primaryLabel}
        </span>
        <span aria-hidden="true" className="text-muted-foreground/60">
          ·
        </span>
        <span className="truncate">{secondaryLabel}</span>
        {holiday ? (
          <>
            <span aria-hidden="true" className="text-muted-foreground/60">
              ·
            </span>
            <span className="truncate font-medium text-rose-600 dark:text-rose-400">
              {holiday}
            </span>
          </>
        ) : null}
      </div>

      <span className="shrink-0 tabular-nums">
        {timeLabel}
        {calendarSystem === "bs" ? " NPT" : ""}
      </span>
    </div>
  );
}
