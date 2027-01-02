import type { CurrencyNumberFormat } from "~/lib/currency";
import { cn } from "~/lib/utils";

import type { CalendarDayCell as DayCellData, CalendarOverlayItem, CalendarSystem } from "../types";
import { WEEKDAY_LABELS } from "../utils/date-grid";
import { getWeekdayTone } from "../utils/day-tone";
import { CalendarDayCell } from "./calendar-day-cell";

interface CalendarGridProps {
  cells: readonly DayCellData[];
  calendarSystem: CalendarSystem;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  itemsByDate?: Readonly<Record<string, readonly CalendarOverlayItem[]>>;
  showHolidays?: boolean;
  numberFormat?: CurrencyNumberFormat;
}

export function CalendarGrid({
  cells,
  calendarSystem,
  selectedDate,
  onSelectDate,
  itemsByDate,
  showHolidays = true,
  numberFormat = "nepal",
}: CalendarGridProps) {
  const isWeekGrid = cells.length === 7;

  return (
    <div className="flex min-h-0 flex-1 flex-col max-md:flex-none max-md:flex-grow-0">
      <div className="grid shrink-0 grid-cols-7 border-b border-border bg-muted/20">
        {WEEKDAY_LABELS.map((weekday, index) => {
          const tone = getWeekdayTone(index, calendarSystem);

          return (
            <div
              key={weekday}
              className={cn(
                "border-r border-border px-1 py-1.5 text-center text-[11px] font-medium last:border-r-0 sm:px-3 sm:py-2 sm:text-left sm:text-xs",
                tone === "holiday" ? "text-rose-600 dark:text-rose-400" : "text-muted-foreground",
              )}
            >
              {weekday}
            </div>
          );
        })}
      </div>

      <div
        className={cn(
          "grid grid-cols-7 max-md:auto-rows-auto [&>*:nth-last-child(-n+7)]:border-b-0",
          isWeekGrid
            ? "grid-rows-1 md:min-h-0 md:flex-1"
            : "md:min-h-0 md:flex-1 md:overflow-y-auto",
          !isWeekGrid && (cells.length <= 35 ? "md:grid-rows-5" : "md:grid-rows-6"),
        )}
      >
        {cells.map((cell) => (
          <CalendarDayCell
            key={cell.date}
            cell={cell}
            calendarSystem={calendarSystem}
            isSelected={cell.date === selectedDate}
            onSelectDate={onSelectDate}
            items={itemsByDate?.[cell.date]}
            showHolidays={showHolidays}
            numberFormat={numberFormat}
          />
        ))}
      </div>
    </div>
  );
}
