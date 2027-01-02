import { Check, Download, Plus, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import type { AssetRepository } from "~/features/finance/assets/data/asset-repository";
import { createSqliteAssetRepository } from "~/features/finance/assets/data/sqlite-asset-repository";
import { getLocalTodayIso } from "~/lib/nepali-date";
import { cn } from "~/lib/utils";
import { notifyWorkspaceDataChanged } from "~/lib/workspace-events";
import { SegmentedControl } from "~/shared/components/segmented-control";
import {
  LEDGER_TD_CLASS,
  LEDGER_TH_CLASS,
  LedgerTable,
  LedgerTableEmpty,
  LedgerTableHead,
} from "~/shared/components/ledger-table";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import {
  formatAmount,
  formatCurrency,
  isInvalidAmountInput,
  parseAmountInput,
} from "~/lib/currency";
import { useEmi } from "../hooks/use-emi";
import type { ScheduleView, TenureUnit } from "../types";
import { exportEmiScheduleCsv } from "../../utils/budget-export";
import { LoanTabBar } from "./loan-tab-bar";

const TENURE_UNITS: readonly { value: TenureUnit; label: string }[] = [
  { value: "years", label: "Years" },
  { value: "months", label: "Months" },
];

const SCHEDULE_VIEWS: readonly { value: ScheduleView; label: string }[] = [
  { value: "yearly", label: "Yearly" },
  { value: "monthly", label: "Monthly" },
];

const FIXED = { fixedDecimals: true } as const;

let cachedAssetRepository: AssetRepository | null = null;

function getDefaultAssetRepository(): AssetRepository {
  if (!cachedAssetRepository) {
    cachedAssetRepository = createSqliteAssetRepository();
  }
  return cachedAssetRepository;
}

export function EmiView({ assetRepository }: { assetRepository?: AssetRepository } = {}) {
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

  const formKey = `${form.principalRaw}|${form.rateRaw}|${form.tenureRaw}|${form.tenureUnit}`;
  const [saveStatus, setSaveStatus] = useState<{
    state: "idle" | "saving" | "saved" | "error";
    formKey: string;
  }>({ state: "idle", formKey });
  const saveState = saveStatus.formKey === formKey ? saveStatus.state : "idle";

  const parsedRate = parseAmountInput(form.rateRaw);
  const isRateInvalid =
    isInvalidAmountInput(form.rateRaw) || (parsedRate !== null && parsedRate > 100);
  const parsedTenure = parseAmountInput(form.tenureRaw);
  const isTenureInvalid =
    isInvalidAmountInput(form.tenureRaw) || (parsedTenure !== null && parsedTenure <= 0);

  const scheduleRows = scheduleView === "yearly" ? result.yearlySchedule : result.monthlySchedule;
  const periodHeading = scheduleView === "yearly" ? "Year" : "Month";

  async function handleSaveLiability() {
    if (result.principal <= 0) {
      return;
    }
    setSaveStatus({ state: "saving", formKey });
    try {
      const repo = assetRepository ?? getDefaultAssetRepository();
      const emiLabel = formatCurrency(result.monthlyEmi, numberFormat, FIXED);
      const rateLabel = parsedRate !== null ? `${parsedRate}%` : `${form.rateRaw}%`;
      await repo.createAsset({
        kind: "liability",
        name: `Loan (${rateLabel})`,
        category: "loan",
        value: result.principal,
        date: getLocalTodayIso(),
        note: `EMI ${emiLabel}/mo · ${result.totalMonths} mo`,
      });
      notifyWorkspaceDataChanged();
      setSaveStatus({ state: "saved", formKey });
    } catch {
      setSaveStatus({ state: "error", formKey });
    }
  }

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
      <LoanTabBar activeTab="emi" right={resetButton} />

      {/* Top inline input bar */}
      <div className="flex shrink-0 flex-wrap items-end gap-3 border-b border-border bg-muted/15 px-4 py-3 sm:gap-4">
        <div className="min-w-40 flex-1 space-y-1 sm:w-48 sm:flex-none">
          <Label
            htmlFor="emi-principal"
            className="block text-[11px] font-medium text-muted-foreground"
          >
            Loan Amount (NPR)
          </Label>
          <Input
            id="emi-principal"
            size="compact"
            numeric
            inputMode="decimal"
            value={form.principalRaw}
            aria-invalid={isInvalidAmountInput(form.principalRaw)}
            onChange={(e) => updateField("principalRaw", e.target.value)}
            placeholder="0"
            className="bg-background"
          />
        </div>

        <div className="w-36 space-y-1">
          <Label htmlFor="emi-rate" className="block text-[11px] font-medium text-muted-foreground">
            Interest Rate (% / yr)
          </Label>
          <Input
            id="emi-rate"
            size="compact"
            numeric
            inputMode="decimal"
            value={form.rateRaw}
            aria-invalid={isRateInvalid}
            onChange={(e) => updateField("rateRaw", e.target.value)}
            placeholder="10.5"
            className="bg-background"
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
              size="compact"
              numeric
              inputMode="decimal"
              value={form.tenureRaw}
              aria-invalid={isTenureInvalid}
              onChange={(e) => updateField("tenureRaw", e.target.value)}
              placeholder="10"
              className="w-24 bg-background"
            />
            <SegmentedControl
              label="Tenure unit"
              options={TENURE_UNITS}
              value={form.tenureUnit}
              onChange={setTenureUnit}
            />
          </div>
        </div>
      </div>

      {/* EMI summary + principal/interest split bar */}
      <div className="grid shrink-0 grid-cols-1 divide-y divide-border border-b border-border md:grid-cols-[1fr_320px] md:divide-x md:divide-y-0">
        <section
          aria-label="Monthly EMI summary"
          className="flex flex-col justify-center gap-4 px-4 py-5 lg:px-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="text-[11px] font-medium text-muted-foreground">
                Monthly EMI ({result.totalMonths} {result.totalMonths === 1 ? "month" : "months"})
              </div>
              <div className="mt-1 font-mono text-2xl font-bold tracking-tight text-foreground tabular-nums">
                {formatCurrency(result.monthlyEmi, numberFormat, FIXED)}
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7 gap-1"
                disabled={result.principal <= 0 || saveState === "saving"}
                onClick={() => void handleSaveLiability()}
              >
                {saveState === "saved" ? (
                  <>
                    <Check className="size-3" aria-hidden="true" />
                    Added to liabilities
                  </>
                ) : (
                  <>
                    <Plus className="size-3" aria-hidden="true" />
                    Add to liabilities
                  </>
                )}
              </Button>
              {saveState === "saved" ? (
                <Link
                  to="/finance/assets"
                  className="text-[11px] text-muted-foreground underline underline-offset-2 hover:text-foreground"
                >
                  View in Assets
                </Link>
              ) : saveState === "error" ? (
                <span className="text-[11px] text-destructive">Could not save liability.</span>
              ) : null}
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
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-background px-4 py-2">
        <h2 className="text-xs font-bold tracking-wide text-foreground/90 uppercase">Schedule</h2>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="xs"
            className="h-7 gap-1"
            disabled={scheduleRows.length === 0}
            onClick={() =>
              exportEmiScheduleCsv(scheduleRows, scheduleView === "yearly" ? "yearly" : "monthly")
            }
          >
            <Download className="size-3" aria-hidden="true" />
            CSV
          </Button>
          <SegmentedControl
            label="Schedule view"
            options={SCHEDULE_VIEWS}
            value={scheduleView}
            onChange={setScheduleView}
            size="sm"
          />
        </div>
      </div>

      <LedgerTable className="min-w-[36rem]">
        <LedgerTableHead>
          <tr>
            <th className={cn(LEDGER_TH_CLASS, "w-20 text-left")}>{periodHeading}</th>
            <th className={cn(LEDGER_TH_CLASS, "text-right")}>Principal</th>
            <th className={cn(LEDGER_TH_CLASS, "text-right")}>Interest</th>
            <th className={cn(LEDGER_TH_CLASS, "text-right")}>Total Payment</th>
            <th className={cn(LEDGER_TH_CLASS, "text-right")}>Balance</th>
          </tr>
        </LedgerTableHead>
        <tbody>
          {scheduleRows.length === 0 ? (
            <LedgerTableEmpty colSpan={5} message="Enter a positive loan amount and tenure." />
          ) : (
            scheduleRows.map((row, index) => (
              <tr
                key={row.period}
                className={cn(
                  "border-b border-border transition-colors hover:bg-muted/35",
                  index % 2 === 1 && "bg-muted/15",
                )}
              >
                <td
                  className={cn(
                    LEDGER_TD_CLASS,
                    "font-mono text-xs font-medium text-muted-foreground tabular-nums",
                  )}
                >
                  {row.period}
                </td>
                <td className={cn(LEDGER_TD_CLASS, "text-right font-mono text-xs tabular-nums")}>
                  {formatAmount(row.principalPaid, numberFormat, FIXED)}
                </td>
                <td
                  className={cn(
                    LEDGER_TD_CLASS,
                    "text-right font-mono text-xs text-muted-foreground tabular-nums",
                  )}
                >
                  {formatAmount(row.interestPaid, numberFormat, FIXED)}
                </td>
                <td
                  className={cn(
                    LEDGER_TD_CLASS,
                    "text-right font-mono text-xs font-medium tabular-nums",
                  )}
                >
                  {formatAmount(row.totalPayment, numberFormat, FIXED)}
                </td>
                <td
                  className={cn(
                    LEDGER_TD_CLASS,
                    "text-right font-mono text-xs font-semibold tabular-nums",
                  )}
                >
                  {formatAmount(row.endingBalance, numberFormat, FIXED)}
                </td>
              </tr>
            ))
          )}
        </tbody>
        {scheduleRows.length > 0 ? (
          <tfoot className="sticky bottom-0 z-10 border-t border-border bg-muted text-xs font-bold uppercase tabular-nums">
            <tr>
              <td className={cn(LEDGER_TD_CLASS, "text-foreground/90")}>Total</td>
              <td className={cn(LEDGER_TD_CLASS, "text-right font-mono normal-case")}>
                {formatAmount(result.principal, numberFormat, FIXED)}
              </td>
              <td
                className={cn(
                  LEDGER_TD_CLASS,
                  "text-right font-mono normal-case text-rose-600/90 dark:text-rose-400",
                )}
              >
                {formatAmount(result.totalInterest, numberFormat, FIXED)}
              </td>
              <td className={cn(LEDGER_TD_CLASS, "text-right font-mono normal-case")}>
                {formatAmount(result.totalPayment, numberFormat, FIXED)}
              </td>
              <td className={cn(LEDGER_TD_CLASS, "text-right font-mono normal-case")}>
                {formatAmount(0, numberFormat, FIXED)}
              </td>
            </tr>
          </tfoot>
        ) : null}
      </LedgerTable>
    </WorkspaceFrame>
  );
}
