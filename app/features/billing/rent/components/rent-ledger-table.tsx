import { FileCheck2, FileText, Pencil, Trash2 } from "lucide-react";

import { Button } from "~/components/ui/button";
import { formatCurrency, type CurrencyNumberFormat } from "~/lib/currency";
import { formatShortEntryDate } from "~/lib/nepali-date";
import { cn } from "~/lib/utils";
import { ButtonTooltip } from "~/shared/components/button-tooltip";
import {
  LEDGER_TD_CLASS,
  LEDGER_TH_CLASS,
  LedgerTableEmpty,
} from "~/shared/components/ledger-table";

import type { BusinessDocument } from "../../invoicing/types";
import type { RentMonthBalance, RentPayment } from "../types";
import { formatRentPeriodLabel, type RentCalendarSystem } from "../utils/rent-summary";
import { unpaidAmountClass } from "./rent-styles";

const EMPTY_PAYMENTS: readonly RentPayment[] = [];

function formatBillBreakdown(month: RentMonthBalance, numberFormat: CurrencyNumberFormat): string {
  const parts: string[] = [];
  if (month.electricity > 0) {
    parts.push(`Elec ${formatCurrency(month.electricity, numberFormat)}`);
  }
  if (month.water > 0) {
    parts.push(`Water ${formatCurrency(month.water, numberFormat)}`);
  }
  if (month.other > 0) {
    parts.push(`Other ${formatCurrency(month.other, numberFormat)}`);
  }
  return parts.join(" · ");
}

function formatInvoiceTooltip(existingInvoice: BusinessDocument | null): string {
  if (!existingInvoice) {
    return "Create invoice";
  }
  return existingInvoice.docNumber ? `Open invoice (${existingInvoice.docNumber})` : "Open invoice";
}

interface RentLedgerTableProps {
  months: readonly RentMonthBalance[];
  paymentsByPeriod: ReadonlyMap<string, readonly RentPayment[]>;
  invoicesByPeriod: ReadonlyMap<string, BusinessDocument>;
  calendarSystem: RentCalendarSystem;
  numberFormat: CurrencyNumberFormat;
  creatingInvoicePeriod: string | null;
  onMarkPaid: (month: RentMonthBalance) => Promise<void>;
  onOpenOrCreateInvoice: (month: RentMonthBalance) => Promise<void>;
  onEditPayment: (payment: RentPayment) => void;
  onDeletePayment: (payment: { id: string; period: string }) => void;
}

export function RentLedgerTable({
  months,
  paymentsByPeriod,
  invoicesByPeriod,
  calendarSystem,
  numberFormat,
  creatingInvoicePeriod,
  onMarkPaid,
  onOpenOrCreateInvoice,
  onEditPayment,
  onDeletePayment,
}: RentLedgerTableProps) {
  return (
    <>
      <div className="px-4 py-2 text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
        Ledger
      </div>
      <div className="w-full min-w-0 overflow-x-auto overscroll-x-contain [-webkit-overflow-scrolling:touch]">
        <table className="w-full min-w-[18rem] border-collapse text-left text-sm">
          <thead className="border-y border-border bg-muted/40 text-xs font-bold tracking-wide text-foreground/90 uppercase">
            <tr>
              <th className={cn(LEDGER_TH_CLASS, "px-2 sm:px-4")}>Month</th>
              <th className={cn(LEDGER_TH_CLASS, "hidden text-right sm:table-cell")}>Due</th>
              <th className={cn(LEDGER_TH_CLASS, "px-1.5 text-right sm:px-3")}>Paid</th>
              <th className={cn(LEDGER_TH_CLASS, "px-1.5 text-right sm:px-3")}>Unpaid</th>
              <th className={cn(LEDGER_TH_CLASS, "hidden sm:table-cell")}>Date</th>
              <th className={cn(LEDGER_TH_CLASS, "w-24 px-1.5 text-right sm:w-36 sm:px-4")}> </th>
            </tr>
          </thead>
          <tbody>
            {months.length === 0 ? (
              <LedgerTableEmpty colSpan={6} message="No rent due yet." />
            ) : (
              months.map((month, index) => (
                <MonthLedgerRow
                  key={month.period}
                  month={month}
                  index={index}
                  payments={paymentsByPeriod.get(month.period) ?? EMPTY_PAYMENTS}
                  existingInvoice={invoicesByPeriod.get(month.period) ?? null}
                  calendarSystem={calendarSystem}
                  numberFormat={numberFormat}
                  creatingInvoice={creatingInvoicePeriod === month.period}
                  onMarkPaid={onMarkPaid}
                  onOpenOrCreateInvoice={onOpenOrCreateInvoice}
                  onEditPayment={onEditPayment}
                  onDeletePayment={onDeletePayment}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

function MonthLedgerRow({
  month,
  index,
  payments,
  existingInvoice,
  calendarSystem,
  numberFormat,
  creatingInvoice,
  onMarkPaid,
  onOpenOrCreateInvoice,
  onEditPayment,
  onDeletePayment,
}: {
  month: RentMonthBalance;
  index: number;
  payments: readonly RentPayment[];
  existingInvoice: BusinessDocument | null;
  calendarSystem: RentCalendarSystem;
  numberFormat: CurrencyNumberFormat;
  creatingInvoice: boolean;
  onMarkPaid: (month: RentMonthBalance) => Promise<void>;
  onOpenOrCreateInvoice: (month: RentMonthBalance) => Promise<void>;
  onEditPayment: (payment: RentPayment) => void;
  onDeletePayment: (payment: { id: string; period: string }) => void;
}) {
  const monthLabel = formatRentPeriodLabel(month.period, calendarSystem);
  const billBreakdown = formatBillBreakdown(month, numberFormat);
  const paymentDates =
    payments.length === 0
      ? "—"
      : payments.map((payment) => formatShortEntryDate(payment.date, calendarSystem)).join(", ");
  const invoiceTooltip = formatInvoiceTooltip(existingInvoice);
  const invoiceAriaLabel = existingInvoice
    ? `Open invoice for ${monthLabel}`
    : `Create invoice for ${monthLabel}`;

  return (
    <tr className={cn("border-b border-border", index % 2 === 1 && "bg-muted/15")}>
      <td className={cn(LEDGER_TD_CLASS, "px-2 font-medium sm:px-4")}>
        <div>{monthLabel}</div>
        <div className="font-mono text-[11px] font-normal text-muted-foreground tabular-nums sm:hidden">
          {paymentDates}
        </div>
        {billBreakdown ? (
          <div className="text-[11px] font-normal text-muted-foreground sm:hidden">
            {billBreakdown}
          </div>
        ) : null}
      </td>
      <td
        className={cn(
          LEDGER_TD_CLASS,
          "hidden text-right font-mono whitespace-nowrap tabular-nums sm:table-cell",
        )}
      >
        <div>{formatCurrency(month.due, numberFormat)}</div>
        {billBreakdown ? (
          <div className="font-sans text-[11px] text-muted-foreground" title={month.chargeNote}>
            {billBreakdown}
          </div>
        ) : null}
      </td>
      <td
        className={cn(
          LEDGER_TD_CLASS,
          "px-1.5 text-right font-mono text-xs whitespace-nowrap tabular-nums sm:px-3 sm:text-sm",
        )}
      >
        {formatCurrency(month.paid, numberFormat)}
      </td>
      <td
        className={cn(
          LEDGER_TD_CLASS,
          "px-1.5 text-right font-mono text-xs font-bold whitespace-nowrap tabular-nums sm:px-3 sm:text-sm",
          unpaidAmountClass(month.unpaid),
        )}
      >
        {formatCurrency(month.unpaid, numberFormat)}
      </td>
      <td
        className={cn(
          LEDGER_TD_CLASS,
          "hidden font-mono text-muted-foreground tabular-nums sm:table-cell",
        )}
      >
        {paymentDates}
      </td>
      <td className={cn(LEDGER_TD_CLASS, "px-1.5 sm:px-4")}>
        <div className="flex flex-wrap items-center justify-end gap-0.5 sm:flex-nowrap">
          <MonthStatus month={month} monthLabel={monthLabel} onMarkPaid={onMarkPaid} />
          <ButtonTooltip label={invoiceTooltip}>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="size-6 sm:size-7"
              aria-label={invoiceAriaLabel}
              disabled={creatingInvoice}
              onClick={() => void onOpenOrCreateInvoice(month)}
            >
              {existingInvoice ? (
                <FileCheck2
                  className="size-3.5 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <FileText className="size-3.5" aria-hidden="true" />
              )}
            </Button>
          </ButtonTooltip>
          {payments.map((payment) => (
            <PaymentRowActions
              key={payment.id}
              payment={payment}
              monthLabel={monthLabel}
              calendarSystem={calendarSystem}
              onEditPayment={onEditPayment}
              onDeletePayment={onDeletePayment}
            />
          ))}
        </div>
      </td>
    </tr>
  );
}

function MonthStatus({
  month,
  monthLabel,
  onMarkPaid,
}: {
  month: RentMonthBalance;
  monthLabel: string;
  onMarkPaid: (month: RentMonthBalance) => Promise<void>;
}) {
  if (month.kind === "advance") {
    return <span className="text-[11px] text-muted-foreground">Advance</span>;
  }
  if (month.unpaid > 0) {
    return (
      <ButtonTooltip label="Mark month as paid">
        <Button
          type="button"
          variant="outline"
          size="xs"
          className="h-7"
          aria-label={`Mark ${monthLabel} paid`}
          onClick={() => void onMarkPaid(month)}
        >
          Paid
        </Button>
      </ButtonTooltip>
    );
  }
  return <span className="text-[11px] text-muted-foreground">Paid</span>;
}

function PaymentRowActions({
  payment,
  monthLabel,
  calendarSystem,
  onEditPayment,
  onDeletePayment,
}: {
  payment: RentPayment;
  monthLabel: string;
  calendarSystem: RentCalendarSystem;
  onEditPayment: (payment: RentPayment) => void;
  onDeletePayment: (payment: { id: string; period: string }) => void;
}) {
  const paymentDate = formatShortEntryDate(payment.date, calendarSystem);
  return (
    <span className="flex">
      <ButtonTooltip label="Edit payment">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-6 sm:size-7"
          aria-label={`Edit payment for ${monthLabel} on ${paymentDate}`}
          onClick={() => onEditPayment(payment)}
        >
          <Pencil className="size-3.5" aria-hidden="true" />
        </Button>
      </ButtonTooltip>
      <ButtonTooltip label="Delete payment">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="size-6 sm:size-7"
          aria-label={`Delete payment for ${monthLabel} on ${paymentDate}`}
          onClick={() =>
            onDeletePayment({
              id: payment.id,
              period: monthLabel,
            })
          }
        >
          <Trash2 className="size-3.5" aria-hidden="true" />
        </Button>
      </ButtonTooltip>
    </span>
  );
}
