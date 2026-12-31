import { ArrowRight } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import type { CalendarSystemPreference } from "~/lib/nepali-date";
import { cn } from "~/lib/utils";

import { SegmentedToggle } from "../components/segmented-toggle";
import {
  type CalculatorMode,
  calculateAgeAtDate,
  calculateDateDifference,
  formatAdReadable,
  formatBsIso,
  formatBsReadable,
  parseDateInput,
} from "../utils/date-tools";
import { DateOffsetPanel } from "./date-offset-panel";

const SYSTEM_OPTIONS = [
  { value: "bs", label: "BS" },
  { value: "ad", label: "AD" },
] as const;

interface DateCalculatorPanelProps {
  todayIso: string;
  defaultSystem: CalendarSystemPreference;
  mode: CalculatorMode;
}

export function DateCalculatorPanel({
  todayIso,
  defaultSystem,
  mode,
}: DateCalculatorPanelProps) {
  const [calcSystem, setCalcSystem] =
    useState<CalendarSystemPreference>(defaultSystem);

  const [firstSystem, setFirstSystem] =
    useState<CalendarSystemPreference>(defaultSystem);
  const [firstInput, setFirstInput] = useState(
    defaultSystem === "bs" ? "2055-01-01" : "1998-04-14",
  );

  const [secondSystem, setSecondSystem] =
    useState<CalendarSystemPreference>(defaultSystem);
  const [secondInput, setSecondInput] = useState(() =>
    defaultSystem === "bs" ? formatBsIso(todayIso) : todayIso,
  );

  const firstAdIso = useMemo(
    () => parseDateInput(firstInput, firstSystem),
    [firstInput, firstSystem],
  );
  const secondAdIso = useMemo(
    () => parseDateInput(secondInput, secondSystem),
    [secondInput, secondSystem],
  );

  const handleFirstSystemChange = (next: CalendarSystemPreference) => {
    if (next === firstSystem) {
      return;
    }
    setFirstSystem(next);
    if (firstAdIso) {
      setFirstInput(next === "bs" ? formatBsIso(firstAdIso) : firstAdIso);
    }
  };

  const handleSecondSystemChange = (next: CalendarSystemPreference) => {
    if (next === secondSystem) {
      return;
    }
    setSecondSystem(next);
    if (secondAdIso) {
      setSecondInput(next === "bs" ? formatBsIso(secondAdIso) : secondAdIso);
    }
  };

  const ageResult = useMemo(() => {
    if (mode !== "age" || !firstAdIso || !secondAdIso) {
      return null;
    }
    return calculateAgeAtDate(firstAdIso, secondAdIso, calcSystem);
  }, [mode, firstAdIso, secondAdIso, calcSystem]);

  const diffResult = useMemo(() => {
    if (mode !== "difference" || !firstAdIso || !secondAdIso) {
      return null;
    }
    return calculateDateDifference(firstAdIso, secondAdIso, calcSystem);
  }, [mode, firstAdIso, secondAdIso, calcSystem]);

  if (mode === "offset") {
    return (
      <DateOffsetPanel
        todayIso={todayIso}
        baseInput={secondInput}
        baseSystem={secondSystem}
        baseAdIso={secondAdIso}
        onBaseInputChange={setSecondInput}
        onBaseSystemChange={handleSecondSystemChange}
      />
    );
  }

  const firstLabel = mode === "age" ? "Date of Birth" : "Start Date";
  const secondLabel = mode === "age" ? "As of Date" : "End Date";
  const activeResult = mode === "age" ? ageResult : diffResult;
  const showNextBirthday =
    mode === "age" && Boolean(ageResult?.nextBirthdayAdIso);

  return (
    <div className="flex flex-col divide-y divide-border">
      <section className="px-4 py-5 md:px-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-3">
          <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-stretch">
            <div className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-card p-4">
              <div className="flex h-6 items-center justify-between gap-2">
                <Label
                  htmlFor="calc-first-date"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {firstLabel}
                </Label>
                <SegmentedToggle
                  ariaLabel={`${firstLabel} calendar system`}
                  options={SYSTEM_OPTIONS}
                  value={firstSystem}
                  onChange={handleFirstSystemChange}
                />
              </div>
              <Input
                id="calc-first-date"
                type="text"
                inputMode="numeric"
                placeholder={firstSystem === "bs" ? "2055-01-01" : "1998-04-14"}
                value={firstInput}
                onChange={(event) => setFirstInput(event.target.value)}
                className="h-10 font-mono text-lg font-medium tracking-tight tabular-nums"
              />
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {firstAdIso
                  ? firstSystem === "bs"
                    ? `AD ${firstAdIso} · ${formatAdReadable(firstAdIso)}`
                    : `BS ${formatBsIso(firstAdIso)} · ${formatBsReadable(firstAdIso)}`
                  : `Invalid ${firstSystem.toUpperCase()} date (use YYYY-MM-DD).`}
              </p>
            </div>

            <div
              className="hidden items-center justify-center text-muted-foreground/60 md:flex"
              aria-hidden="true"
            >
              <ArrowRight className="size-4" />
            </div>

            <div className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-card p-4">
              <div className="flex h-6 items-center justify-between gap-2">
                <Label
                  htmlFor="calc-second-date"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {secondLabel}
                </Label>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 px-2 text-xs text-muted-foreground hover:text-foreground"
                    onClick={() =>
                      setSecondInput(
                        secondSystem === "bs" ? formatBsIso(todayIso) : todayIso,
                      )
                    }
                  >
                    Today
                  </Button>
                  <SegmentedToggle
                    ariaLabel={`${secondLabel} calendar system`}
                    options={SYSTEM_OPTIONS}
                    value={secondSystem}
                    onChange={handleSecondSystemChange}
                  />
                </div>
              </div>
              <Input
                id="calc-second-date"
                type="text"
                inputMode="numeric"
                placeholder={secondSystem === "bs" ? "2083-09-15" : "2026-12-30"}
                value={secondInput}
                onChange={(event) => setSecondInput(event.target.value)}
                className="h-10 font-mono text-lg font-medium tracking-tight tabular-nums"
              />
              <p className="text-[11px] text-muted-foreground tabular-nums">
                {secondAdIso
                  ? secondSystem === "bs"
                    ? `AD ${secondAdIso} · ${formatAdReadable(secondAdIso)}`
                    : `BS ${formatBsIso(secondAdIso)} · ${formatBsReadable(secondAdIso)}`
                  : `Invalid ${secondSystem.toUpperCase()} date (use YYYY-MM-DD).`}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <span className="text-[11px] text-muted-foreground">
              Calculate month lengths in
            </span>
            <SegmentedToggle
              ariaLabel="Calculation calendar system"
              options={SYSTEM_OPTIONS}
              value={calcSystem}
              onChange={setCalcSystem}
            />
          </div>
        </div>
      </section>

      {activeResult ? (
        <section className="px-4 py-5 md:px-6">
          <div
            className={cn(
              "mx-auto grid max-w-5xl gap-3",
              showNextBirthday
                ? "md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,1fr)]"
                : "md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]",
            )}
          >
            <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-muted/25 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {mode === "age" ? "Exact Age" : "Exact Duration"} (
                  {calcSystem.toUpperCase()})
                </span>
                {activeResult.isInverted ? (
                  <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                    {mode === "age" ? "After cutoff date" : "End before start"}
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1 tabular-nums">
                <span className="text-3xl font-semibold tracking-tight text-foreground">
                  {activeResult.years}
                  <span className="ml-1 text-sm font-normal text-muted-foreground">
                    {activeResult.years === 1 ? "yr" : "yrs"}
                  </span>
                </span>
                <span className="text-3xl font-semibold tracking-tight text-foreground">
                  {activeResult.months}
                  <span className="ml-1 text-sm font-normal text-muted-foreground">
                    {activeResult.months === 1 ? "mo" : "mos"}
                  </span>
                </span>
                <span className="text-3xl font-semibold tracking-tight text-foreground">
                  {activeResult.days}
                  <span className="ml-1 text-sm font-normal text-muted-foreground">
                    {activeResult.days === 1 ? "day" : "days"}
                  </span>
                </span>
              </div>

              <p className="text-[11px] text-muted-foreground tabular-nums">
                {activeResult.weeks.toLocaleString()}{" "}
                {activeResult.weeks === 1 ? "week" : "weeks"}
                {activeResult.remainingDays > 0
                  ? `, ${activeResult.remainingDays} ${activeResult.remainingDays === 1 ? "day" : "days"}`
                  : ""}
              </p>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-muted/25 p-4">
              <span className="text-xs font-medium text-muted-foreground">
                Total Days
              </span>
              <div className="text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                {activeResult.totalDays.toLocaleString()}
              </div>
              <p className="text-[11px] text-muted-foreground">
                Calendar days between dates
              </p>
            </div>

            {showNextBirthday && ageResult ? (
              <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-muted/25 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-muted-foreground">
                    Next Birthday ({calcSystem.toUpperCase()})
                  </span>
                  <span className="rounded-full bg-background px-2 py-0.5 text-[11px] text-muted-foreground ring-1 ring-border tabular-nums">
                    {ageResult.daysUntilNextBirthday === 0
                      ? "Today"
                      : `In ${ageResult.daysUntilNextBirthday}d`}
                  </span>
                </div>
                <div className="font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                  {calcSystem === "bs"
                    ? ageResult.nextBirthdayBsIso
                    : ageResult.nextBirthdayAdIso}
                </div>
                <p className="text-[11px] text-muted-foreground tabular-nums">
                  {ageResult.nextBirthdayAdIso
                    ? calcSystem === "bs"
                      ? `AD ${ageResult.nextBirthdayAdIso} · ${formatAdReadable(ageResult.nextBirthdayAdIso)}`
                      : `BS ${ageResult.nextBirthdayBsIso} · ${formatBsReadable(ageResult.nextBirthdayAdIso)}`
                    : ""}
                </p>
              </div>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
