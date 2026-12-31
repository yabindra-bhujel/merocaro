import { ChevronLeft, ChevronRight, Download, Search, X } from "lucide-react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";

import type {
  BudgetCalendarSystem,
  BudgetFilters,
  BudgetNumberFormat,
  BudgetPeriod,
} from "../types";
import { formatPeriodLabel } from "../utils/budget-date";
import { DEFAULT_BUDGET_CATEGORIES } from "../utils/budget-format";

interface BudgetToolbarProps {
  period: BudgetPeriod;
  calendarSystem: BudgetCalendarSystem;
  isCurrentPeriod: boolean;
  numberFormat: BudgetNumberFormat;
  filters: BudgetFilters;
  hasActiveFilters: boolean;
  canExport: boolean;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onCurrentMonth: () => void;
  onNumberFormatChange: (format: BudgetNumberFormat) => void;
  onFiltersChange: (filters: BudgetFilters) => void;
  onClearFilters: () => void;
  onExportCsv: () => void;
}

export function BudgetToolbar({
  period,
  calendarSystem,
  isCurrentPeriod,
  numberFormat,
  filters,
  hasActiveFilters,
  canExport,
  onPrevMonth,
  onNextMonth,
  onCurrentMonth,
  onNumberFormatChange,
  onFiltersChange,
  onClearFilters,
  onExportCsv,
}: BudgetToolbarProps) {
  const periodLabel = formatPeriodLabel(period, calendarSystem);

  return (
    <div className="flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border px-4">
      <div className="flex min-w-0 items-center gap-3">
        <h1 className="text-base font-semibold tracking-tight text-foreground">
          Budget
        </h1>

        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Previous month"
            onClick={onPrevMonth}
          >
            <ChevronLeft className="size-4" aria-hidden="true" />
          </Button>
          <span className="min-w-28 text-center text-sm font-medium text-foreground tabular-nums">
            {periodLabel}
          </span>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Next month"
            onClick={onNextMonth}
          >
            <ChevronRight className="size-4" aria-hidden="true" />
          </Button>
          {!isCurrentPeriod ? (
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={onCurrentMonth}
              className="ml-1"
            >
              Today
            </Button>
          ) : null}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-2 size-3.5 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            type="search"
            value={filters.query}
            onChange={(e) =>
              onFiltersChange({ ...filters, query: e.target.value })
            }
            placeholder="Search…"
            aria-label="Search entries"
            className="h-7 w-40 pr-6 pl-7 text-xs md:text-xs"
          />
          {filters.query ? (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => onFiltersChange({ ...filters, query: "" })}
              className="absolute right-1.5 rounded-sm p-0.5 text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
            >
              <X className="size-3" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <Select
          value={filters.category}
          onValueChange={(value) =>
            onFiltersChange({ ...filters, category: value })
          }
        >
          <SelectTrigger
            size="sm"
            aria-label="Filter by category"
            className="w-34 text-xs"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" align="end">
            <SelectItem value="all" className="text-xs">
              All categories
            </SelectItem>
            {DEFAULT_BUDGET_CATEGORIES.map((category) => (
              <SelectItem key={category} value={category} className="text-xs">
                {category}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasActiveFilters ? (
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={onClearFilters}
            className="text-muted-foreground"
          >
            Reset
          </Button>
        ) : null}

        <button
          type="button"
          aria-label="Toggle number format"
          title={
            numberFormat === "nepal"
              ? "Format: Lakh/Crore (1,00,000)"
              : "Format: International (100,000)"
          }
          onClick={() =>
            onNumberFormatChange(numberFormat === "nepal" ? "intl" : "nepal")
          }
          className="h-7 rounded-md border border-border bg-background px-2 font-mono text-[11px] text-muted-foreground tabular-nums transition-colors hover:bg-muted/50 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
        >
          {numberFormat === "nepal" ? "1,00,000" : "100,000"}
        </button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!canExport}
          onClick={onExportCsv}
        >
          <Download className="size-3.5" aria-hidden="true" />
          <span>CSV</span>
        </Button>
      </div>
    </div>
  );
}
