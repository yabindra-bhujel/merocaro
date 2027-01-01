import { ArrowLeft, ArrowRight, Copy, FileText, Pencil, Printer, Trash2 } from "lucide-react";
import { type MouseEvent, useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";

import { Button } from "~/components/ui/button";
import { formatCurrency } from "~/lib/currency";
import { getLocalTodayIso } from "~/lib/nepali-date";
import { printInvoicePreview } from "~/lib/print";
import { cn } from "~/lib/utils";
import { SegmentedControl, type SegmentedOption } from "~/shared/components/segmented-control";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import type { InvoiceRepository } from "../data/invoice-repository";
import type { InvoiceSenderProfileRepository } from "../data/invoice-sender-profile-repository";
import {
  deriveDisplayStatus,
  DOCUMENT_FIELD_POLICY,
  getStatusMeta,
  getTransitionActionLabel,
  getValidTransitions,
} from "../domain/document-policy";
import { useInvoicePrintBridge } from "../hooks/use-invoice-print-bridge";
import { buildUnsavedDocument, NEW_INVOICE_DOC_ID, useInvoicing } from "../hooks/use-invoicing";
import type {
  BusinessDocStatus,
  BusinessDocType,
  BusinessDocUpdateInput,
  BusinessDocument,
} from "../types";
import {
  calculateDocumentTotals,
  DOC_TYPE_LABELS,
  getDocDisplayTitle,
} from "../utils/invoice-math";
import { InvoiceA4Preview } from "./invoice-a4-preview";
import { InvoiceDeleteDialog } from "./invoice-delete-dialog";
import { InvoiceEditorForm } from "./invoice-editor-form";

const MOBILE_PANEL_OPTIONS: readonly SegmentedOption<"edit" | "preview">[] = [
  { value: "edit", label: "Edit", icon: Pencil },
  { value: "preview", label: "Preview", icon: FileText },
];

function parseDraftType(raw: string | null): BusinessDocType {
  if (raw === "quotation" || raw === "proforma") {
    return raw;
  }
  return "invoice";
}

export function InvoiceDetailView({
  repository,
  senderProfileRepository,
}: {
  repository?: InvoiceRepository;
  senderProfileRepository?: InvoiceSenderProfileRepository;
} = {}) {
  const { docId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const {
    documents,
    senderProfile,
    calendarSystem,
    numberFormat,
    saveState,
    isLoading,
    error,
    isDocumentDirty,
    saveDocument,
    persistNewDocument,
    updateDocumentDraft,
    transitionStatus,
    convertDocument,
    duplicateDocument,
    removeDocument,
  } = useInvoicing(repository, senderProfileRepository);

  const isNewDraft = docId === NEW_INVOICE_DOC_ID;
  const requestedDraftType = parseDraftType(searchParams.get("type"));

  const [editedNewDraft, setEditedNewDraft] = useState<BusinessDocument | null>(null);
  const [pendingDelete, setPendingDelete] = useState<BusinessDocument | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<"edit" | "preview">("edit");

  const baseNewDraft = useMemo(() => {
    if (!isNewDraft || isLoading) {
      return null;
    }
    return buildUnsavedDocument(requestedDraftType, documents, senderProfile);
  }, [documents, isLoading, isNewDraft, requestedDraftType, senderProfile]);

  const doc = isNewDraft
    ? (editedNewDraft ?? baseNewDraft)
    : (documents.find((item) => item.id === docId) ?? null);
  const docIsDirty = isNewDraft
    ? editedNewDraft !== null
    : Boolean(docId && isDocumentDirty(docId));
  const canSave = isNewDraft
    ? Boolean(doc) && saveState !== "saving"
    : docIsDirty && saveState !== "saving";

  useEffect(() => {
    if (!doc) {
      return;
    }
    const previousTitle = document.title;
    document.title = `${getDocDisplayTitle(doc)} · ${DOC_TYPE_LABELS[doc.type]} · merocaro`;
    return () => {
      document.title = previousTitle;
    };
  }, [doc]);

  useInvoicePrintBridge(Boolean(doc));

  useEffect(() => {
    if (!docIsDirty || typeof window === "undefined") {
      return;
    }
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
    };
  }, [docIsDirty]);

  const handleChange = useCallback(
    (patch: Partial<BusinessDocUpdateInput>) => {
      if (isNewDraft) {
        setEditedNewDraft((prev) => {
          const base = prev ?? baseNewDraft;
          if (!base) {
            return null;
          }
          return {
            ...base,
            ...patch,
            updatedAt: new Date().toISOString(),
          };
        });
        return;
      }
      if (!docId) {
        return;
      }
      updateDocumentDraft(docId, patch);
    },
    [baseNewDraft, docId, isNewDraft, updateDocumentDraft],
  );

  const handleConvert = useCallback(
    async (targetType: BusinessDocType) => {
      if (!doc || isNewDraft) {
        return;
      }
      const created = await convertDocument(doc, targetType, { saveDocId: doc.id });
      if (created) {
        navigate(`/invoices/${created.id}`);
      }
    },
    [convertDocument, doc, isNewDraft, navigate],
  );

  const handleDuplicate = useCallback(async () => {
    if (!doc || isNewDraft) {
      return;
    }
    const created = await duplicateDocument(doc, { saveDocId: doc.id });
    if (created) {
      navigate(`/invoices/${created.id}`);
    }
  }, [duplicateDocument, doc, isNewDraft, navigate]);

  const handleTransition = useCallback(
    (nextStatus: BusinessDocStatus) => {
      if (!doc || isNewDraft) {
        return;
      }
      void transitionStatus(doc.id, nextStatus);
    },
    [doc, isNewDraft, transitionStatus],
  );

  const handleSave = useCallback(async () => {
    if (isNewDraft) {
      if (!doc) {
        return;
      }
      const created = await persistNewDocument(doc);
      if (created) {
        setEditedNewDraft(null);
        navigate(`/invoices/${created.id}`, { replace: true });
      }
      return;
    }
    if (!docId) {
      return;
    }
    await saveDocument(docId);
  }, [doc, docId, isNewDraft, navigate, persistNewDocument, saveDocument]);

  const handlePrint = useCallback(async () => {
    if (!isNewDraft && docId && isDocumentDirty(docId)) {
      const ok = await saveDocument(docId);
      if (!ok) {
        return;
      }
    }
    printInvoicePreview();
  }, [docId, isDocumentDirty, isNewDraft, saveDocument]);

  const handleBackToInvoices = useCallback(
    (event: MouseEvent<HTMLAnchorElement>) => {
      if (!docIsDirty || typeof window === "undefined") {
        return;
      }
      if (!window.confirm("You have unsaved changes. Leave without saving?")) {
        event.preventDefault();
      }
    },
    [docIsDirty],
  );

  async function confirmDelete() {
    if (!pendingDelete) {
      return;
    }
    setIsDeleting(true);
    try {
      const ok = await removeDocument(pendingDelete.id);
      if (ok) {
        setPendingDelete(null);
        navigate("/invoices", { replace: true });
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <WorkspaceFrame
      className={cn(
        "flex h-full min-h-0 flex-col overflow-hidden bg-background print:h-auto print:overflow-visible",
        doc ? "invoice-detail-print" : null,
      )}
    >
      {error ? (
        <div
          role="alert"
          className="border-b border-border bg-destructive/10 px-4 py-2 text-xs text-destructive print:hidden"
        >
          {error}
        </div>
      ) : null}

      {isLoading ? (
        <div className="flex flex-1 items-center justify-center text-xs text-muted-foreground">
          Loading document…
        </div>
      ) : !doc ? (
        <div className="flex flex-1 flex-col">
          <header className="flex h-12 shrink-0 items-center border-b border-border px-4">
            <Button
              asChild
              variant="ghost"
              size="sm"
              className="text-muted-foreground hover:text-foreground"
            >
              <Link to="/invoices">
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                <span>Invoices</span>
              </Link>
            </Button>
          </header>

          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
            <div className="flex size-10 items-center justify-center rounded-lg border border-border bg-muted/40 text-muted-foreground">
              <FileText className="size-4" aria-hidden="true" />
            </div>
            <div className="flex flex-col gap-1">
              <p className="text-sm font-medium text-foreground">Document not found</p>
              <p className="text-xs text-muted-foreground">It may have been deleted or moved.</p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/invoices">Back to Invoices</Link>
            </Button>
          </div>
        </div>
      ) : (
        <>
          <header className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-background px-3 py-1.5 sm:px-4 sm:py-0 print:hidden">
            <div className="flex min-w-0 items-center gap-2">
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground"
              >
                <Link to="/invoices" onClick={handleBackToInvoices}>
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  <span>Invoices</span>
                </Link>
              </Button>
              <span aria-hidden="true" className="text-border select-none">
                /
              </span>
              <span className="truncate font-mono text-sm font-semibold text-foreground">
                {getDocDisplayTitle(doc)}
              </span>
              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground uppercase">
                {DOC_TYPE_LABELS[doc.type]}
              </span>
              {(() => {
                const displayStatus = deriveDisplayStatus(doc, getLocalTodayIso());
                const meta = getStatusMeta(displayStatus);
                return (
                  <span
                    className={cn(
                      "rounded-sm px-2 py-0.5 text-[10px] font-semibold uppercase",
                      meta.badgeClass,
                    )}
                  >
                    {meta.label}
                  </span>
                );
              })()}
            </div>

            <div className="flex w-full flex-wrap items-center justify-start gap-2 pb-1 sm:w-auto sm:justify-end sm:py-0">
              {!isNewDraft && docIsDirty ? (
                <span className="text-[11px] text-amber-700 dark:text-amber-400">Unsaved</span>
              ) : saveState === "saved" ? (
                <span className="text-[11px] text-muted-foreground" aria-live="polite">
                  Saved
                </span>
              ) : null}

              <Button
                type="button"
                size="sm"
                className="h-7 text-xs"
                disabled={!canSave}
                onClick={() => void handleSave()}
              >
                {saveState === "saving" ? "Saving…" : "Save"}
              </Button>

              {!isNewDraft
                ? getValidTransitions(doc).map((nextStatus) => (
                    <Button
                      key={nextStatus}
                      type="button"
                      variant={nextStatus === "paid" || nextStatus === "sent" ? "outline" : "ghost"}
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => handleTransition(nextStatus)}
                    >
                      {getTransitionActionLabel(doc.status, nextStatus)}
                    </Button>
                  ))
                : null}

              {!isNewDraft
                ? DOCUMENT_FIELD_POLICY[doc.type].canConvertTo.map((targetType) => (
                    <Button
                      key={targetType}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-7 gap-1 text-xs"
                      onClick={() => void handleConvert(targetType)}
                    >
                      <span>To {DOC_TYPE_LABELS[targetType]}</span>
                      <ArrowRight className="size-3" aria-hidden="true" />
                    </Button>
                  ))
                : null}

              <Button
                type="button"
                size="sm"
                className="h-7 gap-1.5"
                onClick={() => void handlePrint()}
              >
                <Printer className="size-3.5" aria-hidden="true" />
                <span>Print / PDF</span>
              </Button>

              {!isNewDraft ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-7 gap-1 text-xs"
                  onClick={() => void handleDuplicate()}
                >
                  <Copy className="size-3" aria-hidden="true" />
                  <span>Duplicate</span>
                </Button>
              ) : null}

              {!isNewDraft ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label="Delete document"
                  title="Delete document"
                  onClick={() => setPendingDelete(doc)}
                  className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-3.5" aria-hidden="true" />
                </Button>
              ) : null}
            </div>
          </header>

          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-muted/20 px-3 py-2 sm:px-4 lg:hidden print:hidden">
            <SegmentedControl
              label="Editor or preview"
              options={MOBILE_PANEL_OPTIONS}
              value={mobilePanel}
              onChange={setMobilePanel}
              size="sm"
              className="min-w-0 flex-1 max-w-[14rem]"
            />
            <span className="shrink-0 font-mono text-xs font-semibold whitespace-nowrap text-foreground tabular-nums">
              {formatCurrency(calculateDocumentTotals(doc).grandTotal, numberFormat, {
                fixedDecimals: true,
              })}
            </span>
          </div>

          <div className="min-h-0 flex-1 overflow-hidden print:h-auto print:flex-none print:overflow-visible">
            <div className="grid h-full min-h-0 grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.08fr)] print:block print:h-auto">
              <div
                className={cn(
                  "scroll-region min-h-0 min-w-0 overflow-x-hidden border-b border-border bg-background lg:border-r lg:border-b-0 print:hidden",
                  mobilePanel !== "edit" && "hidden lg:block",
                )}
              >
                <InvoiceEditorForm
                  doc={doc}
                  allDocs={documents}
                  numberFormat={numberFormat}
                  onChange={handleChange}
                  onReopenDraft={() => handleTransition("draft")}
                />
              </div>
              <div
                className={cn(
                  "invoice-print-host scroll-region min-h-0 min-w-0 bg-muted/30 p-2 sm:p-6 print:block! print:h-auto print:bg-white print:p-0",
                  mobilePanel !== "preview" && "hidden lg:block",
                )}
              >
                <InvoiceA4Preview
                  doc={doc}
                  calendarSystem={calendarSystem}
                  numberFormat={numberFormat}
                />
              </div>
            </div>
          </div>
        </>
      )}

      <InvoiceDeleteDialog
        doc={pendingDelete}
        isDeleting={isDeleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </WorkspaceFrame>
  );
}
