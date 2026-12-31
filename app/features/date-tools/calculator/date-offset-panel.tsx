import { ArrowRight, Check, Copy } from "lucide-react";
import { useMemo, useState } from "react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import type { CalendarSystemPreference } from "~/lib/nepali-date";

import { SegmentedToggle } from "../components/segmented-toggle";
import {
  type OffsetDirection,
  type OffsetUnit,
  calculateDateOffset,
  formatAdReadable,
  formatBsIso,
  formatBsReadable,
  formatRelativeDays,
} from "../utils/date-tools";

const SYSTEM_OPTIONS = [
  { value: "bs", label: "BS" },
  { value: "ad", label: "AD" },
] as const;

const OFFSET_DIRECTION_OPTIONS = [
  { value: "add", label: "+ Add" },
  { value: "subtract", label: "− Subtract" },
] as const;

const OFFSET_UNIT_OPTIONS = [
  { value: "days", label: "Days" },
  { value: "weeks", label: "Weeks" },
  { value: "months", label: "Months" },
] as const;

interface DateOffsetPanelProps {
  todayIso: string;
  baseInput: string;
  baseSystem: CalendarSystemPreference;
  baseAdIso: string | null;
  onBaseInputChange: (value: string) => void;
  onBaseSystemChange: (next: CalendarSystemPreference) => void;
}

export function DateOffsetPanel({
  todayIso,
  baseInput,
  baseSystem,
  baseAdIso,
  onBaseInputChange,
  onBaseSystemChange,
}: DateOffsetPanelProps) {
  const [offsetDirection, setOffsetDirection] =
    useState<OffsetDirection>("add");
  const [offsetAmount, setOffsetAmount] = useState("90");
  const [offsetUnit, setOffsetUnit] = useState<OffsetUnit>("days");
  const [copied, setCopied] = useState(false);

  const offsetResult = useMemo(() => {
    if (!baseAdIso) {
      return null;
    }
    return calculateDateOffset(
      baseAdIso,
      Number(offsetAmount.trim()),
      offsetUnit,
      offsetDirection,
      baseSystem,
      todayIso,
    );
  }, [baseAdIso, offsetAmount, offsetUnit, offsetDirection, baseSystem, todayIso]);

  const primaryIso =
    offsetResult && !("error" in offsetResult)
      ? baseSystem === "bs"
        ? offsetResult.bsIso
        : offsetResult.adIso
      : null;

  const secondaryLabel =
    offsetResult && !("error" in offsetResult)
      ? baseSystem === "bs"
        ? `AD ${offsetResult.adIso} · ${offsetResult.adReadable}`
        : `BS ${offsetResult.bsIso} · ${offsetResult.bsReadable}`
      : null;

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API can be unavailable in restricted contexts.
    }
  };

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
                    onBaseInputChange(
                      baseSystem === "bs" ? formatBsIso(todayIso) : todayIso,
                    )
                  }
                >
                  Today
                </Button>
                <SegmentedToggle
                  ariaLabel="Start Date calendar system"
                  options={SYSTEM_OPTIONS}
                  value={baseSystem}
                  onChange={onBaseSystemChange}
                />
              </div>
            </div>
            <Input
              id="offset-base-date"
              type="text"
              inputMode="numeric"
              placeholder={baseSystem === "bs" ? "2083-09-16" : "2026-12-31"}
              value={baseInput}
              onChange={(event) => onBaseInputChange(event.target.value)}
              className="h-10 font-mono text-lg font-medium tracking-tight tabular-nums"
            />
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {baseAdIso
                ? baseSystem === "bs"
                  ? `AD ${baseAdIso} · ${formatAdReadable(baseAdIso)}`
                  : `BS ${formatBsIso(baseAdIso)} · ${formatBsReadable(baseAdIso)}`
                : `Invalid ${baseSystem.toUpperCase()} date (use YYYY-MM-DD).`}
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
              <SegmentedToggle
                ariaLabel="Offset direction"
                options={OFFSET_DIRECTION_OPTIONS}
                value={offsetDirection}
                onChange={setOffsetDirection}
              />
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
              <SegmentedToggle
                ariaLabel="Offset unit"
                options={OFFSET_UNIT_OPTIONS}
                value={offsetUnit}
                onChange={setOffsetUnit}
                size="sm"
              />
            </div>

            <p className="text-[11px] text-muted-foreground">
              Months use {baseSystem.toUpperCase()} month lengths.
            </p>
          </div>
        </div>
      </section>

      {offsetResult ? (
        <section className="px-4 py-5 md:px-6">
          <div className="mx-auto max-w-5xl">
            {"error" in offsetResult ? (
              <div
                className="rounded-lg border border-border bg-destructive/5 p-4 text-xs text-destructive"
                role="alert"
              >
                {offsetResult.error}
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-muted/25 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      Resulting Date ({baseSystem.toUpperCase()})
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
                    {baseSystem === "bs"
                      ? offsetResult.bsReadable
                      : offsetResult.adReadable}{" "}
                    · {offsetResult.weekday}
                  </p>
                </div>

                <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-muted/25 p-4">
                  <span className="text-xs font-medium text-muted-foreground">
                    {baseSystem === "bs" ? "AD Equivalent" : "BS Equivalent"}
                  </span>
                  <div className="font-mono text-2xl font-semibold tracking-tight text-foreground tabular-nums">
                    {baseSystem === "bs"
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
