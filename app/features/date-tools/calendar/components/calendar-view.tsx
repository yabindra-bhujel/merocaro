import { useEffect } from "react";

import { useIsMobile } from "~/hooks/use-mobile";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import { useCalendarShortcuts } from "../hooks/use-calendar-shortcuts";
import { useCalendarState } from "../hooks/use-calendar-state";
import type { CalendarViewMode } from "../types";
import { getDisplayYear } from "../utils/nepali-calendar";
import { CalendarGrid } from "./calendar-grid";
import { CalendarStatusBar } from "./calendar-status-bar";
import { CalendarToolbar } from "./calendar-toolbar";
import { CalendarWeekList } from "./calendar-week-list";
import { CalendarYearView } from "./calendar-year-view";

export function CalendarView() {
  const isMobile = useIsMobile();
  const {
    view,
    setView,
    calendarSystem,
    setCalendarSystem,
    anchorDate,
    selectedDate,
    setSelectedDate,
    todayIso,
    nowMinutes,
    cells,
    weekCells,
    goToPrevious,
    goToNext,
    goToToday,
    openMonth,
    selectDay,
  } = useCalendarState();

  useEffect(() => {
    if (isMobile && view === "month") {
      setView("week");
    }
    if (!isMobile && view === "week") {
      setView("month");
    }
  }, [isMobile, view, setView]);

  const drilldownView: CalendarViewMode = isMobile ? "week" : "month";

  useCalendarShortcuts({
    onViewChange: setView,
    onToday: goToToday,
    onPrevious: goToPrevious,
    onNext: goToNext,
  });

  const activeYear = getDisplayYear(anchorDate, calendarSystem);

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background max-md:h-auto max-md:overflow-visible">
      <CalendarToolbar
        view={view}
        calendarSystem={calendarSystem}
        anchorDate={anchorDate}
        onViewChange={setView}
        onCalendarSystemChange={setCalendarSystem}
        onPrevious={goToPrevious}
        onNext={goToNext}
        onToday={goToToday}
      />

      {view === "year" ? (
        <CalendarYearView
          year={activeYear}
          calendarSystem={calendarSystem}
          todayIso={todayIso}
          selectedDate={selectedDate}
          onSelectMonth={(year, month) => openMonth(year, month, drilldownView)}
          onSelectDay={(date) => selectDay(date, drilldownView)}
        />
      ) : isMobile && view === "week" ? (
        <CalendarWeekList
          cells={weekCells}
          calendarSystem={calendarSystem}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />
      ) : (
        <CalendarGrid
          cells={view === "week" ? weekCells : cells}
          calendarSystem={calendarSystem}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />
      )}

      <CalendarStatusBar
        selectedDate={selectedDate}
        calendarSystem={calendarSystem}
        nowMinutes={nowMinutes}
        todayIso={todayIso}
      />
    </WorkspaceFrame>
  );
}
