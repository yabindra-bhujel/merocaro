import { useMemo, useState } from "react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import type { CalendarSystemPreference } from "~/lib/nepali-date";
import { cn } from "~/lib/utils";

import {
  type CalculatorMode,
  calculateAgeAtDate,
  calculateDateDifference,
  formatAdReadable,
  formatBsIso,
  formatBsReadable,
  parseDateInput,
} from "../utils/date-tools";

interface DateCalculatorPanelProps {
  todayIso: string;
  defaultSystem: CalendarSystemPreference;
  mode: CalculatorMode;
}

interface SystemToggleProps {
  value: CalendarSystemPreference;
  label: string;
  onChange: (next: CalendarSystemPreference) => void;
}

function SystemToggle({ value, label, onChange }: SystemToggleProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex items-center rounded-md border border-border bg-muted/50 p-0.5"
    >
      {(["bs", "ad"] as const).map((system) => {
        const isActive = system === value;
        return (
          <button
            key={system}
            type="button"
            aria-pressed={isActive}
            onClick={() => onChange(system)}
            className={cn(
              "rounded-sm px-2 py-0.5 text-[11px] uppercase transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              isActive
                ? "bg-background font-medium text-foreground shadow-xs"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {system}
          </button>
        );
      })}
    </div>
  );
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

  const firstLabel = mode === "age" ? "Date of Birth" : "Start Date";
  const secondLabel = mode === "age" ? "As of Date" : "End Date";
  const activeResult = mode === "age" ? ageResult : diffResult;

  return (
    <div className="flex flex-col divide-y divide-border">
      <section className="px-4 py-5 md:px-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-4">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <Label
                  htmlFor="calc-first-date"
                  className="text-xs font-medium text-muted-foreground"
                >
                  {firstLabel}
                </Label>
                <SystemToggle
                  value={firstSystem}
                  label={`${firstLabel} calendar system`}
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

            <div className="flex flex-col gap-2 rounded-lg border border-border bg-card p-4">
              <div className="flex items-center justify-between gap-2">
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
                  <SystemToggle
                    value={secondSystem}
                    label={`${secondLabel} calendar system`}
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

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-muted-foreground">
              {mode === "age"
                ? "Useful for Lok Sewa cutoff dates, school admission, and HR checks."
                : "Accepts mixed BS and AD dates."}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-muted-foreground">
                Month lengths
              </span>
              <SystemToggle
                value={calcSystem}
                label="Calculation calendar system"
                onChange={setCalcSystem}
              />
            </div>
          </div>
        </div>
      </section>

      {activeResult ? (
        <section className="px-4 py-5 md:px-6">
          <div className="mx-auto grid max-w-5xl gap-3 md:grid-cols-3">
            <div className="rounded-lg border border-border bg-muted/25 p-5 md:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {mode === "age" ? "Exact Age" : "Exact Duration"} (
                  {calcSystem.toUpperCase()})
                </span>
                {activeResult.isInverted ? (
                  <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                    {mode === "age"
                      ? "Birth date is after cutoff date"
                      : "End date is before start date"}
                  </span>
                ) : null}
              </div>

              <div className="mt-3 flex flex-wrap items-baseline gap-x-6 gap-y-2 tabular-nums">
                <span className="text-3xl font-semibold tracking-tight text-foreground">
                  {activeResult.years}{" "}
                  <span className="text-sm font-normal text-muted-foreground">
                    {activeResult.years === 1 ? "year" : "years"}
                  </span>
                </span>
                <span className="text-3xl font-semibold tracking-tight text-foreground">
                  {activeResult.months}{" "}
                  <span className="text-sm font-normal text-muted-foreground">
                    {activeResult.months === 1 ? "month" : "months"}
                  </span>
                </span>
                <span className="text-3xl font-semibold tracking-tight text-foreground">
                  {activeResult.days}{" "}
                  <span className="text-sm font-normal text-muted-foreground">
                    {activeResult.days === 1 ? "day" : "days"}
                  </span>
                </span>
              </div>

              <p className="mt-3 text-xs text-muted-foreground tabular-nums">
                {activeResult.weeks.toLocaleString()}{" "}
                {activeResult.weeks === 1 ? "week" : "weeks"}
                {activeResult.remainingDays > 0
                  ? `, ${activeResult.remainingDays} ${activeResult.remainingDays === 1 ? "day" : "days"}`
                  : ""}
              </p>
            </div>

            <div className="flex flex-col justify-between gap-4 rounded-lg border border-border bg-muted/25 p-5">
              <div>
                <div className="text-xs font-medium text-muted-foreground">
                  Total Days
                </div>
                <div className="mt-2 text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                  {activeResult.totalDays.toLocaleString()}
                </div>
              </div>

              {mode === "age" && ageResult && ageResult.nextBirthdayAdIso ? (
                <div className="border-t border-border pt-3">
                  <div className="text-[11px] text-muted-foreground">
                    Next Birthday ({calcSystem.toUpperCase()})
                  </div>
                  <div className="mt-0.5 font-mono text-sm font-medium text-foreground tabular-nums">
                    {calcSystem === "bs"
                      ? ageResult.nextBirthdayBsIso
                      : ageResult.nextBirthdayAdIso}
                  </div>
                  <div className="text-[11px] text-muted-foreground tabular-nums">
                    {ageResult.daysUntilNextBirthday === 0
                      ? "Today"
                      : `In ${ageResult.daysUntilNextBirthday} ${ageResult.daysUntilNextBirthday === 1 ? "day" : "days"}`}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
}
