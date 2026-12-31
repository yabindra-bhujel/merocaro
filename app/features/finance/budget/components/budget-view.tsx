import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import { exportBudgetEntriesCsv } from "../../utils/budget-export";
import { useBudget } from "../hooks/use-budget";
import { BudgetSheetTable } from "./budget-sheet-table";
import { BudgetSummaryBar } from "./budget-summary-bar";
import { BudgetTabBar } from "./budget-tab-bar";
import { BudgetToolbar } from "./budget-toolbar";

export function BudgetView() {
  const {
    period,
    periodKey,
    periodEntries,
    filteredEntries,
    summary,
    filteredSummary,
    previousBudgetLimit,
    calendarSystem,
    numberFormat,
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

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <BudgetTabBar
        activeTab="expenses"
        error={error}
        right={
          <BudgetToolbar
            period={period}
            calendarSystem={calendarSystem}
            isCurrentPeriod={isCurrentPeriod}
            filters={filters}
            hasActiveFilters={hasActiveFilters}
            onPrevMonth={goToPreviousMonth}
            onNextMonth={goToNextMonth}
            onCurrentMonth={goToCurrentMonth}
            onFiltersChange={setFilters}
            onClearFilters={clearFilters}
            onExportCsv={() => exportBudgetEntriesCsv(periodEntries, period, calendarSystem)}
          />
        }
      />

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
