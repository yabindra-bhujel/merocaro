import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "~/components/ui/button";
import { cn } from "~/lib/utils";

import type { CalendarSystem, CalendarViewMode } from "../types";
import {
  formatCounterpartRangeLabel,
  formatHeadingForSystem,
} from "../utils/nepali-calendar";

const VIEW_OPTIONS: readonly {
  value: CalendarViewMode;
  label: string;
  shortcut: string;
}[] = [
  { value: "month", label: "Month", shortcut: "M" },
  { value: "year", label: "Year", shortcut: "Y" },
];

const SYSTEM_OPTIONS: readonly { value: CalendarSystem; label: string }[] = [
  { value: "ad", label: "AD" },
  { value: "bs", label: "BS" },
];

interface CalendarToolbarProps {
  view: CalendarViewMode;
  calendarSystem: CalendarSystem;
  anchorDate: string;
  onViewChange: (view: CalendarViewMode) => void;
  onCalendarSystemChange: (system: CalendarSystem) => void;
  onPrevious: () => void;
  onNext: () => void;
  onToday: () => void;
}

export function CalendarToolbar({
  view,
  calendarSystem,
  anchorDate,
  onViewChange,
  onCalendarSystemChange,
  onPrevious,
  onNext,
  onToday,
}: CalendarToolbarProps) {
  const counterpartRange = formatCounterpartRangeLabel(
    anchorDate,
    view,
    calendarSystem,
  );

  return (
    <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex min-w-0 items-baseline gap-2.5">
          <h1 className="truncate text-base font-semibold tracking-tight text-foreground tabular-nums">
            {formatHeadingForSystem(anchorDate, view, calendarSystem)}
          </h1>
          {counterpartRange ? (
            <span className="hidden truncate text-xs text-muted-foreground tabular-nums sm:inline">
              {counterpartRange}
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            title="Today (T)"
            onClick={onToday}
          >
            Today
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            title={`Previous ${view} (←)`}
            onClick={onPrevious}
            aria-label={`Previous ${view}`}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            title={`Next ${view} (→)`}
            onClick={onNext}
            aria-label={`Next ${view}`}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div
          role="group"
          aria-label="Calendar system"
          className="flex items-center rounded-md border border-border bg-muted/50 p-0.5"
        >
          {SYSTEM_OPTIONS.map((option) => {
            const isActive = option.value === calendarSystem;

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isActive}
                title={
                  option.value === "bs"
                    ? "Nepali calendar (BS / NPT)"
                    : "Gregorian calendar (AD)"
                }
                onClick={() => onCalendarSystemChange(option.value)}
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

        <div
          role="group"
          aria-label="Calendar view"
          className="flex items-center rounded-md border border-border bg-muted/50 p-0.5"
        >
          {VIEW_OPTIONS.map((option) => {
            const isActive = option.value === view;

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isActive}
                title={`${option.label} view (${option.shortcut})`}
                onClick={() => onViewChange(option.value)}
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
    </div>
  );
}
