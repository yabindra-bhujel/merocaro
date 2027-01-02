import type { SubmitEvent } from "react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { formatCurrency, type CurrencyNumberFormat } from "~/lib/currency";
import { ButtonTooltip } from "~/shared/components/button-tooltip";
import { LedgerAddField } from "~/shared/components/ledger-add-bar";
import { formatRentPeriodLabel, type RentCalendarSystem } from "../utils/rent-summary";

export type RentBillField = "electricity" | "water" | "other";

interface RentMonthlyBillCardProps {
  periods: readonly string[];
  periodInput: string;
  dateInput: string;
  noteInput: string;
  monthlyRent: number;
  electricityInput: string;
  waterInput: string;
  otherInput: string;
  amountInput: string;
  liveTotalDue: number;
  monthPaidSoFar: number;
  liveRemaining: number;
  calendarSystem: RentCalendarSystem;
  numberFormat: CurrencyNumberFormat;
  onSubmit: (event: SubmitEvent<HTMLFormElement>) => Promise<void>;
  onPeriodChange: (period: string) => void;
  onDateChange: (value: string) => void;
  onNoteChange: (value: string) => void;
  onBillAmountChange: (field: RentBillField, value: string) => void;
  onAmountChange: (value: string) => void;
}

export function RentMonthlyBillCard({
  periods,
  periodInput,
  dateInput,
  noteInput,
  monthlyRent,
  electricityInput,
  waterInput,
  otherInput,
  amountInput,
  liveTotalDue,
  monthPaidSoFar,
  liveRemaining,
  calendarSystem,
  numberFormat,
  onSubmit,
  onPeriodChange,
  onDateChange,
  onNoteChange,
  onBillAmountChange,
  onAmountChange,
}: RentMonthlyBillCardProps) {
  return (
    <form
      aria-label="Monthly bill"
      onSubmit={(event) => void onSubmit(event)}
      className="flex shrink-0 flex-col gap-2.5 border-b border-border px-4 py-3"
    >
      <div className="flex flex-wrap items-end gap-2">
        <LedgerAddField label="Month" htmlFor="rent-period" className="w-36 sm:w-40">
          <Select value={periodInput} onValueChange={onPeriodChange}>
            <SelectTrigger id="rent-period" size="sm" className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              {periods.map((period) => (
                <SelectItem key={period} value={period} className="text-xs">
                  {formatRentPeriodLabel(period, calendarSystem)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </LedgerAddField>
        <LedgerAddField
          label={`Date (${calendarSystem.toUpperCase()})`}
          htmlFor="rent-payment-date"
          className="w-28"
        >
          <Input
            id="rent-payment-date"
            value={dateInput}
            onChange={(event) => onDateChange(event.target.value)}
            className="h-8 font-mono tabular-nums md:text-xs"
          />
        </LedgerAddField>
        <LedgerAddField label="Note" htmlFor="rent-payment-note" className="min-w-32 flex-1">
          <Input
            id="rent-payment-note"
            value={noteInput}
            onChange={(event) => onNoteChange(event.target.value)}
            placeholder="Cash, 42 units, garbage…"
            className="h-8 md:text-xs"
          />
        </LedgerAddField>
      </div>

      <div className="overflow-hidden rounded-sm border border-border bg-card">
        <table className="w-full border-collapse text-xs">
          <thead className="border-b border-border bg-muted text-left font-semibold text-foreground">
            <tr className="divide-x divide-border">
              <th className="px-3 py-2">Item</th>
              <th className="w-36 px-3 py-2 text-right">Amount (NPR)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            <tr className="divide-x divide-border">
              <td className="px-3 py-2 font-medium text-foreground">Rent</td>
              <td className="px-3 py-2 text-right font-mono font-semibold text-foreground tabular-nums">
                {formatCurrency(monthlyRent, numberFormat)}
              </td>
            </tr>
            <BillTableRow
              id="rent-bill-electricity"
              label="Electricity"
              value={electricityInput}
              onChange={(value) => onBillAmountChange("electricity", value)}
            />
            <BillTableRow
              id="rent-bill-water"
              label="Water"
              value={waterInput}
              onChange={(value) => onBillAmountChange("water", value)}
            />
            <BillTableRow
              id="rent-bill-other"
              label="Other"
              value={otherInput}
              onChange={(value) => onBillAmountChange("other", value)}
            />
          </tbody>
          <tfoot className="border-t border-border bg-muted/30 text-xs">
            <tr className="divide-x divide-border font-semibold text-foreground">
              <td className="px-3 py-2 text-right">
                Total
                {monthPaidSoFar > 0 ? (
                  <span className="ml-2 font-normal text-muted-foreground">
                    (Paid {formatCurrency(monthPaidSoFar, numberFormat)} · Unpaid{" "}
                    {formatCurrency(liveRemaining, numberFormat)})
                  </span>
                ) : null}
              </td>
              <td className="px-3 py-2 text-right font-mono text-sm whitespace-nowrap tabular-nums">
                {formatCurrency(liveTotalDue, numberFormat)}
              </td>
            </tr>
            <tr className="divide-x divide-border border-t border-border">
              <td className="px-3 py-1.5 text-right text-muted-foreground">
                <Label htmlFor="rent-payment-amount" className="text-xs font-normal">
                  Paid (NPR, optional)
                </Label>
              </td>
              <td className="px-1.5 py-1">
                <Input
                  id="rent-payment-amount"
                  inputMode="decimal"
                  value={amountInput}
                  disabled={liveRemaining <= 0}
                  onChange={(event) => onAmountChange(event.target.value)}
                  placeholder="0"
                  className="h-8 rounded-sm text-right font-mono tabular-nums md:h-7 md:text-xs"
                />
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      <div className="flex justify-end">
        <ButtonTooltip label="Save bill (unpaid unless paid amount is entered)">
          <Button type="submit" size="sm" className="h-8">
            Save bill
          </Button>
        </ButtonTooltip>
      </div>
    </form>
  );
}

function BillTableRow({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <tr className="divide-x divide-border">
      <td className="px-3 py-1.5 text-muted-foreground">
        <Label htmlFor={id} className="text-xs font-normal">
          {label}
        </Label>
      </td>
      <td className="px-1.5 py-1">
        <Input
          id={id}
          inputMode="decimal"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="0"
          className="h-8 rounded-sm text-right font-mono tabular-nums md:h-7 md:text-xs"
        />
      </td>
    </tr>
  );
}
