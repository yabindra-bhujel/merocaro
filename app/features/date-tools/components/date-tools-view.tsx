import { useState } from "react";

import { getLocalTodayIso, readSavedCalendarSystem } from "~/lib/nepali-date";
import { cn } from "~/lib/utils";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import type {
  CalculatorMode,
  ConversionDirection,
  DateToolsTab,
} from "../utils/date-tools";
import { DateCalculatorPanel } from "../calculator/date-calculator-panel";
import { DateConverterPanel } from "../converter/date-converter-panel";

interface DateToolsViewProps {
  tab?: DateToolsTab;
}

const DIRECTION_OPTIONS: readonly {
  value: ConversionDirection;
  label: string;
}[] = [
  { value: "bs-to-ad", label: "BS → AD" },
  { value: "ad-to-bs", label: "AD → BS" },
];

const CALCULATOR_MODE_OPTIONS: readonly {
  value: CalculatorMode;
  label: string;
}[] = [
  { value: "age", label: "Age at Date" },
  { value: "difference", label: "Date Difference" },
  { value: "offset", label: "Add / Subtract" },
];

export function DateToolsView({ tab = "converter" }: DateToolsViewProps) {
  const [savedSystem] = useState(() => readSavedCalendarSystem());
  const [todayIso] = useState(() => getLocalTodayIso());
  const [direction, setDirection] = useState<ConversionDirection>(() =>
    savedSystem === "ad" ? "ad-to-bs" : "bs-to-ad",
  );
  const [calculatorMode, setCalculatorMode] = useState<CalculatorMode>("age");

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
        <h1 className="truncate text-base font-semibold tracking-tight text-foreground">
          {tab === "converter" ? "Converter" : "Age & Duration"}
        </h1>

        {tab === "converter" ? (
          <div
            role="group"
            aria-label="Conversion direction"
            className="flex items-center rounded-md border border-border bg-muted/50 p-0.5"
          >
            {DIRECTION_OPTIONS.map((option) => {
              const isActive = option.value === direction;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setDirection(option.value)}
                  className={cn(
                    "rounded-sm px-2.5 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                    isActive
                      ? "bg-background font-medium text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        ) : (
          <div
            role="group"
            aria-label="Calculator mode"
            className="flex items-center rounded-md border border-border bg-muted/50 p-0.5"
          >
            {CALCULATOR_MODE_OPTIONS.map((option) => {
              const isActive = option.value === calculatorMode;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setCalculatorMode(option.value)}
                  className={cn(
                    "rounded-sm px-2.5 py-1 text-xs transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                    isActive
                      ? "bg-background font-medium text-foreground shadow-xs"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {tab === "converter" ? (
          <DateConverterPanel
            todayIso={todayIso}
            direction={direction}
            onDirectionChange={setDirection}
          />
        ) : (
          <DateCalculatorPanel
            todayIso={todayIso}
            defaultSystem={savedSystem}
            mode={calculatorMode}
          />
        )}
      </div>
    </WorkspaceFrame>
  );
}
