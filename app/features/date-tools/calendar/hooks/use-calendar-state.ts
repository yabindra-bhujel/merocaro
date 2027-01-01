import { useCallback, useEffect, useMemo, useState } from "react";

import type { CalendarSystem, CalendarViewMode } from "../types";
import {
  buildMonthGridForSystem,
  buildWeekGridForSystem,
  getCurrentMinutesForSystem,
  getDisplayMonth,
  getMonthStartAdIso,
  getTodayIsoForSystem,
  shiftAnchorDateForSystem,
} from "../utils/nepali-calendar";
import {
  readSavedCalendarSystem,
  readSavedCalendarView,
  saveCalendarSystem,
  saveCalendarView,
} from "../utils/view-preference";

export function useCalendarState() {
  const [view, setView] = useState<CalendarViewMode>(() => readSavedCalendarView());
  const [calendarSystem, setCalendarSystemState] = useState<CalendarSystem>(() =>
    readSavedCalendarSystem(),
  );

  const todayIso = useMemo(() => getTodayIsoForSystem(calendarSystem), [calendarSystem]);
  const [anchorDate, setAnchorDate] = useState<string>(todayIso);
  const [selectedDate, setSelectedDate] = useState<string>(todayIso);
  const [nowMinutes, setNowMinutes] = useState<number>(() =>
    getCurrentMinutesForSystem(calendarSystem),
  );

  useEffect(() => {
    saveCalendarView(view);
  }, [view]);

  useEffect(() => {
    saveCalendarSystem(calendarSystem);
  }, [calendarSystem]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMinutes(getCurrentMinutesForSystem(calendarSystem));
    }, 60_000);

    return () => window.clearInterval(timer);
  }, [calendarSystem]);

  const setCalendarSystem = useCallback((next: CalendarSystem) => {
    setCalendarSystemState(next);
    setNowMinutes(getCurrentMinutesForSystem(next));
  }, []);

  const month = useMemo(
    () => getDisplayMonth(anchorDate, calendarSystem),
    [anchorDate, calendarSystem],
  );
  const cells = useMemo(
    () => buildMonthGridForSystem(month, calendarSystem, todayIso),
    [month, calendarSystem, todayIso],
  );
  const weekCells = useMemo(
    () => buildWeekGridForSystem(anchorDate, calendarSystem, todayIso),
    [anchorDate, calendarSystem, todayIso],
  );

  const goToPrevious = useCallback(() => {
    setAnchorDate((prev) => shiftAnchorDateForSystem(prev, view, calendarSystem, -1));
  }, [view, calendarSystem]);

  const goToNext = useCallback(() => {
    setAnchorDate((prev) => shiftAnchorDateForSystem(prev, view, calendarSystem, 1));
  }, [view, calendarSystem]);

  const goToToday = useCallback(() => {
    const today = getTodayIsoForSystem(calendarSystem);
    setAnchorDate(today);
    setSelectedDate(today);
  }, [calendarSystem]);

  const openMonth = useCallback(
    (year: number, monthNumber: number, nextView: CalendarViewMode = "month") => {
      const start = getMonthStartAdIso(year, monthNumber, calendarSystem);
      setAnchorDate(start);
      setView(nextView);
    },
    [calendarSystem],
  );

  const selectDay = useCallback((date: string, nextView: CalendarViewMode = "month") => {
    setSelectedDate(date);
    setAnchorDate(date);
    setView(nextView);
  }, []);

  return {
    view,
    setView,
    calendarSystem,
    setCalendarSystem,
    anchorDate,
    selectedDate,
    setSelectedDate,
    todayIso,
    nowMinutes,
    month,
    cells,
    weekCells,
    goToPrevious,
    goToNext,
    goToToday,
    openMonth,
    selectDay,
  };
}
