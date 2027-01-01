import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { subscribeToPreferences } from "~/lib/preferences";

import { readSavedNumberFormat } from "~/lib/currency";
import { getLocalTodayIso, readSavedCalendarSystem } from "~/lib/nepali-date";
import type { RentRepository } from "../data/rent-repository";
import { createSqliteRentRepository } from "../data/sqlite-rent-repository";
import type { RentCharge, RentPayment, RentTenancy, RentTenancyBalance } from "../types";
import {
  type AddRentPaymentDraft,
  type AddRentTenancyDraft,
  type SaveRentChargeDraft,
  parseChargeDraft,
  parsePaymentDraft,
  parseTenancyDraft,
} from "../utils/rent-draft-validation";
import {
  calculateRentBalances,
  calculateRentTotals,
  rentPeriodFromAdDate,
  toCalendarRentPeriod,
} from "../utils/rent-summary";

export type RentFilter = "all" | "unpaid" | "ended";

let cachedDefaultRepository: RentRepository | null = null;

function getDefaultRepository(): RentRepository {
  if (!cachedDefaultRepository) {
    cachedDefaultRepository = createSqliteRentRepository();
  }
  return cachedDefaultRepository;
}

export function useRentKhata(repository?: RentRepository) {
  const activeRepository = repository ?? getDefaultRepository();
  const [todayIso] = useState(() => getLocalTodayIso());
  const [calendarSystem, setCalendarSystem] = useState(() => readSavedCalendarSystem());
  const [numberFormat, setNumberFormat] = useState(() => readSavedNumberFormat());
  const [tenancies, setTenancies] = useState<RentTenancy[]>([]);
  const [payments, setPayments] = useState<RentPayment[]>([]);
  const [charges, setCharges] = useState<RentCharge[]>([]);
  // Kept in sync immediately on charge mutations so sequential saveCharge + addPayment
  // calls in the same event tick validate against the latest utility bill amounts.
  const chargesRef = useRef<RentCharge[]>([]);
  const [filter, setFilter] = useState<RentFilter>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return subscribeToPreferences(() => {
      setCalendarSystem(readSavedCalendarSystem());
      setNumberFormat(readSavedNumberFormat());
    });
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([
      activeRepository.listTenancies(),
      activeRepository.listPayments(),
      activeRepository.listCharges(),
    ])
      .then(([loadedTenancies, loadedPayments, loadedCharges]) => {
        if (!active) {
          return;
        }
        setTenancies(loadedTenancies);
        setPayments(loadedPayments);
        chargesRef.current = loadedCharges;
        setCharges(loadedCharges);
      })
      .catch(() => {
        if (active) {
          setError("Could not load rent khata.");
        }
      });
    return () => {
      active = false;
    };
  }, [activeRepository]);

  const balances = useMemo(
    () => calculateRentBalances(tenancies, payments, todayIso, calendarSystem, charges),
    [calendarSystem, charges, tenancies, payments, todayIso],
  );
  const totals = useMemo(() => calculateRentTotals(balances), [balances]);

  const visibleBalances = useMemo(() => {
    if (filter === "unpaid") {
      return balances.filter((balance) => balance.unpaid > 0);
    }
    if (filter === "ended") {
      return balances.filter((balance) => balance.tenancy.status === "ended");
    }
    return balances;
  }, [balances, filter]);

  const selectedBalance = useMemo<RentTenancyBalance | null>(() => {
    if (!selectedId) {
      return null;
    }
    return balances.find((balance) => balance.tenancy.id === selectedId) ?? null;
  }, [balances, selectedId]);

  const selectedPayments = useMemo(() => {
    if (!selectedId) {
      return [];
    }
    return payments.filter((payment) => payment.tenancyId === selectedId);
  }, [payments, selectedId]);

  const selectedCharges = useMemo(() => {
    if (!selectedId) {
      return [];
    }
    return charges.filter((charge) => charge.tenancyId === selectedId);
  }, [charges, selectedId]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const addTenancy = useCallback(
    async (draft: AddRentTenancyDraft): Promise<boolean> => {
      const parsed = parseTenancyDraft(draft, calendarSystem);
      if (!parsed.ok) {
        setError(parsed.error);
        return false;
      }

      try {
        setError(null);
        const created = await activeRepository.createTenancy(parsed.value);
        setTenancies((prev) => [created, ...prev]);
        return true;
      } catch {
        setError("Could not save tenancy.");
        return false;
      }
    },
    [activeRepository, calendarSystem],
  );

  const updateTenancyDetails = useCallback(
    async (id: string, draft: AddRentTenancyDraft): Promise<boolean> => {
      const parsed = parseTenancyDraft(draft, calendarSystem);
      if (!parsed.ok) {
        setError(parsed.error);
        return false;
      }

      try {
        setError(null);
        const updated = await activeRepository.updateTenancy(id, parsed.value);
        setTenancies((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        return true;
      } catch {
        setError("Could not update tenancy.");
        return false;
      }
    },
    [activeRepository, calendarSystem],
  );

  const addPayment = useCallback(
    async (draft: AddRentPaymentDraft): Promise<boolean> => {
      const tenancy = tenancies.find((item) => item.id === selectedId);
      if (!tenancy) {
        setError("Select a tenant to record a payment.");
        return false;
      }

      const parsed = parsePaymentDraft(
        draft,
        calendarSystem,
        tenancy,
        payments,
        chargesRef.current,
      );
      if (!parsed.ok) {
        setError(parsed.error);
        return false;
      }

      try {
        setError(null);
        const created = await activeRepository.createPayment({
          tenancyId: tenancy.id,
          ...parsed.value,
        });
        setPayments((prev) => [created, ...prev]);
        return true;
      } catch {
        setError("Could not save payment.");
        return false;
      }
    },
    [activeRepository, calendarSystem, payments, selectedId, tenancies],
  );

  const updatePayment = useCallback(
    async (id: string, draft: AddRentPaymentDraft): Promise<boolean> => {
      const payment = payments.find((item) => item.id === id);
      const tenancy = tenancies.find((item) => item.id === payment?.tenancyId);
      if (!payment || !tenancy) {
        setError("Could not update payment.");
        return false;
      }

      const parsed = parsePaymentDraft(
        draft,
        calendarSystem,
        tenancy,
        payments,
        chargesRef.current,
        id,
      );
      if (!parsed.ok) {
        setError(parsed.error);
        return false;
      }

      try {
        setError(null);
        const updated = await activeRepository.updatePayment(id, parsed.value);
        setPayments((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
        return true;
      } catch {
        setError("Could not update payment.");
        return false;
      }
    },
    [activeRepository, calendarSystem, payments, tenancies],
  );

  const saveCharge = useCallback(
    async (draft: SaveRentChargeDraft): Promise<boolean> => {
      const tenancy = tenancies.find((item) => item.id === selectedId);
      if (!tenancy) {
        setError("Select a tenant to save bills.");
        return false;
      }

      const parsed = parseChargeDraft(draft, calendarSystem, tenancy);
      if (!parsed.ok) {
        setError(parsed.error);
        return false;
      }

      const matching = chargesRef.current.filter(
        (charge) =>
          charge.tenancyId === tenancy.id &&
          toCalendarRentPeriod(charge.period, calendarSystem) === parsed.value.period,
      );

      try {
        setError(null);
        const saved = await activeRepository.upsertCharge({
          tenancyId: tenancy.id,
          ...parsed.value,
          ...(draft.invoiceId !== undefined ? { invoiceId: draft.invoiceId } : {}),
        });
        const stale = matching.filter(
          (item) => item.id !== saved.id && item.period !== parsed.value.period,
        );
        const staleIds = new Set<string>();
        for (const existing of stale) {
          await activeRepository.removeCharge(existing.id);
          staleIds.add(existing.id);
        }
        const next = [
          ...chargesRef.current.filter((item) => !staleIds.has(item.id) && item.id !== saved.id),
          saved,
        ];
        chargesRef.current = next;
        setCharges(next);
        return true;
      } catch {
        setError("Could not save bills.");
        return false;
      }
    },
    [activeRepository, calendarSystem, selectedId, tenancies],
  );

  const setTenancyStatus = useCallback(
    async (tenancy: RentTenancy, ended: boolean): Promise<void> => {
      try {
        setError(null);
        const updated = await activeRepository.updateTenancy(tenancy.id, {
          status: ended ? "ended" : "active",
          endedOn: ended ? todayIso : null,
        });
        setTenancies((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      } catch {
        setError("Could not update tenancy.");
      }
    },
    [activeRepository, todayIso],
  );

  const removeTenancy = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        setError(null);
        await activeRepository.removeTenancy(id);
        setTenancies((prev) => prev.filter((item) => item.id !== id));
        setPayments((prev) => prev.filter((payment) => payment.tenancyId !== id));
        const nextCharges = chargesRef.current.filter((charge) => charge.tenancyId !== id);
        chargesRef.current = nextCharges;
        setCharges(nextCharges);
        setSelectedId((current) => (current === id ? null : current));
        return true;
      } catch {
        setError("Could not delete this person.");
        return false;
      }
    },
    [activeRepository],
  );

  const removePayment = useCallback(
    async (id: string): Promise<boolean> => {
      try {
        setError(null);
        await activeRepository.removePayment(id);
        setPayments((prev) => prev.filter((payment) => payment.id !== id));
        return true;
      } catch {
        setError("Could not delete payment.");
        return false;
      }
    },
    [activeRepository],
  );

  return {
    todayIso,
    currentPeriod: rentPeriodFromAdDate(todayIso, calendarSystem),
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
  };
}
