import { useState } from "react";

import { cn } from "~/lib/utils";

import type { CalendarSystem } from "../types";
import { parseIsoDate, WEEKDAY_LABELS } from "../utils/date-grid";
import { getCellTone, getWeekdayTone } from "../utils/day-tone";
import {
  buildMonthGridForSystem,
  formatMonthNameForSystem,
  getBsDaysInMonth,
  toAdIso,
} from "../utils/nepali-calendar";

type YearDisplayMode = "calendar" | "fiscal";

interface YearMonthEntry {
  year: number;
  month: number;
  key: string;
}

const SHORT_AD_MONTH_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

function formatShortAdDate(adIso: string): string {
  const { year, month, day } = parseIsoDate(adIso);
  return SHORT_AD_MONTH_FORMATTER.format(new Date(year, month - 1, day));
}

function buildMonthEntries(
  year: number,
  calendarSystem: CalendarSystem,
  mode: YearDisplayMode,
): YearMonthEntry[] {
  if (calendarSystem === "bs" && mode === "fiscal") {
    const entries: YearMonthEntry[] = [];
    for (let month = 4; month <= 12; month++) {
      entries.push({ year, month, key: `${year}-${month}` });
    }
    for (let month = 1; month <= 3; month++) {
      entries.push({ year: year + 1, month, key: `${year + 1}-${month}` });
    }
    return entries;
  }

  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    return { year, month, key: `${year}-${month}` };
  });
}

function formatFiscalYearLabel(startBsYear: number): string {
  const endShort = String((startBsYear + 1) % 100).padStart(2, "0");
  return `FY ${startBsYear}/${endShort}`;
}

interface CalendarYearViewProps {
  year: number;
  calendarSystem: CalendarSystem;
  todayIso: string;
  selectedDate: string;
  onSelectMonth: (year: number, month: number) => void;
  onSelectDay: (date: string) => void;
}

export function CalendarYearView({
  year,
  calendarSystem,
  todayIso,
  selectedDate,
  onSelectMonth,
  onSelectDay,
}: CalendarYearViewProps) {
  const [mode, setMode] = useState<YearDisplayMode>("calendar");
  const isFiscalActive = calendarSystem === "bs" && mode === "fiscal";
  const entries = buildMonthEntries(year, calendarSystem, mode);

  const fiscalTotalDays = isFiscalActive
    ? entries.reduce(
        (sum, entry) => sum + getBsDaysInMonth(entry.year, entry.month),
        0,
      )
    : 0;

  return (
    <div className="scroll-region flex-1 min-h-0 p-6">
      <div className="mx-auto max-w-6xl">
        {calendarSystem === "bs" ? (
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground tabular-nums">
              {isFiscalActive ? (
                <>
                  <span className="font-semibold text-foreground">
                    {formatFiscalYearLabel(year)}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>Shrawan {year} – Asar {year + 1}</span>
                  <span aria-hidden="true">·</span>
                  <span>{fiscalTotalDays} days</span>
                </>
              ) : (
                <span>Baisakh – Chaitra {year}</span>
              )}
            </div>

            <div
              role="group"
              aria-label="Year view mode"
              className="flex items-center rounded-md border border-border bg-muted/50 p-0.5"
            >
              {(
                [
                  { value: "calendar", label: "Calendar Year" },
                  { value: "fiscal", label: "Fiscal Year" },
                ] as const
              ).map((option) => {
                const isActive = option.value === mode;
                return (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setMode(option.value)}
                    className={cn(
                      "rounded-sm px-2.5 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                      isActive
                        ? "bg-background font-medium text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        <div className="grid grid-cols-3 gap-x-8 gap-y-8 xl:grid-cols-4">
          {entries.map((entry) => {
            const cells = buildMonthGridForSystem(
              { year: entry.year, month: entry.month },
              calendarSystem,
              todayIso,
            );

            const bsDays = isFiscalActive
              ? getBsDaysInMonth(entry.year, entry.month)
              : null;
            const adRange =
              isFiscalActive && bsDays
                ? `${formatShortAdDate(toAdIso(entry.year, entry.month, 1))} – ${formatShortAdDate(toAdIso(entry.year, entry.month, bsDays))}`
                : null;

            return (
              <section key={entry.key} className="flex flex-col gap-2">
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectMonth(entry.year, entry.month)}
                      className="w-fit rounded-sm text-left text-sm font-semibold tracking-tight text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    >
                      {formatMonthNameForSystem(
                        entry.year,
                        entry.month,
                        calendarSystem,
                      )}
                      {isFiscalActive && entry.year !== year ? (
                        <>
                          {" "}
                          <span className="font-normal text-muted-foreground tabular-nums">
                            {entry.year}
                          </span>
                        </>
                      ) : null}
                    </button>

                    {bsDays !== null ? (
                      <span className="text-[11px] font-medium text-muted-foreground tabular-nums">
                        {bsDays}d
                      </span>
                    ) : null}
                  </div>

                  {adRange ? (
                    <span className="text-[11px] text-muted-foreground tabular-nums">
                      {adRange}
                    </span>
                  ) : null}
                </div>

                <div className="grid grid-cols-7 gap-y-1 text-center">
                  {WEEKDAY_LABELS.map((weekday, index) => {
                    const tone = getWeekdayTone(index, calendarSystem);

                    return (
                      <span
                        key={weekday}
                        className={cn(
                          "pb-1 text-[10px] font-medium",
                          tone === "holiday"
                            ? "text-rose-600/80 dark:text-rose-400/80"
                            : "text-muted-foreground",
                        )}
                      >
                        {weekday[0]}
                      </span>
                    );
                  })}

                  {cells.map((cell) => {
                    const isSelected = cell.date === selectedDate;
                    const tone = getCellTone(
                      cell.weekday,
                      cell.holiday,
                      calendarSystem,
                    );

                    return (
                      <button
                        key={cell.date}
                        type="button"
                        onClick={() => onSelectDay(cell.date)}
                        title={cell.holiday}
                        aria-label={
                          cell.holiday
                            ? `${cell.date}, ${cell.holiday}`
                            : cell.date
                        }
                        aria-pressed={isSelected}
                        className={cn(
                          "mx-auto flex size-7 items-center justify-center rounded-full text-xs tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                          cell.isToday
                            ? tone === "holiday"
                              ? "bg-rose-600 font-semibold text-white"
                              : "bg-foreground font-semibold text-background"
                            : isSelected
                              ? "bg-accent font-semibold text-foreground ring-1 ring-border"
                              : tone === "holiday"
                                ? cell.inCurrentMonth
                                  ? "font-medium text-rose-600 hover:bg-muted dark:text-rose-400"
                                  : "text-rose-400/45 hover:bg-muted/50"
                                : tone === "weekend"
                                  ? cell.inCurrentMonth
                                    ? "text-muted-foreground hover:bg-muted"
                                    : "text-muted-foreground/35 hover:bg-muted/50"
                                  : cell.inCurrentMonth
                                    ? "text-foreground hover:bg-muted"
                                    : "text-muted-foreground/35 hover:bg-muted/50",
                        )}
                      >
                        {cell.day}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}
