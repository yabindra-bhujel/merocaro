import { Input, type InputProps } from "~/components/ui/input";
import { formatAmountInput, type CurrencyNumberFormat } from "~/lib/currency";

interface AmountInputProps extends Omit<
  InputProps,
  "value" | "onChange" | "inputMode" | "numeric"
> {
  value: string;
  onValueChange: (formattedValue: string) => void;
  numberFormat: CurrencyNumberFormat;
  inputMode?: InputProps["inputMode"];
}

/**
 * Numeric amount input that live-formats entered values using the active
 * Nepal or international grouping format.
 */
export function AmountInput({
  value,
  onValueChange,
  numberFormat,
  inputMode = "decimal",
  ...props
}: AmountInputProps) {
  return (
    <Input
      inputMode={inputMode}
      numeric
      value={value}
      onChange={(event) => onValueChange(formatAmountInput(event.target.value, numberFormat))}
      {...props}
    />
  );
}
