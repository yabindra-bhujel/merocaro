import type { LucideIcon } from "lucide-react";
import {
  Download,
  Layers,
  Package,
  Scale,
  SquareArrowOutUpRight,
  Trash2,
  Wallet,
} from "lucide-react";
import { type ReactNode, type SubmitEvent, useMemo, useState } from "react";
import { Link } from "react-router";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import {
  formatAmountInput,
  formatCurrency,
  formatSignedCurrency,
  type CurrencyNumberFormat,
} from "~/lib/currency";
import { formatShortEntryDate } from "~/lib/nepali-date";
import { cn } from "~/lib/utils";
import { LedgerAddBar, LedgerAddField } from "~/shared/components/ledger-add-bar";
import {
  LEDGER_TD_CLASS,
  LEDGER_TH_CLASS,
  LedgerTable,
  LedgerTableEmpty,
  LedgerTableFooter,
  LedgerTableHead,
} from "~/shared/components/ledger-table";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import type { HisabRepository } from "../../budget/hisab/data/hisab-repository";
import type { HisabEntry } from "../../budget/hisab/types";
import type { BudgetCalendarSystem } from "../../budget/types";
import type { AssetRepository } from "../data/asset-repository";
import { useAssets, type AssetFilter } from "../hooks/use-assets";
import {
  ASSET_CATEGORIES,
  ASSET_CATEGORY_LABELS,
  ASSET_PICKER_CATEGORIES,
  type AssetCategory,
} from "../types";
import { exportAssetsCsv } from "../utils/asset-export";
import {
  calculateNetWorthAllocation,
  formatSharePercent,
  sharePercent,
} from "../utils/asset-summary";
import { AllocationDonut } from "./allocation-donut";
import { CATEGORY_BADGE, HISAB_BADGE, SLICE_BG } from "./asset-styles";

function receivableClass(amount: number): string {
  return amount > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-foreground";
}

function assetsFooterLeft(count: number, filter: AssetFilter, receiveCount: number): string {
  const assetsLabel = `${count} ${count === 1 ? "asset" : "assets"}`;
  if (filter !== "all" || receiveCount <= 0) {
    return assetsLabel;
  }
  return `${assetsLabel} · ${receiveCount} open Hisab`;
}

function SummaryCell({
  icon: Icon,
  label,
  value,
  valueClassName,
  detail,
}: {
  icon: LucideIcon;
  label: ReactNode;
  value: string;
  valueClassName?: string;
  detail?: string;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2.5 px-3 py-2.5 sm:gap-3 sm:px-4 sm:py-3">
      <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground sm:size-8">
        <Icon className="size-3.5" aria-hidden="true" />
      </span>
      <div className="min-w-0">
        <div className="text-[11px] font-medium text-muted-foreground">{label}</div>
        <div className={cn("mt-0.5 text-base font-semibold tabular-nums", valueClassName)}>
          {value}
        </div>
        {detail ? <p className="mt-0.5 text-[11px] text-muted-foreground">{detail}</p> : null}
      </div>
    </div>
  );
}

function AllocationMeter({ percent, barClassName }: { percent: number; barClassName: string }) {
  const width = percent <= 0 ? 0 : Math.min(Math.max(percent, 2), 100);

  return (
    <div className="flex items-center justify-end gap-2">
      <span className="w-12 text-right font-mono text-[11px] text-muted-foreground tabular-nums">
        {formatSharePercent(percent, 1)}
      </span>
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
        <div className={cn("h-full rounded-full", barClassName)} style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}

function HisabReceivableRow({
  entry,
  combinedNetWorth,
  numberFormat,
  calendarSystem,
  striped,
}: {
  entry: HisabEntry;
  combinedNetWorth: number;
  numberFormat: CurrencyNumberFormat;
  calendarSystem: BudgetCalendarSystem;
  striped: boolean;
}) {
  return (
    <tr
      className={cn(
        "border-b border-border transition-colors hover:bg-muted/40",
        striped && "bg-muted/15",
      )}
    >
      <td
        className={cn(
          LEDGER_TD_CLASS,
          "px-4 font-mono font-medium text-muted-foreground tabular-nums",
        )}
      >
        {formatShortEntryDate(entry.date, calendarSystem)}
      </td>
      <td className={cn(LEDGER_TD_CLASS, "font-semibold text-foreground")}>{entry.person}</td>
      <td className={LEDGER_TD_CLASS}>
        <span
          className={cn(
            "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1",
            HISAB_BADGE,
          )}
        >
          Hisab
        </span>
      </td>
      <td className={cn(LEDGER_TD_CLASS, "font-medium text-muted-foreground")}>
        {entry.note || "To receive"}
      </td>
      <td
        className={cn(
          LEDGER_TD_CLASS,
          "text-right font-mono font-bold tabular-nums",
          receivableClass(entry.amount),
        )}
      >
        {formatSignedCurrency(entry.amount, numberFormat)}
      </td>
      <td className={LEDGER_TD_CLASS}>
        <AllocationMeter
          percent={sharePercent(entry.amount, combinedNetWorth)}
          barClassName="bg-teal-500"
        />
      </td>
      <td className={LEDGER_TD_CLASS}>
        <div className="flex items-center justify-end">
          <Link
            to="/budget/hisab"
            className="inline-flex h-8 items-center gap-1 px-2 text-xs font-medium text-muted-foreground hover:text-foreground"
            aria-label={`Open Hisab for ${entry.person}`}
          >
            Open
            <SquareArrowOutUpRight className="size-3" aria-hidden="true" />
          </Link>
        </div>
      </td>
    </tr>
  );
}

export function AssetsView({
  repository,
  hisabRepository,
}: {
  repository?: AssetRepository;
  hisabRepository?: HisabRepository;
} = {}) {
  const {
    todayIso,
    calendarSystem,
    numberFormat,
    totals,
    visibleTotals,
    combinedNetWorth,
    hisab,
    hisabReceivables,
    hisabReceiveCount,
    assets,
    visibleAssets,
    filter,
    setFilter,
    error,
    addAsset,
    removeAsset,
  } = useAssets({ assetRepository: repository, hisabRepository });

  const [nameInput, setNameInput] = useState("");
  const [category, setCategory] = useState<AssetCategory>("bank");
  const [valueInput, setValueInput] = useState("");
  const [dateInput, setDateInput] = useState(() => formatShortEntryDate(todayIso, calendarSystem));
  const [noteInput, setNoteInput] = useState("");

  async function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await addAsset({
      name: nameInput,
      category,
      valueRaw: valueInput,
      dateRaw: dateInput,
      note: noteInput,
    });
    if (!ok) {
      return;
    }
    setNameInput("");
    setValueInput("");
    setNoteInput("");
  }

  const showHisabReceivable = filter === "all" && hisabReceivables.length > 0;
  const tableEmpty = visibleAssets.length === 0 && !showHisabReceivable;
  const footerValue = filter === "all" ? combinedNetWorth : visibleTotals.netWorth;
  const itemCount = totals.count + hisabReceivables.length;
  const ownedShare = sharePercent(totals.netWorth, combinedNetWorth);
  const allocation = useMemo(
    () => calculateNetWorthAllocation(totals.byCategory, hisab.toReceive, combinedNetWorth),
    [totals.byCategory, hisab.toReceive, combinedNetWorth],
  );

  const filterTabs = useMemo(() => {
    const countByCategory = new Map(totals.byCategory.map((item) => [item.category, item.count]));
    const tabs: { id: AssetFilter; label: string; count: number }[] = [
      { id: "all", label: "All", count: itemCount },
    ];
    for (const id of ASSET_CATEGORIES) {
      const count = countByCategory.get(id) ?? 0;
      if (count > 0) {
        tabs.push({ id, label: ASSET_CATEGORY_LABELS[id], count });
      }
    }
    return tabs;
  }, [totals.byCategory, itemCount]);

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      <header className="flex min-h-12 shrink-0 items-center justify-between gap-4 border-b border-border bg-background px-4 py-2">
        <div className="min-w-0">
          <h1 className="text-base font-semibold tracking-tight text-foreground">Assets</h1>
          <p className="text-[11px] text-muted-foreground">
            {itemCount} {itemCount === 1 ? "item" : "items"}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="xs"
          className="h-7 gap-1"
          onClick={() => exportAssetsCsv(assets)}
        >
          <Download className="size-3" aria-hidden="true" />
          Export CSV
        </Button>
      </header>

      {error ? (
        <p className="border-b border-border bg-destructive/10 px-4 py-2 text-xs text-destructive">
          {error}
        </p>
      ) : null}

      <div className="grid shrink-0 grid-cols-2 divide-x divide-y divide-border border-b border-border bg-muted/15 sm:grid-cols-4 sm:divide-y-0">
        <SummaryCell
          icon={Wallet}
          label="Net worth"
          value={formatCurrency(combinedNetWorth, numberFormat)}
          valueClassName="text-foreground"
        />
        <SummaryCell
          icon={Package}
          label="Owned"
          value={formatCurrency(totals.netWorth, numberFormat)}
          valueClassName="text-foreground"
          detail={
            combinedNetWorth > 0 ? `${formatSharePercent(ownedShare, 2)} of net worth` : undefined
          }
        />
        <SummaryCell
          icon={Scale}
          label={
            <Link to="/budget/hisab" className="hover:text-foreground hover:underline">
              Hisab / Receivables
            </Link>
          }
          value={formatSignedCurrency(hisab.toReceive, numberFormat)}
          valueClassName={receivableClass(hisab.toReceive)}
          detail={
            hisabReceiveCount > 0
              ? `${hisabReceiveCount} open ${hisabReceiveCount === 1 ? "entry" : "entries"}`
              : "No open receivables"
          }
        />
        <SummaryCell
          icon={Layers}
          label="Holdings"
          value={`${totals.count} ${totals.count === 1 ? "asset" : "assets"}`}
          valueClassName="text-foreground"
          detail={
            hisabReceiveCount > 0
              ? `${hisabReceiveCount} active Hisab ${hisabReceiveCount === 1 ? "entry" : "entries"}`
              : undefined
          }
        />
      </div>

      <AllocationDonut
        slices={allocation}
        numberFormat={numberFormat}
        onSelectCategory={setFilter}
      />

      <LedgerAddBar onSubmit={(event) => void handleAdd(event)}>
        <LedgerAddField label="Name" htmlFor="asset-name" className="min-w-36 flex-1">
          <Input
            id="asset-name"
            value={nameInput}
            onChange={(event) => setNameInput(event.target.value)}
            placeholder="e.g., Nabil savings"
            className="h-8 text-xs"
          />
        </LedgerAddField>

        <LedgerAddField label="Category" htmlFor="asset-category" className="w-36">
          <Select value={category} onValueChange={(value) => setCategory(value as AssetCategory)}>
            <SelectTrigger id="asset-category" size="sm" className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              {ASSET_PICKER_CATEGORIES.map((item) => (
                <SelectItem key={item} value={item} className="text-xs">
                  {ASSET_CATEGORY_LABELS[item]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </LedgerAddField>

        <LedgerAddField label="Value (NPR)" htmlFor="asset-value" className="w-32">
          <Input
            id="asset-value"
            inputMode="decimal"
            value={valueInput}
            onChange={(event) => setValueInput(formatAmountInput(event.target.value, numberFormat))}
            placeholder="50,000"
            className="h-8 font-mono text-xs tabular-nums"
          />
        </LedgerAddField>

        <LedgerAddField
          label={`As of (${calendarSystem.toUpperCase()})`}
          htmlFor="asset-date"
          className="w-28"
        >
          <Input
            id="asset-date"
            value={dateInput}
            onChange={(event) => setDateInput(event.target.value)}
            className="h-8 font-mono text-xs tabular-nums"
          />
        </LedgerAddField>

        <LedgerAddField label="Note" htmlFor="asset-note" className="min-w-36 flex-1">
          <Input
            id="asset-note"
            value={noteInput}
            onChange={(event) => setNoteInput(event.target.value)}
            placeholder="Optional"
            className="h-8 text-xs"
          />
        </LedgerAddField>
      </LedgerAddBar>

      <div
        role="tablist"
        aria-label="Asset category filters"
        className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-border px-4"
      >
        {filterTabs.map((tab) => {
          const isActive = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setFilter(tab.id)}
              className={cn(
                "-mb-px inline-flex h-9 items-center border-b-2 px-2.5 text-xs font-medium whitespace-nowrap transition-colors",
                isActive
                  ? "border-foreground text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label} ({tab.count})
            </button>
          );
        })}
      </div>

      <LedgerTable>
        <LedgerTableHead>
          <tr>
            <th className={cn(LEDGER_TH_CLASS, "w-32 px-4")}>As of</th>
            <th className={LEDGER_TH_CLASS}>Name</th>
            <th className={cn(LEDGER_TH_CLASS, "w-32")}>Category</th>
            <th className={LEDGER_TH_CLASS}>Note</th>
            <th className={cn(LEDGER_TH_CLASS, "w-40 text-right")}>Value</th>
            <th className={cn(LEDGER_TH_CLASS, "w-36 text-right")}>Allocation</th>
            <th className={cn(LEDGER_TH_CLASS, "w-16 text-right")}> </th>
          </tr>
        </LedgerTableHead>
        <tbody>
          {tableEmpty ? (
            <LedgerTableEmpty colSpan={7} message="No assets yet." />
          ) : (
            <>
              {showHisabReceivable
                ? hisabReceivables.map((entry, index) => (
                    <HisabReceivableRow
                      key={entry.id}
                      entry={entry}
                      combinedNetWorth={combinedNetWorth}
                      numberFormat={numberFormat}
                      calendarSystem={calendarSystem}
                      striped={index % 2 === 1}
                    />
                  ))
                : null}
              {visibleAssets.map((asset, index) => (
                <tr
                  key={asset.id}
                  className={cn(
                    "border-b border-border transition-colors hover:bg-muted/40",
                    ((showHisabReceivable ? hisabReceivables.length : 0) + index) % 2 === 1 &&
                      "bg-muted/15",
                  )}
                >
                  <td
                    className={cn(
                      LEDGER_TD_CLASS,
                      "px-4 font-mono font-medium text-muted-foreground tabular-nums",
                    )}
                  >
                    {formatShortEntryDate(asset.date, calendarSystem)}
                  </td>
                  <td className={cn(LEDGER_TD_CLASS, "font-semibold text-foreground")}>
                    {asset.name}
                  </td>
                  <td className={LEDGER_TD_CLASS}>
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1",
                        CATEGORY_BADGE[asset.category],
                      )}
                    >
                      {ASSET_CATEGORY_LABELS[asset.category]}
                    </span>
                  </td>
                  <td className={cn(LEDGER_TD_CLASS, "font-medium text-muted-foreground")}>
                    {asset.note || "—"}
                  </td>
                  <td
                    className={cn(
                      LEDGER_TD_CLASS,
                      "text-right font-mono font-bold text-foreground tabular-nums",
                    )}
                  >
                    {formatCurrency(asset.value, numberFormat)}
                  </td>
                  <td className={LEDGER_TD_CLASS}>
                    <AllocationMeter
                      percent={sharePercent(asset.value, combinedNetWorth)}
                      barClassName={SLICE_BG[asset.category] ?? "bg-muted-foreground"}
                    />
                  </td>
                  <td className={LEDGER_TD_CLASS}>
                    <div className="flex items-center justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={`Delete ${asset.name}`}
                        title="Delete"
                        onClick={() => void removeAsset(asset.id)}
                      >
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </>
          )}
        </tbody>
      </LedgerTable>

      <LedgerTableFooter
        left={assetsFooterLeft(visibleAssets.length, filter, hisabReceiveCount)}
        label={filter === "all" ? "Net worth" : ASSET_CATEGORY_LABELS[filter]}
        value={formatCurrency(footerValue, numberFormat)}
      />
    </WorkspaceFrame>
  );
}
