import { useCallback } from "react";

import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import { useBudget } from "../hooks/use-budget";
import { formatPeriodKey } from "../utils/budget-date";
import { buildEntriesCsv } from "../utils/budget-format";
import { BudgetSheetTable } from "./budget-sheet-table";
import { BudgetSummaryBar } from "./budget-summary-bar";
import { BudgetToolbar } from "./budget-toolbar";

export function BudgetView() {
  const {
    period,
    periodKey,
    filteredEntries,
    summary,
    filteredSummary,
    previousBudgetLimit,
    calendarSystem,
    numberFormat,
    setNumberFormat,
    filters,
    setFilters,
    hasActiveFilters,
    clearFilters,
    defaultDate,
    isCurrentPeriod,
    error,
    goToPreviousMonth,
    goToNextMonth,
    goToCurrentMonth,
    addEntry,
    updateEntry,
    removeEntry,
    saveBudgetLimit,
  } = useBudget();

  const handleExportCsv = useCallback(() => {
    const csv = buildEntriesCsv(filteredEntries, calendarSystem);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `slate-budget-${formatPeriodKey(period, calendarSystem)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [filteredEntries, calendarSystem, period]);

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <BudgetToolbar
        period={period}
        calendarSystem={calendarSystem}
        isCurrentPeriod={isCurrentPeriod}
        numberFormat={numberFormat}
        filters={filters}
        hasActiveFilters={hasActiveFilters}
        canExport={filteredEntries.length > 0}
        onPrevMonth={goToPreviousMonth}
        onNextMonth={goToNextMonth}
        onCurrentMonth={goToCurrentMonth}
        onNumberFormatChange={setNumberFormat}
        onFiltersChange={setFilters}
        onClearFilters={clearFilters}
        onExportCsv={handleExportCsv}
      />

      {error ? (
        <div
          role="alert"
          className="border-b border-border bg-destructive/10 px-4 py-2 text-xs text-destructive"
        >
          {error}
        </div>
      ) : null}

      <BudgetSummaryBar
        summary={summary}
        previousBudgetLimit={previousBudgetLimit}
        numberFormat={numberFormat}
        onSaveLimit={saveBudgetLimit}
      />

      <BudgetSheetTable
        key={periodKey}
        entries={filteredEntries}
        filteredSummary={filteredSummary}
        defaultDate={defaultDate}
        calendarSystem={calendarSystem}
        numberFormat={numberFormat}
        hasActiveFilters={hasActiveFilters}
        onAdd={addEntry}
        onUpdate={updateEntry}
        onDelete={removeEntry}
      />
    </WorkspaceFrame>
  );
}
