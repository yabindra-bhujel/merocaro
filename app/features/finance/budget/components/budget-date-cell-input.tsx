import { useState } from "react";

import { cn } from "~/lib/utils";

import type { BudgetCalendarSystem } from "../types";
import {
  formatShortEntryDate,
  parseBsDateToAdIso,
} from "../utils/budget-date";
import { CELL_INPUT_CLASS } from "./budget-cell-styles";

interface BudgetDateCellInputProps {
  value: string; // canonical AD YYYY-MM-DD
  calendarSystem: BudgetCalendarSystem;
  ariaLabel: string;
  onChange: (nextAdIso: string) => void;
  onCancel?: () => void;
  autoFocus?: boolean;
}

export function BudgetDateCellInput({
  value,
  calendarSystem,
  ariaLabel,
  onChange,
  onCancel,
  autoFocus = false,
}: BudgetDateCellInputProps) {
  const [bsDraft, setBsDraft] = useState(() =>
    formatShortEntryDate(value, "bs"),
  );
  const [invalid, setInvalid] = useState(false);

  if (calendarSystem === "ad") {
    return (
      <input
        type="date"
        defaultValue={value}
        autoFocus={autoFocus}
        aria-label={ariaLabel}
        onBlur={(e) => {
          if (e.target.value) {
            onChange(e.target.value);
          } else {
            onCancel?.();
          }
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.currentTarget.blur();
          } else if (e.key === "Escape") {
            onCancel?.();
          }
        }}
        className={cn(CELL_INPUT_CLASS, "font-mono tabular-nums")}
      />
    );
  }

  function commitBs() {
    const parsed = parseBsDateToAdIso(bsDraft);
    if (!parsed) {
      setInvalid(true);
      setBsDraft(formatShortEntryDate(value, "bs"));
      onCancel?.();
      return;
    }

    setInvalid(false);
    onChange(parsed);
  }

  return (
    <input
      type="text"
      value={bsDraft}
      autoFocus={autoFocus}
      aria-label={ariaLabel}
      aria-invalid={invalid}
      placeholder="YYYY-MM-DD"
      onChange={(e) => {
        setBsDraft(e.target.value);
        if (invalid) setInvalid(false);
      }}
      onBlur={commitBs}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.currentTarget.blur();
        } else if (e.key === "Escape") {
          setBsDraft(formatShortEntryDate(value, "bs"));
          setInvalid(false);
          onCancel?.();
        }
      }}
      className={cn(
        CELL_INPUT_CLASS,
        "font-mono tabular-nums",
        invalid && "ring-2 ring-inset ring-destructive",
      )}
    />
  );
}
