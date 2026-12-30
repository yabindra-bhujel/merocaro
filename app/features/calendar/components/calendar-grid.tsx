import { cn } from "~/lib/utils";

import type { CalendarDayCell as DayCellData, CalendarSystem } from "../types";
import { WEEKDAY_LABELS } from "../utils/date-grid";
import { getWeekdayTone } from "../utils/day-tone";
import { CalendarDayCell } from "./calendar-day-cell";

interface CalendarGridProps {
  cells: readonly DayCellData[];
  calendarSystem: CalendarSystem;
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

export function CalendarGrid({
  cells,
  calendarSystem,
  selectedDate,
  onSelectDate,
}: CalendarGridProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="grid shrink-0 grid-cols-7 border-b border-border bg-muted/20">
        {WEEKDAY_LABELS.map((weekday, index) => {
          const tone = getWeekdayTone(index, calendarSystem);

          return (
            <div
              key={weekday}
              className={cn(
                "border-r border-border px-3 py-2 text-xs font-medium last:border-r-0",
                tone === "holiday"
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-muted-foreground",
              )}
            >
              {weekday}
            </div>
          );
        })}
      </div>

      <div
        className={`grid min-h-0 flex-1 grid-cols-7 overflow-y-auto [&>*:nth-last-child(-n+7)]:border-b-0 ${
          cells.length <= 35 ? "grid-rows-5" : "grid-rows-6"
        }`}
      >
        {cells.map((cell) => (
          <CalendarDayCell
            key={cell.date}
            cell={cell}
            calendarSystem={calendarSystem}
            isSelected={cell.date === selectedDate}
            onSelectDate={onSelectDate}
          />
        ))}
      </div>
    </div>
  );
}
