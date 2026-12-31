import { ArrowRight, Check, Copy } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import type { CalendarSystemPreference } from "~/lib/nepali-date";
import { cn } from "~/lib/utils";

import {
  type CalculatorMode,
  type OffsetDirection,
  type OffsetUnit,
  calculateAgeAtDate,
  calculateDateDifference,
  calculateDateOffset,
  formatAdReadable,
  formatBsIso,
  formatBsReadable,
  formatRelativeDays,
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

const OFFSET_UNITS: readonly { value: OffsetUnit; label: string }[] = [
  { value: "days", label: "Days" },
  { value: "weeks", label: "Weeks" },
  { value: "months", label: "Months" },
];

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

  const [offsetDirection, setOffsetDirection] =
    useState<OffsetDirection>("add");
  const [offsetAmount, setOffsetAmount] = useState("90");
  const [offsetUnit, setOffsetUnit] = useState<OffsetUnit>("days");
  const [copied, setCopied] = useState(false);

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

  const offsetResult = useMemo(() => {
    if (mode !== "offset" || !secondAdIso) {
      return null;
    }
    const parsedAmount = Number(offsetAmount.trim());
    return calculateDateOffset(
      secondAdIso,
      parsedAmount,
      offsetUnit,
      offsetDirection,
      secondSystem,
      todayIso,
    );
  }, [mode, secondAdIso, offsetAmount, offsetUnit, offsetDirection, secondSystem, todayIso]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API can be unavailable in restricted contexts.
    }
  };

  if (mode === "offset") {
    const primaryIso =
      offsetResult && !("error" in offsetResult)
        ? secondSystem === "bs"
          ? offsetResult.bsIso
          : offsetResult.adIso
        : null;
    const secondaryLabel =
      offsetResult && !("error" in offsetResult)
        ? secondSystem === "bs"
          ? `AD ${offsetResult.adIso} · ${offsetResult.adReadable}`
          : `BS ${offsetResult.bsIso} · ${offsetResult.bsReadable}`
        : null;

    return (
      <div className="flex flex-col divide-y divide-border">
        <section className="px-4 py-5 md:px-6">
          <div className="mx-auto grid max-w-5xl gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-stretch">
            <div className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-card p-4">
              <div className="flex h-6 items-center justify-between gap-2">
                <Label
                  htmlFor="offset-base-date"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Start Date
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
                    label="Start Date calendar system"
                    onChange={handleSecondSystemChange}
                  />
                </div>
              </div>
              <Input
                id="offset-base-date"
                type="text"
                inputMode="numeric"
                placeholder={secondSystem === "bs" ? "2083-09-16" : "2026-12-31"}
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

            <div
              className="hidden items-center justify-center text-muted-foreground/60 md:flex"
              aria-hidden="true"
            >
              <ArrowRight className="size-4" />
            </div>

            <div className="flex flex-col justify-between gap-2 rounded-lg border border-border bg-card p-4">
              <div className="flex h-6 items-center justify-between gap-2">
                <Label
                  htmlFor="offset-amount"
                  className="text-xs font-medium text-muted-foreground"
                >
                  Offset
                </Label>
                <div
                  role="group"
                  aria-label="Offset direction"
                  className="flex items-center rounded-md border border-border bg-muted/50 p-0.5"
                >
                  {(["add", "subtract"] as const).map((dir) => {
                    const isActive = offsetDirection === dir;
                    return (
                      <button
                        key={dir}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setOffsetDirection(dir)}
                        className={cn(
                          "rounded-sm px-2 py-0.5 text-[11px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                          isActive
                            ? "bg-background font-medium text-foreground shadow-xs"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {dir === "add" ? "+ Add" : "− Subtract"}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Input
                  id="offset-amount"
                  type="number"
                  min={0}
                  step={1}
                  inputMode="numeric"
                  value={offsetAmount}
                  onChange={(event) => setOffsetAmount(event.target.value)}
                  className="h-10 font-mono text-lg font-medium tracking-tight tabular-nums"
                />
                <div
                  role="group"
                  aria-label="Offset unit"
                  className="flex shrink-0 items-center rounded-md border border-border bg-muted/50 p-0.5"
                >
                  {OFFSET_UNITS.map((unit) => {
                    const isActive = offsetUnit === unit.value;
                    return (
                      <button
                        key={unit.value}
                        type="button"
                        aria-pressed={isActive}
                        onClick={() => setOffsetUnit(unit.value)}
                        className={cn(
                          "rounded-sm px-2 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                          isActive
                            ? "bg-background font-medium text-foreground shadow-xs"
                            : "text-muted-foreground hover:text-foreground",
                        )}
                      >
                        {unit.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground">
                Months use {secondSystem.toUpperCase()} month lengths.
              </p>
            </div>
          </div>
        </section>

        {offsetResult ? (
          <section className="px-4 py-5 md:px-6">
            <div className="mx-auto max-w-5xl">
              {"error" in offsetResult ? (
                <div className="rounded-lg border border-border bg-destructive/5 p-4 text-xs text-destructive" role="alert">
                  {offsetResult.error}
                </div>
              ) : (
                <div className="grid gap-3 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                  <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-muted/25 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground">
                        Resulting Date ({secondSystem.toUpperCase()})
                      </span>
                      <span className="rounded-full bg-background px-2 py-0.5 text-[11px] text-muted-foreground ring-1 ring-border tabular-nums">
                        {formatRelativeDays(offsetResult.offsetFromToday)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="font-mono text-3xl font-semibold tracking-tight text-foreground tabular-nums">
                        {primaryIso}
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 shrink-0 gap-1.5 px-2.5 text-xs"
                        onClick={() => primaryIso && handleCopy(primaryIso)}
                      >
                        {copied ? (
                          <Check className="size-3.5" aria-hidden="true" />
                        ) : (
                          <Copy className="size-3.5" aria-hidden="true" />
                        )}
                        {copied ? "Copied" : "Copy"}
                      </Button>
                    </div>

                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      {secondSystem === "bs"
                        ? offsetResult.bsReadable
                        : offsetResult.adReadable}{" "}
                      · {offsetResult.weekday}
                    </p>
                  </div>

                  <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-muted/25 p-4">
                    <span className="text-xs font-medium text-muted-foreground">
                      {secondSystem === "bs" ? "AD Equivalent" : "BS Equivalent"}
                    </span>
                    <div className="font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                      {secondSystem === "bs"
                        ? offsetResult.adIso
                        : offsetResult.bsIso}
                    </div>
                    <p className="text-[11px] text-muted-foreground tabular-nums">
                      {secondaryLabel}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        ) : null}
      </div>
    );
  }

  const firstLabel = mode === "age" ? "Date of Birth" : "Start Date";
  const secondLabel = mode === "age" ? "As of Date" : "End Date";
  const activeResult = mode === "age" ? ageResult : diffResult;
  const showNextBirthday =
    mode === "age" && Boolean(ageResult?.nextBirthdayAdIso);

  return (
    <div className="flex flex-col divide-y divide-border">
      {/* Inputs */}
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

          <div className="flex items-center justify-end gap-2">
            <span className="text-[11px] text-muted-foreground">
              Calculate month lengths in
            </span>
            <SystemToggle
              value={calcSystem}
              label="Calculation calendar system"
              onChange={setCalcSystem}
            />
          </div>
        </div>
      </section>

      {/* Results */}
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
            {/* Primary breakdown */}
            <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-muted/25 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  {mode === "age" ? "Exact Age" : "Exact Duration"} (
                  {calcSystem.toUpperCase()})
                </span>
                {activeResult.isInverted ? (
                  <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-400">
                    {mode === "age"
                      ? "After cutoff date"
                      : "End before start"}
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

            {/* Total days */}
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

            {/* Next birthday (age mode only) */}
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
