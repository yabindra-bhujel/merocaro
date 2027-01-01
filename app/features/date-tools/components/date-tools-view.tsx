import { useState } from "react";

import { getLocalTodayIso, readSavedCalendarSystem } from "~/lib/nepali-date";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import { DateCalculatorPanel } from "../calculator/date-calculator-panel";
import { DateConverterPanel } from "../converter/date-converter-panel";
import type { CalculatorMode, ConversionDirection, DateToolsTab } from "../utils/date-tools";
import { SegmentedToggle } from "./segmented-toggle";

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
      <div className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 sm:h-12 sm:flex-nowrap sm:gap-3 sm:py-0">
        <h1 className="truncate text-base font-semibold tracking-tight text-foreground">
          {tab === "converter" ? "Converter" : "Age & Duration"}
        </h1>

        <div className="max-w-full overflow-x-auto">
          {tab === "converter" ? (
            <SegmentedToggle
              ariaLabel="Conversion direction"
              options={DIRECTION_OPTIONS}
              value={direction}
              onChange={setDirection}
              size="sm"
            />
          ) : (
            <SegmentedToggle
              ariaLabel="Calculator mode"
              options={CALCULATOR_MODE_OPTIONS}
              value={calculatorMode}
              onChange={setCalculatorMode}
              size="sm"
            />
          )}
        </div>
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
