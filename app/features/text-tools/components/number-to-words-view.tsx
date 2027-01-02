import { RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { readSavedCalendarSystem } from "~/lib/nepali-date";
import { SegmentedControl, type SegmentedOption } from "~/shared/components/segmented-control";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import type { EnglishWordCase, NumberWordGrouping, NumberWordStyle } from "../types";
import { convertNumberToWords } from "../utils/number-to-words";
import { ChequeWritingGuide } from "./cheque-writing-guide";
import { CopyActionButton } from "./copy-action-button";
import { PlaceValueSidebar } from "./place-value-sidebar";

const STYLE_OPTIONS: readonly SegmentedOption<NumberWordStyle>[] = [
  { value: "cheque", label: "Cheque" },
  { value: "plain", label: "Plain words" },
];

const GROUPING_OPTIONS: readonly SegmentedOption<NumberWordGrouping>[] = [
  { value: "nepal", label: "Lakh / Crore" },
  { value: "intl", label: "Million / Billion" },
];

const CASE_OPTIONS: readonly SegmentedOption<EnglishWordCase>[] = [
  { value: "title", label: "Title" },
  { value: "upper", label: "UPPER" },
  { value: "sentence", label: "Sentence" },
];

const AMOUNT_PRESETS: readonly { label: string; value: string }[] = [
  { label: "25,000", value: "25000" },
  { label: "1,00,000", value: "100000" },
  { label: "5,50,000", value: "550000" },
  { label: "12,34,567.50", value: "1234567.50" },
  { label: "1,00,00,000", value: "10000000" },
];

export function NumberToWordsView() {
  const [rawAmount, setRawAmount] = useState("125000");
  const [style, setStyle] = useState<NumberWordStyle>("cheque");
  const [grouping, setGrouping] = useState<NumberWordGrouping>("nepal");
  const [englishCase, setEnglishCase] = useState<EnglishWordCase>("title");
  const [payeeName, setPayeeName] = useState("");
  const [calendarSystem] = useState(() => readSavedCalendarSystem());

  const result = useMemo(
    () => convertNumberToWords(rawAmount, { grouping, style, englishCase }),
    [rawAmount, grouping, style, englishCase],
  );

  const hasError = "error" in result;
  const isDirty = rawAmount !== "" || payeeName !== "";

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <header className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 sm:h-12 sm:flex-nowrap sm:py-0">
        <h1 className="truncate text-sm font-semibold text-foreground">Number to Words</h1>
        <div className="flex items-center gap-2">
          <SegmentedControl
            label="Word output style"
            options={STYLE_OPTIONS}
            value={style}
            onChange={setStyle}
          />
          {isDirty ? (
            <Button
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => {
                setRawAmount("");
                setPayeeName("");
              }}
              className="text-muted-foreground hover:text-foreground"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              Clear
            </Button>
          ) : null}
        </div>
      </header>

      <div className="flex shrink-0 flex-wrap items-end gap-3 border-b border-border bg-muted/15 px-4 py-3">
        <div className="min-w-48 flex-1 space-y-1 sm:max-w-72">
          <Label
            htmlFor="cheque-amount-input"
            className="block text-[11px] font-medium text-muted-foreground"
          >
            Amount
          </Label>
          <Input
            id="cheque-amount-input"
            size="lg"
            numeric
            inputMode="decimal"
            value={rawAmount}
            aria-invalid={hasError && rawAmount.trim().length > 0}
            onChange={(event) => setRawAmount(event.target.value)}
            placeholder="e.g. 125000 or १२५०००"
            className="bg-background font-medium"
          />
        </div>

        <div className="space-y-1">
          <span className="block text-[11px] font-medium text-muted-foreground">English scale</span>
          <SegmentedControl
            label="English number grouping"
            options={GROUPING_OPTIONS}
            value={grouping}
            onChange={setGrouping}
          />
        </div>

        <div className="space-y-1">
          <span className="block text-[11px] font-medium text-muted-foreground">Letter case</span>
          <SegmentedControl
            label="English letter case"
            options={CASE_OPTIONS}
            value={englishCase}
            onChange={setEnglishCase}
          />
        </div>

        <div className="flex w-full flex-wrap items-center gap-1 pt-0.5">
          <span className="mr-1 text-[11px] text-muted-foreground">Examples:</span>
          {AMOUNT_PRESETS.map((preset) => (
            <Button
              key={preset.value}
              type="button"
              variant="ghost"
              size="xs"
              onClick={() => setRawAmount(preset.value)}
              className="h-6 px-2 font-mono text-[11px] text-muted-foreground tabular-nums hover:text-foreground"
            >
              {preset.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="scroll-region flex min-h-0 flex-1 flex-col">
        <div className="grid flex-1 grid-cols-1 divide-y divide-border lg:grid-cols-[minmax(0,1fr)_320px] lg:divide-x lg:divide-y-0">
          <div className="min-w-0 divide-y divide-border">
            {hasError ? (
              <div className="px-4 py-8 text-sm text-muted-foreground" role="alert">
                {result.error}
              </div>
            ) : (
              <>
                <section aria-label="Amount in English words" className="px-4 py-4 sm:px-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-muted-foreground">English</span>
                    <CopyActionButton
                      text={result.englishWords}
                      label="Copy"
                      variant="outline"
                      size="xs"
                    />
                  </div>
                  <p className="mt-2 text-lg leading-snug font-semibold text-foreground sm:text-xl">
                    {result.englishWords}
                  </p>
                </section>

                <section aria-label="Amount in Nepali words" className="px-4 py-4 sm:px-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-medium text-muted-foreground">
                      नेपाली अक्षरेपी
                    </span>
                    <CopyActionButton
                      text={result.nepaliWords}
                      label="Copy"
                      variant="outline"
                      size="xs"
                    />
                  </div>
                  <p className="mt-2 text-lg leading-relaxed font-semibold text-foreground sm:text-xl">
                    {result.nepaliWords}
                  </p>
                </section>

                <section
                  aria-label="Formatted figures"
                  className="grid grid-cols-1 divide-y divide-border bg-muted/10 sm:grid-cols-3 sm:divide-x sm:divide-y-0"
                >
                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <div className="min-w-0">
                      <span className="block text-[11px] text-muted-foreground">Nepal format</span>
                      <span className="block truncate font-mono text-sm font-semibold text-foreground tabular-nums">
                        {result.chequeFigureEn}
                      </span>
                    </div>
                    <CopyActionButton
                      text={result.chequeFigureEn}
                      ariaLabel="Copy Nepal formatted amount"
                      variant="ghost"
                      size="icon-xs"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <div className="min-w-0">
                      <span className="block text-[11px] text-muted-foreground">नेपाली अङ्क</span>
                      <span className="block truncate text-sm font-semibold text-foreground">
                        {result.chequeFigureNe}
                      </span>
                    </div>
                    <CopyActionButton
                      text={result.chequeFigureNe}
                      ariaLabel="Copy Devanagari formatted amount"
                      variant="ghost"
                      size="icon-xs"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 px-4 py-3">
                    <div className="min-w-0">
                      <span className="block text-[11px] text-muted-foreground">International</span>
                      <span className="block truncate font-mono text-sm font-semibold text-foreground tabular-nums">
                        {result.formattedIntl}
                      </span>
                    </div>
                    <CopyActionButton
                      text={result.formattedIntl}
                      ariaLabel="Copy international formatted amount"
                      variant="ghost"
                      size="icon-xs"
                    />
                  </div>
                </section>

                {style === "cheque" ? (
                  <ChequeWritingGuide
                    calendarSystem={calendarSystem}
                    englishWords={result.englishWords}
                    nepaliWords={result.nepaliWords}
                    chequeFigureEn={result.chequeFigureEn}
                    chequeFigureNe={result.chequeFigureNe}
                    payeeName={payeeName}
                    onPayeeNameChange={setPayeeName}
                  />
                ) : null}
              </>
            )}
          </div>

          <PlaceValueSidebar placeValues={hasError ? null : result.placeValues} />
        </div>
      </div>
    </WorkspaceFrame>
  );
}
