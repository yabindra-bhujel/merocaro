import { Trash2 } from "lucide-react";
import { useMemo, useState, type FormEvent } from "react";

import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Textarea } from "~/components/ui/textarea";
import {
  BS_MONTH_NAMES,
  formatIsoParts,
  getBsDaysInMonth,
  parseIsoParts,
  toAdIso,
  toBsDate,
} from "~/lib/nepali-date";
import { cn } from "~/lib/utils";

import type {
  CalendarEvent,
  CalendarEventInput,
  CalendarSystem,
  PersonalEventKind,
  PersonalEventRecurrence,
} from "../types";
import { formatCompactAdDate } from "../utils/date-grid";
import { formatCompactBsDate } from "../utils/nepali-calendar";

const AD_MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

const KIND_OPTIONS: readonly { value: PersonalEventKind; label: string }[] = [
  { value: "birthday", label: "Birthday" },
  { value: "anniversary", label: "Anniversary" },
  { value: "deadline", label: "Deadline / Memo" },
];

const RECURRENCE_OPTIONS: readonly { value: PersonalEventRecurrence; label: string }[] = [
  { value: "none", label: "One-time" },
  { value: "yearly", label: "Every year" },
  { value: "monthly", label: "Every month" },
];

interface DraftDate {
  year: number;
  month: number;
  day: number;
}

function getMaxDayForSystem(year: number, month: number, system: CalendarSystem): number {
  if (system === "bs") {
    try {
      return getBsDaysInMonth(year, month);
    } catch {
      return 30;
    }
  }
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function initialDraftFromSelectedDate(adIso: string, system: CalendarSystem): DraftDate {
  if (system === "bs") {
    try {
      const bs = toBsDate(adIso);
      return { year: bs.year, month: bs.month, day: bs.day };
    } catch {
      // Fallback to AD if outside supported BS range.
    }
  }
  const ad = parseIsoParts(adIso);
  return { year: ad.year, month: ad.month, day: ad.day };
}

function convertDraftSystem(
  current: DraftDate,
  from: CalendarSystem,
  to: CalendarSystem,
): DraftDate {
  if (from === to) {
    return current;
  }
  try {
    if (from === "ad" && to === "bs") {
      const maxDay = getMaxDayForSystem(current.year, current.month, "ad");
      const adIso = formatIsoParts(current.year, current.month, Math.min(current.day, maxDay));
      const bs = toBsDate(adIso);
      return { year: bs.year, month: bs.month, day: bs.day };
    }
    const maxDay = getMaxDayForSystem(current.year, current.month, "bs");
    const adIso = toAdIso(current.year, current.month, Math.min(current.day, maxDay));
    const ad = parseIsoParts(adIso);
    return { year: ad.year, month: ad.month, day: ad.day };
  } catch {
    return current;
  }
}

interface CalendarEventDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDate: string;
  defaultCalendarSystem: CalendarSystem;
  editingEvent: CalendarEvent | null;
  onSave: (input: CalendarEventInput, editingId?: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

interface CalendarEventFormProps {
  selectedDate: string;
  defaultCalendarSystem: CalendarSystem;
  editingEvent: CalendarEvent | null;
  onSave: (input: CalendarEventInput, editingId?: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  onClose: () => void;
}

function CalendarEventForm({
  selectedDate,
  defaultCalendarSystem,
  editingEvent,
  onSave,
  onDelete,
  onClose,
}: CalendarEventFormProps) {
  const [title, setTitle] = useState(() => editingEvent?.title ?? "");
  const [kind, setKind] = useState<PersonalEventKind>(() => editingEvent?.kind ?? "deadline");
  const [eventSystem, setEventSystem] = useState<CalendarSystem>(
    () => editingEvent?.calendarSystem ?? defaultCalendarSystem,
  );
  const initialDate = useMemo(
    () =>
      editingEvent
        ? { year: editingEvent.year, month: editingEvent.month, day: editingEvent.day }
        : initialDraftFromSelectedDate(selectedDate, defaultCalendarSystem),
    [editingEvent, selectedDate, defaultCalendarSystem],
  );
  const [draftDate, setDraftDate] = useState<DraftDate>(() => initialDate);
  const [yearInput, setYearInput] = useState(() => String(initialDate.year));
  const [recurrence, setRecurrence] = useState<PersonalEventRecurrence>(
    () => editingEvent?.recurrence ?? "none",
  );
  const [note, setNote] = useState(() => editingEvent?.note ?? "");
  const [recurrenceTouched, setRecurrenceTouched] = useState(() => Boolean(editingEvent));
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const maxDay = useMemo(
    () => getMaxDayForSystem(draftDate.year, draftDate.month, eventSystem),
    [draftDate.year, draftDate.month, eventSystem],
  );
  const safeDay = Math.min(draftDate.day, maxDay);

  const counterpartPreview = useMemo(() => {
    try {
      if (eventSystem === "bs") {
        const adIso = toAdIso(draftDate.year, draftDate.month, safeDay);
        return `AD: ${formatCompactAdDate(adIso)}`;
      }
      const adIso = formatIsoParts(draftDate.year, draftDate.month, safeDay);
      return `BS: ${formatCompactBsDate(adIso)}`;
    } catch {
      return null;
    }
  }, [eventSystem, draftDate.year, draftDate.month, safeDay]);

  const handleKindChange = (nextKind: PersonalEventKind) => {
    setKind(nextKind);
    if (!editingEvent && !recurrenceTouched) {
      setRecurrence(nextKind === "birthday" || nextKind === "anniversary" ? "yearly" : "none");
    }
  };

  const handleSystemSwitch = (nextSystem: CalendarSystem) => {
    if (nextSystem === eventSystem) {
      return;
    }
    const converted = convertDraftSystem(draftDate, eventSystem, nextSystem);
    setDraftDate(converted);
    setYearInput(String(converted.year));
    setEventSystem(nextSystem);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setError("Please enter a title.");
      return;
    }

    const minYear = eventSystem === "bs" ? 1970 : 1900;
    const maxYear = 2150;
    const parsedYear = Number(yearInput.trim());
    if (
      !yearInput.trim() ||
      !Number.isInteger(parsedYear) ||
      parsedYear < minYear ||
      parsedYear > maxYear
    ) {
      setError(`Please enter a valid ${eventSystem.toUpperCase()} year (${minYear}–${maxYear}).`);
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const clampedDay = Math.min(
        draftDate.day,
        getMaxDayForSystem(parsedYear, draftDate.month, eventSystem),
      );
      await onSave(
        {
          title: trimmed,
          kind,
          calendarSystem: eventSystem,
          year: parsedYear,
          month: draftDate.month,
          day: clampedDay,
          recurrence,
          note: note.trim(),
        },
        editingEvent?.id,
      );
      onClose();
    } catch {
      setError("Could not save event. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!editingEvent || !onDelete) {
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      await onDelete(editingEvent.id);
      onClose();
    } catch {
      setError("Could not delete event. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const monthNames = eventSystem === "bs" ? BS_MONTH_NAMES : AD_MONTH_NAMES;
  const dayOptions = Array.from({ length: maxDay }, (_, index) => index + 1);

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <Label htmlFor="calendar-event-title">Title</Label>
        <Input
          id="calendar-event-title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="e.g. Mom's birthday, Tax filing deadline"
          maxLength={120}
          autoFocus
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-1.5">
          <Label htmlFor="calendar-event-kind">Category</Label>
          <Select
            value={kind}
            onValueChange={(value) => handleKindChange(value as PersonalEventKind)}
          >
            <SelectTrigger id="calendar-event-kind" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {KIND_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="calendar-event-recurrence">Repeat</Label>
          <Select
            value={recurrence}
            onValueChange={(value) => {
              setRecurrenceTouched(true);
              setRecurrence(value as PersonalEventRecurrence);
            }}
          >
            <SelectTrigger id="calendar-event-recurrence" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {RECURRENCE_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <Label>Date ({eventSystem.toUpperCase()})</Label>
          <div
            role="group"
            aria-label="Event date calendar system"
            className="flex items-center rounded-md border border-border bg-muted/50 p-0.5"
          >
            {(["ad", "bs"] as const).map((system) => {
              const active = system === eventSystem;
              return (
                <button
                  key={system}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSystemSwitch(system)}
                  className={cn(
                    "rounded-sm px-2 py-0.5 text-[11px] font-medium transition-colors",
                    active
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {system.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-[5.5rem_1fr_4.5rem] gap-2">
          <Input
            aria-label="Event year"
            type="number"
            min={eventSystem === "bs" ? 1970 : 1900}
            max={2150}
            value={yearInput}
            onChange={(e) => {
              const nextRaw = e.target.value;
              setYearInput(nextRaw);
              const parsed = Number(nextRaw);
              if (Number.isInteger(parsed) && parsed >= 1900 && parsed <= 2150) {
                setDraftDate((prev) => ({ ...prev, year: parsed }));
              }
            }}
          />

          <Select
            value={String(draftDate.month)}
            onValueChange={(value) => setDraftDate((prev) => ({ ...prev, month: Number(value) }))}
          >
            <SelectTrigger aria-label="Event month" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {monthNames.map((name, index) => (
                <SelectItem key={name} value={String(index + 1)}>
                  {name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={String(safeDay)}
            onValueChange={(value) => setDraftDate((prev) => ({ ...prev, day: Number(value) }))}
          >
            <SelectTrigger aria-label="Event day" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {dayOptions.map((day) => (
                <SelectItem key={day} value={String(day)}>
                  {day}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {counterpartPreview ? (
          <p className="text-xs text-muted-foreground tabular-nums">{counterpartPreview}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="calendar-event-note">Note (optional)</Label>
        <Textarea
          id="calendar-event-note"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Optional reminder details"
          rows={2}
          maxLength={300}
        />
      </div>

      {error ? <p className="text-xs text-destructive">{error}</p> : null}

      <DialogFooter className="sm:justify-between">
        {editingEvent && onDelete ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isSubmitting}
            onClick={handleDelete}
            className="text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            <Trash2 className="mr-1.5 size-3.5" aria-hidden="true" />
            Delete
          </Button>
        ) : (
          <span />
        )}

        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isSubmitting}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button type="submit" size="sm" disabled={isSubmitting}>
            {editingEvent ? "Save changes" : "Add event"}
          </Button>
        </div>
      </DialogFooter>
    </form>
  );
}

export function CalendarEventDialog({
  open,
  onOpenChange,
  selectedDate,
  defaultCalendarSystem,
  editingEvent,
  onSave,
  onDelete,
}: CalendarEventDialogProps) {
  const formKey = editingEvent
    ? `edit:${editingEvent.id}:${editingEvent.updatedAt}`
    : `new:${selectedDate}:${defaultCalendarSystem}`;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editingEvent ? "Edit personal event" : "Add personal event"}</DialogTitle>
          <DialogDescription>
            Save birthdays, anniversaries, or deadline memos in AD or BS.
          </DialogDescription>
        </DialogHeader>

        {open ? (
          <CalendarEventForm
            key={formKey}
            selectedDate={selectedDate}
            defaultCalendarSystem={defaultCalendarSystem}
            editingEvent={editingEvent}
            onSave={onSave}
            onDelete={onDelete}
            onClose={() => onOpenChange(false)}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
