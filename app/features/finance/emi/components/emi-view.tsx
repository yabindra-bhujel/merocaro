import { RotateCcw } from "lucide-react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { cn } from "~/lib/utils";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import {
  formatAmount,
  formatCurrency,
  isInvalidAmountInput,
  parseAmountInput,
} from "../../utils/currency";
import { useEmi } from "../hooks/use-emi";
import type { ScheduleView, TenureUnit } from "../types";

const TENURE_UNITS: readonly { value: TenureUnit; label: string }[] = [
  { value: "years", label: "Years" },
  { value: "months", label: "Months" },
];

const SCHEDULE_VIEWS: readonly { value: ScheduleView; label: string }[] = [
  { value: "yearly", label: "Yearly" },
  { value: "monthly", label: "Monthly" },
];

const FIXED = { fixedDecimals: true } as const;

export function EmiView() {
  const {
    numberFormat,
    form,
    scheduleView,
    setScheduleView,
    isDirty,
    result,
    updateField,
    setTenureUnit,
    reset,
  } = useEmi();

  const parsedRate = parseAmountInput(form.rateRaw);
  const isRateInvalid =
    isInvalidAmountInput(form.rateRaw) ||
    (parsedRate !== null && parsedRate > 100);
  const parsedTenure = parseAmountInput(form.tenureRaw);
  const isTenureInvalid =
    isInvalidAmountInput(form.tenureRaw) ||
    (parsedTenure !== null && parsedTenure <= 0);

  const scheduleRows =
    scheduleView === "yearly" ? result.yearlySchedule : result.monthlySchedule;
  const periodHeading = scheduleView === "yearly" ? "Year" : "Month";

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-border px-4">
        <h1 className="text-sm font-semibold text-foreground">Loan / EMI</h1>
        {isDirty ? (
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
        ) : null}
      </header>

      {/* Top inline input bar */}
      <div className="flex shrink-0 flex-wrap items-end gap-4 border-b border-border bg-muted/15 px-4 py-3">
        <div className="w-48 space-y-1">
          <Label
            htmlFor="emi-principal"
            className="block text-[11px] font-medium text-muted-foreground"
          >
            Loan Amount (NPR)
          </Label>
          <Input
            id="emi-principal"
            inputMode="decimal"
            value={form.principalRaw}
            aria-invalid={isInvalidAmountInput(form.principalRaw)}
            onChange={(e) => updateField("principalRaw", e.target.value)}
            placeholder="0"
            className="h-8 bg-background font-mono text-xs tabular-nums"
          />
        </div>

        <div className="w-36 space-y-1">
          <Label
            htmlFor="emi-rate"
            className="block text-[11px] font-medium text-muted-foreground"
          >
            Interest Rate (% / yr)
          </Label>
          <Input
            id="emi-rate"
            inputMode="decimal"
            value={form.rateRaw}
            aria-invalid={isRateInvalid}
            onChange={(e) => updateField("rateRaw", e.target.value)}
            placeholder="10.5"
            className="h-8 bg-background font-mono text-xs tabular-nums"
          />
        </div>

        <div className="space-y-1">
          <Label
            htmlFor="emi-tenure"
            className="block text-[11px] font-medium text-muted-foreground"
          >
            Tenure
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id="emi-tenure"
              inputMode="decimal"
              value={form.tenureRaw}
              aria-invalid={isTenureInvalid}
              onChange={(e) => updateField("tenureRaw", e.target.value)}
              placeholder="10"
              className="h-8 w-24 bg-background font-mono text-xs tabular-nums"
            />
            <div
              role="group"
              aria-label="Tenure unit"
              className="inline-flex h-8 items-center rounded-md border border-border bg-muted/40 p-0.5"
            >
              {TENURE_UNITS.map((unit) => (
                <button
                  key={unit.value}
                  type="button"
                  aria-pressed={form.tenureUnit === unit.value}
                  onClick={() => setTenureUnit(unit.value)}
                  className={cn(
                    "h-full rounded px-2.5 text-xs font-medium whitespace-nowrap transition-colors",
                    form.tenureUnit === unit.value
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
      </div>

      {/* EMI summary + principal/interest split bar */}
      <div className="grid shrink-0 grid-cols-1 divide-y divide-border border-b border-border md:grid-cols-[1fr_320px] md:divide-x md:divide-y-0">
        <section
          aria-label="Monthly EMI summary"
          className="flex flex-col justify-center gap-4 px-4 py-5 lg:px-5"
        >
          <div>
            <div className="text-[11px] font-medium text-muted-foreground">
              Monthly EMI ({result.totalMonths}{" "}
              {result.totalMonths === 1 ? "month" : "months"})
            </div>
            <div className="mt-1 font-mono text-2xl font-bold tracking-tight text-foreground tabular-nums">
              {formatCurrency(result.monthlyEmi, numberFormat, FIXED)}
            </div>
          </div>

          {/* Muted 2-tone principal vs interest proportion bar */}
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
          aria-label="Loan totals"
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
              {formatCurrency(result.totalInterest, numberFormat, FIXED)}
            </dd>
          </div>
          <div className="flex items-center justify-between bg-muted/20 px-4 py-3 font-semibold">
            <dt className="text-foreground">Total Payment</dt>
            <dd className="font-mono font-bold text-foreground tabular-nums">
              {formatCurrency(result.totalPayment, numberFormat, FIXED)}
            </dd>
          </div>
        </dl>
      </div>

      {/* Schedule header bar */}
      <div className="flex shrink-0 items-center justify-between border-b border-border bg-background px-4 py-2">
        <h2 className="text-xs font-bold tracking-wide text-foreground/90 uppercase">
          Schedule
        </h2>
        <div
          role="group"
          aria-label="Schedule view"
          className="inline-flex rounded-md border border-border bg-muted/40 p-0.5"
        >
          {SCHEDULE_VIEWS.map((view) => (
            <button
              key={view.value}
              type="button"
              aria-pressed={scheduleView === view.value}
              onClick={() => setScheduleView(view.value)}
              className={cn(
                "rounded px-2.5 py-0.5 text-[11px] font-medium transition-colors",
                scheduleView === view.value
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {view.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable amortization table with sticky header and fixed totals footer */}
      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full table-fixed border-collapse text-sm">
          <thead className="sticky top-0 z-10 bg-muted">
            <tr className="border-b border-border text-xs font-bold tracking-wide text-foreground/90 uppercase">
              <th className="w-20 border-r border-border px-4 py-2.5 text-left">
                {periodHeading}
              </th>
              <th className="border-r border-border px-4 py-2.5 text-right">
                Principal
              </th>
              <th className="border-r border-border px-4 py-2.5 text-right">
                Interest
              </th>
              <th className="border-r border-border px-4 py-2.5 text-right">
                Total Payment
              </th>
              <th className="px-4 py-2.5 text-right">Balance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {scheduleRows.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-xs text-muted-foreground"
                >
                  Enter a positive loan amount and tenure.
                </td>
              </tr>
            ) : (
              scheduleRows.map((row, index) => (
                <tr
                  key={row.period}
                  className={cn(
                    "border-b border-border transition-colors hover:bg-muted/35",
                    index % 2 === 1 && "bg-muted/15",
                  )}
                >
                  <td className="border-r border-border px-4 py-2 font-mono text-xs font-medium text-muted-foreground tabular-nums">
                    {row.period}
                  </td>
                  <td className="border-r border-border px-4 py-2 text-right font-mono text-xs tabular-nums">
                    {formatAmount(row.principalPaid, numberFormat, FIXED)}
                  </td>
                  <td className="border-r border-border px-4 py-2 text-right font-mono text-xs text-muted-foreground tabular-nums">
                    {formatAmount(row.interestPaid, numberFormat, FIXED)}
                  </td>
                  <td className="border-r border-border px-4 py-2 text-right font-mono text-xs font-medium tabular-nums">
                    {formatAmount(row.totalPayment, numberFormat, FIXED)}
                  </td>
                  <td className="px-4 py-2 text-right font-mono text-xs font-semibold tabular-nums">
                    {formatAmount(row.endingBalance, numberFormat, FIXED)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {scheduleRows.length > 0 ? (
        <div className="grid shrink-0 grid-cols-[5rem_1fr_1fr_1fr_1fr] items-center border-t border-border bg-muted text-xs font-bold tabular-nums">
          <div className="border-r border-border px-4 py-2.5 text-foreground/90 uppercase">
            Total
          </div>
          <div className="border-r border-border px-4 py-2.5 text-right font-mono">
            {formatAmount(result.principal, numberFormat, FIXED)}
          </div>
          <div className="border-r border-border px-4 py-2.5 text-right font-mono text-rose-600/90 dark:text-rose-400">
            {formatAmount(result.totalInterest, numberFormat, FIXED)}
          </div>
          <div className="border-r border-border px-4 py-2.5 text-right font-mono">
            {formatAmount(result.totalPayment, numberFormat, FIXED)}
          </div>
          <div className="px-4 py-2.5 text-right font-mono">
            {formatAmount(0, numberFormat, FIXED)}
          </div>
        </div>
      ) : null}
    </WorkspaceFrame>
  );
}
