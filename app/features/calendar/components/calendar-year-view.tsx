import { cn } from "~/lib/utils";

import type { CalendarSystem } from "../types";
import { WEEKDAY_LABELS } from "../utils/date-grid";
import { getCellTone, getWeekdayTone } from "../utils/day-tone";
import {
  buildMonthGridForSystem,
  formatMonthNameForSystem,
} from "../utils/nepali-calendar";

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1);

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
  return (
    <div className="scroll-region flex-1 min-h-0 p-6">
      <div className="mx-auto grid max-w-6xl grid-cols-3 gap-x-8 gap-y-8 xl:grid-cols-4">
        {MONTHS.map((month) => {
          const cells = buildMonthGridForSystem(
            { year, month },
            calendarSystem,
            todayIso,
          );

          return (
            <section key={month} className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => onSelectMonth(year, month)}
                className="w-fit rounded-sm text-left text-sm font-semibold tracking-tight text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                {formatMonthNameForSystem(year, month, calendarSystem)}
              </button>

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
  );
}
