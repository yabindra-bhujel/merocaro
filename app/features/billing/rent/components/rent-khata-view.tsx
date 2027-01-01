import { Download, Trash2 } from "lucide-react";
import { type SubmitEvent, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { TooltipProvider } from "~/components/ui/tooltip";
import { formatAmountInput, formatCurrency, type CurrencyNumberFormat } from "~/lib/currency";
import { formatShortEntryDate, parseBsDateToAdIso } from "~/lib/nepali-date";
import { cn } from "~/lib/utils";
import { ButtonTooltip } from "~/shared/components/button-tooltip";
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

import type { InvoiceRepository } from "../../invoicing/data/invoice-repository";
import type { InvoiceSenderProfileRepository } from "../../invoicing/data/invoice-sender-profile-repository";
import type { RentRepository } from "../data/rent-repository";
import { useRentInvoices } from "../hooks/use-rent-invoices";
import { useRentKhata, type RentFilter } from "../hooks/use-rent-khata";
import type { RentTenancyBalance } from "../types";
import { exportRentKhataCsv } from "../utils/rent-export";
import type { RentCalendarSystem } from "../utils/rent-summary";
import { RentDeleteDialog, type RentPendingDelete } from "./rent-delete-dialog";
import { RentPersonSheet } from "./rent-person-sheet";
import { unpaidAmountClass } from "./rent-styles";

const FILTER_TABS: { id: RentFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "unpaid", label: "Unpaid" },
  { id: "ended", label: "Ended" },
];

function computeFilterCounts(balances: readonly RentTenancyBalance[]): Record<RentFilter, number> {
  let unpaid = 0;
  let ended = 0;
  for (const balance of balances) {
    if (balance.unpaid > 0) {
      unpaid += 1;
    }
    if (balance.tenancy.status === "ended") {
      ended += 1;
    }
  }
  return { all: balances.length, unpaid, ended };
}

function emptyMessage(filter: RentFilter): string {
  if (filter === "unpaid") {
    return "Everyone is paid up.";
  }
  if (filter === "ended") {
    return "No ended records.";
  }
  return "No tenants yet.";
}

function tenantLabel(count: number): string {
  return `${count} ${count === 1 ? "tenant" : "tenants"}`;
}

export function RentKhataView({
  repository,
  invoiceRepository,
  senderProfileRepository,
}: {
  repository?: RentRepository;
  invoiceRepository?: InvoiceRepository;
  senderProfileRepository?: InvoiceSenderProfileRepository;
} = {}) {
  const {
    todayIso,
    currentPeriod,
    calendarSystem,
    numberFormat,
    tenancies,
    payments,
    charges,
    balances,
    visibleBalances,
    totals,
    filter,
    setFilter,
    selectedId,
    setSelectedId,
    selectedBalance,
    selectedPayments,
    selectedCharges,
    error,
    clearError,
    addTenancy,
    updateTenancyDetails,
    addPayment,
    updatePayment,
    saveCharge,
    setTenancyStatus,
    removeTenancy,
    removePayment,
  } = useRentKhata(repository);

  const {
    invoicesByPeriod,
    creatingInvoicePeriod,
    invoiceError,
    clearInvoiceError,
    openOrCreateInvoice,
  } = useRentInvoices({
    selectedBalance,
    selectedCharges,
    calendarSystem,
    todayIso,
    saveCharge,
    invoiceRepository,
    senderProfileRepository,
  });

  const [partyInput, setPartyInput] = useState("");
  const [rentInput, setRentInput] = useState("");
  const [startInput, setStartInput] = useState(() =>
    formatShortEntryDate(todayIso, calendarSystem),
  );
  const prevCalendarRef = useRef<RentCalendarSystem>(calendarSystem);

  useEffect(() => {
    const prevCalendar = prevCalendarRef.current;
    if (prevCalendar === calendarSystem) {
      return;
    }
    prevCalendarRef.current = calendarSystem;
    setStartInput((current) => {
      const adIso = prevCalendar === "bs" ? parseBsDateToAdIso(current) : current.trim();
      return formatShortEntryDate(adIso ?? todayIso, calendarSystem);
    });
  }, [calendarSystem, todayIso]);
  const [noteInput, setNoteInput] = useState("");
  const [pendingDelete, setPendingDelete] = useState<RentPendingDelete | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const filterCounts = useMemo(() => computeFilterCounts(balances), [balances]);

  async function handleAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await addTenancy({
      partyName: partyInput,
      monthlyRentRaw: rentInput,
      startDateRaw: startInput,
      note: noteInput,
    });
    if (!ok) {
      return;
    }
    setPartyInput("");
    setRentInput("");
    setNoteInput("");
  }

  async function confirmDelete() {
    if (!pendingDelete) {
      return;
    }

    setIsDeleting(true);
    try {
      const ok =
        pendingDelete.kind === "tenancy"
          ? await removeTenancy(pendingDelete.id)
          : await removePayment(pendingDelete.id);
      if (ok) {
        setPendingDelete(null);
      }
    } finally {
      setIsDeleting(false);
    }
  }

  const headerDetail =
    totals.unpaid > 0
      ? `Unpaid ${formatCurrency(totals.unpaid, numberFormat)} · ${tenantLabel(totals.activeCount)}`
      : `${tenantLabel(totals.activeCount)} · All caught up`;

  return (
    <TooltipProvider delayDuration={150}>
      <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
        <header className="flex min-h-12 shrink-0 items-center justify-between gap-4 border-b border-border bg-background px-4 py-2">
          <div className="min-w-0">
            <h1 className="text-base font-semibold tracking-tight text-foreground">Rent khata</h1>
            <p className="text-[11px] text-muted-foreground">{headerDetail}</p>
          </div>
          <ButtonTooltip label="Export rent khata as CSV" side="bottom">
            <Button
              type="button"
              variant="outline"
              size="xs"
              className="h-7 gap-1"
              onClick={() => exportRentKhataCsv(tenancies, payments, charges)}
            >
              <Download className="size-3" aria-hidden="true" />
              Export CSV
            </Button>
          </ButtonTooltip>
        </header>

        {error && !selectedBalance ? (
          <p className="border-b border-border bg-destructive/10 px-4 py-2 text-xs text-destructive">
            {error}
          </p>
        ) : null}

        <LedgerAddBar onSubmit={(event) => void handleAdd(event)}>
          <LedgerAddField label="Tenant" htmlFor="rent-party" className="min-w-32 flex-1">
            <Input
              id="rent-party"
              value={partyInput}
              onChange={(event) => setPartyInput(event.target.value)}
              placeholder="e.g., Sita"
              required
              className="h-8 text-xs"
            />
          </LedgerAddField>
          <LedgerAddField label="Rent (NPR)" htmlFor="rent-monthly" className="w-28">
            <Input
              id="rent-monthly"
              inputMode="decimal"
              value={rentInput}
              onChange={(event) =>
                setRentInput(formatAmountInput(event.target.value, numberFormat))
              }
              placeholder="15,000"
              required
              className="h-8 font-mono text-xs tabular-nums"
            />
          </LedgerAddField>
          <LedgerAddField
            label={`Start (${calendarSystem.toUpperCase()})`}
            htmlFor="rent-start"
            className="w-28"
          >
            <Input
              id="rent-start"
              value={startInput}
              onChange={(event) => setStartInput(event.target.value)}
              required
              className="h-8 font-mono text-xs tabular-nums"
            />
          </LedgerAddField>
          <LedgerAddField label="Note" htmlFor="rent-note" className="min-w-28 flex-1">
            <Input
              id="rent-note"
              value={noteInput}
              onChange={(event) => setNoteInput(event.target.value)}
              placeholder="Optional"
              className="h-8 text-xs"
            />
          </LedgerAddField>
        </LedgerAddBar>

        <div
          role="tablist"
          aria-label="Rent khata filters"
          className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-border px-4"
        >
          {FILTER_TABS.map((tab) => {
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
                {tab.label} ({filterCounts[tab.id]})
              </button>
            );
          })}
        </div>

        <LedgerTable>
          <LedgerTableHead>
            <tr>
              <th className={cn(LEDGER_TH_CLASS, "w-32 px-4")}>Start</th>
              <th className={LEDGER_TH_CLASS}>Tenant</th>
              <th className={LEDGER_TH_CLASS}>Note</th>
              <th className={cn(LEDGER_TH_CLASS, "w-32 text-right")}>Rent</th>
              <th className={cn(LEDGER_TH_CLASS, "w-32 text-right")}>Unpaid</th>
              <th className={cn(LEDGER_TH_CLASS, "w-16 text-right")}> </th>
            </tr>
          </LedgerTableHead>
          <tbody>
            {visibleBalances.length === 0 ? (
              <LedgerTableEmpty colSpan={6} message={emptyMessage(filter)} />
            ) : (
              visibleBalances.map((balance, index) => (
                <TenantRow
                  key={balance.tenancy.id}
                  balance={balance}
                  selected={selectedId === balance.tenancy.id}
                  striped={index % 2 === 1}
                  calendarSystem={calendarSystem}
                  numberFormat={numberFormat}
                  onSelect={() => setSelectedId(balance.tenancy.id)}
                  onRequestDelete={() =>
                    setPendingDelete({
                      kind: "tenancy",
                      id: balance.tenancy.id,
                      label: balance.tenancy.partyName,
                    })
                  }
                />
              ))
            )}
          </tbody>
        </LedgerTable>

        <LedgerTableFooter
          left={tenantLabel(visibleBalances.length)}
          label="Unpaid"
          value={formatCurrency(totals.unpaid, numberFormat)}
          valueClassName={totals.unpaid > 0 ? "text-rose-600 dark:text-rose-400" : undefined}
        />

        <RentPersonSheet
          balance={selectedBalance}
          payments={selectedPayments}
          charges={selectedCharges}
          invoicesByPeriod={invoicesByPeriod}
          calendarSystem={calendarSystem}
          numberFormat={numberFormat}
          todayIso={todayIso}
          currentPeriod={currentPeriod}
          error={invoiceError ?? error}
          creatingInvoicePeriod={creatingInvoicePeriod}
          onOpenChange={(open) => {
            if (!open) {
              setSelectedId(null);
              clearInvoiceError();
              clearError();
            }
          }}
          onAddPayment={addPayment}
          onUpdatePayment={updatePayment}
          onSaveCharge={saveCharge}
          onOpenOrCreateInvoice={openOrCreateInvoice}
          onUpdateTenancy={updateTenancyDetails}
          onToggleEnded={() => {
            if (!selectedBalance) {
              return;
            }
            void setTenancyStatus(
              selectedBalance.tenancy,
              selectedBalance.tenancy.status !== "ended",
            );
          }}
          onRequestDeleteTenancy={() => {
            if (!selectedBalance) {
              return;
            }
            setPendingDelete({
              kind: "tenancy",
              id: selectedBalance.tenancy.id,
              label: selectedBalance.tenancy.partyName,
            });
          }}
          onRequestDeletePayment={(payment) =>
            setPendingDelete({
              kind: "payment",
              id: payment.id,
              label: payment.period,
            })
          }
        />

        <RentDeleteDialog
          pending={pendingDelete}
          isDeleting={isDeleting}
          onCancel={() => setPendingDelete(null)}
          onConfirm={() => void confirmDelete()}
        />
      </WorkspaceFrame>
    </TooltipProvider>
  );
}

function TenantRow({
  balance,
  selected,
  striped,
  calendarSystem,
  numberFormat,
  onSelect,
  onRequestDelete,
}: {
  balance: RentTenancyBalance;
  selected: boolean;
  striped: boolean;
  calendarSystem: RentCalendarSystem;
  numberFormat: CurrencyNumberFormat;
  onSelect: () => void;
  onRequestDelete: () => void;
}) {
  const { tenancy } = balance;
  return (
    <tr
      tabIndex={0}
      className={cn(
        "cursor-pointer border-b border-border transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset",
        striped && "bg-muted/15",
        selected && "bg-muted/40",
        tenancy.status === "ended" && "opacity-60",
      )}
      onClick={onSelect}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) {
          return;
        }
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect();
        }
      }}
    >
      <td
        className={cn(
          LEDGER_TD_CLASS,
          "px-4 font-mono font-medium text-muted-foreground tabular-nums",
        )}
      >
        {formatShortEntryDate(tenancy.startDate, calendarSystem)}
      </td>
      <td className={cn(LEDGER_TD_CLASS, "font-semibold text-foreground")}>{tenancy.partyName}</td>
      <td className={cn(LEDGER_TD_CLASS, "font-medium text-muted-foreground")}>
        {tenancy.note || "—"}
      </td>
      <td className={cn(LEDGER_TD_CLASS, "text-right font-mono tabular-nums")}>
        {formatCurrency(tenancy.monthlyRent, numberFormat)}
      </td>
      <td
        className={cn(
          LEDGER_TD_CLASS,
          "text-right font-mono font-bold tabular-nums",
          unpaidAmountClass(balance.unpaid),
        )}
      >
        {formatCurrency(balance.unpaid, numberFormat)}
      </td>
      <td className={LEDGER_TD_CLASS}>
        <div className="flex justify-end">
          <ButtonTooltip label="Delete tenant">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-label={`Delete ${tenancy.partyName}`}
              onClick={(event) => {
                event.stopPropagation();
                onRequestDelete();
              }}
            >
              <Trash2 className="size-3.5" aria-hidden="true" />
            </Button>
          </ButtonTooltip>
        </div>
      </td>
    </tr>
  );
}
