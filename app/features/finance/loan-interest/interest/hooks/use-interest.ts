import { useMemo, useState } from "react";

import {
  formatIsoParts,
  getLocalTodayIso,
  parseBsDateToAdIso,
  readSavedCalendarSystem,
  toBsDate,
} from "~/lib/nepali-date";

import {
  formatAmount,
  formatAmountInput,
  parseAmountInput,
  readSavedNumberFormat,
  roundRupees,
  type CurrencyNumberFormat,
} from "../../../utils/currency";
import type {
  CompoundFrequency,
  InterestMethod,
  PeriodMode,
  RateUnit,
} from "../types";
import {
  calculateInterest,
  diffAdDays,
  durationToYears,
} from "../utils/calculate-interest";

const DEFAULT_PRINCIPAL = 100_000;

function formatDateForSystem(adIso: string, system: "ad" | "bs"): string {
  if (system === "bs") {
    try {
      const bs = toBsDate(adIso);
      return formatIsoParts(bs.year, bs.month, bs.day);
    } catch {
      return adIso;
    }
  }
  return adIso;
}

function getOneYearAgoIso(todayIso: string): string {
  const [year, month, day] = todayIso.split("-").map(Number);
  const date = new Date(year - 1, month - 1, day);
  return formatIsoParts(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
  );
}

export interface InterestFormState {
  principalRaw: string;
  rateRaw: string;
  rateUnit: RateUnit;
  method: InterestMethod;
  compoundFrequency: CompoundFrequency;
  periodMode: PeriodMode;
  yearsRaw: string;
  monthsRaw: string;
  daysRaw: string;
  startDateRaw: string;
  endDateRaw: string;
}

function createDefaultForm(
  numberFormat: CurrencyNumberFormat,
  startDateRaw: string,
  endDateRaw: string,
): InterestFormState {
  return {
    principalRaw: formatAmount(DEFAULT_PRINCIPAL, numberFormat),
    rateRaw: "12",
    rateUnit: "annual_percent",
    method: "simple",
    compoundFrequency: "yearly",
    periodMode: "duration",
    yearsRaw: "1",
    monthsRaw: "0",
    daysRaw: "0",
    startDateRaw,
    endDateRaw,
  };
}

function parseField(raw: string): number {
  return parseAmountInput(raw) ?? 0;
}

/**
 * Manages Interest (Byaj) form state, rate-unit conversion, BS/AD date range
 * parsing, dirty tracking, and memoized interest calculation.
 */
export function useInterest() {
  const [numberFormat] = useState(() => readSavedNumberFormat());
  const [calendarSystem] = useState(() => readSavedCalendarSystem());
  const [initialDates] = useState(() => {
    const todayIso = getLocalTodayIso();
    const startIso = getOneYearAgoIso(todayIso);
    return {
      startDateRaw: formatDateForSystem(startIso, calendarSystem),
      endDateRaw: formatDateForSystem(todayIso, calendarSystem),
    };
  });

  const defaultForm = createDefaultForm(
    numberFormat,
    initialDates.startDateRaw,
    initialDates.endDateRaw,
  );
  const [form, setForm] = useState<InterestFormState>(defaultForm);

  const isDirty = (Object.keys(defaultForm) as (keyof InterestFormState)[]).some(
    (key) => form[key] !== defaultForm[key],
  );

  function updateField<K extends keyof InterestFormState>(
    key: K,
    value: InterestFormState[K],
  ) {
    const nextValue =
      key === "principalRaw"
        ? (formatAmountInput(
            value as string,
            numberFormat,
          ) as InterestFormState[K])
        : value;
    setForm((prev) => ({ ...prev, [key]: nextValue }));
  }

  function setRateUnit(next: RateUnit) {
    setForm((prev) => {
      if (prev.rateUnit === next) {
        return prev;
      }
      const parsed = parseAmountInput(prev.rateRaw);
      const nextRateRaw =
        parsed !== null && parsed > 0
          ? String(
              next === "monthly_per_100"
                ? roundRupees(parsed / 12)
                : roundRupees(parsed * 12),
            )
          : prev.rateRaw;
      return { ...prev, rateUnit: next, rateRaw: nextRateRaw };
    });
  }

  function reset() {
    setForm(defaultForm);
  }

  const dateRangeInfo = useMemo(() => {
    if (form.periodMode !== "dates") {
      return { totalDays: null as number | null, dateError: null as string | null };
    }
    const startAd =
      calendarSystem === "bs"
        ? parseBsDateToAdIso(form.startDateRaw)
        : form.startDateRaw.trim();
    const endAd =
      calendarSystem === "bs"
        ? parseBsDateToAdIso(form.endDateRaw)
        : form.endDateRaw.trim();
    if (!startAd || !endAd) {
      return {
        totalDays: null,
        dateError: `Enter valid ${calendarSystem.toUpperCase()} dates (YYYY-MM-DD).`,
      };
    }
    const diff = diffAdDays(startAd, endAd);
    if (diff === null) {
      return {
        totalDays: null,
        dateError: `Enter valid ${calendarSystem.toUpperCase()} dates (YYYY-MM-DD).`,
      };
    }
    if (diff < 0) {
      return {
        totalDays: null,
        dateError: "End date must be on or after start date.",
      };
    }
    return { totalDays: diff, dateError: null };
  }, [calendarSystem, form.periodMode, form.startDateRaw, form.endDateRaw]);

  const totalYears = useMemo(() => {
    if (form.periodMode === "dates") {
      return dateRangeInfo.totalDays !== null
        ? dateRangeInfo.totalDays / 365
        : 0;
    }
    return durationToYears(
      parseField(form.yearsRaw),
      parseField(form.monthsRaw),
      parseField(form.daysRaw),
    );
  }, [
    dateRangeInfo.totalDays,
    form.daysRaw,
    form.monthsRaw,
    form.periodMode,
    form.yearsRaw,
  ]);

  const result = useMemo(
    () =>
      calculateInterest({
        principal: parseField(form.principalRaw),
        rateValue: parseField(form.rateRaw),
        rateUnit: form.rateUnit,
        method: form.method,
        compoundFrequency: form.compoundFrequency,
        totalYears,
      }),
    [
      form.compoundFrequency,
      form.method,
      form.principalRaw,
      form.rateRaw,
      form.rateUnit,
      totalYears,
    ],
  );

  return {
    numberFormat,
    calendarSystem,
    form,
    isDirty,
    totalDays: dateRangeInfo.totalDays,
    dateError: dateRangeInfo.dateError,
    result,
    updateField,
    setRateUnit,
    reset,
  };
}
