import { useCallback, useEffect, useMemo, useState } from "react";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "~/components/ui/sheet";
import { useIsMobile } from "~/hooks/use-mobile";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import { useCalendarData, type CalendarDataRepositories } from "../hooks/use-calendar-data";
import { useCalendarShortcuts } from "../hooks/use-calendar-shortcuts";
import { useCalendarState } from "../hooks/use-calendar-state";
import type {
  CalendarEvent,
  CalendarEventInput,
  CalendarLayerVisibility,
  CalendarViewMode,
} from "../types";
import { buildCalendarOverlays, listVisibleRecurringPeriodKeys } from "../utils/calendar-overlays";
import { getDisplayYear } from "../utils/nepali-calendar";
import { readSavedCalendarLayers, saveCalendarLayers } from "../utils/view-preference";
import { CalendarCashStrip } from "./calendar-cash-strip";
import { CalendarDayPanel, type DayPanelTab } from "./calendar-day-panel";
import { CalendarEventDialog } from "./calendar-event-dialog";
import { CalendarGrid } from "./calendar-grid";
import { CalendarStatusBar } from "./calendar-status-bar";
import { CalendarToolbar } from "./calendar-toolbar";
import { CalendarWeekList } from "./calendar-week-list";
import { CalendarYearView } from "./calendar-year-view";

export interface CalendarViewProps {
  repositories?: CalendarDataRepositories;
}

export function CalendarView({ repositories }: CalendarViewProps = {}) {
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

  const [layers, setLayers] = useState<CalendarLayerVisibility>(() => readSavedCalendarLayers());
  const [isDesktopPanelOpen, setIsDesktopPanelOpen] = useState(true);
  const [isAgendaSheetOpen, setIsAgendaSheetOpen] = useState(false);
  const [panelTab, setPanelTab] = useState<DayPanelTab>("day");
  const [eventDialogOpen, setEventDialogOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  useEffect(() => {
    saveCalendarLayers(layers);
  }, [layers]);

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
    disabled: eventDialogOpen,
  });

  const activeCells = view === "week" ? weekCells : cells;
  const visiblePeriodKeys = useMemo(
    () => listVisibleRecurringPeriodKeys(activeCells, calendarSystem),
    [activeCells, calendarSystem],
  );

  const {
    sources,
    numberFormat,
    error,
    canManageEvents,
    createPersonalEvent,
    updatePersonalEvent,
    removePersonalEvent,
  } = useCalendarData(visiblePeriodKeys, repositories);

  const { itemsByDate, upcomingItems, monthMoneyItems, summary } = useMemo(
    () =>
      buildCalendarOverlays({
        cells: activeCells,
        calendarSystem,
        todayIso,
        layers,
        sources,
      }),
    [activeCells, calendarSystem, todayIso, layers, sources],
  );

  const selectedDayItems = itemsByDate[selectedDate] ?? [];

  const handleOpenCreateEvent = useCallback(() => {
    setEditingEvent(null);
    setEventDialogOpen(true);
  }, []);

  const handleOpenEditEvent = useCallback((event: CalendarEvent) => {
    setEditingEvent(event);
    setEventDialogOpen(true);
  }, []);

  const handleSaveEvent = useCallback(
    async (input: CalendarEventInput, editingId?: string) => {
      if (editingId) {
        await updatePersonalEvent(editingId, input);
      } else {
        await createPersonalEvent(input);
      }
    },
    [createPersonalEvent, updatePersonalEvent],
  );

  const handleDeleteEvent = useCallback(
    async (id: string) => {
      setActionError(null);
      try {
        await removePersonalEvent(id);
      } catch {
        setActionError("Could not delete event. Please try again.");
      }
    },
    [removePersonalEvent],
  );

  const handleMobileSelectDate = useCallback(
    (date: string) => {
      setSelectedDate(date);
      setPanelTab("day");
      setIsAgendaSheetOpen(true);
    },
    [setSelectedDate],
  );

  const handleOpenMonthCash = useCallback(() => {
    setPanelTab("month");
    if (isMobile) {
      setIsAgendaSheetOpen(true);
    } else {
      setIsDesktopPanelOpen(true);
    }
  }, [isMobile]);

  const activeYear = getDisplayYear(anchorDate, calendarSystem);
  const showSidePanel = view !== "year" && isDesktopPanelOpen;

  const dayPanelProps = {
    selectedDate,
    calendarSystem,
    items: selectedDayItems,
    monthMoneyItems,
    showHolidays: layers.holidays,
    summary,
    numberFormat,
    canManageEvents,
    error: actionError ?? error,
    activeTab: panelTab,
    onActiveTabChange: setPanelTab,
    onSelectDate: setSelectedDate,
    onAddEvent: handleOpenCreateEvent,
    onEditEvent: handleOpenEditEvent,
    onDeleteEvent: (id: string) => void handleDeleteEvent(id),
  };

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
        layers={layers}
        onLayersChange={setLayers}
        canAddEvent={canManageEvents}
        onAddEvent={handleOpenCreateEvent}
        showPanelToggle={view !== "year"}
        isPanelOpen={isMobile ? isAgendaSheetOpen : isDesktopPanelOpen}
        onTogglePanel={() => {
          if (isMobile) {
            setIsAgendaSheetOpen((prev) => !prev);
          } else {
            setIsDesktopPanelOpen((prev) => !prev);
          }
        }}
      />

      {view !== "year" ? (
        <CalendarCashStrip
          summary={summary}
          numberFormat={numberFormat}
          upcomingCount={upcomingItems.length}
          onOpenMonthCash={handleOpenMonthCash}
        />
      ) : null}

      {view === "year" ? (
        <CalendarYearView
          year={activeYear}
          calendarSystem={calendarSystem}
          todayIso={todayIso}
          selectedDate={selectedDate}
          onSelectMonth={(year, month) => openMonth(year, month, drilldownView)}
          onSelectDay={(date) => selectDay(date, drilldownView)}
        />
      ) : (
        <div className="flex min-h-0 flex-1 overflow-hidden max-md:flex-none max-md:overflow-visible">
          <div className="flex min-h-0 min-w-0 flex-1 flex-col max-md:flex-none">
            {isMobile && view === "week" ? (
              <CalendarWeekList
                cells={weekCells}
                calendarSystem={calendarSystem}
                selectedDate={selectedDate}
                onSelectDate={handleMobileSelectDate}
                itemsByDate={itemsByDate}
                showHolidays={layers.holidays}
                numberFormat={numberFormat}
              />
            ) : (
              <CalendarGrid
                cells={view === "week" ? weekCells : cells}
                calendarSystem={calendarSystem}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                itemsByDate={itemsByDate}
                showHolidays={layers.holidays}
                numberFormat={numberFormat}
              />
            )}
          </div>

          {showSidePanel ? (
            <aside
              aria-label="Selected day details"
              className="hidden w-80 shrink-0 flex-col border-l border-border lg:flex"
            >
              <CalendarDayPanel {...dayPanelProps} />
            </aside>
          ) : null}
        </div>
      )}

      <CalendarStatusBar
        selectedDate={selectedDate}
        calendarSystem={calendarSystem}
        nowMinutes={nowMinutes}
        todayIso={todayIso}
        showHolidays={layers.holidays}
        selectedItemCount={selectedDayItems.length}
        onOpenAgenda={view !== "year" ? () => setIsAgendaSheetOpen(true) : undefined}
      />

      <Sheet open={isAgendaSheetOpen} onOpenChange={setIsAgendaSheetOpen}>
        <SheetContent
          side={isMobile ? "bottom" : "right"}
          showCloseButton={false}
          className={isMobile ? "max-h-[82vh] p-0" : "p-0 sm:max-w-sm"}
        >
          <SheetTitle className="sr-only">Selected day details</SheetTitle>
          <SheetDescription className="sr-only">
            Holidays, money due dates, and personal events for the selected day.
          </SheetDescription>
          <div className="min-h-0 flex-1 overflow-hidden">
            <CalendarDayPanel {...dayPanelProps} onClose={() => setIsAgendaSheetOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>

      <CalendarEventDialog
        open={eventDialogOpen}
        onOpenChange={setEventDialogOpen}
        selectedDate={selectedDate}
        defaultCalendarSystem={calendarSystem}
        editingEvent={editingEvent}
        onSave={handleSaveEvent}
        onDelete={handleDeleteEvent}
      />
    </WorkspaceFrame>
  );
}
