import { useEffect } from "react";

import type { CalendarViewMode } from "../types";

interface UseCalendarShortcutsOptions {
  onViewChange: (view: CalendarViewMode) => void;
  onToday: () => void;
  onPrevious: () => void;
  onNext: () => void;
  disabled?: boolean;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable;
}

export function useCalendarShortcuts({
  onViewChange,
  onToday,
  onPrevious,
  onNext,
  disabled = false,
}: UseCalendarShortcutsOptions) {
  useEffect(() => {
    if (disabled) {
      return;
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey || isEditableTarget(event.target)) {
        return;
      }

      const key = event.key.toLowerCase();

      if (key === "m") {
        event.preventDefault();
        onViewChange("month");
      } else if (key === "w") {
        event.preventDefault();
        onViewChange("week");
      } else if (key === "y") {
        event.preventDefault();
        onViewChange("year");
      } else if (key === "t") {
        event.preventDefault();
        onToday();
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        onPrevious();
      } else if (event.key === "ArrowRight") {
        event.preventDefault();
        onNext();
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onViewChange, onToday, onPrevious, onNext, disabled]);
}
