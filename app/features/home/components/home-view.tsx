import type { LucideIcon } from "lucide-react";
import {
  ArrowLeftRight,
  CalendarClock,
  CalendarDays,
  ChevronRight,
  FilePlus2,
  Plus,
  Scale,
} from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router";

import { Button } from "~/components/ui/button";
import {
  listVisibleWorkspaceLeaves,
  type AppNavItem,
  type NavIconTone,
} from "~/features/workspace-shell/config/navigation";
import { formatCurrency, formatSignedCurrency, type CurrencyNumberFormat } from "~/lib/currency";
import { formatShortEntryDate } from "~/lib/nepali-date";
import { readHiddenNavIds, subscribeToPreferences } from "~/lib/preferences";
import { cn } from "~/lib/utils";
import { requestQuickAction } from "~/lib/workspace-events";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import { useHomeSnapshot, type HomeSnapshotRepositories } from "../hooks/use-home-snapshot";
import type { HomeSnapshot, HomeUpcomingItem } from "../types";

const ICON_TONE: Record<NavIconTone, string> = {
  rose: "bg-rose-500/12 text-rose-700 dark:text-rose-400",
  sky: "bg-sky-500/12 text-sky-700 dark:text-sky-400",
  emerald: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  violet: "bg-violet-500/12 text-violet-700 dark:text-violet-400",
  amber: "bg-amber-500/12 text-amber-700 dark:text-amber-400",
};

const OVERVIEW_NAV_IDS = new Set(["budget", "invoices", "assets", "rent"]);

const CARD_CLASS =
  "group block rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted/40 focus-visible:outline-2 focus-visible:outline-ring";

const TONE_ROSE = "text-rose-600 dark:text-rose-400";
const TONE_EMERALD = "text-emerald-700 dark:text-emerald-400";

function useHiddenNavIds(): ReadonlySet<string> {
  const [hiddenIds, setHiddenIds] = useState<string[]>(() => readHiddenNavIds());

  useEffect(() => {
    return subscribeToPreferences(() => {
      setHiddenIds(readHiddenNavIds());
    });
  }, []);

  return useMemo(() => new Set(hiddenIds), [hiddenIds]);
}

function IconWell({ icon: Icon, tone }: { icon: LucideIcon; tone: NavIconTone }) {
  return (
    <span
      className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", ICON_TONE[tone])}
    >
      <Icon className="size-4" aria-hidden="true" />
    </span>
  );
}

function invoiceDetail(snapshot: HomeSnapshot, isLoading: boolean): ReactNode {
  if (isLoading) {
    return "Unpaid invoices";
  }
  if (snapshot.invoices.unpaidCount === 0) {
    return "No unpaid invoices";
  }

  return (
    <>
      {snapshot.invoices.unpaidCount} unpaid
      {snapshot.invoices.overdueCount > 0 ? (
        <>
          {" · "}
          <span className={TONE_ROSE}>{snapshot.invoices.overdueCount} overdue</span>
        </>
      ) : null}
    </>
  );
}

function budgetDetail(
  snapshot: HomeSnapshot,
  isLoading: boolean,
  numberFormat: CurrencyNumberFormat,
): ReactNode {
  if (isLoading) {
    return snapshot.budget.periodLabel;
  }

  const countLabel = `${snapshot.budget.entryCount} ${snapshot.budget.entryCount === 1 ? "entry" : "entries"}`;
  if (snapshot.budget.remaining === null) {
    return `${countLabel} · ${snapshot.budget.periodLabel}`;
  }

  const over = snapshot.budget.remaining < 0;
  const remainingLabel = `${formatCurrency(Math.abs(snapshot.budget.remaining), numberFormat)} ${over ? "over" : "left"}`;

  return (
    <>
      {countLabel} · <span className={over ? TONE_ROSE : TONE_EMERALD}>{remainingLabel}</span>
    </>
  );
}

function hisabDetail(snapshot: HomeSnapshot, isLoading: boolean): string {
  if (isLoading) {
    return "Open balances";
  }
  if (snapshot.hisab.openCount === 0) {
    return "All settled";
  }

  const entries = `${snapshot.hisab.openCount} open ${snapshot.hisab.openCount === 1 ? "entry" : "entries"}`;
  if (snapshot.hisab.net > 0) {
    return `${entries} · To receive`;
  }
  if (snapshot.hisab.net < 0) {
    return `${entries} · To pay`;
  }
  return entries;
}

function assetsDetail(
  snapshot: HomeSnapshot,
  isLoading: boolean,
  numberFormat: CurrencyNumberFormat,
): string {
  if (isLoading) {
    return "True net worth";
  }
  if (snapshot.assets.totalLiabilities > 0) {
    return `${formatCurrency(snapshot.assets.totalAssets, numberFormat)} − ${formatCurrency(snapshot.assets.totalLiabilities, numberFormat)} debt`;
  }
  const count = snapshot.assets.assetCount;
  if (count === 0 && snapshot.assets.totalAssets === 0) {
    return "No assets recorded";
  }
  return `${count} ${count === 1 ? "holding" : "holdings"}`;
}

function rentDetail(snapshot: HomeSnapshot, isLoading: boolean): ReactNode {
  if (isLoading) {
    return "Unpaid rent";
  }
  if (snapshot.rent.activeCount === 0 && snapshot.rent.unpaidCount === 0) {
    return "No active tenancies";
  }
  if (snapshot.rent.unpaidCount === 0) {
    return `${snapshot.rent.activeCount} active · All paid`;
  }
  return (
    <>
      <span className={TONE_ROSE}>{snapshot.rent.unpaidCount} unpaid</span>
      {snapshot.rent.activeCount > 0 ? ` · ${snapshot.rent.activeCount} active` : null}
    </>
  );
}

function formatSignedAmount(
  value: number,
  numberFormat: CurrencyNumberFormat,
  isLoading: boolean,
): string {
  if (isLoading) {
    return "—";
  }
  return formatSignedCurrency(value, numberFormat);
}

function hisabValueClass(snapshot: HomeSnapshot, isLoading: boolean): string | undefined {
  if (isLoading || snapshot.hisab.net === 0) {
    return undefined;
  }
  return snapshot.hisab.net > 0 ? TONE_EMERALD : TONE_ROSE;
}

function netWorthValueClass(snapshot: HomeSnapshot, isLoading: boolean): string | undefined {
  if (isLoading || snapshot.assets.netWorth >= 0) {
    return undefined;
  }
  return TONE_ROSE;
}

function BudgetUsageBar({ snapshot, isLoading }: { snapshot: HomeSnapshot; isLoading: boolean }) {
  if (isLoading || snapshot.budget.budgetLimit === null || snapshot.budget.budgetLimit <= 0) {
    return null;
  }

  const over = snapshot.budget.remaining !== null && snapshot.budget.remaining < 0;
  const usedPercent = Math.min(
    100,
    Math.round((snapshot.budget.spent / snapshot.budget.budgetLimit) * 100),
  );

  return (
    <div
      role="progressbar"
      aria-label="Budget used"
      aria-valuenow={usedPercent}
      aria-valuemin={0}
      aria-valuemax={100}
      className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
    >
      <div
        className={cn("h-full rounded-full", over ? "bg-rose-500" : "bg-emerald-600/80")}
        style={{ width: `${usedPercent}%` }}
      />
    </div>
  );
}

interface OverviewCardProps {
  to: string;
  icon: LucideIcon;
  tone: NavIconTone;
  label: string;
  value: string;
  valueClassName?: string;
  detail: ReactNode;
  meter?: ReactNode;
}

function OverviewCard({
  to,
  icon,
  tone,
  label,
  value,
  valueClassName,
  detail,
  meter,
}: OverviewCardProps) {
  return (
    <Link to={to} className={CARD_CLASS}>
      <div className="flex items-center gap-2.5">
        <IconWell icon={icon} tone={tone} />
        <span className="min-w-0 flex-1 text-sm font-medium text-foreground">{label}</span>
        <ChevronRight
          className="size-4 shrink-0 text-muted-foreground/70 transition-colors group-hover:text-foreground"
          aria-hidden="true"
        />
      </div>
      <div
        className={cn(
          "mt-3 text-2xl font-semibold tracking-tight text-foreground tabular-nums",
          valueClassName,
        )}
      >
        {value}
      </div>
      {meter}
      <p className="mt-2 text-xs text-muted-foreground">{detail}</p>
    </Link>
  );
}

function HomeAppCard({ item }: { item: AppNavItem }) {
  return (
    <Link to={item.to} className={cn(CARD_CLASS, "flex items-center gap-3")}>
      <IconWell icon={item.icon} tone={item.tone ?? "sky"} />
      <div className="min-w-0 flex-1">
        <div className="text-sm font-medium text-foreground">{item.label}</div>
        {item.description ? (
          <p className="text-xs text-muted-foreground">{item.description}</p>
        ) : null}
      </div>
      <ChevronRight
        className="size-4 shrink-0 text-muted-foreground/70 transition-colors group-hover:text-foreground"
        aria-hidden="true"
      />
    </Link>
  );
}

const SOURCE_LABELS: Record<HomeUpcomingItem["source"], string> = {
  invoice: "Invoice",
  recurring: "Recurring",
  rent: "Rent",
  calendar: "Calendar",
};

export function HomeView(repositories: HomeSnapshotRepositories = {}) {
  const { snapshot, calendarSystem, numberFormat, isLoading, error } =
    useHomeSnapshot(repositories);
  const hiddenIds = useHiddenNavIds();
  const visibleLeaves = useMemo(() => listVisibleWorkspaceLeaves(hiddenIds), [hiddenIds]);

  const formatAmount = (value: number) => (isLoading ? "—" : formatCurrency(value, numberFormat));

  const budgetItem = visibleLeaves.find((item) => item.id === "budget");
  const invoicesItem = visibleLeaves.find((item) => item.id === "invoices");
  const assetsItem = visibleLeaves.find((item) => item.id === "assets");
  const rentItem = visibleLeaves.find((item) => item.id === "rent");
  const notesItem = visibleLeaves.find((item) => item.id === "notes");
  const calendarItem = visibleLeaves.find((item) => item.id === "calendar");
  const dateConverterVisible =
    visibleLeaves.some((item) => item.id === "date-converter") || Boolean(calendarItem);

  const homeApps = visibleLeaves.filter((item) => !OVERVIEW_NAV_IDS.has(item.id));
  const showOverview = Boolean(budgetItem || invoicesItem || assetsItem || rentItem);
  const showQuickActions = Boolean(budgetItem || notesItem || dateConverterVisible);

  const visibleUpcomingItems = useMemo(() => {
    return snapshot.upcoming.items.filter((item) => {
      if (item.source === "invoice") {
        return Boolean(invoicesItem);
      }
      if (item.source === "recurring") {
        return Boolean(budgetItem);
      }
      if (item.source === "rent") {
        return Boolean(rentItem);
      }
      if (item.source === "calendar") {
        return Boolean(calendarItem);
      }
      return false;
    });
  }, [snapshot.upcoming.items, invoicesItem, budgetItem, rentItem, calendarItem]);

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-border bg-background px-4">
        <h1 className="text-base font-semibold tracking-tight text-foreground">Home</h1>
        <p className="flex min-w-0 items-center gap-1.5 truncate text-xs text-muted-foreground">
          <CalendarDays className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">
            {snapshot.todayAd} · {snapshot.todayBs}
          </span>
        </p>
      </header>

      <div className="scroll-region min-h-0 flex-1">
        <div className="mx-auto w-full max-w-4xl space-y-8 p-4 sm:p-6">
          {showQuickActions ? (
            <section aria-label="Quick actions" className="flex flex-wrap items-center gap-2">
              {budgetItem ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  onClick={() => requestQuickAction("quick-expense")}
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  Add expense
                </Button>
              ) : null}
              {notesItem ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  onClick={() => requestQuickAction("quick-note")}
                >
                  <FilePlus2 className="size-3.5" aria-hidden="true" />
                  New note
                </Button>
              ) : null}
              {dateConverterVisible ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 text-xs"
                  onClick={() => requestQuickAction("quick-date-convert")}
                >
                  <ArrowLeftRight className="size-3.5" aria-hidden="true" />
                  BS ↔ AD
                </Button>
              ) : null}
            </section>
          ) : null}

          {showOverview ? (
            <section aria-label="Overview" className="space-y-3">
              <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Overview
              </h2>
              {error ? <p className="text-sm text-destructive">{error}</p> : null}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {budgetItem ? (
                  <OverviewCard
                    to={budgetItem.to}
                    icon={budgetItem.icon}
                    tone={budgetItem.tone ?? "rose"}
                    label={budgetItem.label}
                    value={formatAmount(snapshot.budget.spent)}
                    detail={budgetDetail(snapshot, isLoading, numberFormat)}
                    meter={<BudgetUsageBar snapshot={snapshot} isLoading={isLoading} />}
                  />
                ) : null}
                {invoicesItem ? (
                  <OverviewCard
                    to={invoicesItem.to}
                    icon={invoicesItem.icon}
                    tone={invoicesItem.tone ?? "sky"}
                    label={invoicesItem.label}
                    value={formatAmount(snapshot.invoices.outstanding)}
                    detail={invoiceDetail(snapshot, isLoading)}
                  />
                ) : null}
                {budgetItem ? (
                  <OverviewCard
                    to="/budget/hisab"
                    icon={Scale}
                    tone="emerald"
                    label="Hisab"
                    value={formatSignedAmount(snapshot.hisab.net, numberFormat, isLoading)}
                    valueClassName={hisabValueClass(snapshot, isLoading)}
                    detail={hisabDetail(snapshot, isLoading)}
                  />
                ) : null}
                {assetsItem ? (
                  <OverviewCard
                    to={assetsItem.to}
                    icon={assetsItem.icon}
                    tone={assetsItem.tone ?? "amber"}
                    label={assetsItem.label}
                    value={formatAmount(snapshot.assets.netWorth)}
                    valueClassName={netWorthValueClass(snapshot, isLoading)}
                    detail={assetsDetail(snapshot, isLoading, numberFormat)}
                  />
                ) : null}
                {rentItem ? (
                  <OverviewCard
                    to={rentItem.to}
                    icon={rentItem.icon}
                    tone={rentItem.tone ?? "emerald"}
                    label={rentItem.label}
                    value={formatAmount(snapshot.rent.unpaid)}
                    valueClassName={!isLoading && snapshot.rent.unpaid > 0 ? TONE_ROSE : undefined}
                    detail={rentDetail(snapshot, isLoading)}
                  />
                ) : null}
              </div>
            </section>
          ) : error ? (
            <p className="text-sm text-destructive">{error}</p>
          ) : null}

          {!isLoading && visibleUpcomingItems.length > 0 ? (
            <section aria-label="Due in 7 days" className="space-y-3">
              <div className="flex items-center gap-2">
                <CalendarClock className="size-3.5 text-muted-foreground" aria-hidden="true" />
                <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                  Due in 7 days
                </h2>
              </div>
              <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card">
                {visibleUpcomingItems.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={item.to}
                      className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/40"
                    >
                      <span className="w-24 shrink-0 font-mono text-xs text-muted-foreground tabular-nums">
                        {formatShortEntryDate(item.date, calendarSystem)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-foreground">
                          {item.title}
                        </div>
                        <div className="truncate text-[11px] text-muted-foreground">
                          {item.kind === "event"
                            ? item.detail
                              ? `${SOURCE_LABELS[item.source]} · ${item.detail}`
                              : SOURCE_LABELS[item.source]
                            : `${SOURCE_LABELS[item.source]} · ${item.kind === "receive" ? "To receive" : "To pay"}`}
                        </div>
                      </div>
                      {item.kind === "event" ? (
                        <span className="shrink-0 rounded-full border border-border bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                          {item.badge ?? "Event"}
                        </span>
                      ) : (
                        <span
                          className={cn(
                            "shrink-0 font-mono text-sm font-semibold tabular-nums",
                            item.kind === "receive" ? TONE_EMERALD : TONE_ROSE,
                          )}
                        >
                          {item.kind === "receive"
                            ? formatSignedCurrency(item.amount ?? 0, numberFormat)
                            : formatSignedCurrency(-(item.amount ?? 0), numberFormat)}
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {homeApps.length > 0 ? (
            <section aria-label="Apps" className="space-y-3">
              <h2 className="text-xs font-bold tracking-wide text-muted-foreground uppercase">
                Apps
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {homeApps.map((app) => (
                  <HomeAppCard key={app.id} item={app} />
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </WorkspaceFrame>
  );
}
