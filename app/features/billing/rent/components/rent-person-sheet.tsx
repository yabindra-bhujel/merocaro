import { type SubmitEvent, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Sheet, SheetContent } from "~/components/ui/sheet";
import { formatAmountInput, parseAmountInput, type CurrencyNumberFormat } from "~/lib/currency";
import { formatShortEntryDate, parseBsDateToAdIso } from "~/lib/nepali-date";
import { LedgerAddBar, LedgerAddField } from "~/shared/components/ledger-add-bar";

import type { BusinessDocument } from "../../invoicing/types";
import type { useRentKhata } from "../hooks/use-rent-khata";
import type { RentCharge, RentMonthBalance, RentPayment, RentTenancyBalance } from "../types";
import {
  formatRentPeriodLabel,
  listAdvancePeriods,
  remainingRentForPeriod,
  toCalendarRentPeriod,
  type RentCalendarSystem,
} from "../utils/rent-summary";
import { RentLedgerTable } from "./rent-ledger-table";
import { RentMonthlyBillCard, type RentBillField } from "./rent-monthly-bill-card";
import { RentTenancyHeader } from "./rent-tenancy-header";

function formatOptionalBillInput(
  amount: number | undefined,
  numberFormat: CurrencyNumberFormat,
): string {
  return amount && amount > 0 ? formatAmountInput(String(amount), numberFormat) : "";
}

function defaultPaymentPeriod(
  balance: RentTenancyBalance,
  payments: readonly RentPayment[],
  charges: readonly RentCharge[],
  currentPeriod: string,
  advancePeriods: readonly string[],
  calendarSystem: RentCalendarSystem,
): string {
  const unpaidMonth = balance.months.find((month) => month.kind === "due" && month.unpaid > 0);
  if (unpaidMonth) {
    return unpaidMonth.period;
  }
  const openAdvance = advancePeriods.find(
    (period) =>
      remainingRentForPeriod(
        balance.tenancy,
        payments,
        period,
        undefined,
        calendarSystem,
        charges,
      ) > 0,
  );
  return openAdvance ?? advancePeriods[0] ?? balance.duePeriods.at(-1) ?? currentPeriod;
}

function buildMonthOptions(
  balance: RentTenancyBalance,
  currentPeriod: string,
  advancePeriods: readonly string[],
): string[] {
  const periods = new Set(balance.duePeriods);
  periods.add(currentPeriod);
  for (const period of advancePeriods) {
    periods.add(period);
  }
  for (const month of balance.months) {
    periods.add(month.period);
  }
  return [...periods].sort();
}

function indexPaymentsByPeriod(
  payments: readonly RentPayment[],
  calendarSystem: RentCalendarSystem,
): Map<string, RentPayment[]> {
  const byPeriod = new Map<string, RentPayment[]>();
  for (const payment of payments) {
    const period = toCalendarRentPeriod(payment.period, calendarSystem);
    if (!period) {
      continue;
    }
    const bucket = byPeriod.get(period);
    if (bucket) {
      bucket.push(payment);
    } else {
      byPeriod.set(period, [payment]);
    }
  }
  return byPeriod;
}

function indexChargesByPeriod(
  charges: readonly RentCharge[],
  calendarSystem: RentCalendarSystem,
): Map<string, RentCharge> {
  const byPeriod = new Map<string, RentCharge>();
  for (const charge of charges) {
    const period = toCalendarRentPeriod(charge.period, calendarSystem);
    if (period) {
      byPeriod.set(period, charge);
    }
  }
  return byPeriod;
}

interface RentPersonSheetProps {
  balance: RentTenancyBalance | null;
  payments: ReturnType<typeof useRentKhata>["selectedPayments"];
  charges: ReturnType<typeof useRentKhata>["selectedCharges"];
  invoicesByPeriod: ReadonlyMap<string, BusinessDocument>;
  calendarSystem: RentCalendarSystem;
  numberFormat: CurrencyNumberFormat;
  todayIso: string;
  currentPeriod: string;
  error: string | null;
  creatingInvoicePeriod: string | null;
  onOpenChange: (open: boolean) => void;
  onAddPayment: ReturnType<typeof useRentKhata>["addPayment"];
  onUpdatePayment: ReturnType<typeof useRentKhata>["updatePayment"];
  onSaveCharge: ReturnType<typeof useRentKhata>["saveCharge"];
  onOpenOrCreateInvoice: (month: RentMonthBalance) => Promise<void>;
  onUpdateTenancy: ReturnType<typeof useRentKhata>["updateTenancyDetails"];
  onToggleEnded: () => void;
  onRequestDeleteTenancy: () => void;
  onRequestDeletePayment: (payment: { id: string; period: string }) => void;
}

export function RentPersonSheet({
  balance,
  payments,
  charges,
  invoicesByPeriod,
  calendarSystem,
  numberFormat,
  todayIso,
  currentPeriod,
  error,
  creatingInvoicePeriod,
  onOpenChange,
  onAddPayment,
  onUpdatePayment,
  onSaveCharge,
  onOpenOrCreateInvoice,
  onUpdateTenancy,
  onToggleEnded,
  onRequestDeleteTenancy,
  onRequestDeletePayment,
}: RentPersonSheetProps) {
  return (
    <Sheet open={balance !== null} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex h-full max-h-dvh flex-col gap-0 overflow-hidden p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-3xl"
      >
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch]">
          {balance ? (
            <RentPersonSheetBody
              key={balance.tenancy.id}
              balance={balance}
              payments={payments}
              charges={charges}
              invoicesByPeriod={invoicesByPeriod}
              calendarSystem={calendarSystem}
              numberFormat={numberFormat}
              todayIso={todayIso}
              currentPeriod={currentPeriod}
              error={error}
              creatingInvoicePeriod={creatingInvoicePeriod}
              onAddPayment={onAddPayment}
              onUpdatePayment={onUpdatePayment}
              onSaveCharge={onSaveCharge}
              onOpenOrCreateInvoice={onOpenOrCreateInvoice}
              onUpdateTenancy={onUpdateTenancy}
              onToggleEnded={onToggleEnded}
              onRequestDeleteTenancy={onRequestDeleteTenancy}
              onRequestDeletePayment={onRequestDeletePayment}
            />
          ) : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function RentPersonSheetBody({
  balance,
  payments,
  charges,
  invoicesByPeriod,
  calendarSystem,
  numberFormat,
  todayIso,
  currentPeriod,
  error,
  creatingInvoicePeriod,
  onAddPayment,
  onUpdatePayment,
  onSaveCharge,
  onOpenOrCreateInvoice,
  onUpdateTenancy,
  onToggleEnded,
  onRequestDeleteTenancy,
  onRequestDeletePayment,
}: Omit<RentPersonSheetProps, "balance" | "onOpenChange"> & { balance: RentTenancyBalance }) {
  const { tenancy } = balance;
  const advancePeriods = useMemo(
    () => listAdvancePeriods(tenancy, todayIso, calendarSystem),
    [calendarSystem, tenancy, todayIso],
  );
  const periods = useMemo(
    () => buildMonthOptions(balance, currentPeriod, advancePeriods),
    [advancePeriods, balance, currentPeriod],
  );
  const paymentsByPeriod = useMemo(
    () => indexPaymentsByPeriod(payments, calendarSystem),
    [calendarSystem, payments],
  );
  const chargesByPeriod = useMemo(
    () => indexChargesByPeriod(charges, calendarSystem),
    [calendarSystem, charges],
  );

  const [periodInput, setPeriodInput] = useState(() =>
    defaultPaymentPeriod(balance, payments, charges, currentPeriod, advancePeriods, calendarSystem),
  );
  const [amountInput, setAmountInput] = useState("");
  const [dateInput, setDateInput] = useState(() => formatShortEntryDate(todayIso, calendarSystem));
  const [noteInput, setNoteInput] = useState(() => chargesByPeriod.get(periodInput)?.note ?? "");
  const [electricityInput, setElectricityInput] = useState(() =>
    formatOptionalBillInput(chargesByPeriod.get(periodInput)?.electricity, numberFormat),
  );
  const [waterInput, setWaterInput] = useState(() =>
    formatOptionalBillInput(chargesByPeriod.get(periodInput)?.water, numberFormat),
  );
  const [otherInput, setOtherInput] = useState(() =>
    formatOptionalBillInput(chargesByPeriod.get(periodInput)?.other, numberFormat),
  );
  const [editingPaymentId, setEditingPaymentId] = useState<string | null>(null);
  const prevCalendarRef = useRef<RentCalendarSystem>(calendarSystem);

  useEffect(() => {
    const prevCalendar = prevCalendarRef.current;
    if (prevCalendar === calendarSystem) {
      return;
    }
    prevCalendarRef.current = calendarSystem;
    setDateInput((current) => {
      const adIso = prevCalendar === "bs" ? parseBsDateToAdIso(current) : current.trim();
      return formatShortEntryDate(adIso ?? todayIso, calendarSystem);
    });
  }, [calendarSystem, todayIso]);

  const existingCharge = chargesByPeriod.get(periodInput) ?? null;
  const electricityAmount = Math.max(0, parseAmountInput(electricityInput) ?? 0);
  const waterAmount = Math.max(0, parseAmountInput(waterInput) ?? 0);
  const otherAmount = Math.max(0, parseAmountInput(otherInput) ?? 0);
  const liveTotalDue = tenancy.monthlyRent + electricityAmount + waterAmount + otherAmount;
  const monthPaidSoFar = (paymentsByPeriod.get(periodInput) ?? []).reduce(
    (sum, payment) => sum + payment.amount,
    0,
  );
  const liveRemaining = Math.max(0, liveTotalDue - monthPaidSoFar);
  const hasBillExtras = electricityAmount > 0 || waterAmount > 0 || otherAmount > 0;
  const parsedAmountInput = parseAmountInput(amountInput);
  const hasPaymentInput = amountInput.trim().length > 0 && parsedAmountInput !== 0;

  async function recordPayment(period: string, amountRaw: string, note: string): Promise<boolean> {
    return onAddPayment({
      periodRaw: period,
      amountRaw,
      dateRaw: dateInput,
      note,
    });
  }

  function loadPeriodState(period: string) {
    const charge = chargesByPeriod.get(period);
    setPeriodInput(period);
    setElectricityInput(formatOptionalBillInput(charge?.electricity, numberFormat));
    setWaterInput(formatOptionalBillInput(charge?.water, numberFormat));
    setOtherInput(formatOptionalBillInput(charge?.other, numberFormat));
    setNoteInput(charge?.note ?? "");
    setAmountInput("");
  }

  function handleBillAmountChange(field: RentBillField, raw: string) {
    const formatted = formatAmountInput(raw, numberFormat);
    if (field === "electricity") {
      setElectricityInput(formatted);
    } else if (field === "water") {
      setWaterInput(formatted);
    } else {
      setOtherInput(formatted);
    }
  }

  async function handleSubmitEntry(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const shouldSaveBill = !hasPaymentInput || hasBillExtras || Boolean(existingCharge);
    if (shouldSaveBill) {
      const savedCharge = await onSaveCharge({
        periodRaw: periodInput,
        electricityRaw: electricityInput,
        waterRaw: waterInput,
        otherRaw: otherInput,
        note: noteInput,
      });
      if (!savedCharge) {
        return;
      }
    }
    if (!hasPaymentInput) {
      return;
    }

    const ok = await recordPayment(periodInput, amountInput, noteInput);
    if (!ok) {
      return;
    }
    const paidAmount = parsedAmountInput ?? 0;
    if (liveRemaining - paidAmount > 0) {
      setNoteInput("");
      setAmountInput("");
      return;
    }
    const nextUnpaid = balance.months.find(
      (month) => month.period !== periodInput && month.unpaid > 0,
    );
    if (nextUnpaid) {
      loadPeriodState(nextUnpaid.period);
      return;
    }
    const nextAdvance = advancePeriods.find(
      (period) =>
        period !== periodInput &&
        remainingRentForPeriod(tenancy, payments, period, undefined, calendarSystem, charges) > 0,
    );
    if (nextAdvance) {
      loadPeriodState(nextAdvance);
      return;
    }
    setNoteInput("");
    setAmountInput("");
  }

  async function markMonthPaid(month: RentMonthBalance) {
    const ok = await recordPayment(month.period, String(month.unpaid), "");
    if (ok) {
      loadPeriodState(month.period);
    }
  }

  function startPaymentEdit(payment: RentPayment) {
    const nextPeriod = toCalendarRentPeriod(payment.period, calendarSystem) || payment.period;
    const charge = chargesByPeriod.get(nextPeriod);
    setEditingPaymentId(payment.id);
    setPeriodInput(nextPeriod);
    setElectricityInput(formatOptionalBillInput(charge?.electricity, numberFormat));
    setWaterInput(formatOptionalBillInput(charge?.water, numberFormat));
    setOtherInput(formatOptionalBillInput(charge?.other, numberFormat));
    setAmountInput(formatAmountInput(String(payment.amount), numberFormat));
    setDateInput(formatShortEntryDate(payment.date, calendarSystem));
    setNoteInput(payment.note);
  }

  function cancelPaymentEdit() {
    setEditingPaymentId(null);
    const nextPeriod = defaultPaymentPeriod(
      balance,
      payments,
      charges,
      currentPeriod,
      advancePeriods,
      calendarSystem,
    );
    loadPeriodState(nextPeriod);
    setDateInput(formatShortEntryDate(todayIso, calendarSystem));
  }

  async function handleSavePayment(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingPaymentId) {
      return;
    }
    const ok = await onUpdatePayment(editingPaymentId, {
      periodRaw: periodInput,
      amountRaw: amountInput,
      dateRaw: dateInput,
      note: noteInput,
    });
    if (!ok) {
      return;
    }
    const savedAmount = parseAmountInput(amountInput) ?? 0;
    const available = remainingRentForPeriod(
      tenancy,
      payments,
      periodInput,
      editingPaymentId,
      calendarSystem,
      charges,
    );
    const nextRemaining = Math.max(0, available - savedAmount);
    const charge = chargesByPeriod.get(periodInput);
    setEditingPaymentId(null);
    setElectricityInput(formatOptionalBillInput(charge?.electricity, numberFormat));
    setWaterInput(formatOptionalBillInput(charge?.water, numberFormat));
    setOtherInput(formatOptionalBillInput(charge?.other, numberFormat));
    setNoteInput("");
    setDateInput(formatShortEntryDate(todayIso, calendarSystem));
    setAmountInput(nextRemaining > 0 ? formatAmountInput(String(nextRemaining), numberFormat) : "");
  }

  return (
    <>
      <RentTenancyHeader
        balance={balance}
        calendarSystem={calendarSystem}
        numberFormat={numberFormat}
        onUpdateTenancy={onUpdateTenancy}
        onToggleEnded={onToggleEnded}
        onRequestDeleteTenancy={onRequestDeleteTenancy}
      />

      {error ? (
        <p className="border-b border-border bg-destructive/10 px-4 py-2 text-xs text-destructive">
          {error}
        </p>
      ) : null}

      {editingPaymentId ? (
        <LedgerAddBar onSubmit={(event) => void handleSavePayment(event)} submitLabel="Save">
          <PaymentEditFields
            periods={periods}
            periodInput={periodInput}
            amountInput={amountInput}
            dateInput={dateInput}
            noteInput={noteInput}
            calendarSystem={calendarSystem}
            monthlyRent={tenancy.monthlyRent}
            numberFormat={numberFormat}
            onPeriodChange={setPeriodInput}
            onAmountChange={setAmountInput}
            onDateChange={setDateInput}
            onNoteChange={setNoteInput}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-8"
            onClick={cancelPaymentEdit}
          >
            Cancel
          </Button>
        </LedgerAddBar>
      ) : (
        <RentMonthlyBillCard
          periods={periods}
          periodInput={periodInput}
          dateInput={dateInput}
          noteInput={noteInput}
          monthlyRent={tenancy.monthlyRent}
          electricityInput={electricityInput}
          waterInput={waterInput}
          otherInput={otherInput}
          amountInput={amountInput}
          liveTotalDue={liveTotalDue}
          monthPaidSoFar={monthPaidSoFar}
          liveRemaining={liveRemaining}
          calendarSystem={calendarSystem}
          numberFormat={numberFormat}
          onSubmit={handleSubmitEntry}
          onPeriodChange={loadPeriodState}
          onDateChange={setDateInput}
          onNoteChange={setNoteInput}
          onBillAmountChange={handleBillAmountChange}
          onAmountChange={(value) => setAmountInput(formatAmountInput(value, numberFormat))}
        />
      )}

      <RentLedgerTable
        months={balance.months}
        paymentsByPeriod={paymentsByPeriod}
        invoicesByPeriod={invoicesByPeriod}
        calendarSystem={calendarSystem}
        numberFormat={numberFormat}
        creatingInvoicePeriod={creatingInvoicePeriod}
        onMarkPaid={markMonthPaid}
        onOpenOrCreateInvoice={onOpenOrCreateInvoice}
        onEditPayment={startPaymentEdit}
        onDeletePayment={onRequestDeletePayment}
      />
    </>
  );
}

function PaymentEditFields({
  periods,
  periodInput,
  amountInput,
  dateInput,
  noteInput,
  calendarSystem,
  monthlyRent,
  numberFormat,
  onPeriodChange,
  onAmountChange,
  onDateChange,
  onNoteChange,
}: {
  periods: readonly string[];
  periodInput: string;
  amountInput: string;
  dateInput: string;
  noteInput: string;
  calendarSystem: RentCalendarSystem;
  monthlyRent: number;
  numberFormat: CurrencyNumberFormat;
  onPeriodChange: (period: string) => void;
  onAmountChange: (value: string) => void;
  onDateChange: (value: string) => void;
  onNoteChange: (value: string) => void;
}) {
  return (
    <>
      <LedgerAddField label="Month" htmlFor="rent-period" className="w-40">
        <Select value={periodInput} onValueChange={onPeriodChange}>
          <SelectTrigger id="rent-period" size="sm" className="h-8 w-full text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent position="popper" align="start">
            {periods.map((period) => (
              <SelectItem key={period} value={period} className="text-xs">
                {formatRentPeriodLabel(period, calendarSystem)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </LedgerAddField>
      <LedgerAddField label="Amount (NPR)" htmlFor="rent-payment-amount" className="w-28">
        <Input
          id="rent-payment-amount"
          inputMode="decimal"
          value={amountInput}
          onChange={(event) => onAmountChange(formatAmountInput(event.target.value, numberFormat))}
          placeholder={String(monthlyRent)}
          className="h-8 font-mono tabular-nums md:text-xs"
        />
      </LedgerAddField>
      <LedgerAddField
        label={`Date (${calendarSystem.toUpperCase()})`}
        htmlFor="rent-payment-date"
        className="w-28"
      >
        <Input
          id="rent-payment-date"
          value={dateInput}
          onChange={(event) => onDateChange(event.target.value)}
          className="h-8 font-mono tabular-nums md:text-xs"
        />
      </LedgerAddField>
      <LedgerAddField label="Note" htmlFor="rent-payment-note" className="min-w-36 flex-1">
        <Input
          id="rent-payment-note"
          value={noteInput}
          onChange={(event) => onNoteChange(event.target.value)}
          placeholder="Cash, bank transfer…"
          className="h-8 md:text-xs"
        />
      </LedgerAddField>
    </>
  );
}
