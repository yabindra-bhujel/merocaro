import type { ReactNode, SubmitEvent } from "react";

import { Button } from "~/components/ui/button";
import { Label } from "~/components/ui/label";
import { cn } from "~/lib/utils";

interface BudgetAddBarProps {
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => void;
  submitLabel?: string;
  children: ReactNode;
}

/**
 * Shared horizontal quick-add form bar used across Expenses, Recurring, and Hisab.
 */
export function BudgetAddBar({
  onSubmit,
  submitLabel = "Add",
  children,
}: BudgetAddBarProps) {
  return (
    <form
      onSubmit={onSubmit}
      className="flex shrink-0 flex-wrap items-end gap-2 border-b border-border px-4 py-3"
    >
      {children}
      <Button type="submit" size="sm" className="h-8">
        {submitLabel}
      </Button>
    </form>
  );
}

interface BudgetAddFieldProps {
  label: string;
  htmlFor?: string;
  className?: string;
  children: ReactNode;
}

/**
 * Standard labeled field wrapper inside `BudgetAddBar`.
 */
export function BudgetAddField({
  label,
  htmlFor,
  className,
  children,
}: BudgetAddFieldProps) {
  return (
    <div className={cn("flex flex-col gap-1", className)}>
      {htmlFor ? (
        <Label htmlFor={htmlFor} className="text-[11px] text-muted-foreground">
          {label}
        </Label>
      ) : (
        <span className="text-[11px] text-muted-foreground">{label}</span>
      )}
      {children}
    </div>
  );
}
