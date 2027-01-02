import {
  ArrowUpRight,
  Cake,
  CalendarPlus,
  FileText,
  Flag,
  Heart,
  Home,
  Pencil,
  Repeat,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Link, useInRouterContext } from "react-router";

import { Button } from "~/components/ui/button";
import { formatCurrency, formatSignedCurrency, type CurrencyNumberFormat } from "~/lib/currency";
import { cn } from "~/lib/utils";
import { SegmentedControl, type SegmentedOption } from "~/shared/components/segmented-control";

import type {
  CalendarEvent,
  CalendarMonthMoneySummary,
  CalendarOverlayItem,
  CalendarOverlayTone,
  CalendarSystem,
} from "../types";
import { formatCompactAdDate } from "../utils/date-grid";
import {
  formatCompactBsDate,
  formatDayHeadingForSystem,
  getNepalHoliday,
} from "../utils/nepali-calendar";

const TONE_BADGE_CLASS: Record<CalendarOverlayTone, string> = {
  rose: "bg-rose-500/12 text-rose-700 dark:text-rose-400",
  amber: "bg-amber-500/12 text-amber-700 dark:text-amber-400",
  sky: "bg-sky-500/12 text-sky-700 dark:text-sky-400",
  violet: "bg-violet-500/12 text-violet-700 dark:text-violet-400",
  emerald: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  muted: "bg-muted text-muted-foreground",
};

const TONE_ICON_CLASS: Record<CalendarOverlayTone, string> = {
  rose: "bg-rose-500/12 text-rose-700 dark:text-rose-400",
  amber: "bg-amber-500/12 text-amber-700 dark:text-amber-400",
  sky: "bg-sky-500/12 text-sky-700 dark:text-sky-400",
  violet: "bg-violet-500/12 text-violet-700 dark:text-violet-400",
  emerald: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  muted: "bg-muted text-muted-foreground",
};

function renderItemIcon(item: CalendarOverlayItem) {
  if (item.layer === "recurring") {
    return <Repeat className="size-3.5" aria-hidden="true" />;
  }
  if (item.layer === "invoices") {
    return <FileText className="size-3.5" aria-hidden="true" />;
  }
  if (item.layer === "rent") {
    return <Home className="size-3.5" aria-hidden="true" />;
  }
  if (item.personalEvent?.kind === "birthday") {
    return <Cake className="size-3.5" aria-hidden="true" />;
  }
  if (item.personalEvent?.kind === "anniversary") {
    return <Heart className="size-3.5" aria-hidden="true" />;
  }
  return <Flag className="size-3.5" aria-hidden="true" />;
}

function SafeAppLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  const inRouter = useInRouterContext();
  if (inRouter) {
    return (
      <Link to={href} className={className}>
        {children}
      </Link>
    );
  }
  return (
    <a href={href} className={className}>
      {children}
    </a>
  );
}

interface MonthMoneyOverviewProps {
  summary: CalendarMonthMoneySummary;
  numberFormat: CurrencyNumberFormat;
}

function formatFlowAmount(
  amount: number,
  flow: "in" | "out" | undefined,
  numberFormat: CurrencyNumberFormat,
): string {
  if (flow === "in") {
    return `+${formatCurrency(amount, numberFormat)}`;
  }
  if (flow === "out") {
    return `-${formatCurrency(amount, numberFormat)}`;
  }
  return formatCurrency(amount, numberFormat);
}

function flowAmountToneClass(flow: "in" | "out" | undefined): string {
  if (flow === "in") {
    return "text-emerald-700 dark:text-emerald-400";
  }
  if (flow === "out") {
    return "text-rose-700 dark:text-rose-400";
  }
  return "text-foreground";
}

function formatCompactItemDate(date: string, calendarSystem: CalendarSystem): string {
  try {
    return calendarSystem === "bs" ? formatCompactBsDate(date) : formatCompactAdDate(date);
  } catch {
    return date;
  }
}

function MonthMoneyOverview({ summary, numberFormat }: MonthMoneyOverviewProps) {
  if (summary.moneyItemCount === 0) {
    return null;
  }

  const hasOpenDue = summary.expectedInTotal > 0 || summary.expectedOutTotal > 0;

  return (
    <div className="border-b border-border bg-muted/20 px-4 py-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
          Month money overview
        </span>
        {summary.overdueCount > 0 ? (
          <span className="inline-flex rounded-full bg-rose-500/12 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-400">
            {summary.overdueCount} overdue
          </span>
        ) : !hasOpenDue ? (
          <span className="inline-flex rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
            All settled
          </span>
        ) : null}
      </div>

      <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
        <div className="rounded-lg border border-border bg-background p-2">
          <div className="text-[10px] text-muted-foreground">In</div>
          <div className="mt-0.5 truncate font-semibold text-emerald-700 dark:text-emerald-400">
            +{formatCurrency(summary.totalInflow, numberFormat)}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-background p-2">
          <div className="text-[10px] text-muted-foreground">Out</div>
          <div className="mt-0.5 truncate font-semibold text-rose-700 dark:text-rose-400">
            -{formatCurrency(summary.totalOutflow, numberFormat)}
          </div>
        </div>
        <div className="rounded-lg border border-border bg-background p-2">
          <div className="text-[10px] text-muted-foreground">Net flow</div>
          <div
            className={cn(
              "mt-0.5 truncate font-semibold",
              summary.totalNetCashFlow >= 0
                ? "text-emerald-700 dark:text-emerald-400"
                : "text-rose-700 dark:text-rose-400",
            )}
          >
            {formatSignedCurrency(summary.totalNetCashFlow, numberFormat)}
          </div>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-muted-foreground tabular-nums">
        <span>Fixed bills: {formatCurrency(summary.recurringTotal, numberFormat)}</span>
        <span>Invoices due: {formatCurrency(summary.invoiceDueTotal, numberFormat)}</span>
        <span>Rent due: {formatCurrency(summary.rentUnpaidTotal, numberFormat)}</span>
      </div>
    </div>
  );
}

export type DayPanelTab = "day" | "month";

interface CalendarDayPanelProps {
  selectedDate: string;
  calendarSystem: CalendarSystem;
  items: readonly CalendarOverlayItem[];
  monthMoneyItems?: readonly CalendarOverlayItem[];
  showHolidays: boolean;
  summary: CalendarMonthMoneySummary;
  numberFormat: CurrencyNumberFormat;
  canManageEvents: boolean;
  error?: string | null;
  activeTab?: DayPanelTab;
  onActiveTabChange?: (tab: DayPanelTab) => void;
  onSelectDate?: (date: string) => void;
  onAddEvent: () => void;
  onEditEvent: (event: CalendarEvent) => void;
  onDeleteEvent: (id: string) => void;
  onClose?: () => void;
}

function formatCounterpartDate(
  selectedDate: string,
  calendarSystem: CalendarSystem,
): string | null {
  try {
    return calendarSystem === "bs"
      ? formatCompactAdDate(selectedDate)
      : formatCompactBsDate(selectedDate);
  } catch {
    return null;
  }
}

export function CalendarDayPanel({
  selectedDate,
  calendarSystem,
  items,
  monthMoneyItems = [],
  showHolidays,
  summary,
  numberFormat,
  canManageEvents,
  error,
  activeTab: controlledTab,
  onActiveTabChange,
  onSelectDate,
  onAddEvent,
  onEditEvent,
  onDeleteEvent,
  onClose,
}: CalendarDayPanelProps) {
  const [uncontrolledTab, setUncontrolledTab] = useState<DayPanelTab>("day");
  const panelTab = controlledTab ?? uncontrolledTab;
  const setPanelTab = (next: DayPanelTab) => {
    setUncontrolledTab(next);
    onActiveTabChange?.(next);
  };

  const holiday = showHolidays ? getNepalHoliday(selectedDate) : null;
  const heading = formatDayHeadingForSystem(selectedDate, calendarSystem);
  const counterpart = formatCounterpartDate(selectedDate, calendarSystem);
  const activeTab: DayPanelTab = monthMoneyItems.length === 0 ? "day" : panelTab;

  const tabOptions: readonly SegmentedOption<DayPanelTab>[] = [
    { value: "day", label: "Selected day" },
    { value: "month", label: `This month (${monthMoneyItems.length})` },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex items-start justify-between gap-2 border-b border-border px-4 py-3">
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-foreground">{heading}</h2>
          {counterpart ? (
            <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">{counterpart}</p>
          ) : null}
        </div>

        {canManageEvents || onClose ? (
          <div className="flex shrink-0 items-center gap-1.5">
            {canManageEvents ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={onAddEvent}
                className="h-7 gap-1 px-2 text-xs"
              >
                <CalendarPlus className="size-3.5" aria-hidden="true" />
                Add
              </Button>
            ) : null}
            {onClose ? (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Close"
                onClick={onClose}
              >
                <X className="size-4" aria-hidden="true" />
              </Button>
            ) : null}
          </div>
        ) : null}
      </div>

      <MonthMoneyOverview summary={summary} numberFormat={numberFormat} />

      {monthMoneyItems.length > 0 ? (
        <div className="border-b border-border px-4 py-2">
          <SegmentedControl
            label="Calendar panel view"
            options={tabOptions}
            value={activeTab}
            onChange={setPanelTab}
            size="sm"
          />
        </div>
      ) : null}

      <div className="scroll-region min-h-0 flex-1 space-y-2.5 p-4">
        {error ? <p className="text-xs text-destructive">{error}</p> : null}

        {activeTab === "month" ? (
          <ul className="space-y-2" aria-label="This month money items">
            {monthMoneyItems.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelectDate?.(item.date);
                    setPanelTab("day");
                  }}
                  className="flex w-full items-start gap-2.5 rounded-lg border border-border bg-card p-3 text-left text-xs transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring"
                >
                  <span
                    className={cn(
                      "flex size-7 shrink-0 items-center justify-center rounded-md",
                      TONE_ICON_CLASS[item.tone],
                    )}
                  >
                    {renderItemIcon(item)}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <span className="truncate font-medium text-foreground">{item.title}</span>
                      {item.statusLabel ? (
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                            TONE_BADGE_CLASS[item.tone],
                          )}
                        >
                          {item.statusLabel}
                        </span>
                      ) : null}
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 tabular-nums">
                      <span className="text-[11px] text-muted-foreground">
                        {formatCompactItemDate(item.date, calendarSystem)}
                      </span>
                      {typeof item.amount === "number" ? (
                        <span className={cn("font-semibold", flowAmountToneClass(item.flow))}>
                          {formatFlowAmount(item.amount, item.flow, numberFormat)}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <>
            {holiday ? (
              <div className="flex items-center gap-2.5 rounded-lg border border-rose-500/20 bg-rose-500/8 px-3 py-2.5">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-rose-500/15 text-rose-600 dark:text-rose-400">
                  <Sparkles className="size-3.5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                    {holiday}
                  </p>
                  <p className="text-[11px] text-rose-600/80 dark:text-rose-400/80">
                    Nepal public holiday
                  </p>
                </div>
              </div>
            ) : null}

            {items.length > 0 ? (
              <ul className="space-y-2">
                {items.map((item) => (
                  <li key={item.id} className="rounded-lg border border-border bg-card p-3 text-xs">
                    <div className="flex items-start gap-2.5">
                      <span
                        className={cn(
                          "flex size-7 shrink-0 items-center justify-center rounded-md",
                          TONE_ICON_CLASS[item.tone],
                        )}
                      >
                        {renderItemIcon(item)}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-medium text-foreground">{item.title}</span>
                          {item.statusLabel ? (
                            <span
                              className={cn(
                                "shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold",
                                TONE_BADGE_CLASS[item.tone],
                              )}
                            >
                              {item.statusLabel}
                            </span>
                          ) : null}
                        </div>

                        {item.subtitle ? (
                          <p className="mt-0.5 text-[11px] text-muted-foreground">
                            {item.subtitle}
                          </p>
                        ) : null}

                        <div className="mt-2 flex items-center justify-between gap-2">
                          {typeof item.amount === "number" ? (
                            <span
                              className={cn(
                                "font-semibold tabular-nums",
                                flowAmountToneClass(item.flow),
                              )}
                            >
                              {formatFlowAmount(item.amount, item.flow, numberFormat)}
                            </span>
                          ) : (
                            <span />
                          )}

                          {item.href ? (
                            <SafeAppLink
                              href={item.href}
                              className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:text-foreground"
                            >
                              Open
                              <ArrowUpRight className="size-3" aria-hidden="true" />
                            </SafeAppLink>
                          ) : item.personalEvent && canManageEvents ? (
                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                className="size-6"
                                aria-label={`Edit ${item.title}`}
                                onClick={() => onEditEvent(item.personalEvent!)}
                              >
                                <Pencil className="size-3" aria-hidden="true" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-sm"
                                className="size-6 text-muted-foreground hover:text-destructive"
                                aria-label={`Delete ${item.title}`}
                                onClick={() => onDeleteEvent(item.personalEvent!.id)}
                              >
                                <Trash2 className="size-3" aria-hidden="true" />
                              </Button>
                            </div>
                          ) : null}
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            ) : !holiday ? (
              <div className="rounded-lg border border-dashed border-border px-4 py-8 text-center">
                <p className="text-xs font-medium text-muted-foreground">
                  Nothing scheduled for this day
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground/80">
                  Fixed bills, invoice due dates, rent, and personal events appear here.
                </p>
                {canManageEvents ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onAddEvent}
                    className="mt-3 h-7 gap-1 text-xs"
                  >
                    <CalendarPlus className="size-3.5" aria-hidden="true" />
                    Add personal event
                  </Button>
                ) : null}
              </div>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
