import { useState } from "react";

import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  formatIsoParts,
  getLocalTodayIso,
  toBsDate,
  type CalendarSystemPreference,
} from "~/lib/nepali-date";
import { SegmentedControl, type SegmentedOption } from "~/shared/components/segmented-control";

import { convertNumerals } from "../utils/preeti-unicode";

type ChequeLanguage = "en" | "ne";

const CHEQUE_LANG_OPTIONS: readonly SegmentedOption<ChequeLanguage>[] = [
  { value: "en", label: "English" },
  { value: "ne", label: "नेपाली" },
];

interface TodayChequeDigits {
  bsDigits: string[];
  adDigits: string[];
}

function getTodayChequeDigits(): TodayChequeDigits {
  const adIso = getLocalTodayIso();
  const [adYear, adMonth, adDay] = adIso.split("-");
  const bs = toBsDate(adIso);
  const bsIso = formatIsoParts(bs.year, bs.month, bs.day);
  const [bsYear, bsMonth, bsDay] = bsIso.split("-");

  return {
    bsDigits: `${bsDay}${bsMonth}${bsYear}`.split(""),
    adDigits: `${adDay}${adMonth}${adYear}`.split(""),
  };
}

function resolveChequeDateDigits(
  today: TodayChequeDigits,
  calendarSystem: CalendarSystemPreference,
  chequeLang: ChequeLanguage,
): string[] {
  if (calendarSystem === "ad") {
    return today.adDigits;
  }
  if (chequeLang === "ne") {
    return today.bsDigits.map((digit) => convertNumerals(digit, "nepali"));
  }
  return today.bsDigits;
}

interface ChequeWritingGuideProps {
  calendarSystem: CalendarSystemPreference;
  englishWords: string;
  nepaliWords: string;
  chequeFigureEn: string;
  chequeFigureNe: string;
  payeeName: string;
  onPayeeNameChange: (next: string) => void;
}

export function ChequeWritingGuide({
  calendarSystem,
  englishWords,
  nepaliWords,
  chequeFigureEn,
  chequeFigureNe,
  payeeName,
  onPayeeNameChange,
}: ChequeWritingGuideProps) {
  const [chequeLang, setChequeLang] = useState<ChequeLanguage>("en");
  const [todayDate] = useState(() => getTodayChequeDigits());

  const dateDigits = resolveChequeDateDigits(todayDate, calendarSystem, chequeLang);
  const isEnglish = chequeLang === "en";

  return (
    <section aria-label="Bank cheque writing guide" className="px-4 py-5 sm:px-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-xs font-semibold text-foreground">Cheque writing guide</h2>
          <p className="text-[11px] text-muted-foreground">
            Verify exact wording and zeros before writing on a bank cheque leaf.
          </p>
        </div>
        <SegmentedControl
          label="Cheque preview language"
          options={CHEQUE_LANG_OPTIONS}
          value={chequeLang}
          onChange={setChequeLang}
        />
      </div>

      <div className="rounded-lg border border-border bg-card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-dashed border-border pb-3">
          <div className="flex items-center gap-2">
            <Label
              htmlFor="cheque-payee-input"
              className="text-[11px] font-medium text-muted-foreground"
            >
              {isEnglish ? "Payee" : "भुक्तानी पाउने"}
            </Label>
            <Input
              id="cheque-payee-input"
              size="tight"
              value={payeeName}
              onChange={(event) => onPayeeNameChange(event.target.value)}
              placeholder={isEnglish ? "Self / Name" : "स्वयं / नाम"}
              className="w-40 bg-background"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <span className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
              {calendarSystem === "bs" ? "BS Date" : "AD Date"}
            </span>
            <div className="flex gap-0.5 font-mono text-xs font-semibold tabular-nums">
              {dateDigits.map((digit, index) => (
                <span
                  key={index}
                  className="flex h-6 w-5 items-center justify-center rounded-[3px] border border-border bg-muted/20 text-foreground"
                >
                  {digit}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-baseline gap-2 text-xs">
          <span className="shrink-0 font-medium text-muted-foreground">
            {isEnglish ? "Pay" : "श्री"}
          </span>
          <span className="min-w-0 flex-1 border-b border-border pb-1 font-medium text-foreground">
            {payeeName.trim() || (isEnglish ? "Account Payee / Bearer" : "स्वयं / धारकलाई")}
          </span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <div className="min-w-0 space-y-1">
            <span className="block text-[11px] font-medium text-muted-foreground">
              {isEnglish ? "The sum of Rupees" : "अक्षरेपी"}
            </span>
            <p className="border-b border-border pb-1.5 text-sm leading-relaxed font-semibold text-foreground">
              {isEnglish ? englishWords : nepaliWords}
            </p>
          </div>

          <div className="shrink-0 rounded-md border border-border bg-muted/20 px-3 py-2 font-mono text-sm font-bold text-foreground tabular-nums">
            {isEnglish ? chequeFigureEn : chequeFigureNe}
          </div>
        </div>
      </div>
    </section>
  );
}
