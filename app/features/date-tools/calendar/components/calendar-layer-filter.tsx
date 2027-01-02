import { SlidersHorizontal } from "lucide-react";

import { Button } from "~/components/ui/button";
import { Checkbox } from "~/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "~/components/ui/popover";
import { cn } from "~/lib/utils";

import type { CalendarLayerKey, CalendarLayerVisibility } from "../types";
import { DEFAULT_CALENDAR_LAYERS } from "../utils/view-preference";

interface LayerOption {
  key: CalendarLayerKey;
  label: string;
  dotClass: string;
}

const LAYER_OPTIONS: readonly LayerOption[] = [
  { key: "holidays", label: "Nepal holidays", dotClass: "bg-rose-500" },
  { key: "recurring", label: "Fixed bills", dotClass: "bg-amber-500" },
  { key: "invoices", label: "Invoices", dotClass: "bg-sky-500" },
  { key: "rent", label: "Rent", dotClass: "bg-violet-500" },
  { key: "personal", label: "Personal events", dotClass: "bg-emerald-500" },
];

interface CalendarLayerFilterProps {
  layers: CalendarLayerVisibility;
  onChange: (next: CalendarLayerVisibility) => void;
}

export function CalendarLayerFilter({ layers, onChange }: CalendarLayerFilterProps) {
  const activeCount = LAYER_OPTIONS.filter((opt) => layers[opt.key]).length;
  const hasHiddenLayer = activeCount < LAYER_OPTIONS.length;

  const handleToggle = (key: CalendarLayerKey, checked: boolean) => {
    onChange({ ...layers, [key]: checked });
  };

  const handleReset = () => {
    onChange({ ...DEFAULT_CALENDAR_LAYERS });
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-label="Filter calendar layers"
          className="h-8 gap-1.5 px-2 text-xs sm:h-8 sm:px-2.5"
        >
          <SlidersHorizontal className="size-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Layers</span>
          {hasHiddenLayer ? (
            <span className="inline-flex rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-foreground tabular-nums">
              {activeCount}/{LAYER_OPTIONS.length}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>

      <PopoverContent align="end" className="w-56 p-2.5">
        <div className="mb-2 flex items-center justify-between px-1">
          <span className="text-xs font-semibold text-foreground">Show on calendar</span>
          {hasHiddenLayer ? (
            <button
              type="button"
              onClick={handleReset}
              className="text-[11px] font-medium text-muted-foreground hover:text-foreground"
            >
              Show all
            </button>
          ) : null}
        </div>

        <div className="space-y-1">
          {LAYER_OPTIONS.map((option) => {
            const id = `calendar-layer-${option.key}`;
            return (
              <label
                key={option.key}
                htmlFor={id}
                className="flex cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 text-xs text-foreground transition-colors hover:bg-muted/60"
              >
                <Checkbox
                  id={id}
                  checked={layers[option.key]}
                  onCheckedChange={(value) => handleToggle(option.key, value === true)}
                />
                <span
                  aria-hidden="true"
                  className={cn("size-2 shrink-0 rounded-full", option.dotClass)}
                />
                <span className="flex-1">{option.label}</span>
              </label>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
