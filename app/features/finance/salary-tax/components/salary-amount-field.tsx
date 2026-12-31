import type { ReactNode } from "react";

import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { cn } from "~/lib/utils";
import { InfoHint } from "~/shared/components/info-hint";

import { isInvalidAmountInput } from "../../utils/currency";

interface SalaryAmountFieldProps {
  id: string;
  label: string;
  hintLabel?: string;
  hint?: ReactNode;
  meta?: ReactNode;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

/**
 * Reusable numeric input field with optional inline `?` rule hint, right-aligned
 * cap metadata, and non-blocking `aria-invalid` state for malformed input.
 */
export function SalaryAmountField({
  id,
  label,
  hintLabel,
  hint,
  meta,
  value,
  onChange,
  placeholder = "0",
  className,
}: SalaryAmountFieldProps) {
  const isInvalid = isInvalidAmountInput(value);

  return (
    <div className={cn("space-y-1.5", className)}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <div className="flex min-w-0 items-center gap-1.5">
          <Label htmlFor={id} className="whitespace-nowrap font-medium">
            {label}
          </Label>
          {hint ? <InfoHint label={hintLabel ?? label}>{hint}</InfoHint> : null}
        </div>
        {meta ? (
          <span className="shrink-0 whitespace-nowrap text-[11px] text-muted-foreground tabular-nums">
            {meta}
          </span>
        ) : null}
      </div>
      <Input
        id={id}
        inputMode="decimal"
        value={value}
        aria-invalid={isInvalid}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="font-mono tabular-nums"
      />
    </div>
  );
}
