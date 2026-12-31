import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  readSavedNumberFormat,
  type CurrencyNumberFormat,
} from "~/features/finance/utils/currency";
import { VAT_TDS_RULES } from "~/features/finance/vat-tds/data/tds-rates";
import {
  getLocalTodayIso,
  readSavedCalendarSystem,
  type CalendarSystemPreference,
} from "~/lib/nepali-date";
import { subscribeToPreferences } from "~/lib/preferences";

import type { InvoiceRepository } from "../data/invoice-repository";
import { buildSampleBusinessDocuments } from "../data/invoice-seed";
import { createSqliteInvoiceRepository } from "../data/sqlite-invoice-repository";
import { canTransitionStatus } from "../domain/document-policy";
import {
  createEmptyLineItem,
  type BusinessDocStatus,
  type BusinessDocType,
  type BusinessDocUpdateInput,
  type BusinessDocument,
  type InvoiceFilter,
} from "../types";
import { suggestNextDocNumber } from "../utils/invoice-math";
import { readRememberedSender, saveRememberedSender } from "../utils/sender-memory";

export type InvoiceSaveState = "idle" | "saving" | "saved";

const SAVE_DEBOUNCE_MS = 350;

function toUpdateInput(doc: BusinessDocument): BusinessDocUpdateInput {
  return {
    type: doc.type,
    docNumber: doc.docNumber,
    status: doc.status,
    issueDate: doc.issueDate,
    dueDate: doc.dueDate,
    from: doc.from,
    to: doc.to,
    items: doc.items,
    discountAmount: doc.discountAmount,
    taxMode: doc.taxMode,
    vatRate: doc.vatRate,
    paymentInfo: doc.paymentInfo,
    notes: doc.notes,
    qrDataUrl: doc.qrDataUrl,
  };
}

export function useInvoicing(repositoryOverride?: InvoiceRepository) {
  const repository = useMemo(
    () => repositoryOverride ?? createSqliteInvoiceRepository(),
    [repositoryOverride],
  );

  const [documents, setDocuments] = useState<BusinessDocument[]>([]);
  const [filter, setFilter] = useState<InvoiceFilter>("all");
  const [query, setQuery] = useState("");
  const [calendarSystem, setCalendarSystem] = useState<CalendarSystemPreference>(() =>
    readSavedCalendarSystem(),
  );
  const [numberFormat, setNumberFormat] = useState<CurrencyNumberFormat>(() =>
    readSavedNumberFormat(),
  );
  const [isLoading, setIsLoading] = useState(true);
  const [saveState, setSaveState] = useState<InvoiceSaveState>("idle");
  const [error, setError] = useState<string | null>(null);

  const documentsRef = useRef<BusinessDocument[]>([]);
  const pendingUpdatesRef = useRef<Map<string, BusinessDocUpdateInput>>(new Map());
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    documentsRef.current = documents;
  }, [documents]);

  useEffect(() => {
    return subscribeToPreferences(() => {
      setCalendarSystem(readSavedCalendarSystem());
      setNumberFormat(readSavedNumberFormat());
    });
  }, []);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const loaded = await repository.list();
        if (active) {
          setDocuments(loaded);
          setError(null);
        }
      } catch (err) {
        if (active) {
          console.error(err);
          setError("Could not load documents from local storage.");
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void load();

    return () => {
      active = false;
    };
  }, [repository]);

  const flushPendingUpdates = useCallback(async () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }

    const entries = Array.from(pendingUpdatesRef.current.entries());
    if (entries.length === 0) {
      return;
    }
    pendingUpdatesRef.current.clear();

    try {
      for (const [id, payload] of entries) {
        const saved = await repository.update(id, payload);
        setDocuments((prev) => prev.map((doc) => (doc.id === id ? saved : doc)));
      }
      setSaveState("saved");
      setError(null);
    } catch (err) {
      console.error(err);
      setSaveState("idle");
      setError("Could not save changes locally.");
    }
  }, [repository]);

  useEffect(() => {
    const pendingUpdates = pendingUpdatesRef.current;
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (pendingUpdates.size > 0) {
        void flushPendingUpdates();
      }
    };
  }, [flushPendingUpdates]);

  const scheduleSave = useCallback(
    (id: string, payload: BusinessDocUpdateInput) => {
      pendingUpdatesRef.current.set(id, payload);
      setSaveState("saving");

      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }

      saveTimerRef.current = window.setTimeout(() => {
        saveTimerRef.current = null;
        void flushPendingUpdates();
      }, SAVE_DEBOUNCE_MS);
    },
    [flushPendingUpdates],
  );

  const createDocument = useCallback(
    async (type: BusinessDocType = "invoice"): Promise<BusinessDocument | null> => {
      try {
        const issueDate = getLocalTodayIso();
        const sender = readRememberedSender();
        const docNumber = suggestNextDocNumber(type, documentsRef.current, issueDate);

        const created = await repository.create({
          type,
          docNumber,
          status: "draft",
          issueDate,
          dueDate: "",
          from: sender.from,
          items: [createEmptyLineItem()],
          taxMode: type === "invoice" ? "add" : "none",
          vatRate: VAT_TDS_RULES.vatRate,
          paymentInfo: sender.paymentInfo,
          qrDataUrl: sender.qrDataUrl,
        });

        setDocuments((prev) => [created, ...prev]);
        setError(null);
        return created;
      } catch (err) {
        console.error(err);
        setError("Could not create document.");
        return null;
      }
    },
    [repository],
  );

  const updateDocumentDraft = useCallback(
    (id: string, patch: Partial<BusinessDocUpdateInput>) => {
      const current = documentsRef.current.find((doc) => doc.id === id);
      if (!current) {
        return;
      }

      const nextDoc: BusinessDocument = {
        ...current,
        ...patch,
        updatedAt: new Date().toISOString(),
      };

      setDocuments((prev) => prev.map((doc) => (doc.id === id ? nextDoc : doc)));

      if (
        patch.from !== undefined ||
        patch.paymentInfo !== undefined ||
        patch.qrDataUrl !== undefined
      ) {
        saveRememberedSender({
          from: nextDoc.from,
          paymentInfo: nextDoc.paymentInfo,
          qrDataUrl: nextDoc.qrDataUrl,
        });
      }

      scheduleSave(id, toUpdateInput(nextDoc));
    },
    [scheduleSave],
  );

  const convertDocument = useCallback(
    async (
      source: BusinessDocument,
      targetType: BusinessDocType = "invoice",
    ): Promise<BusinessDocument | null> => {
      try {
        const issueDate = getLocalTodayIso();
        const docNumber = suggestNextDocNumber(targetType, documentsRef.current, issueDate);
        const created = await repository.create({
          type: targetType,
          docNumber,
          status: "draft",
          issueDate,
          dueDate: "",
          from: { ...source.from },
          to: { ...source.to },
          items: source.items.map((item) => ({
            ...item,
            id: createEmptyLineItem().id,
          })),
          discountAmount: source.discountAmount,
          taxMode: source.taxMode,
          vatRate: source.vatRate,
          paymentInfo: source.paymentInfo,
          notes: source.notes,
          qrDataUrl: source.qrDataUrl,
        });

        setDocuments((prev) => [created, ...prev]);
        setError(null);
        return created;
      } catch (err) {
        console.error(err);
        setError(`Could not convert document to ${targetType}.`);
        return null;
      }
    },
    [repository],
  );

  const transitionStatus = useCallback(
    (id: string, nextStatus: BusinessDocStatus): boolean => {
      const current = documentsRef.current.find((doc) => doc.id === id);
      if (!current || !canTransitionStatus(current, nextStatus)) {
        return false;
      }
      updateDocumentDraft(id, { status: nextStatus });
      return true;
    },
    [updateDocumentDraft],
  );

  const duplicateDocument = useCallback(
    async (source: BusinessDocument): Promise<BusinessDocument | null> => {
      try {
        const issueDate = getLocalTodayIso();
        const docNumber = suggestNextDocNumber(source.type, documentsRef.current, issueDate);
        const created = await repository.create({
          type: source.type,
          docNumber,
          status: "draft",
          issueDate,
          dueDate: "",
          from: { ...source.from },
          to: { ...source.to },
          items: source.items.map((item) => ({
            ...item,
            id: createEmptyLineItem().id,
          })),
          discountAmount: source.discountAmount,
          taxMode: source.taxMode,
          vatRate: source.vatRate,
          paymentInfo: source.paymentInfo,
          notes: source.notes,
          qrDataUrl: source.qrDataUrl,
        });
        setDocuments((prev) => [created, ...prev]);
        setError(null);
        return created;
      } catch (err) {
        console.error(err);
        setError("Could not duplicate document.");
        return null;
      }
    },
    [repository],
  );

  const loadSampleData = useCallback(async (): Promise<void> => {
    try {
      const samples = buildSampleBusinessDocuments();
      const created: BusinessDocument[] = [];
      for (const sample of samples) {
        created.push(await repository.create(sample));
      }
      setDocuments((prev) => [...created.reverse(), ...prev]);
      setError(null);
    } catch (err) {
      console.error(err);
      setError("Could not load sample documents.");
    }
  }, [repository]);

  const removeDocument = useCallback(
    async (id: string): Promise<boolean> => {
      pendingUpdatesRef.current.delete(id);
      try {
        await repository.remove(id);
        setDocuments((prev) => prev.filter((doc) => doc.id !== id));
        setError(null);
        return true;
      } catch (err) {
        console.error(err);
        setError("Could not delete document.");
        return false;
      }
    },
    [repository],
  );

  const filteredDocuments = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return documents.filter((doc) => {
      if (filter !== "all" && doc.type !== filter) {
        return false;
      }
      if (!normalized) {
        return true;
      }
      const haystack = [
        doc.docNumber,
        doc.to.name,
        doc.from.name,
        doc.notes,
        ...doc.items.map((item) => item.description),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalized);
    });
  }, [documents, filter, query]);

  return {
    documents,
    filteredDocuments,
    filter,
    setFilter,
    query,
    setQuery,
    calendarSystem,
    numberFormat,
    isLoading,
    saveState,
    error,
    createDocument,
    updateDocumentDraft,
    transitionStatus,
    convertDocument,
    duplicateDocument,
    loadSampleData,
    removeDocument,
  };
}
