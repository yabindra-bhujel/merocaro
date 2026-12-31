import { useState } from "react";

import { Input } from "~/components/ui/input";
import { cn } from "~/lib/utils";

import type { BudgetCalendarSystem } from "../types";
import {
  formatShortEntryDate,
  parseBsDateToAdIso,
} from "../utils/budget-date";
import { CELL_INPUT_CLASS } from "./budget-cell-styles";

interface BudgetDateCellInputProps {
  id?: string;
  value: string; // canonical AD YYYY-MM-DD
  calendarSystem: BudgetCalendarSystem;
  ariaLabel: string;
  onChange: (nextAdIso: string) => void;
  onCancel?: () => void;
  autoFocus?: boolean;
  /** Use "field" in standalone forms so focus rings match `<Input>` instead of square table cells. */
  variant?: "cell" | "field";
}

export function BudgetDateCellInput({
  id,
  value,
  calendarSystem,
  ariaLabel,
  onChange,
  onCancel,
  autoFocus = false,
  variant = "cell",
}: BudgetDateCellInputProps) {
  const [bsDraft, setBsDraft] = useState(() =>
    formatShortEntryDate(value, "bs"),
  );
  const [invalid, setInvalid] = useState(false);

  const isField = variant === "field";

  if (calendarSystem === "ad") {
    const adProps = {
      id,
      type: "date" as const,
      defaultValue: value,
      autoFocus,
      "aria-label": ariaLabel,
      onBlur: (e: React.FocusEvent<HTMLInputElement>) => {
        if (e.target.value) {
          onChange(e.target.value);
        } else {
          onCancel?.();
        }
      },
      onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Enter") {
          e.currentTarget.blur();
        } else if (e.key === "Escape") {
          onCancel?.();
        }
      },
    };

    if (isField) {
      return <Input {...adProps} className="h-8 font-mono text-xs tabular-nums" />;
    }

    return (
      <input
        {...adProps}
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

  const bsProps = {
    id,
    type: "text" as const,
    value: bsDraft,
    autoFocus,
    "aria-label": ariaLabel,
    "aria-invalid": invalid,
    placeholder: "YYYY-MM-DD",
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setBsDraft(e.target.value);
      if (invalid) setInvalid(false);
    },
    onBlur: commitBs,
    onKeyDown: (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.currentTarget.blur();
      } else if (e.key === "Escape") {
        setBsDraft(formatShortEntryDate(value, "bs"));
        setInvalid(false);
        onCancel?.();
      }
    },
  };

  if (isField) {
    return <Input {...bsProps} className="h-8 font-mono text-xs tabular-nums" />;
  }

  return (
    <input
      {...bsProps}
      className={cn(
        CELL_INPUT_CLASS,
        "font-mono tabular-nums",
        invalid && "ring-2 ring-inset ring-destructive",
      )}
    />
  );
}
