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
  LIABILITY_CATEGORIES,
  type AssetCategory,
  type AssetKind,
} from "../types";
import { exportAssetsCsv } from "../utils/asset-export";
import {
  calculateNetWorthAllocation,
  formatSharePercent,
  sharePercent,
} from "../utils/asset-summary";
import { AllocationDonut } from "./allocation-donut";
import { CATEGORY_BADGE, HISAB_BADGE, HISAB_PAYABLE_BADGE, SLICE_BG } from "./asset-styles";

function receivableClass(amount: number): string {
  return amount > 0 ? "text-emerald-700 dark:text-emerald-400" : "text-foreground";
}

function liabilityClass(amount: number): string {
  return amount > 0 ? "text-rose-600 dark:text-rose-400" : "text-foreground";
}

function assetsFooterLeft(
  assetCount: number,
  liabilityCount: number,
  filter: AssetFilter,
  hisabOpenCount: number,
): string {
  const parts: string[] = [];
  if (filter === "liabilities") {
    parts.push(`${liabilityCount} ${liabilityCount === 1 ? "liability" : "liabilities"}`);
  } else {
    parts.push(`${assetCount} ${assetCount === 1 ? "asset" : "assets"}`);
    if (filter === "all" && liabilityCount > 0) {
      parts.push(`${liabilityCount} ${liabilityCount === 1 ? "liability" : "liabilities"}`);
    }
  }
  if ((filter === "all" || filter === "liabilities") && hisabOpenCount > 0) {
    parts.push(`${hisabOpenCount} open Hisab`);
  }
  return parts.join(" · ");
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

function HisabEntryRow({
  entry,
  grossAssetsTotal,
  numberFormat,
  calendarSystem,
  striped,
}: {
  entry: HisabEntry;
  grossAssetsTotal: number;
  numberFormat: CurrencyNumberFormat;
  calendarSystem: BudgetCalendarSystem;
  striped: boolean;
}) {
  const isPayable = entry.direction === "borrowed";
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
            isPayable ? HISAB_PAYABLE_BADGE : HISAB_BADGE,
          )}
        >
          {isPayable ? "Hisab payable" : "Hisab"}
        </span>
      </td>
      <td className={cn(LEDGER_TD_CLASS, "font-medium text-muted-foreground")}>
        {entry.note || (isPayable ? "To pay" : "To receive")}
      </td>
      <td
        className={cn(
          LEDGER_TD_CLASS,
          "text-right font-mono font-bold tabular-nums",
          isPayable ? liabilityClass(entry.amount) : receivableClass(entry.amount),
        )}
      >
        {formatSignedCurrency(isPayable ? -entry.amount : entry.amount, numberFormat)}
      </td>
      <td className={LEDGER_TD_CLASS}>
        {isPayable ? (
          <span className="block text-right font-mono text-[11px] text-muted-foreground">
            Liability
          </span>
        ) : (
          <AllocationMeter
            percent={sharePercent(entry.amount, grossAssetsTotal)}
            barClassName="bg-teal-500"
          />
        )}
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
    grossAssetsTotal,
    totalLiabilitiesWithHisab,
    combinedNetWorth,
    hisab,
    hisabReceivables,
    hisabPayables,
    hisabReceiveCount,
    hisabPayCount,
    assets,
    visibleAssets,
    filter,
    setFilter,
    error,
    addAsset,
    removeAsset,
  } = useAssets({ assetRepository: repository, hisabRepository });

  const [kind, setKind] = useState<AssetKind>("asset");
  const [nameInput, setNameInput] = useState("");
  const [category, setCategory] = useState<AssetCategory>("bank");
  const [valueInput, setValueInput] = useState("");
  const [dateInput, setDateInput] = useState(() => formatShortEntryDate(todayIso, calendarSystem));
  const [noteInput, setNoteInput] = useState("");

  function handleKindChange(nextKind: AssetKind) {
    setKind(nextKind);
    setCategory(nextKind === "liability" ? "loan" : "bank");
  }

  async function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await addAsset({
      kind,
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
  const showHisabPayable =
    (filter === "all" || filter === "liabilities") && hisabPayables.length > 0;
  const visibleHisabRows = useMemo(() => {
    const rows: HisabEntry[] = [];
    if (showHisabReceivable) {
      rows.push(...hisabReceivables);
    }
    if (showHisabPayable) {
      rows.push(...hisabPayables);
    }
    return rows;
  }, [showHisabReceivable, showHisabPayable, hisabReceivables, hisabPayables]);

  const tableEmpty = visibleAssets.length === 0 && visibleHisabRows.length === 0;
  const footerValue =
    filter === "all"
      ? combinedNetWorth
      : filter === "liabilities"
        ? -totalLiabilitiesWithHisab
        : visibleTotals.totalAssets;
  const itemCount = totals.count + hisabReceivables.length + hisabPayables.length;
  const allocation = useMemo(
    () => calculateNetWorthAllocation(totals.byCategory, hisab.toReceive, grossAssetsTotal),
    [totals.byCategory, hisab.toReceive, grossAssetsTotal],
  );
  const pickerCategories = kind === "liability" ? LIABILITY_CATEGORIES : ASSET_PICKER_CATEGORIES;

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
    const totalLiabilityCount = totals.liabilityCount + hisabPayCount;
    if (totalLiabilityCount > 0) {
      tabs.push({ id: "liabilities", label: "Liabilities", count: totalLiabilityCount });
    }
    return tabs;
  }, [totals.byCategory, totals.liabilityCount, hisabPayCount, itemCount]);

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
          label="True net worth"
          value={formatCurrency(combinedNetWorth, numberFormat)}
          valueClassName={
            combinedNetWorth < 0 ? "text-rose-600 dark:text-rose-400" : "text-foreground"
          }
          detail={
            totalLiabilitiesWithHisab > 0
              ? `${formatCurrency(grossAssetsTotal, numberFormat)} − ${formatCurrency(totalLiabilitiesWithHisab, numberFormat)}`
              : undefined
          }
        />
        <SummaryCell
          icon={Package}
          label="Assets"
          value={formatCurrency(totals.totalAssets, numberFormat)}
          valueClassName="text-foreground"
          detail={`${totals.assetCount} ${totals.assetCount === 1 ? "holding" : "holdings"}`}
        />
        <SummaryCell
          icon={Scale}
          label={
            <Link to="/budget/hisab" className="hover:text-foreground hover:underline">
              Hisab / Net
            </Link>
          }
          value={formatSignedCurrency(hisab.net, numberFormat)}
          valueClassName={
            hisab.net > 0
              ? "text-emerald-700 dark:text-emerald-400"
              : hisab.net < 0
                ? "text-rose-600 dark:text-rose-400"
                : "text-foreground"
          }
          detail={
            hisabReceiveCount + hisabPayCount > 0
              ? `${hisabReceiveCount} to receive · ${hisabPayCount} to pay`
              : "No open balances"
          }
        />
        <SummaryCell
          icon={Layers}
          label="Liabilities"
          value={
            totalLiabilitiesWithHisab > 0
              ? formatSignedCurrency(-totalLiabilitiesWithHisab, numberFormat)
              : formatCurrency(0, numberFormat)
          }
          valueClassName={liabilityClass(totalLiabilitiesWithHisab)}
          detail={
            totals.liabilityCount + hisabPayCount > 0
              ? `${totals.liabilityCount} recorded${hisabPayCount > 0 ? ` · ${hisabPayCount} Hisab` : ""}`
              : "No liabilities"
          }
        />
      </div>

      <AllocationDonut
        slices={allocation}
        numberFormat={numberFormat}
        onSelectCategory={setFilter}
      />

      <LedgerAddBar onSubmit={(event) => void handleAdd(event)}>
        <LedgerAddField label="Type" htmlFor="asset-kind" className="w-28">
          <Select value={kind} onValueChange={(value) => handleKindChange(value as AssetKind)}>
            <SelectTrigger id="asset-kind" size="sm" className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              <SelectItem value="asset" className="text-xs">
                Asset
              </SelectItem>
              <SelectItem value="liability" className="text-xs">
                Liability
              </SelectItem>
            </SelectContent>
          </Select>
        </LedgerAddField>

        <LedgerAddField label="Name" htmlFor="asset-name" className="min-w-36 flex-1">
          <Input
            id="asset-name"
            value={nameInput}
            onChange={(event) => setNameInput(event.target.value)}
            placeholder={kind === "liability" ? "e.g., Home loan" : "e.g., Nabil savings"}
            className="h-8 md:text-xs"
          />
        </LedgerAddField>

        <LedgerAddField label="Category" htmlFor="asset-category" className="w-36">
          <Select value={category} onValueChange={(value) => setCategory(value as AssetCategory)}>
            <SelectTrigger id="asset-category" size="sm" className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent position="popper" align="start">
              {pickerCategories.map((item) => (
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
            className="h-8 font-mono tabular-nums md:text-xs"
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
            className="h-8 font-mono tabular-nums md:text-xs"
          />
        </LedgerAddField>

        <LedgerAddField label="Note" htmlFor="asset-note" className="min-w-36 flex-1">
          <Input
            id="asset-note"
            value={noteInput}
            onChange={(event) => setNoteInput(event.target.value)}
            placeholder="Optional"
            className="h-8 md:text-xs"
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
            <LedgerTableEmpty colSpan={7} message="No assets or liabilities yet." />
          ) : (
            <>
              {visibleHisabRows.map((entry, index) => (
                <HisabEntryRow
                  key={entry.id}
                  entry={entry}
                  grossAssetsTotal={grossAssetsTotal}
                  numberFormat={numberFormat}
                  calendarSystem={calendarSystem}
                  striped={index % 2 === 1}
                />
              ))}
              {visibleAssets.map((asset, index) => {
                const isLiability = asset.kind === "liability";
                return (
                  <tr
                    key={asset.id}
                    className={cn(
                      "border-b border-border transition-colors hover:bg-muted/40",
                      (visibleHisabRows.length + index) % 2 === 1 && "bg-muted/15",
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
                        "text-right font-mono font-bold tabular-nums",
                        isLiability ? liabilityClass(asset.value) : "text-foreground",
                      )}
                    >
                      {isLiability
                        ? formatSignedCurrency(-asset.value, numberFormat)
                        : formatCurrency(asset.value, numberFormat)}
                    </td>
                    <td className={LEDGER_TD_CLASS}>
                      {isLiability ? (
                        <span className="block text-right font-mono text-[11px] text-muted-foreground">
                          Liability
                        </span>
                      ) : (
                        <AllocationMeter
                          percent={sharePercent(asset.value, grossAssetsTotal)}
                          barClassName={SLICE_BG[asset.category] ?? "bg-muted-foreground"}
                        />
                      )}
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
                );
              })}
            </>
          )}
        </tbody>
      </LedgerTable>

      <LedgerTableFooter
        left={assetsFooterLeft(
          visibleTotals.assetCount,
          visibleTotals.liabilityCount,
          filter,
          visibleHisabRows.length,
        )}
        label={
          filter === "all"
            ? "True net worth"
            : filter === "liabilities"
              ? "Total liabilities"
              : ASSET_CATEGORY_LABELS[filter]
        }
        value={formatCurrency(footerValue, numberFormat)}
      />
    </WorkspaceFrame>
  );
}
