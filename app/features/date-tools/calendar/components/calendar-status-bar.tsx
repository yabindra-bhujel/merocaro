import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { formatIsoParts } from "~/lib/nepali-date";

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
}

export function CalendarStatusBar({
  selectedDate,
  calendarSystem,
  nowMinutes,
  todayIso,
}: CalendarStatusBarProps) {
  const [copied, setCopied] = useState(false);

  const weekday = formatShortWeekday(selectedDate);
  const adLabel = formatCompactAdDate(selectedDate);
  const bsNepaliCompact = formatCompactBsDateNepali(selectedDate);
  const bsNepaliLabel = `${bsNepaliCompact} (${formatNepaliWeekday(selectedDate)})`;
  const timeLabel = formatMinutesAsClock(nowMinutes);
  const holiday = getNepalHoliday(selectedDate);

  let bsParts: { year: number; month: number; day: number } | null;
  try {
    bsParts = toBsDate(selectedDate);
  } catch {
    bsParts = null;
  }

  const primaryLabel = calendarSystem === "bs" ? bsNepaliLabel : `${adLabel} (${weekday})`;
  const secondaryLabel = calendarSystem === "bs" ? adLabel : bsNepaliCompact;
  const copyValue =
    calendarSystem === "bs" && bsParts
      ? formatIsoParts(bsParts.year, bsParts.month, bsParts.day)
      : selectedDate;
  const offset = todayIso ? getDayOffset(selectedDate, todayIso) : null;
  const fiscalYear =
    calendarSystem === "bs" && bsParts
      ? formatFiscalYearLabel(getFiscalYearStartYear(bsParts.year, bsParts.month))
      : null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(copyValue);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API can be unavailable in restricted contexts.
    }
  };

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
        {fiscalYear ? (
          <span className="hidden text-[11px] font-medium text-muted-foreground sm:inline">
            {fiscalYear}
          </span>
        ) : null}

        <button
          type="button"
          onClick={handleCopy}
          title={`Copy ${copyValue}`}
          aria-label={`Copy ${copyValue}`}
          className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
        >
          {copied ? (
            <Check className="size-3" aria-hidden="true" />
          ) : (
            <Copy className="size-3" aria-hidden="true" />
          )}
          <span className="hidden font-mono sm:inline">{copied ? "Copied" : copyValue}</span>
        </button>

        <span
          suppressHydrationWarning
          className="border-l border-border pl-3 font-medium text-foreground/80"
        >
          {timeLabel}
          {calendarSystem === "bs" ? " NPT" : ""}
        </span>
      </div>
    </div>
  );
}
