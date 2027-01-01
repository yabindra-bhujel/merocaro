import { formatIsoParts, toBsDate, type CalendarSystemPreference } from "~/lib/nepali-date";

export function formatInvoiceDateForCalendar(
  adIso: string,
  calendarSystem: CalendarSystemPreference,
): string {
  if (!adIso) {
    return "—";
  }
  if (calendarSystem === "ad") {
    return adIso;
  }
  try {
    const bs = toBsDate(adIso);
    return `${formatIsoParts(bs.year, bs.month, bs.day)} BS`;
  } catch {
    return adIso;
  }
}

/** When the workspace calendar is BS, show AD in parentheses on the A4 preview. */
export function formatInvoiceAdNoteWhenBs(
  adIso: string,
  calendarSystem: CalendarSystemPreference,
): string | null {
  if (!adIso || calendarSystem !== "bs") {
    return null;
  }
  return `AD ${adIso}`;
}
