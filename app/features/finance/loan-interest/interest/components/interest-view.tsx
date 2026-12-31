import { RotateCcw } from "lucide-react";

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
import { cn } from "~/lib/utils";
import { InfoHint } from "~/shared/components/info-hint";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import {
  formatAmount,
  formatCurrency,
  isInvalidAmountInput,
} from "../../../utils/currency";
import { LoanTabBar } from "../../components/loan-tab-bar";
import { useInterest } from "../hooks/use-interest";
import type {
  CompoundFrequency,
  InterestMethod,
  PeriodMode,
  RateUnit,
} from "../types";

const RATE_UNITS: readonly { value: RateUnit; label: string }[] = [
  { value: "annual_percent", label: "% / yr" },
  { value: "monthly_per_100", label: "Rs./100/mo" },
];

const METHODS: readonly { value: InterestMethod; label: string }[] = [
  { value: "simple", label: "Simple" },
  { value: "compound", label: "Compound" },
];

const PERIOD_MODES: readonly { value: PeriodMode; label: string }[] = [
  { value: "duration", label: "Duration" },
  { value: "dates", label: "Dates" },
];

const COMPOUND_OPTIONS: readonly { value: CompoundFrequency; label: string }[] = [
  { value: "monthly", label: "Monthly" },
  { value: "quarterly", label: "Quarterly" },
  { value: "half_yearly", label: "Half-yearly" },
  { value: "yearly", label: "Yearly" },
];

const FIXED = { fixedDecimals: true } as const;

export function InterestView() {
  const {
    numberFormat,
    calendarSystem,
    form,
    isDirty,
    totalDays,
    dateError,
    result,
    updateField,
    setRateUnit,
    reset,
  } = useInterest();

  const resetButton = isDirty ? (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={reset}
      className="h-7 gap-1 px-2 text-xs text-muted-foreground hover:text-foreground"
    >
      <RotateCcw className="size-3.5" aria-hidden="true" />
      Reset
    </Button>
  ) : null;

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <LoanTabBar activeTab="interest" right={resetButton} />

      {/* Top inline input bar */}
      <div className="flex shrink-0 flex-wrap items-end gap-4 border-b border-border bg-muted/15 px-4 py-3">
        <div className="w-44 space-y-1">
          <Label
            htmlFor="interest-principal"
            className="block text-[11px] font-medium text-muted-foreground"
          >
            Principal (NPR)
          </Label>
          <Input
            id="interest-principal"
            inputMode="decimal"
            value={form.principalRaw}
            aria-invalid={isInvalidAmountInput(form.principalRaw)}
            onChange={(e) => updateField("principalRaw", e.target.value)}
            placeholder="0"
            className="h-8 bg-background font-mono text-xs tabular-nums"
          />
        </div>

        <div className="space-y-1">
          <div className="flex items-center gap-1.5">
            <Label
              htmlFor="interest-rate"
              className="text-[11px] font-medium whitespace-nowrap text-muted-foreground"
            >
              Rate
            </Label>
            <InfoHint label="Byaj Rate">
              Switch to Rs./100/mo for local monthly rates (e.g. Rs. 2 = 2% per
              month = 24% per year).
            </InfoHint>
          </div>
          <div className="flex items-center gap-2">
            <Input
              id="interest-rate"
              inputMode="decimal"
              value={form.rateRaw}
              aria-invalid={isInvalidAmountInput(form.rateRaw)}
              onChange={(e) => updateField("rateRaw", e.target.value)}
              placeholder="12"
              className="h-8 w-20 bg-background font-mono text-xs tabular-nums"
            />
            <div
              role="group"
              aria-label="Rate unit"
              className="inline-flex h-8 items-center rounded-md border border-border bg-muted/40 p-0.5"
            >
              {RATE_UNITS.map((unit) => (
                <button
                  key={unit.value}
                  type="button"
                  aria-pressed={form.rateUnit === unit.value}
                  onClick={() => setRateUnit(unit.value)}
                  className={cn(
                    "h-full rounded px-2 text-xs font-medium whitespace-nowrap transition-colors",
                    form.rateUnit === unit.value
                      ? "bg-background text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {unit.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <span className="block text-[11px] font-medium text-muted-foreground">
            Method
          </span>
          <div
            role="group"
            aria-label="Interest method"
            className="inline-flex h-8 items-center rounded-md border border-border bg-muted/40 p-0.5"
          >
            {METHODS.map((method) => (
              <button
                key={method.value}
                type="button"
                aria-pressed={form.method === method.value}
                onClick={() => updateField("method", method.value)}
                className={cn(
                  "h-full rounded px-2.5 text-xs font-medium whitespace-nowrap transition-colors",
                  form.method === method.value
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {method.label}
              </button>
            ))}
          </div>
        </div>

        {form.method === "compound" ? (
          <div className="w-32 space-y-1">
            <Label
              htmlFor="interest-compounding"
              className="block text-[11px] font-medium text-muted-foreground"
            >
              Compounding
            </Label>
            <Select
              value={form.compoundFrequency}
              onValueChange={(value) =>
                updateField("compoundFrequency", value as CompoundFrequency)
              }
            >
              <SelectTrigger
                id="interest-compounding"
                className="h-8 w-full bg-background text-xs"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent position="popper" align="start">
                {COMPOUND_OPTIONS.map((option) => (
                  <SelectItem
                    key={option.value}
                    value={option.value}
                    className="text-xs"
                  >
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ) : null}
      </div>

      {/* Period bar: Duration or BS/AD date range */}
      <div className="flex shrink-0 flex-wrap items-end gap-4 border-b border-border bg-background px-4 py-2.5">
        <div className="space-y-1">
          <span className="block text-[11px] font-medium text-muted-foreground">
            Period
          </span>
          <div
            role="group"
            aria-label="Period mode"
            className="inline-flex h-8 items-center rounded-md border border-border bg-muted/40 p-0.5"
          >
            {PERIOD_MODES.map((mode) => (
              <button
                key={mode.value}
                type="button"
                aria-pressed={form.periodMode === mode.value}
                onClick={() => updateField("periodMode", mode.value)}
                className={cn(
                  "h-full rounded px-2.5 text-xs font-medium whitespace-nowrap transition-colors",
                  form.periodMode === mode.value
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {mode.label}
              </button>
            ))}
          </div>
        </div>

        {form.periodMode === "duration" ? (
          <div className="flex items-end gap-2">
            <div className="w-20 space-y-1">
              <Label
                htmlFor="interest-years"
                className="block text-[11px] font-medium text-muted-foreground"
              >
                Years
              </Label>
              <Input
                id="interest-years"
                inputMode="numeric"
                value={form.yearsRaw}
                aria-invalid={isInvalidAmountInput(form.yearsRaw)}
                onChange={(e) => updateField("yearsRaw", e.target.value)}
                className="h-8 font-mono text-xs tabular-nums"
              />
            </div>
            <div className="w-20 space-y-1">
              <Label
                htmlFor="interest-months"
                className="block text-[11px] font-medium text-muted-foreground"
              >
                Months
              </Label>
              <Input
                id="interest-months"
                inputMode="numeric"
                value={form.monthsRaw}
                aria-invalid={isInvalidAmountInput(form.monthsRaw)}
                onChange={(e) => updateField("monthsRaw", e.target.value)}
                className="h-8 font-mono text-xs tabular-nums"
              />
            </div>
            <div className="w-20 space-y-1">
              <Label
                htmlFor="interest-days"
                className="block text-[11px] font-medium text-muted-foreground"
              >
                Days
              </Label>
              <Input
                id="interest-days"
                inputMode="numeric"
                value={form.daysRaw}
                aria-invalid={isInvalidAmountInput(form.daysRaw)}
                onChange={(e) => updateField("daysRaw", e.target.value)}
                className="h-8 font-mono text-xs tabular-nums"
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-end gap-2">
            <div className="w-36 space-y-1">
              <Label
                htmlFor="interest-start-date"
                className="block text-[11px] font-medium text-muted-foreground"
              >
                From ({calendarSystem.toUpperCase()})
              </Label>
              <Input
                id="interest-start-date"
                value={form.startDateRaw}
                onChange={(e) => updateField("startDateRaw", e.target.value)}
                placeholder="YYYY-MM-DD"
                className="h-8 font-mono text-xs tabular-nums"
              />
            </div>
            <div className="w-36 space-y-1">
              <Label
                htmlFor="interest-end-date"
                className="block text-[11px] font-medium text-muted-foreground"
              >
                To ({calendarSystem.toUpperCase()})
              </Label>
              <Input
                id="interest-end-date"
                value={form.endDateRaw}
                onChange={(e) => updateField("endDateRaw", e.target.value)}
                placeholder="YYYY-MM-DD"
                className="h-8 font-mono text-xs tabular-nums"
              />
            </div>
            {dateError ? (
              <span className="pb-1.5 text-xs text-destructive">
                {dateError}
              </span>
            ) : totalDays !== null ? (
              <span className="pb-1.5 font-mono text-xs text-muted-foreground tabular-nums">
                {formatAmount(totalDays, numberFormat)}{" "}
                {totalDays === 1 ? "day" : "days"}
              </span>
            ) : null}
          </div>
        )}
      </div>

      {/* Summary split */}
      <div className="grid shrink-0 grid-cols-1 divide-y divide-border border-b border-border md:grid-cols-[1fr_320px] md:divide-x md:divide-y-0">
        <section
          aria-label="Interest summary"
          className="flex flex-col justify-center gap-4 px-4 py-5 lg:px-5"
        >
          <div>
            <div className="text-[11px] font-medium text-muted-foreground">
              Total Interest ({result.annualRatePercent}% / yr · Rs.{" "}
              {result.monthlyRatePer100}/100/mo)
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {formatCurrency(result.interestAmount, numberFormat, FIXED)}
            </div>
          </div>

          <div className="space-y-2">
            <div
              aria-hidden="true"
              className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full rounded-l-full bg-foreground transition-all duration-200"
                style={{ width: `${result.principalSharePercent}%` }}
              />
              <div
                className="h-full rounded-r-full bg-rose-400/85 transition-all duration-200 dark:bg-rose-400/75"
                style={{ width: `${result.interestSharePercent}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground tabular-nums">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-foreground" />
                Principal {result.principalSharePercent.toFixed(1)}%
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2 rounded-full bg-rose-400/85 dark:bg-rose-400/75" />
                Interest {result.interestSharePercent.toFixed(1)}%
              </span>
            </div>
          </div>
        </section>

        <dl
          aria-label="Interest totals"
          className="flex flex-col justify-center divide-y divide-border bg-muted/10 text-sm"
        >
          <div className="flex items-center justify-between px-4 py-3">
            <dt className="text-muted-foreground">Principal</dt>
            <dd className="font-mono font-medium tabular-nums">
              {formatCurrency(result.principal, numberFormat, FIXED)}
            </dd>
          </div>
          <div className="flex items-center justify-between px-4 py-3">
            <dt className="text-muted-foreground">Total Interest</dt>
            <dd className="font-mono font-medium text-rose-600/90 tabular-nums dark:text-rose-400">
              {formatCurrency(result.interestAmount, numberFormat, FIXED)}
            </dd>
          </div>
          <div className="flex items-center justify-between bg-muted/20 px-4 py-3 font-semibold">
            <dt className="text-foreground">Total Amount</dt>
            <dd className="font-mono font-bold text-foreground tabular-nums">
              {formatCurrency(result.totalAmount, numberFormat, FIXED)}
            </dd>
          </div>
        </dl>
      </div>

      {/* Annual growth schedule */}
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-muted">
            <tr className="border-b border-border text-xs font-bold tracking-wide text-foreground/90 uppercase">
              <th className="w-20 border-r border-border px-4 py-2.5 text-left">
                Year
              </th>
              <th className="border-r border-border px-4 py-2.5 text-right">
                Opening
              </th>
              <th className="border-r border-border px-4 py-2.5 text-right">
                Interest
              </th>
              <th className="px-4 py-2.5 text-right">Closing</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {result.schedule.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="px-4 py-8 text-center text-xs text-muted-foreground"
                >
                  Enter a positive principal and period.
                </td>
              </tr>
            ) : (
              result.schedule.map((row, index) => (
                <tr
                  key={row.year}
                  className={cn(
                    "border-b border-border transition-colors hover:bg-muted/35",
                    index % 2 === 1 && "bg-muted/15",
                  )}
                >
                  <td className="border-r border-border px-4 py-2 font-mono text-xs font-medium text-muted-foreground tabular-nums">
                    {row.year}
                  </td>
                  <td className="border-r border-border px-4 py-2 text-right font-mono text-xs tabular-nums">
                    {formatAmount(row.openingBalance, numberFormat, FIXED)}
                  </td>
                  <td className="border-r border-border px-4 py-2 text-right font-mono text-xs text-muted-foreground tabular-nums">
                    {formatAmount(row.interestEarned, numberFormat, FIXED)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-xs font-semibold tabular-nums">
                    {formatAmount(row.closingBalance, numberFormat, FIXED)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {result.schedule.length > 0 ? (
        <div className="grid shrink-0 grid-cols-[5rem_1fr_1fr_1fr] items-center border-t border-border bg-muted text-xs font-bold tabular-nums">
          <div className="border-r border-border px-4 py-2.5 text-foreground/90 uppercase">
            Total
          </div>
          <div className="border-r border-border px-4 py-2.5 text-right font-mono">
            {formatAmount(result.principal, numberFormat, FIXED)}
          </div>
          <div className="border-r border-border px-4 py-2.5 text-right font-mono text-rose-600/90 dark:text-rose-400">
            {formatAmount(result.interestAmount, numberFormat, FIXED)}
          </div>
          <div className="px-4 py-2.5 text-right font-mono">
            {formatAmount(result.totalAmount, numberFormat, FIXED)}
          </div>
        </div>
      ) : null}
    </WorkspaceFrame>
  );
}
