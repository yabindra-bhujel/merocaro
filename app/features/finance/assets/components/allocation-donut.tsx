import { useMemo, useState } from "react";
import { Link } from "react-router";

import { cn } from "~/lib/utils";

import {
  formatCurrency,
  formatSignedCurrency,
  type CurrencyNumberFormat,
} from "../../utils/currency";
import type { AssetCategory } from "../types";
import {
  calculateDonutSlicePaths,
  formatSharePercent,
  type AllocationSlice,
} from "../utils/asset-summary";
import { SLICE_BG, SLICE_FILL } from "./asset-styles";

const DONUT_SIZE = 112;
const DONUT_CENTER = DONUT_SIZE / 2;
const DONUT_OUTER_R = 52;
const DONUT_INNER_R = 36;

function sliceAmountLabel(slice: AllocationSlice, numberFormat: CurrencyNumberFormat): string {
  if (slice.key === "hisab") {
    return formatSignedCurrency(slice.value, numberFormat);
  }
  return formatCurrency(slice.value, numberFormat);
}

export function AllocationDonut({
  slices,
  numberFormat,
  onSelectCategory,
}: {
  slices: readonly AllocationSlice[];
  numberFormat: CurrencyNumberFormat;
  onSelectCategory: (category: AssetCategory) => void;
}) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const paths = useMemo(
    () =>
      calculateDonutSlicePaths(slices, DONUT_CENTER, DONUT_CENTER, DONUT_OUTER_R, DONUT_INNER_R),
    [slices],
  );
  const slicesByKey = useMemo(() => new Map(slices.map((slice) => [slice.key, slice])), [slices]);

  if (slices.length === 0) {
    return null;
  }

  const active = (hoveredKey ? slicesByKey.get(hoveredKey) : undefined) ?? slices[0];
  if (!active) {
    return null;
  }

  return (
    <div
      className="flex shrink-0 items-center gap-5 overflow-visible border-b border-border px-4 py-3"
      onMouseLeave={() => setHoveredKey(null)}
    >
      <div className="relative size-[112px] shrink-0 overflow-visible">
        <svg viewBox={`0 0 ${DONUT_SIZE} ${DONUT_SIZE}`} className="size-full overflow-visible">
          <title>Net worth allocation</title>
          {paths.map((path) => {
            const slice = slicesByKey.get(path.key);
            const isHovered = hoveredKey === path.key;
            const dimmed = hoveredKey !== null && !isHovered;
            const sliceLabel = slice
              ? `${slice.label} ${formatSharePercent(slice.percent, 1)} ${sliceAmountLabel(slice, numberFormat)}`
              : path.key;
            return (
              <path
                key={path.key}
                d={path.d}
                fillRule="evenodd"
                className={cn(
                  "cursor-pointer transition-opacity duration-150",
                  SLICE_FILL[path.key] ?? "fill-muted-foreground",
                  dimmed && "opacity-40",
                )}
                role="img"
                aria-label={sliceLabel}
                onMouseEnter={() => setHoveredKey(path.key)}
                onClick={() => {
                  if (path.key === "hisab") {
                    return;
                  }
                  onSelectCategory(path.key as AssetCategory);
                }}
              />
            );
          })}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[11px] text-muted-foreground">{active.label}</span>
          <span className="text-sm font-semibold text-foreground tabular-nums">
            {formatSharePercent(active.percent, 1)}
          </span>
        </div>
        {hoveredKey ? (
          <div
            role="tooltip"
            className="absolute bottom-full left-1/2 z-20 mb-1.5 w-max -translate-x-1/2 rounded-md border border-border bg-popover px-2.5 py-1.5 text-xs shadow-md"
          >
            <div className="font-medium text-foreground">{active.label}</div>
            <div className="text-muted-foreground tabular-nums">
              {formatSharePercent(active.percent, 1)} · {sliceAmountLabel(active, numberFormat)}
            </div>
          </div>
        ) : null}
      </div>
      <ul className="flex min-w-0 flex-1 flex-wrap content-center gap-x-4 gap-y-2">
        {slices.map((slice) => {
          const isHovered = hoveredKey === slice.key;
          const percentLabel = formatSharePercent(slice.percent, 1);
          const legendName = `${slice.label} ${percentLabel}`;
          const itemClass = cn(
            "inline-flex items-center gap-1.5 text-xs transition-colors",
            isHovered ? "text-foreground" : "text-muted-foreground hover:text-foreground",
          );
          const label = (
            <>
              <span
                className={cn(
                  "size-2.5 rounded-full",
                  SLICE_BG[slice.key] ?? "bg-muted-foreground",
                )}
                aria-hidden="true"
              />
              <span>{slice.label}</span>
              <span className="font-mono tabular-nums">{percentLabel}</span>
            </>
          );

          if (slice.key === "hisab") {
            return (
              <li key={slice.key}>
                <Link
                  to="/budget/hisab"
                  className={itemClass}
                  aria-label={legendName}
                  onMouseEnter={() => setHoveredKey(slice.key)}
                  onFocus={() => setHoveredKey(slice.key)}
                  onBlur={() => setHoveredKey(null)}
                >
                  {label}
                </Link>
              </li>
            );
          }

          return (
            <li key={slice.key}>
              <button
                type="button"
                className={itemClass}
                aria-label={legendName}
                onMouseEnter={() => setHoveredKey(slice.key)}
                onFocus={() => setHoveredKey(slice.key)}
                onBlur={() => setHoveredKey(null)}
                onClick={() => onSelectCategory(slice.key as AssetCategory)}
              >
                {label}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
