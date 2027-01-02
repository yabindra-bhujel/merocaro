import { type SubmitEvent, useState } from "react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { SheetDescription, SheetHeader, SheetTitle } from "~/components/ui/sheet";
import { formatAmountInput, formatCurrency, type CurrencyNumberFormat } from "~/lib/currency";
import { formatShortEntryDate } from "~/lib/nepali-date";
import { ButtonTooltip } from "~/shared/components/button-tooltip";
import { LedgerAddField } from "~/shared/components/ledger-add-bar";
import type { useRentKhata } from "../hooks/use-rent-khata";
import type { RentTenancyBalance } from "../types";
import type { RentCalendarSystem } from "../utils/rent-summary";

interface RentTenancyHeaderProps {
  balance: RentTenancyBalance;
  calendarSystem: RentCalendarSystem;
  numberFormat: CurrencyNumberFormat;
  onUpdateTenancy: ReturnType<typeof useRentKhata>["updateTenancyDetails"];
  onToggleEnded: () => void;
  onRequestDeleteTenancy: () => void;
}

export function RentTenancyHeader({
  balance,
  calendarSystem,
  numberFormat,
  onUpdateTenancy,
  onToggleEnded,
  onRequestDeleteTenancy,
}: RentTenancyHeaderProps) {
  const { tenancy } = balance;
  const [editing, setEditing] = useState(false);
  const [partyInput, setPartyInput] = useState(tenancy.partyName);
  const [rentInput, setRentInput] = useState(() =>
    formatAmountInput(String(tenancy.monthlyRent), numberFormat),
  );
  const [startInput, setStartInput] = useState(() =>
    formatShortEntryDate(tenancy.startDate, calendarSystem),
  );
  const [noteInput, setNoteInput] = useState(tenancy.note);

  async function handleSave(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const ok = await onUpdateTenancy(tenancy.id, {
      partyName: partyInput,
      monthlyRentRaw: rentInput,
      startDateRaw: startInput,
      dueDayRaw: String(tenancy.dueDay),
      note: noteInput,
    });
    if (ok) {
      setEditing(false);
    }
  }

  function startEdit() {
    setPartyInput(tenancy.partyName);
    setRentInput(formatAmountInput(String(tenancy.monthlyRent), numberFormat));
    setStartInput(formatShortEntryDate(tenancy.startDate, calendarSystem));
    setNoteInput(tenancy.note);
    setEditing(true);
  }

  return (
    <SheetHeader className="border-b border-border pr-12">
      {editing ? (
        <form className="flex flex-col gap-2" onSubmit={(event) => void handleSave(event)}>
          <SheetTitle>Edit tenant</SheetTitle>
          <SheetDescription>Update the tenant, rent, start date, or note.</SheetDescription>
          <div className="flex flex-wrap items-end gap-2 pt-1">
            <LedgerAddField label="Tenant" htmlFor="rent-edit-party" className="min-w-32 flex-1">
              <Input
                id="rent-edit-party"
                value={partyInput}
                onChange={(event) => setPartyInput(event.target.value)}
                className="h-8 md:text-xs"
              />
            </LedgerAddField>
            <LedgerAddField label="Rent (NPR)" htmlFor="rent-edit-monthly" className="w-28">
              <Input
                id="rent-edit-monthly"
                inputMode="decimal"
                value={rentInput}
                onChange={(event) =>
                  setRentInput(formatAmountInput(event.target.value, numberFormat))
                }
                className="h-8 font-mono tabular-nums md:text-xs"
              />
            </LedgerAddField>
            <LedgerAddField
              label={`Start (${calendarSystem.toUpperCase()})`}
              htmlFor="rent-edit-start"
              className="w-28"
            >
              <Input
                id="rent-edit-start"
                value={startInput}
                onChange={(event) => setStartInput(event.target.value)}
                className="h-8 font-mono tabular-nums md:text-xs"
              />
            </LedgerAddField>
            <LedgerAddField label="Note" htmlFor="rent-edit-note" className="min-w-28 flex-1">
              <Input
                id="rent-edit-note"
                value={noteInput}
                onChange={(event) => setNoteInput(event.target.value)}
                className="h-8 md:text-xs"
              />
            </LedgerAddField>
          </div>
          <div className="flex flex-wrap items-center gap-1">
            <Button type="submit" size="xs" className="h-7">
              Save
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              className="h-7"
              onClick={() => setEditing(false)}
            >
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <>
          <SheetTitle>{tenancy.partyName}</SheetTitle>
          <SheetDescription>
            Started {formatShortEntryDate(tenancy.startDate, calendarSystem)} ·{" "}
            {formatCurrency(tenancy.monthlyRent, numberFormat)} / month · Received{" "}
            {formatCurrency(balance.received, numberFormat)}
            {balance.unpaid > 0
              ? ` · ${formatCurrency(balance.unpaid, numberFormat)} unpaid`
              : " · Paid up"}
            {balance.advance > 0
              ? ` · ${formatCurrency(balance.advance, numberFormat)} advance`
              : ""}
            {tenancy.note ? ` · ${tenancy.note}` : ""}
          </SheetDescription>
          <div className="flex flex-wrap items-center gap-1 pt-2">
            <ButtonTooltip label="Edit tenant">
              <Button type="button" variant="outline" size="xs" className="h-7" onClick={startEdit}>
                Edit
              </Button>
            </ButtonTooltip>
            <ButtonTooltip label={tenancy.status === "ended" ? "Reopen tenancy" : "End tenancy"}>
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7"
                onClick={onToggleEnded}
              >
                {tenancy.status === "ended" ? "Reopen" : "End"}
              </Button>
            </ButtonTooltip>
            <ButtonTooltip label="Delete tenant">
              <Button
                type="button"
                variant="outline"
                size="xs"
                className="h-7"
                onClick={onRequestDeleteTenancy}
              >
                Delete
              </Button>
            </ButtonTooltip>
          </div>
        </>
      )}
    </SheetHeader>
  );
}
