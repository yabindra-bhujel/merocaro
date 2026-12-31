import { ChevronRight, RotateCcw } from "lucide-react";
import { useState } from "react";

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
  type CurrencyNumberFormat,
} from "../../utils/currency";
import { TAX_RULES } from "../data/tax-rules";
import { useSalaryTax } from "../hooks/use-salary-tax";
import type { RemoteAreaCategory, SalaryTaxSlabBreakdown } from "../types";
import { SalaryAmountField } from "./salary-amount-field";

const REMOTE_AREA_KEYS: readonly RemoteAreaCategory[] = [
  "none",
  "A",
  "B",
  "C",
  "D",
  "E",
];

function formatPercent(rate: number): string {
  return `${Math.round(rate * 10000) / 100}%`;
}

function formatSlabRange(
  slab: SalaryTaxSlabBreakdown,
  numberFormat: CurrencyNumberFormat,
): string {
  if (slab.from === 0 && slab.to !== null) {
    return `Up to ${formatAmount(slab.to, numberFormat)}`;
  }
  if (slab.to === null) {
    return `Above ${formatAmount(slab.from, numberFormat)}`;
  }
  return `${formatAmount(slab.from + 1, numberFormat)} – ${formatAmount(slab.to, numberFormat)}`;
}

export function SalaryTaxView() {
  const {
    numberFormat,
    form,
    isDirty,
    result,
    updateField,
    setFrequency,
    reset,
  } = useSalaryTax();
  const [showMoreDeductions, setShowMoreDeductions] = useState(false);

  const { deductions } = TAX_RULES;
  const baseFirstSlabLimit = TAX_RULES.slabs[0]?.upTo ?? 0;
  const expandedFirstSlabLimit = Math.round(
    baseFirstSlabLimit * deductions.disabilityFirstSlabMultiplier,
  );
  const disabilityBoostPct = formatPercent(
    deductions.disabilityFirstSlabMultiplier - 1,
  );
  const firstSlabRatePct = formatPercent(TAX_RULES.slabs[0]?.rate ?? 0);
  const medicalRatePct = formatPercent(deductions.medicalCreditRate);
  const femaleRebatePct = formatPercent(deductions.femaleRebateRate);
  const donationPct = formatPercent(deductions.donationIncomeFraction);
  const pensionPct = formatPercent(deductions.pensionFirstSlabFraction);

  const remoteAreaSummary = REMOTE_AREA_KEYS.filter((key) => key !== "none")
    .map(
      (key) =>
        `${key} ${formatCurrency(deductions.remoteAreaDeductions[key], numberFormat)}`,
    )
    .join(" · ");

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-border px-4">
        <h1 className="text-sm font-semibold text-foreground">Salary & Tax</h1>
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

      {/* Top KPI strip */}
      <div className="grid shrink-0 grid-cols-2 divide-x divide-y divide-border border-b border-border bg-muted/15 sm:grid-cols-4 sm:divide-y-0">
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-muted-foreground">
            Monthly Take-Home
          </div>
          <div className="mt-0.5 text-base font-semibold text-foreground tabular-nums">
            {formatCurrency(result.monthlyTakeHomeAfterTax, numberFormat)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-muted-foreground">
            Annual Tax
          </div>
          <div className="mt-0.5 text-base font-semibold text-rose-600 tabular-nums dark:text-rose-400">
            {formatCurrency(result.netAnnualTax, numberFormat)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="text-[11px] font-medium text-muted-foreground">
            Monthly Tax
          </div>
          <div className="mt-0.5 text-base font-semibold text-foreground tabular-nums">
            {formatCurrency(result.netMonthlyTax, numberFormat)}
          </div>
        </div>
        <div className="px-4 py-3">
          <div className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
            Effective Rate
            <InfoHint label="Effective Rate">
              Annual Tax ÷ Gross Income × 100. Because lower income sits in
              lower slabs, this is smaller than your top marginal rate (
              {formatPercent(result.marginalTaxRate)}).
            </InfoHint>
          </div>
          <div className="mt-0.5 text-base font-semibold text-foreground tabular-nums">
            {formatPercent(result.effectiveTaxRate)}
          </div>
        </div>
      </div>

      {/* Main split workspace */}
      <div className="scroll-region grid min-h-0 flex-1 divide-y divide-border lg:grid-cols-[400px_1fr] lg:divide-x lg:divide-y-0">
        {/* Left: Inputs */}
        <section
          aria-label="Income and deduction inputs"
          className="flex flex-col gap-5 p-4 lg:p-5"
        >
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label
                htmlFor="salary-amount"
                className="whitespace-nowrap text-xs font-medium"
              >
                Salary (NPR)
              </Label>
              <div
                role="group"
                aria-label="Pay frequency"
                className="inline-flex rounded-md border border-border bg-muted/40 p-0.5"
              >
                {(["monthly", "annual"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={form.frequency === option}
                    onClick={() => setFrequency(option)}
                    className={cn(
                      "rounded px-2 py-0.5 text-[11px] font-medium transition-colors",
                      form.frequency === option
                        ? "bg-background text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {option === "monthly" ? "Monthly" : "Annual"}
                  </button>
                ))}
              </div>
            </div>
            <Input
              id="salary-amount"
              inputMode="decimal"
              value={form.salaryRaw}
              aria-invalid={isInvalidAmountInput(form.salaryRaw)}
              onChange={(e) => updateField("salaryRaw", e.target.value)}
              placeholder="0"
              className="font-mono tabular-nums"
            />
          </div>

          <SalaryAmountField
            id="annual-bonus"
            label="Annual Bonus / Dashain"
            value={form.bonusRaw}
            onChange={(value) => updateField("bonusRaw", value)}
          />

          <div className="space-y-3 border-t border-border pt-4">
            <SalaryAmountField
              id="retirement-input"
              label="SSF / EPF / CIT"
              hint={`Combined cap: lowest of actual contribution, 1/3 of gross income, or ${formatCurrency(deductions.retirementCap, numberFormat)} per year.`}
              meta={`Max ${formatCurrency(result.retirementMaxCap, numberFormat)}`}
              value={form.retirementRaw}
              onChange={(value) => updateField("retirementRaw", value)}
            />

            <div className="grid grid-cols-2 gap-3">
              <SalaryAmountField
                id="life-insurance"
                label="Life Ins."
                hintLabel="Life Insurance"
                hint={`Deductible up to ${formatCurrency(deductions.lifeInsuranceCap, numberFormat)}/yr with a resident insurer.`}
                meta={formatAmount(deductions.lifeInsuranceCap, numberFormat)}
                value={form.lifeInsuranceRaw}
                onChange={(value) => updateField("lifeInsuranceRaw", value)}
              />

              <SalaryAmountField
                id="health-insurance"
                label="Health Ins."
                hintLabel="Health Insurance"
                hint={`Deductible up to ${formatCurrency(deductions.healthInsuranceCap, numberFormat)}/yr with a resident insurer.`}
                meta={formatAmount(deductions.healthInsuranceCap, numberFormat)}
                value={form.healthInsuranceRaw}
                onChange={(value) => updateField("healthInsuranceRaw", value)}
              />
            </div>

            {/* Collapsible secondary deductions */}
            <div className="pt-1">
              <button
                type="button"
                aria-expanded={showMoreDeductions}
                onClick={() => setShowMoreDeductions((prev) => !prev)}
                className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                <ChevronRight
                  aria-hidden="true"
                  className={cn(
                    "size-3.5 transition-transform duration-150",
                    showMoreDeductions && "rotate-90",
                  )}
                />
                More deductions
              </button>

              {showMoreDeductions ? (
                <div className="mt-3 space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <SalaryAmountField
                      id="building-insurance"
                      label="House Ins."
                      hintLabel="House Insurance"
                      hint={`Residential building insurance premium up to ${formatCurrency(deductions.buildingInsuranceCap, numberFormat)}/yr.`}
                      meta={formatAmount(
                        deductions.buildingInsuranceCap,
                        numberFormat,
                      )}
                      value={form.buildingInsuranceRaw}
                      onChange={(value) =>
                        updateField("buildingInsuranceRaw", value)
                      }
                    />

                    <SalaryAmountField
                      id="donation-input"
                      label="Donation"
                      hint={`Approved IRD charities: lowest of actual amount, ${donationPct} of adjusted taxable income, or ${formatCurrency(deductions.donationCap, numberFormat)}.`}
                      meta={formatAmount(result.donationMaxCap, numberFormat)}
                      value={form.donationRaw}
                      onChange={(value) => updateField("donationRaw", value)}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center gap-1.5">
                      <Label
                        htmlFor="remote-area"
                        className="whitespace-nowrap text-xs font-medium"
                      >
                        Remote Area
                      </Label>
                      <InfoHint label="Remote Area Allowance">
                        Annual hardship deduction by government category:{" "}
                        {remoteAreaSummary}.
                      </InfoHint>
                    </div>
                    <Select
                      value={form.remoteAreaCategory}
                      onValueChange={(value) =>
                        updateField(
                          "remoteAreaCategory",
                          value as RemoteAreaCategory,
                        )
                      }
                    >
                      <SelectTrigger
                        id="remote-area"
                        className="h-8 w-full text-xs"
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent position="popper" align="start">
                        {REMOTE_AREA_KEYS.map((key) => (
                          <SelectItem key={key} value={key} className="text-xs">
                            {key === "none"
                              ? "None"
                              : `Category ${key} (${formatAmount(deductions.remoteAreaDeductions[key], numberFormat)})`}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <SalaryAmountField
                      id="pension-input"
                      label="Pension"
                      hintLabel="Pension Deduction"
                      hint={`Lower of actual pension income or ${pensionPct} of the first tax slab limit.`}
                      meta={formatAmount(result.pensionMaxCap, numberFormat)}
                      value={form.pensionRaw}
                      onChange={(value) => updateField("pensionRaw", value)}
                    />

                    <SalaryAmountField
                      id="medical-expenses"
                      label="Medical Exp."
                      hintLabel="Medical Tax Credit"
                      hint={`${medicalRatePct} of approved medical expenses subtracted directly from final tax, capped at ${formatCurrency(deductions.medicalCreditCap, numberFormat)}/yr.`}
                      meta={medicalRatePct}
                      value={form.medicalExpensesRaw}
                      onChange={(value) =>
                        updateField("medicalExpensesRaw", value)
                      }
                    />
                  </div>

                  <div className="flex items-center gap-1.5 pt-0.5">
                    <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                      <input
                        type="checkbox"
                        checked={form.isDisabled}
                        onChange={(e) =>
                          updateField("isDisabled", e.target.checked)
                        }
                        className="accent-foreground"
                      />
                      Disability (+{disabilityBoostPct} first slab)
                    </label>
                    <InfoHint label="Disability Relief">
                      Expands the first tax slab limit by {disabilityBoostPct} (
                      {formatCurrency(baseFirstSlabLimit, numberFormat)} to{" "}
                      {formatCurrency(expandedFirstSlabLimit, numberFormat)}).
                    </InfoHint>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          <div className="space-y-2.5 border-t border-border pt-4">
            <div className="flex items-center gap-1.5">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={form.isSsfContributor}
                  onChange={(e) =>
                    updateField("isSsfContributor", e.target.checked)
                  }
                  className="accent-foreground"
                />
                SSF contributor (0% first slab)
              </label>
              <InfoHint label="SSF Exemption">
                Contributors to SSF or an approved pension fund are exempt from
                the {firstSlabRatePct} Social Security Tax on the first slab.
              </InfoHint>
            </div>

            <div className="flex items-center gap-1.5">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-foreground">
                <input
                  type="checkbox"
                  checked={form.isFemaleEmployee}
                  onChange={(e) =>
                    updateField("isFemaleEmployee", e.target.checked)
                  }
                  className="accent-foreground"
                />
                Female rebate ({femaleRebatePct})
              </label>
              <InfoHint label="Female Tax Rebate">
                Resident female employees earning only employment income receive
                a {femaleRebatePct} rebate on total calculated tax.
              </InfoHint>
            </div>
          </div>
        </section>

        {/* Right: Results */}
        <div className="flex min-w-0 flex-col">
          {/* Annual summary */}
          <section aria-label="Annual tax breakdown">
            <div className="border-b border-border bg-muted px-4 py-2 text-xs font-bold tracking-wide text-foreground/90 uppercase">
              Annual Breakdown
            </div>
            <dl className="divide-y divide-border text-sm">
              <div className="flex items-center justify-between px-4 py-2.5">
                <dt className="text-muted-foreground">Gross Income</dt>
                <dd className="font-mono font-medium tabular-nums">
                  {formatCurrency(result.annualGrossIncome, numberFormat)}
                </dd>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <dt className="text-muted-foreground">Deductions</dt>
                <dd className="font-mono text-muted-foreground tabular-nums">
                  {result.totalDeductions > 0 ? "−" : ""}
                  {formatCurrency(result.totalDeductions, numberFormat)}
                </dd>
              </div>
              <div className="flex items-center justify-between bg-muted/20 px-4 py-2.5 font-medium">
                <dt className="text-foreground">Taxable Income</dt>
                <dd className="font-mono font-semibold tabular-nums">
                  {formatCurrency(result.annualTaxableIncome, numberFormat)}
                </dd>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <dt className="text-muted-foreground">Slab Tax</dt>
                <dd className="font-mono tabular-nums">
                  {formatCurrency(result.grossAnnualTax, numberFormat)}
                </dd>
              </div>
              {result.femaleRebateAmount > 0 ? (
                <div className="flex items-center justify-between px-4 py-2.5">
                  <dt className="text-emerald-700 dark:text-emerald-400">
                    Female Rebate ({femaleRebatePct})
                  </dt>
                  <dd className="font-mono font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                    −{formatCurrency(result.femaleRebateAmount, numberFormat)}
                  </dd>
                </div>
              ) : null}
              {result.medicalTaxCredit > 0 ? (
                <div className="flex items-center justify-between px-4 py-2.5">
                  <dt className="text-emerald-700 dark:text-emerald-400">
                    Medical Credit
                  </dt>
                  <dd className="font-mono font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                    −{formatCurrency(result.medicalTaxCredit, numberFormat)}
                  </dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between bg-muted/20 px-4 py-2.5 font-semibold">
                <dt className="text-foreground">Annual Tax</dt>
                <dd className="font-mono font-bold text-rose-600 tabular-nums dark:text-rose-400">
                  {formatCurrency(result.netAnnualTax, numberFormat)}
                </dd>
              </div>
              <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
                <dt className="font-medium text-foreground">Annual Take-Home</dt>
                <dd className="font-mono font-semibold text-foreground tabular-nums">
                  {formatCurrency(result.annualTakeHomeAfterTax, numberFormat)}
                </dd>
              </div>
            </dl>
          </section>

          {/* Tax slabs table */}
          <section aria-label="Tax slab breakdown" className="flex-1">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted text-xs font-bold tracking-wide text-foreground/90 uppercase">
                    <th className="border-r border-border px-4 py-2.5 text-left">
                      Slab (NPR)
                    </th>
                    <th className="w-24 border-r border-border px-4 py-2.5 text-right">
                      Rate
                    </th>
                    <th className="w-36 border-r border-border px-4 py-2.5 text-right">
                      Taxable
                    </th>
                    <th className="w-32 px-4 py-2.5 text-right">Tax</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {result.slabBreakdown.map((slab) => (
                    <tr
                      key={`${slab.from}-${slab.to ?? "max"}`}
                      className={cn(
                        "border-b border-border",
                        slab.taxableAmount === 0 && "text-muted-foreground/55",
                      )}
                    >
                      <td className="border-r border-border px-4 py-2.5 font-mono text-xs tabular-nums">
                        {formatSlabRange(slab, numberFormat)}
                      </td>
                      <td className="border-r border-border px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                        {slab.waivedBySsf ? (
                          <span>
                            <s className="mr-1 text-muted-foreground">
                              {formatPercent(slab.rate)}
                            </s>
                            0%
                          </span>
                        ) : (
                          formatPercent(slab.appliedRate)
                        )}
                      </td>
                      <td className="border-r border-border px-4 py-2.5 text-right font-mono text-xs tabular-nums">
                        {formatAmount(slab.taxableAmount, numberFormat)}
                      </td>
                      <td className="px-4 py-2.5 text-right font-mono text-xs font-semibold tabular-nums">
                        {formatAmount(slab.tax, numberFormat)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </WorkspaceFrame>
  );
}
