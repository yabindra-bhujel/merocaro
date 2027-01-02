import { ChevronLeft, ChevronRight, PanelRight, Plus } from "lucide-react";

import { Button } from "~/components/ui/button";
import { useIsMobile } from "~/hooks/use-mobile";
import { cn } from "~/lib/utils";

import type { CalendarLayerVisibility, CalendarSystem, CalendarViewMode } from "../types";
import { formatCounterpartRangeLabel, formatHeadingForSystem } from "../utils/nepali-calendar";
import { CalendarLayerFilter } from "./calendar-layer-filter";

const DESKTOP_VIEW_OPTIONS: readonly {
  value: CalendarViewMode;
  label: string;
  shortcut: string;
}[] = [
  { value: "month", label: "Month", shortcut: "M" },
  { value: "year", label: "Year", shortcut: "Y" },
];

const MOBILE_VIEW_OPTIONS: readonly {
  value: CalendarViewMode;
  label: string;
  shortcut: string;
}[] = [
  { value: "week", label: "Week", shortcut: "W" },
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
  layers?: CalendarLayerVisibility;
  onLayersChange?: (next: CalendarLayerVisibility) => void;
  canAddEvent?: boolean;
  onAddEvent?: () => void;
  showPanelToggle?: boolean;
  isPanelOpen?: boolean;
  onTogglePanel?: () => void;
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
  layers,
  onLayersChange,
  canAddEvent,
  onAddEvent,
  showPanelToggle,
  isPanelOpen,
  onTogglePanel,
}: CalendarToolbarProps) {
  const isMobile = useIsMobile();
  const viewOptions = isMobile ? MOBILE_VIEW_OPTIONS : DESKTOP_VIEW_OPTIONS;
  const counterpartRange = formatCounterpartRangeLabel(anchorDate, view, calendarSystem);
  const navUnit = view === "year" ? "year" : view === "week" ? "week" : "month";

  return (
    <div className="flex shrink-0 flex-col gap-2 border-b border-border px-3 py-2 sm:h-12 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:px-4 sm:py-0">
      <div className="flex w-full items-start justify-between gap-2 sm:w-auto sm:items-center sm:gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-base font-semibold tracking-tight text-foreground tabular-nums">
            {formatHeadingForSystem(anchorDate, view, calendarSystem)}
          </h1>
          {isMobile && counterpartRange ? (
            <p className="mt-0.5 truncate text-xs text-muted-foreground tabular-nums">
              {counterpartRange}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-0.5 sm:gap-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8 px-2 text-xs sm:h-8 sm:px-2.5"
            title="Today (T)"
            onClick={onToday}
          >
            Today
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            title={`Previous ${navUnit} (←)`}
            onClick={onPrevious}
            aria-label={`Previous ${navUnit}`}
          >
            <ChevronLeft aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            title={`Next ${navUnit} (→)`}
            onClick={onNext}
            aria-label={`Next ${navUnit}`}
          >
            <ChevronRight aria-hidden="true" />
          </Button>
        </div>
      </div>

      <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
        {!isMobile && counterpartRange ? (
          <span className="hidden min-w-0 truncate text-xs text-muted-foreground tabular-nums xl:inline">
            {counterpartRange}
          </span>
        ) : null}

        <div className="flex items-center gap-1.5">
          {layers && onLayersChange ? (
            <CalendarLayerFilter layers={layers} onChange={onLayersChange} />
          ) : null}

          {canAddEvent && onAddEvent ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onAddEvent}
              aria-label="Add personal event"
              className="h-8 gap-1 px-2 text-xs sm:px-2.5"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Event</span>
            </Button>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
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
                    option.value === "bs" ? "Nepali calendar (BS / NPT)" : "Gregorian calendar (AD)"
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
            {viewOptions.map((option) => {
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

          {showPanelToggle && onTogglePanel ? (
            <Button
              type="button"
              variant={isPanelOpen ? "secondary" : "ghost"}
              size="icon-sm"
              aria-label="Toggle day details"
              aria-pressed={isPanelOpen}
              title="Day details"
              onClick={onTogglePanel}
            >
              <PanelRight className="size-4" aria-hidden="true" />
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
