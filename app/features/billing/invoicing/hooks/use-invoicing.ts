import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { VAT_TDS_RULES } from "~/features/finance/vat-tds/data/tds-rates";
import { readSavedNumberFormat, type CurrencyNumberFormat } from "~/lib/currency";
import {
  getLocalTodayIso,
  readSavedCalendarSystem,
  type CalendarSystemPreference,
} from "~/lib/nepali-date";
import { subscribeToPreferences } from "~/lib/preferences";

import type { InvoiceRepository } from "../data/invoice-repository";
import type { InvoiceSenderProfileRepository } from "../data/invoice-sender-profile-repository";
import {
  emptyInvoiceSenderProfile,
  type InvoiceSenderProfile,
} from "../data/invoice-sender-profile-schema";
import { createSqliteInvoiceRepository } from "../data/sqlite-invoice-repository";
import { createSqliteInvoiceSenderProfileRepository } from "../data/sqlite-invoice-sender-profile-repository";
import { canTransitionStatus } from "../domain/document-policy";
import {
  createEmptyLineItem,
  EMPTY_INVOICE_PARTY,
  type BusinessDocStatus,
  type BusinessDocType,
  type BusinessDocUpdateInput,
  type BusinessDocument,
  type InvoiceFilter,
} from "../types";
import { suggestDefaultDueDate } from "../utils/invoice-doc-dates";
import { suggestNextDocNumber } from "../utils/invoice-math";

export type InvoiceSaveState = "idle" | "saving" | "saved";

/** Route slug used for an in-memory unsaved document draft (`/invoices/new`). */
export const NEW_INVOICE_DOC_ID = "new";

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

/**
 * Builds an in-memory draft pre-filled with the saved sender profile.
 * Nothing is written to SQLite until the user explicitly saves.
 */
export function buildUnsavedDocument(
  type: BusinessDocType,
  existingDocuments: readonly BusinessDocument[],
  sender: InvoiceSenderProfile,
  issueDate: string = getLocalTodayIso(),
): BusinessDocument {
  const nowIso = new Date().toISOString();
  return {
    id: NEW_INVOICE_DOC_ID,
    type,
    docNumber: suggestNextDocNumber(type, existingDocuments, issueDate),
    status: "draft",
    issueDate,
    dueDate: suggestDefaultDueDate(type, issueDate),
    from: { ...sender.from },
    to: { ...EMPTY_INVOICE_PARTY },
    items: [createEmptyLineItem()],
    discountAmount: 0,
    taxMode: type === "invoice" ? "add" : "none",
    vatRate: VAT_TDS_RULES.vatRate,
    paymentInfo: sender.paymentInfo,
    notes: "",
    qrDataUrl: sender.qrDataUrl,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

export function useInvoicing(
  repositoryOverride?: InvoiceRepository,
  senderProfileRepositoryOverride?: InvoiceSenderProfileRepository,
) {
  const repository = useMemo(
    () => repositoryOverride ?? createSqliteInvoiceRepository(),
    [repositoryOverride],
  );
  const senderProfileRepository = useMemo(
    () => senderProfileRepositoryOverride ?? createSqliteInvoiceSenderProfileRepository(),
    [senderProfileRepositoryOverride],
  );

  const [documents, setDocuments] = useState<BusinessDocument[]>([]);
  const [senderProfile, setSenderProfile] = useState<InvoiceSenderProfile>(() =>
    emptyInvoiceSenderProfile(),
  );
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
  const dirtyDocIdsRef = useRef<Set<string>>(new Set());
  const docVersionRef = useRef<Map<string, number>>(new Map());
  const [dirtyDocIds, setDirtyDocIds] = useState<Set<string>>(() => new Set());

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
        const [loadedDocs, loadedProfile] = await Promise.all([
          repository.list(),
          senderProfileRepository.get().catch((profileErr) => {
            console.warn("Could not load sender profile; using empty defaults.", profileErr);
            return emptyInvoiceSenderProfile();
          }),
        ]);
        if (active) {
          documentsRef.current = loadedDocs;
          setDocuments(loadedDocs);
          setSenderProfile(loadedProfile);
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
  }, [repository, senderProfileRepository]);

  const bumpDocVersion = useCallback((id: string): number => {
    const next = (docVersionRef.current.get(id) ?? 0) + 1;
    docVersionRef.current.set(id, next);
    return next;
  }, []);

  const setDocDirty = useCallback((id: string, dirty: boolean) => {
    const next = new Set(dirtyDocIdsRef.current);
    if (dirty) {
      next.add(id);
    } else {
      next.delete(id);
    }
    dirtyDocIdsRef.current = next;
    setDirtyDocIds(next);
  }, []);

  const markDocumentDirty = useCallback(
    (id: string) => {
      setDocDirty(id, true);
      setSaveState("idle");
    },
    [setDocDirty],
  );

  const isDocumentDirty = useCallback((id: string) => dirtyDocIds.has(id), [dirtyDocIds]);

  const saveDocument = useCallback(
    async (id: string): Promise<boolean> => {
      const current = documentsRef.current.find((doc) => doc.id === id);
      if (!current) {
        return false;
      }

      const savedVersion = docVersionRef.current.get(id) ?? 0;
      setSaveState("saving");
      try {
        const saved = await repository.update(id, toUpdateInput(current));
        const isLatest = (docVersionRef.current.get(id) ?? 0) === savedVersion;
        if (isLatest) {
          documentsRef.current = documentsRef.current.map((doc) => (doc.id === id ? saved : doc));
          setDocuments((prev) => prev.map((doc) => (doc.id === id ? saved : doc)));
          setDocDirty(id, false);
          setSaveState("saved");
        }
        setError(null);
        return true;
      } catch (err) {
        console.error(err);
        if ((docVersionRef.current.get(id) ?? 0) === savedVersion) {
          setSaveState("idle");
        }
        setError("Could not save document.");
        return false;
      }
    },
    [repository, setDocDirty],
  );

  const saveDocumentIfDirty = useCallback(
    async (id: string | undefined): Promise<boolean> => {
      if (!id || !dirtyDocIdsRef.current.has(id)) {
        return true;
      }
      return saveDocument(id);
    },
    [saveDocument],
  );

  const persistNewDocument = useCallback(
    async (draft: BusinessDocument): Promise<BusinessDocument | null> => {
      setSaveState("saving");
      try {
        const created = await repository.create(toUpdateInput(draft));
        documentsRef.current = [created, ...documentsRef.current];
        setDocuments((prev) => [created, ...prev]);
        setSaveState("saved");
        setError(null);
        return created;
      } catch (err) {
        console.error(err);
        setSaveState("idle");
        setError("Could not save document.");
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

      bumpDocVersion(id);
      documentsRef.current = documentsRef.current.map((doc) => (doc.id === id ? nextDoc : doc));
      setDocuments((prev) => prev.map((doc) => (doc.id === id ? nextDoc : doc)));
      markDocumentDirty(id);
    },
    [bumpDocVersion, markDocumentDirty],
  );

  const createFromSource = useCallback(
    async (
      source: BusinessDocument,
      targetType: BusinessDocType,
      errorMessage: string,
      options?: { saveDocId?: string },
    ): Promise<BusinessDocument | null> => {
      const persisted = await saveDocumentIfDirty(options?.saveDocId);
      if (!persisted) {
        return null;
      }

      const latestSource = documentsRef.current.find((doc) => doc.id === source.id) ?? source;

      try {
        const issueDate = getLocalTodayIso();
        const docNumber = suggestNextDocNumber(targetType, documentsRef.current, issueDate);
        const created = await repository.create({
          type: targetType,
          docNumber,
          status: "draft",
          issueDate,
          dueDate: suggestDefaultDueDate(targetType, issueDate),
          from: { ...latestSource.from },
          to: { ...latestSource.to },
          items: latestSource.items.map((item) => ({
            ...item,
            id: createEmptyLineItem().id,
          })),
          discountAmount: latestSource.discountAmount,
          taxMode: latestSource.taxMode,
          vatRate: latestSource.vatRate,
          paymentInfo: latestSource.paymentInfo,
          notes: latestSource.notes,
          qrDataUrl: latestSource.qrDataUrl,
        });

        documentsRef.current = [created, ...documentsRef.current];
        setDocuments((prev) => [created, ...prev]);
        setError(null);
        return created;
      } catch (err) {
        console.error(err);
        setError(errorMessage);
        return null;
      }
    },
    [repository, saveDocumentIfDirty],
  );

  const convertDocument = useCallback(
    (
      source: BusinessDocument,
      targetType: BusinessDocType = "invoice",
      options?: { saveDocId?: string },
    ): Promise<BusinessDocument | null> =>
      createFromSource(source, targetType, `Could not convert document to ${targetType}.`, options),
    [createFromSource],
  );

  const duplicateDocument = useCallback(
    (
      source: BusinessDocument,
      options?: { saveDocId?: string },
    ): Promise<BusinessDocument | null> =>
      createFromSource(source, source.type, "Could not duplicate document.", options),
    [createFromSource],
  );

  const transitionStatus = useCallback(
    async (id: string, nextStatus: BusinessDocStatus): Promise<boolean> => {
      const current = documentsRef.current.find((doc) => doc.id === id);
      if (!current || !canTransitionStatus(current, nextStatus)) {
        return false;
      }

      const nextDoc: BusinessDocument = {
        ...current,
        status: nextStatus,
        updatedAt: new Date().toISOString(),
      };

      const savedVersion = bumpDocVersion(id);
      documentsRef.current = documentsRef.current.map((doc) => (doc.id === id ? nextDoc : doc));
      setDocuments((prev) => prev.map((doc) => (doc.id === id ? nextDoc : doc)));

      setSaveState("saving");
      try {
        const saved = await repository.update(id, toUpdateInput(nextDoc));
        if ((docVersionRef.current.get(id) ?? 0) === savedVersion) {
          documentsRef.current = documentsRef.current.map((doc) => (doc.id === id ? saved : doc));
          setDocuments((prev) => prev.map((doc) => (doc.id === id ? saved : doc)));
          setDocDirty(id, false);
          setSaveState("saved");
        }
        setError(null);
        return true;
      } catch (err) {
        console.error(err);
        if ((docVersionRef.current.get(id) ?? 0) === savedVersion) {
          documentsRef.current = documentsRef.current.map((doc) => (doc.id === id ? current : doc));
          setDocuments((prev) => prev.map((doc) => (doc.id === id ? current : doc)));
          setSaveState("idle");
        }
        setError("Could not update document status.");
        return false;
      }
    },
    [bumpDocVersion, repository, setDocDirty],
  );

  const removeDocument = useCallback(
    async (id: string): Promise<boolean> => {
      setDocDirty(id, false);
      docVersionRef.current.delete(id);
      try {
        await repository.remove(id);
        documentsRef.current = documentsRef.current.filter((doc) => doc.id !== id);
        setDocuments((prev) => prev.filter((doc) => doc.id !== id));
        setError(null);
        return true;
      } catch (err) {
        console.error(err);
        setError("Could not delete document.");
        return false;
      }
    },
    [repository, setDocDirty],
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
    senderProfile,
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
    isDocumentDirty,
    saveDocument,
    persistNewDocument,
    updateDocumentDraft,
    transitionStatus,
    convertDocument,
    duplicateDocument,
    removeDocument,
  };
}
