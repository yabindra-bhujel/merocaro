import { Check, RotateCcw } from "lucide-react";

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
import { SegmentedControl } from "~/shared/components/segmented-control";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import {
  formatCurrency,
  formatPercent,
  isInvalidAmountInput,
  parseAmountInput,
} from "~/lib/currency";
import { CUSTOM_TDS_CATEGORY_ID, getTdsCategory, VAT_TDS_RULES } from "../data/tds-rates";
import { useVatTds } from "../hooks/use-vat-tds";
import type { VatMode } from "../types";

const VAT_MODES: readonly { value: VatMode; label: string }[] = [
  { value: "add", label: "Add VAT" },
  { value: "extract", label: "Extract VAT" },
  { value: "none", label: "No VAT" },
];

export function VatTdsView() {
  const { numberFormat, form, isDirty, result, updateField, selectTdsCategory, reset } =
    useVatTds();

  const vatRatePct = formatPercent(VAT_TDS_RULES.vatRate);
  const tdsRatePct = formatPercent(result.tdsRate);
  const isCustomTds = form.tdsCategoryId === CUSTOM_TDS_CATEGORY_ID;
  const selectedCategory = isCustomTds ? undefined : getTdsCategory(form.tdsCategoryId);

  const parsedCustomRate = parseAmountInput(form.customTdsRateRaw);
  const isCustomRateInvalid =
    isInvalidAmountInput(form.customTdsRateRaw) ||
    (parsedCustomRate !== null && parsedCustomRate > 100);

  const isBelowThreshold =
    selectedCategory?.minThreshold !== undefined &&
    result.baseAmount > 0 &&
    result.baseAmount <= selectedCategory.minThreshold;

  const amountLabel =
    form.vatMode === "extract"
      ? "Invoice Total (NPR)"
      : form.vatMode === "add"
        ? "Base Amount (NPR)"
        : "Bill Amount (NPR)";

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-border px-4">
        <h1 className="text-sm font-semibold text-foreground">VAT & TDS</h1>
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

      {/* Top inline calculator bar */}
      <div className="flex shrink-0 flex-wrap items-end gap-3 border-b border-border bg-muted/15 px-4 py-3">
        <div className="space-y-1">
          <span className="block text-[11px] font-medium text-muted-foreground">VAT Mode</span>
          <SegmentedControl
            label="VAT mode"
            options={VAT_MODES}
            value={form.vatMode}
            onChange={(value) => updateField("vatMode", value)}
          />
        </div>

        <div className="min-w-40 flex-1 space-y-1 sm:w-44 sm:flex-none">
          <Label
            htmlFor="vat-tds-amount"
            className="block text-[11px] font-medium text-muted-foreground"
          >
            {amountLabel}
          </Label>
          <Input
            id="vat-tds-amount"
            size="compact"
            numeric
            inputMode="decimal"
            value={form.amountRaw}
            aria-invalid={isInvalidAmountInput(form.amountRaw)}
            onChange={(e) => updateField("amountRaw", e.target.value)}
            placeholder="0"
            className="bg-background"
          />
        </div>

        <div className="w-full min-w-0 space-y-1 sm:min-w-56 sm:flex-1">
          <div className="flex items-center gap-1.5">
            <Label
              htmlFor="tds-category"
              className="text-[11px] font-medium whitespace-nowrap text-muted-foreground"
            >
              TDS Category
            </Label>
            <InfoHint label="TDS Withholding Base">
              TDS applies to the pre-VAT base amount even when a {vatRatePct} VAT invoice is issued.
            </InfoHint>
          </div>
          <Select value={form.tdsCategoryId} onValueChange={selectTdsCategory}>
            <SelectTrigger id="tds-category" className="h-8 w-full bg-background text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              {VAT_TDS_RULES.categories.map((category) => (
                <SelectItem key={category.id} value={category.id} className="text-xs">
                  {category.label} ({formatPercent(category.rate)})
                </SelectItem>
              ))}
              <SelectItem value={CUSTOM_TDS_CATEGORY_ID} className="text-xs">
                Custom rate
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isCustomTds ? (
          <div className="w-28 space-y-1">
            <Label
              htmlFor="custom-tds-rate"
              className="block text-[11px] font-medium text-muted-foreground"
            >
              Rate (%)
            </Label>
            <Input
              id="custom-tds-rate"
              size="compact"
              numeric
              inputMode="decimal"
              value={form.customTdsRateRaw}
              aria-invalid={isCustomRateInvalid}
              onChange={(e) => updateField("customTdsRateRaw", e.target.value)}
              placeholder="0–100"
              className="bg-background"
            />
          </div>
        ) : null}
      </div>

      {/* Main scrollable body */}
      <div className="scroll-region flex min-h-0 flex-1 flex-col">
        {/* Voucher breakdown + Pay Vendor / Deposit to IRD split */}
        <div className="grid shrink-0 grid-cols-1 divide-y divide-border border-b border-border md:grid-cols-[1fr_280px] md:divide-x md:divide-y-0">
          <section aria-label="Invoice breakdown" className="min-w-0">
            <dl className="divide-y divide-border text-sm">
              <div className="flex items-center justify-between px-4 py-2.5">
                <dt className="text-muted-foreground">Base Amount</dt>
                <dd className="font-mono font-medium tabular-nums">
                  {formatCurrency(result.baseAmount, numberFormat)}
                </dd>
              </div>
              {form.vatMode !== "none" ? (
                <div className="flex items-center justify-between px-4 py-2.5">
                  <dt className="text-muted-foreground">VAT ({vatRatePct})</dt>
                  <dd className="font-mono tabular-nums">
                    {formatCurrency(result.vatAmount, numberFormat)}
                  </dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between bg-muted/20 px-4 py-2.5 font-medium">
                <dt className="text-foreground">Invoice Total</dt>
                <dd className="font-mono font-semibold tabular-nums">
                  {formatCurrency(result.invoiceTotal, numberFormat)}
                </dd>
              </div>
              <div className="flex items-center justify-between px-4 py-2.5">
                <dt className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
                  <span>TDS Withheld ({tdsRatePct})</span>
                  {result.tdsIsFinal ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-[10px] font-semibold text-foreground">
                      Final
                      <InfoHint label="Final Withholding Tax">
                        Tax is settled upon withholding — the recipient does not need to re-include
                        this income in annual tax returns.
                      </InfoHint>
                    </span>
                  ) : null}
                  {isBelowThreshold && selectedCategory?.minThreshold ? (
                    <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:text-amber-300">
                      Below {formatCurrency(selectedCategory.minThreshold, numberFormat)}
                    </span>
                  ) : null}
                </dt>
                <dd className="font-mono font-medium text-rose-600 tabular-nums dark:text-rose-400">
                  {result.tdsAmount > 0 ? "−" : ""}
                  {formatCurrency(result.tdsAmount, numberFormat)}
                </dd>
              </div>
              <div className="flex items-center justify-between bg-muted/20 px-4 py-2.5 font-semibold">
                <dt className="text-foreground">Net Payable</dt>
                <dd className="font-mono font-bold text-foreground tabular-nums">
                  {formatCurrency(result.netPayable, numberFormat)}
                </dd>
              </div>
            </dl>
          </section>

          <aside
            aria-label="Payment split"
            className="flex flex-col divide-y divide-border bg-muted/10"
          >
            <div className="flex flex-1 flex-col justify-center px-4 py-3">
              <span className="text-[11px] font-medium text-muted-foreground">Pay Vendor</span>
              <div className="mt-0.5 font-mono text-xl font-bold text-foreground tabular-nums">
                {formatCurrency(result.netPayable, numberFormat)}
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-center px-4 py-3">
              <span className="text-[11px] font-medium text-muted-foreground">Deposit to IRD</span>
              <div className="mt-0.5 font-mono text-xl font-bold text-rose-600 tabular-nums dark:text-rose-400">
                {formatCurrency(result.tdsAmount, numberFormat)}
              </div>
            </div>
          </aside>
        </div>

        {/* Full-width TDS reference table */}
        <section aria-label="TDS rate reference" className="flex-1">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-muted text-xs font-bold tracking-wide text-foreground/90 uppercase">
                  <th className="border-r border-border px-4 py-2.5 text-left">
                    <span className="inline-flex items-center gap-1.5">
                      TDS Category
                      <InfoHint label="Final Withholding Tax">
                        Categories marked Final settle income tax at source and do not need to be
                        re-included in annual returns.
                      </InfoHint>
                    </span>
                  </th>
                  <th className="w-24 border-r border-border px-4 py-2.5 text-right">Rate</th>
                  <th className="px-4 py-2.5 text-left">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {VAT_TDS_RULES.categories.map((category) => {
                  const isSelected = form.tdsCategoryId === category.id;
                  return (
                    <tr
                      key={category.id}
                      onClick={() => selectTdsCategory(category.id)}
                      className={cn(
                        "cursor-pointer border-b border-border transition-colors hover:bg-muted/50",
                        isSelected && "bg-accent font-semibold",
                      )}
                    >
                      <td className="border-r border-border px-4 py-2 text-xs text-foreground">
                        <button
                          type="button"
                          aria-pressed={isSelected}
                          onClick={(e) => {
                            e.stopPropagation();
                            selectTdsCategory(category.id);
                          }}
                          className="inline-flex w-full items-center gap-2 text-left"
                        >
                          <span className="inline-flex size-3.5 shrink-0 items-center justify-center">
                            {isSelected ? (
                              <Check className="size-3.5 text-foreground" aria-hidden="true" />
                            ) : null}
                          </span>
                          <span>{category.label}</span>
                          {category.isFinal ? (
                            <span className="rounded-full bg-background/80 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground ring-1 ring-border">
                              Final
                            </span>
                          ) : null}
                        </button>
                      </td>
                      <td className="border-r border-border px-4 py-2 text-right font-mono text-xs tabular-nums">
                        {formatPercent(category.rate)}
                      </td>
                      <td className="px-4 py-2 text-xs font-normal text-muted-foreground">
                        {category.note}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </WorkspaceFrame>
  );
}
