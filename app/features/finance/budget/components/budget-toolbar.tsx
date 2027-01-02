import { ChevronLeft, ChevronRight, Download } from "lucide-react";

import { Button } from "~/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { SearchInput } from "~/shared/components/search-input";

import type { BudgetCalendarSystem, BudgetFilters, BudgetPeriod } from "../types";
import { formatPeriodLabel } from "../utils/budget-date";
import { DEFAULT_BUDGET_CATEGORIES } from "../utils/budget-format";

interface BudgetToolbarProps {
  period: BudgetPeriod;
  calendarSystem: BudgetCalendarSystem;
  isCurrentPeriod: boolean;
  filters: BudgetFilters;
  hasActiveFilters: boolean;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onCurrentMonth: () => void;
  onFiltersChange: (filters: BudgetFilters) => void;
  onClearFilters: () => void;
  onExportCsv: () => void;
}

/** Inline month navigation and filter controls placed inside `BudgetTabBar`. */
export function BudgetToolbar({
  period,
  calendarSystem,
  isCurrentPeriod,
  filters,
  hasActiveFilters,
  onPrevMonth,
  onNextMonth,
  onCurrentMonth,
  onFiltersChange,
  onClearFilters,
  onExportCsv,
}: BudgetToolbarProps) {
  const periodLabel = formatPeriodLabel(period, calendarSystem);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-0.5 rounded-md border border-border bg-muted/40 px-0.5 py-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-6"
          aria-label="Previous month"
          onClick={onPrevMonth}
        >
          <ChevronLeft className="size-3.5" aria-hidden="true" />
        </Button>
        <span className="min-w-24 px-1 text-center text-xs font-semibold text-foreground tabular-nums">
          {periodLabel}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-6"
          aria-label="Next month"
          onClick={onNextMonth}
        >
          <ChevronRight className="size-3.5" aria-hidden="true" />
        </Button>
      </div>

      {!isCurrentPeriod ? (
        <Button type="button" variant="outline" size="xs" onClick={onCurrentMonth}>
          Today
        </Button>
      ) : null}

      <SearchInput
        value={filters.query}
        onValueChange={(query) => onFiltersChange({ ...filters, query })}
        placeholder="Search…"
        aria-label="Search entries"
        size="tight"
        wrapperClassName="min-w-36 flex-1 sm:w-40 sm:flex-none"
      />

      <Select
        value={filters.category}
        onValueChange={(value) => onFiltersChange({ ...filters, category: value })}
      >
        <SelectTrigger size="sm" aria-label="Filter by category" className="h-7 w-32 text-xs">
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

      <Button type="button" variant="outline" size="xs" className="h-7 gap-1" onClick={onExportCsv}>
        <Download className="size-3" aria-hidden="true" />
        CSV
      </Button>
    </div>
  );
}
