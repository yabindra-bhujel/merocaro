import { ArrowLeft, ArrowRight, FileText, Pencil, Printer, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";

import { Button } from "~/components/ui/button";
import { formatCurrency } from "~/features/finance/utils/currency";
import { getLocalTodayIso } from "~/lib/nepali-date";
import { printInvoicePreview } from "~/lib/print";
import { cn } from "~/lib/utils";
import { SegmentedControl, type SegmentedOption } from "~/shared/components/segmented-control";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import {
  deriveDisplayStatus,
  DOCUMENT_FIELD_POLICY,
  getStatusMeta,
  getTransitionActionLabel,
  getValidTransitions,
} from "../domain/document-policy";
import { useInvoicePrintBridge } from "../hooks/use-invoice-print-bridge";
import { useInvoicing } from "../hooks/use-invoicing";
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

export function InvoiceDetailView() {
  const { docId } = useParams();
  const navigate = useNavigate();

  const {
    documents,
    calendarSystem,
    numberFormat,
    saveState,
    isLoading,
    error,
    updateDocumentDraft,
    transitionStatus,
    convertDocument,
    removeDocument,
  } = useInvoicing();

  const doc = documents.find((item) => item.id === docId) ?? null;

  const [pendingDelete, setPendingDelete] = useState<BusinessDocument | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<"edit" | "preview">("edit");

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

  const handleChange = useCallback(
    (patch: Partial<BusinessDocUpdateInput>) => {
      if (!docId) {
        return;
      }
      updateDocumentDraft(docId, patch);
    },
    [docId, updateDocumentDraft],
  );

  const handleConvert = useCallback(
    async (targetType: BusinessDocType) => {
      if (!doc) {
        return;
      }
      const created = await convertDocument(doc, targetType);
      if (created) {
        navigate(`/finance/invoices/${created.id}`);
      }
    },
    [convertDocument, doc, navigate],
  );

  const handleTransition = useCallback(
    (nextStatus: BusinessDocStatus) => {
      if (!doc) {
        return;
      }
      transitionStatus(doc.id, nextStatus);
    },
    [doc, transitionStatus],
  );

  const handlePrint = useCallback(() => {
    printInvoicePreview();
  }, []);

  async function confirmDelete() {
    if (!pendingDelete) {
      return;
    }
    setIsDeleting(true);
    try {
      const ok = await removeDocument(pendingDelete.id);
      if (ok) {
        setPendingDelete(null);
        navigate("/finance/invoices", { replace: true });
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
              <Link to="/finance/invoices">
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                <span>Invoices &amp; Quotes</span>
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
              <Link to="/finance/invoices">Back to Invoices &amp; Quotes</Link>
            </Button>
          </div>
        </div>
      ) : (
        <>
          <header className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-background px-4 print:hidden">
            <div className="flex min-w-0 items-center gap-2">
              <Button
                asChild
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:text-foreground"
              >
                <Link to="/finance/invoices">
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

            <div className="flex w-full flex-wrap items-center justify-end gap-2 py-1.5 sm:w-auto sm:py-0">
              {saveState !== "idle" ? (
                <span
                  className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground"
                  aria-live="polite"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-1.5 rounded-full transition-colors",
                      saveState === "saving"
                        ? "animate-pulse bg-muted-foreground"
                        : "bg-foreground/70",
                    )}
                  />
                  {saveState === "saving" ? "Saving…" : "Saved"}
                </span>
              ) : null}

              {getValidTransitions(doc).map((nextStatus) => (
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
              ))}

              {DOCUMENT_FIELD_POLICY[doc.type].canConvertTo.map((targetType) => (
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
              ))}

              <Button type="button" size="sm" className="h-7 gap-1.5" onClick={handlePrint}>
                <Printer className="size-3.5" aria-hidden="true" />
                <span>Print / PDF</span>
              </Button>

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
            </div>
          </header>

          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-muted/20 px-4 py-2 lg:hidden print:hidden">
            <SegmentedControl
              label="Editor or preview"
              options={MOBILE_PANEL_OPTIONS}
              value={mobilePanel}
              onChange={setMobilePanel}
              size="sm"
              className="w-full max-w-xs"
            />
            <span className="font-mono text-xs font-semibold text-foreground tabular-nums">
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
                  "invoice-print-host scroll-region min-h-0 min-w-0 bg-muted/30 p-4 sm:p-6 print:block! print:h-auto print:bg-white print:p-0",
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
