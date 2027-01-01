import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";

import type { InvoiceRepository } from "../../invoicing/data/invoice-repository";
import type { InvoiceSenderProfileRepository } from "../../invoicing/data/invoice-sender-profile-repository";
import { createSqliteInvoiceRepository } from "../../invoicing/data/sqlite-invoice-repository";
import type { BusinessDocument } from "../../invoicing/types";

import type { RentCharge, RentMonthBalance, RentTenancyBalance } from "../types";
import type { SaveRentChargeDraft } from "../utils/rent-draft-validation";
import { createRentMonthInvoice, indexRentInvoicesByPeriod } from "../utils/rent-invoice";
import type { RentCalendarSystem } from "../utils/rent-summary";

interface UseRentInvoicesParams {
  selectedBalance: RentTenancyBalance | null;
  selectedCharges: readonly RentCharge[];
  calendarSystem: RentCalendarSystem;
  todayIso: string;
  saveCharge: (draft: SaveRentChargeDraft) => Promise<boolean>;
  invoiceRepository?: InvoiceRepository;
  senderProfileRepository?: InvoiceSenderProfileRepository;
}

export function useRentInvoices({
  selectedBalance,
  selectedCharges,
  calendarSystem,
  todayIso,
  saveCharge,
  invoiceRepository,
  senderProfileRepository,
}: UseRentInvoicesParams) {
  const navigate = useNavigate();
  const [invoices, setInvoices] = useState<BusinessDocument[]>([]);
  const [creatingInvoicePeriod, setCreatingInvoicePeriod] = useState<string | null>(null);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);

  useEffect(() => {
    if (!invoiceRepository && typeof Worker === "undefined") {
      return;
    }
    let active = true;
    const repo = invoiceRepository ?? createSqliteInvoiceRepository();
    repo
      .list()
      .then((loaded) => {
        if (active) {
          setInvoices(loaded);
        }
      })
      .catch((err) => {
        if (!active) {
          return;
        }
        console.warn("Could not load invoices for rent khata.", err);
        setInvoiceError("Could not load existing invoices.");
      });
    return () => {
      active = false;
    };
  }, [invoiceRepository]);

  const invoicesByPeriod = useMemo(() => {
    if (!selectedBalance) {
      return new Map<string, BusinessDocument>();
    }
    return indexRentInvoicesByPeriod({
      tenancy: selectedBalance.tenancy,
      months: selectedBalance.months,
      calendarSystem,
      invoices,
      charges: selectedCharges,
    });
  }, [calendarSystem, invoices, selectedBalance, selectedCharges]);

  const openOrCreateInvoice = useCallback(
    async (month: RentMonthBalance) => {
      if (!selectedBalance || creatingInvoicePeriod) {
        return;
      }
      const existing = invoicesByPeriod.get(month.period);
      if (existing) {
        navigate(`/invoices/${existing.id}`);
        return;
      }

      setCreatingInvoicePeriod(month.period);
      setInvoiceError(null);
      try {
        const created = await createRentMonthInvoice({
          tenancy: selectedBalance.tenancy,
          month,
          calendarSystem,
          issueDate: todayIso,
          charges: selectedCharges,
          invoiceRepository,
          senderProfileRepository,
        });
        setInvoices((prev) =>
          prev.some((doc) => doc.id === created.id) ? prev : [created, ...prev],
        );
        if (month.kind === "due") {
          const linked = await saveCharge({
            periodRaw: month.period,
            electricityRaw: String(month.electricity),
            waterRaw: String(month.water),
            otherRaw: String(month.other),
            note: month.chargeNote,
            invoiceId: created.id,
          });
          if (!linked) {
            setInvoiceError("Invoice created, but could not link it to this month.");
            return;
          }
        }
        navigate(`/invoices/${created.id}`);
      } catch (err) {
        console.error(err);
        setInvoiceError("Could not create invoice.");
      } finally {
        setCreatingInvoicePeriod(null);
      }
    },
    [
      calendarSystem,
      creatingInvoicePeriod,
      invoiceRepository,
      invoicesByPeriod,
      navigate,
      saveCharge,
      selectedBalance,
      selectedCharges,
      senderProfileRepository,
      todayIso,
    ],
  );

  const clearInvoiceError = useCallback(() => {
    setInvoiceError(null);
  }, []);

  return {
    invoicesByPeriod,
    creatingInvoicePeriod,
    invoiceError,
    clearInvoiceError,
    openOrCreateInvoice,
  };
}
