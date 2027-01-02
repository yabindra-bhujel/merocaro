import { useCallback, useEffect, useMemo, useState } from "react";

import type { InvoiceRepository } from "~/features/billing/invoicing/data/invoice-repository";
import { createSqliteInvoiceRepository } from "~/features/billing/invoicing/data/sqlite-invoice-repository";
import type { BusinessDocument } from "~/features/billing/invoicing/types";
import type { RentRepository } from "~/features/billing/rent/data/rent-repository";
import { createSqliteRentRepository } from "~/features/billing/rent/data/sqlite-rent-repository";
import type { RentCharge, RentPayment, RentTenancy } from "~/features/billing/rent/types";
import type { RecurringRepository } from "~/features/finance/budget/recurring/data/recurring-repository";
import { createSqliteRecurringRepository } from "~/features/finance/budget/recurring/data/sqlite-recurring-repository";
import type { RecurringItem } from "~/features/finance/budget/recurring/types";
import { readSavedNumberFormat, type CurrencyNumberFormat } from "~/lib/currency";
import { subscribeToPreferences } from "~/lib/preferences";

import type { CalendarEventRepository } from "../data/calendar-event-repository";
import { createSqliteCalendarEventRepository } from "../data/sqlite-calendar-event-repository";
import type { CalendarEvent, CalendarEventInput } from "../types";
import type { CalendarOverlaySources } from "../utils/calendar-overlays";

export interface CalendarDataRepositories {
  recurringRepository?: RecurringRepository;
  invoiceRepository?: InvoiceRepository;
  rentRepository?: RentRepository;
  eventRepository?: CalendarEventRepository;
}

let cachedRecurringRepo: RecurringRepository | null = null;
let cachedInvoiceRepo: InvoiceRepository | null = null;
let cachedRentRepo: RentRepository | null = null;
let cachedEventRepo: CalendarEventRepository | null = null;

function canUseDefaultWorkerDatabase(): boolean {
  return typeof window !== "undefined" && typeof Worker !== "undefined";
}

function getDefaultRecurringRepository(): RecurringRepository {
  if (!cachedRecurringRepo) {
    cachedRecurringRepo = createSqliteRecurringRepository();
  }
  return cachedRecurringRepo;
}

function getDefaultInvoiceRepository(): InvoiceRepository {
  if (!cachedInvoiceRepo) {
    cachedInvoiceRepo = createSqliteInvoiceRepository();
  }
  return cachedInvoiceRepo;
}

function getDefaultRentRepository(): RentRepository {
  if (!cachedRentRepo) {
    cachedRentRepo = createSqliteRentRepository();
  }
  return cachedRentRepo;
}

function getDefaultEventRepository(): CalendarEventRepository {
  if (!cachedEventRepo) {
    cachedEventRepo = createSqliteCalendarEventRepository();
  }
  return cachedEventRepo;
}

function sortEvents(events: readonly CalendarEvent[]): CalendarEvent[] {
  return [...events].sort(
    (a, b) => a.month - b.month || a.day - b.day || a.title.localeCompare(b.title),
  );
}

export function useCalendarData(
  visiblePeriodKeys: readonly string[],
  repositories: CalendarDataRepositories = {},
) {
  const hasExplicitRepo = Boolean(
    repositories.recurringRepository ||
    repositories.invoiceRepository ||
    repositories.rentRepository ||
    repositories.eventRepository,
  );
  const workerAvailable = canUseDefaultWorkerDatabase();

  const recurringRepo = useMemo(
    () =>
      repositories.recurringRepository ??
      (workerAvailable ? getDefaultRecurringRepository() : null),
    [repositories.recurringRepository, workerAvailable],
  );
  const invoiceRepo = useMemo(
    () =>
      repositories.invoiceRepository ?? (workerAvailable ? getDefaultInvoiceRepository() : null),
    [repositories.invoiceRepository, workerAvailable],
  );
  const rentRepo = useMemo(
    () => repositories.rentRepository ?? (workerAvailable ? getDefaultRentRepository() : null),
    [repositories.rentRepository, workerAvailable],
  );
  const eventRepo = useMemo(
    () => repositories.eventRepository ?? (workerAvailable ? getDefaultEventRepository() : null),
    [repositories.eventRepository, workerAvailable],
  );

  const [numberFormat, setNumberFormat] = useState<CurrencyNumberFormat>(() =>
    readSavedNumberFormat(),
  );
  const [recurringItems, setRecurringItems] = useState<RecurringItem[]>([]);
  const [recurringAppliedByPeriod, setRecurringAppliedByPeriod] = useState<
    Record<string, ReadonlySet<string>>
  >({});
  const [documents, setDocuments] = useState<BusinessDocument[]>([]);
  const [rentTenancies, setRentTenancies] = useState<RentTenancy[]>([]);
  const [rentPayments, setRentPayments] = useState<RentPayment[]>([]);
  const [rentCharges, setRentCharges] = useState<RentCharge[]>([]);
  const [personalEvents, setPersonalEvents] = useState<CalendarEvent[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return subscribeToPreferences(() => {
      setNumberFormat(readSavedNumberFormat());
    });
  }, []);

  useEffect(() => {
    if (!hasExplicitRepo && !workerAvailable) {
      return;
    }

    let active = true;

    async function load() {
      const [recurringRes, invoiceRes, rentRes, eventsRes] = await Promise.allSettled([
        recurringRepo ? recurringRepo.listItems() : Promise.resolve([]),
        invoiceRepo ? invoiceRepo.list() : Promise.resolve([]),
        rentRepo
          ? Promise.all([rentRepo.listTenancies(), rentRepo.listPayments(), rentRepo.listCharges()])
          : Promise.resolve([[], [], []] as [RentTenancy[], RentPayment[], RentCharge[]]),
        eventRepo ? eventRepo.listEvents() : Promise.resolve([]),
      ]);

      if (!active) {
        return;
      }

      setRecurringItems(recurringRes.status === "fulfilled" ? recurringRes.value : []);
      setDocuments(invoiceRes.status === "fulfilled" ? invoiceRes.value : []);
      if (rentRes.status === "fulfilled") {
        setRentTenancies(rentRes.value[0]);
        setRentPayments(rentRes.value[1]);
        setRentCharges(rentRes.value[2]);
      } else {
        setRentTenancies([]);
        setRentPayments([]);
        setRentCharges([]);
      }
      setPersonalEvents(eventsRes.status === "fulfilled" ? sortEvents(eventsRes.value) : []);

      const anyFailed =
        recurringRes.status === "rejected" ||
        invoiceRes.status === "rejected" ||
        rentRes.status === "rejected" ||
        eventsRes.status === "rejected";
      setError(anyFailed ? "Some calendar data could not be loaded" : null);
    }

    void load();

    return () => {
      active = false;
    };
  }, [hasExplicitRepo, workerAvailable, recurringRepo, invoiceRepo, rentRepo, eventRepo]);

  const periodKeysSignature = visiblePeriodKeys.join("|");

  useEffect(() => {
    if (!recurringRepo || !periodKeysSignature) {
      return;
    }

    const keys = periodKeysSignature.split("|");
    let active = true;

    async function loadApplied() {
      const entries = await Promise.all(
        keys.map(async (periodKey) => {
          try {
            const ids = await recurringRepo!.listAppliedIds(periodKey);
            return [periodKey, new Set(ids)] as const;
          } catch {
            return [periodKey, new Set<string>()] as const;
          }
        }),
      );

      if (!active) {
        return;
      }

      setRecurringAppliedByPeriod(Object.fromEntries(entries));
    }

    void loadApplied();

    return () => {
      active = false;
    };
  }, [recurringRepo, periodKeysSignature]);

  const createPersonalEvent = useCallback(
    async (input: CalendarEventInput): Promise<CalendarEvent | null> => {
      if (!eventRepo) {
        return null;
      }
      const created = await eventRepo.createEvent(input);
      setPersonalEvents((prev) => sortEvents([...prev, created]));
      return created;
    },
    [eventRepo],
  );

  const updatePersonalEvent = useCallback(
    async (id: string, input: CalendarEventInput): Promise<CalendarEvent | null> => {
      if (!eventRepo) {
        return null;
      }
      const updated = await eventRepo.updateEvent(id, input);
      setPersonalEvents((prev) =>
        sortEvents(prev.map((item) => (item.id === id ? updated : item))),
      );
      return updated;
    },
    [eventRepo],
  );

  const removePersonalEvent = useCallback(
    async (id: string): Promise<void> => {
      if (!eventRepo) {
        return;
      }
      await eventRepo.removeEvent(id);
      setPersonalEvents((prev) => prev.filter((item) => item.id !== id));
    },
    [eventRepo],
  );

  const sources = useMemo<CalendarOverlaySources>(
    () => ({
      recurringItems,
      recurringAppliedByPeriod,
      documents,
      rentTenancies,
      rentPayments,
      rentCharges,
      personalEvents,
    }),
    [
      recurringItems,
      recurringAppliedByPeriod,
      documents,
      rentTenancies,
      rentPayments,
      rentCharges,
      personalEvents,
    ],
  );

  return {
    sources,
    numberFormat,
    error,
    canManageEvents: Boolean(repositories.eventRepository) || !hasExplicitRepo,
    createPersonalEvent,
    updatePersonalEvent,
    removePersonalEvent,
  };
}
