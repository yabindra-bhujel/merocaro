import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import { useCalendarShortcuts } from "../hooks/use-calendar-shortcuts";
import { useCalendarState } from "../hooks/use-calendar-state";
import { getDisplayYear } from "../utils/nepali-calendar";
import { CalendarGrid } from "./calendar-grid";
import { CalendarStatusBar } from "./calendar-status-bar";
import { CalendarToolbar } from "./calendar-toolbar";
import { CalendarYearView } from "./calendar-year-view";

export function CalendarView() {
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
    goToPrevious,
    goToNext,
    goToToday,
    openMonth,
    selectDay,
  } = useCalendarState();

  useCalendarShortcuts({
    onViewChange: setView,
    onToday: goToToday,
    onPrevious: goToPrevious,
    onNext: goToNext,
  });

  const activeYear = getDisplayYear(anchorDate, calendarSystem);

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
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

      {view === "month" ? (
        <CalendarGrid
          cells={cells}
          calendarSystem={calendarSystem}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />
      ) : (
        <CalendarYearView
          year={activeYear}
          calendarSystem={calendarSystem}
          todayIso={todayIso}
          selectedDate={selectedDate}
          onSelectMonth={openMonth}
          onSelectDay={selectDay}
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
