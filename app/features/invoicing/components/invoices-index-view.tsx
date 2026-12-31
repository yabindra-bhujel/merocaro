import { ArrowRight, Copy, FileText, Plus, Search, Trash2, X } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { formatCurrency } from "~/features/finance/utils/currency";
import { getLocalTodayIso } from "~/lib/nepali-date";
import { cn } from "~/lib/utils";
import { WorkspaceFrame } from "~/shared/components/workspace-frame";

import {
  deriveDisplayStatus,
  DOCUMENT_FIELD_POLICY,
  getStatusMeta,
} from "../domain/document-policy";
import { useInvoicing } from "../hooks/use-invoicing";
import type {
  BusinessDocDisplayStatus,
  BusinessDocType,
  BusinessDocument,
  InvoiceFilter,
} from "../types";
import {
  calculateDocumentTotals,
  DOC_TYPE_LABELS,
  formatBsDateLabel,
  getDocDisplayTitle,
} from "../utils/invoice-math";
import { InvoiceDeleteDialog } from "./invoice-delete-dialog";

const FILTER_TABS: readonly { id: InvoiceFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "invoice", label: "Invoices" },
  { id: "quotation", label: "Quotations" },
  { id: "proforma", label: "Proforma" },
];

type StatusFilter = "all" | BusinessDocDisplayStatus;

const STATUS_FILTERS: readonly { id: StatusFilter; label: string }[] = [
  { id: "all", label: "Any status" },
  { id: "draft", label: "Draft" },
  { id: "sent", label: "Sent" },
  { id: "paid", label: "Paid" },
  { id: "overdue", label: "Overdue" },
];

export function InvoicesIndexView() {
  const navigate = useNavigate();
  const {
    documents,
    filteredDocuments,
    filter,
    setFilter,
    query,
    setQuery,
    calendarSystem,
    numberFormat,
    isLoading,
    error,
    createDocument,
    convertDocument,
    duplicateDocument,
    loadSampleData,
    removeDocument,
  } = useInvoicing();

  const [pendingDelete, setPendingDelete] = useState<BusinessDocument | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const todayIso = getLocalTodayIso();

  const listDocuments = useMemo(() => {
    if (statusFilter === "all") {
      return filteredDocuments;
    }
    return filteredDocuments.filter((doc) => deriveDisplayStatus(doc, todayIso) === statusFilter);
  }, [filteredDocuments, statusFilter, todayIso]);

  const invoiceSummary = useMemo(() => {
    let outstandingTotal = 0;
    let overdueCount = 0;
    let openInvoiceCount = 0;
    for (const doc of documents) {
      if (doc.type !== "invoice") {
        continue;
      }
      const displayStatus = deriveDisplayStatus(doc, todayIso);
      if (displayStatus === "paid" || displayStatus === "draft") {
        continue;
      }
      const totals = calculateDocumentTotals(doc);
      openInvoiceCount += 1;
      outstandingTotal += totals.grandTotal;
      if (displayStatus === "overdue") {
        overdueCount += 1;
      }
    }
    return { outstandingTotal, overdueCount, openInvoiceCount };
  }, [documents, todayIso]);

  const handleCreate = useCallback(
    async (type: BusinessDocType) => {
      const created = await createDocument(type);
      if (created) {
        navigate(`/finance/invoices/${created.id}`);
      }
    },
    [createDocument, navigate],
  );

  const handleConvert = useCallback(
    async (doc: BusinessDocument) => {
      const created = await convertDocument(doc, "invoice");
      if (created) {
        navigate(`/finance/invoices/${created.id}`);
      }
    },
    [convertDocument, navigate],
  );

  const handleDuplicate = useCallback(
    async (doc: BusinessDocument) => {
      const created = await duplicateDocument(doc);
      if (created) {
        navigate(`/finance/invoices/${created.id}`);
      }
    },
    [duplicateDocument, navigate],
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
      }
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <WorkspaceFrame className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      {/* Top header */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-4 border-b border-border bg-background px-4">
        <div className="flex items-baseline gap-2">
          <h1 className="text-base font-semibold tracking-tight text-foreground">
            Invoices &amp; Quotes
          </h1>
          {documents.length > 0 ? (
            <span className="font-mono text-xs text-muted-foreground tabular-nums">
              {documents.length}
            </span>
          ) : null}
        </div>

        <div className="flex items-center gap-2">
          {import.meta.env.DEV ? (
            <Button type="button" variant="ghost" size="sm" onClick={() => void loadSampleData()}>
              Load samples
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void handleCreate("quotation")}
          >
            <Plus aria-hidden="true" />
            <span>New quotation</span>
          </Button>
          <Button type="button" size="sm" onClick={() => void handleCreate("invoice")}>
            <Plus aria-hidden="true" />
            <span>New invoice</span>
          </Button>
        </div>
      </header>

      {/* Underline tab bar + search toolbar (inspired by merocaro-receipt) */}
      <div className="flex shrink-0 flex-col gap-2 border-b border-border bg-background px-4 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="Document type tabs" className="flex items-center gap-1">
          {FILTER_TABS.map((tab) => {
            const isActive = filter === tab.id;
            const count =
              tab.id === "all"
                ? documents.length
                : documents.filter((doc) => doc.type === tab.id).length;

            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setFilter(tab.id)}
                className={cn(
                  "-mb-px inline-flex h-10 items-center gap-1.5 border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                  isActive
                    ? "border-foreground text-foreground"
                    : "border-transparent text-muted-foreground hover:border-border hover:text-foreground",
                )}
              >
                <span>{tab.label}</span>
                {count > 0 ? (
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {count}
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 pb-2 lg:pb-0">
          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search number, client, item…"
              aria-label="Search documents"
              className="h-8 bg-background pr-8 pl-8 text-xs md:text-xs"
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setQuery("")}
                className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
          {query ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 px-2 text-xs text-muted-foreground"
              onClick={() => setQuery("")}
            >
              Clear
            </Button>
          ) : null}
        </div>

        <div
          role="group"
          aria-label="Status filter"
          className="flex items-center gap-1 overflow-x-auto pb-2 lg:pb-0"
        >
          {STATUS_FILTERS.map((chip) => {
            const isActive = statusFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setStatusFilter(chip.id)}
                className={cn(
                  "inline-flex h-7 shrink-0 items-center rounded-full border px-2.5 text-[11px] font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-ring",
                  isActive
                    ? "border-foreground/20 bg-foreground text-background"
                    : "border-border bg-background text-muted-foreground hover:border-foreground/15 hover:text-foreground",
                )}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      </div>

      {invoiceSummary.openInvoiceCount > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/25 px-4 py-2 text-xs">
          <span className="text-muted-foreground">
            <span className="font-medium text-foreground">{invoiceSummary.openInvoiceCount}</span>{" "}
            open invoice{invoiceSummary.openInvoiceCount === 1 ? "" : "s"}
            {invoiceSummary.overdueCount > 0 ? (
              <>
                {" "}
                ·{" "}
                <span className="font-medium text-rose-600 dark:text-rose-400">
                  {invoiceSummary.overdueCount} overdue
                </span>
              </>
            ) : null}
          </span>
          <span className="font-mono font-semibold text-foreground tabular-nums">
            Due{" "}
            {formatCurrency(invoiceSummary.outstandingTotal, numberFormat, { fixedDecimals: true })}
          </span>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="border-b border-border bg-destructive/10 px-4 py-2 text-xs text-destructive"
        >
          {error}
        </div>
      ) : null}

      <div className="scroll-region flex-1">
        <div className="flex w-full flex-col gap-3 px-4 py-4">
          <div className="overflow-x-auto rounded-sm border border-border bg-card">
            {isLoading ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                Loading documents…
              </div>
            ) : documents.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-4 py-16 text-center">
                <div className="mb-3 flex size-10 items-center justify-center rounded-md border border-border bg-muted/40 text-muted-foreground">
                  <FileText className="size-4" aria-hidden="true" />
                </div>
                <p className="text-sm font-medium text-foreground">No invoices or quotes yet</p>
                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                  Create clean A4 invoices, quotations, or proforma invoices with BS/AD dates, 13%
                  VAT, Amount in Words, and optional payment QR — saved locally with zero
                  watermarks.
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void handleCreate("quotation")}
                  >
                    <Plus aria-hidden="true" />
                    <span>New quotation</span>
                  </Button>
                  <Button type="button" size="sm" onClick={() => void handleCreate("invoice")}>
                    <Plus aria-hidden="true" />
                    <span>Create your first invoice</span>
                  </Button>
                  {import.meta.env.DEV ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void loadSampleData()}
                    >
                      Load sample data
                    </Button>
                  ) : null}
                </div>
              </div>
            ) : listDocuments.length === 0 ? (
              <div className="py-12 text-center text-sm text-muted-foreground">
                No matching documents.
                {statusFilter !== "all" ? (
                  <div className="mt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => setStatusFilter("all")}
                    >
                      Clear status filter
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : (
              <>
                <ul className="divide-y divide-border md:hidden">
                  {listDocuments.map((doc) => {
                    const totals = calculateDocumentTotals(doc);
                    const displayStatus = deriveDisplayStatus(doc, todayIso);
                    const statusMeta = getStatusMeta(displayStatus);
                    const canConvertToInvoice =
                      DOCUMENT_FIELD_POLICY[doc.type].canConvertTo.includes("invoice");
                    const dateLabel =
                      calendarSystem === "bs"
                        ? formatBsDateLabel(doc.issueDate) || doc.issueDate
                        : doc.issueDate;

                    return (
                      <li key={doc.id}>
                        <Link
                          to={`/finance/invoices/${doc.id}`}
                          className="flex flex-col gap-2 px-3 py-3 transition-colors hover:bg-muted/35 active:bg-muted/50"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="truncate font-mono text-[11px] text-muted-foreground">
                                {getDocDisplayTitle(doc)}
                              </p>
                              <p className="truncate text-sm font-semibold text-foreground">
                                {doc.to.name.trim() || "No client specified"}
                              </p>
                            </div>
                            <p className="shrink-0 font-mono text-sm font-bold text-foreground tabular-nums">
                              {formatCurrency(totals.grandTotal, numberFormat, {
                                fixedDecimals: true,
                              })}
                            </p>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex rounded-sm bg-muted px-2 py-0.5 text-[10px] font-medium text-muted-foreground uppercase">
                              {DOC_TYPE_LABELS[doc.type]}
                            </span>
                            <span
                              className={cn(
                                "inline-flex rounded-sm px-2 py-0.5 text-[10px] font-semibold uppercase",
                                statusMeta.badgeClass,
                              )}
                            >
                              {statusMeta.label}
                            </span>
                            <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                              {dateLabel || "—"}
                            </span>
                          </div>
                        </Link>
                        <div className="flex items-center justify-end gap-1 border-t border-border/60 px-2 py-1.5">
                          {canConvertToInvoice ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="xs"
                              className="gap-1 rounded-sm"
                              onClick={() => void handleConvert(doc)}
                            >
                              <span>To Invoice</span>
                              <ArrowRight className="size-3" aria-hidden="true" />
                            </Button>
                          ) : null}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Duplicate ${getDocDisplayTitle(doc)}`}
                            onClick={() => void handleDuplicate(doc)}
                          >
                            <Copy className="size-3.5" aria-hidden="true" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            aria-label={`Delete ${getDocDisplayTitle(doc)}`}
                            onClick={() => setPendingDelete(doc)}
                            className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          >
                            <Trash2 className="size-3.5" aria-hidden="true" />
                          </Button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
                <table className="hidden w-full border-collapse text-left text-sm md:table">
                  <thead className="sticky top-0 z-[1] border-b border-border bg-muted text-xs font-semibold text-foreground">
                    <tr className="divide-x divide-border">
                      <th className="w-36 px-3 py-2.5 whitespace-nowrap">No.</th>
                      <th className="px-3 py-2.5">Client</th>
                      <th className="w-28 px-3 py-2.5">Type</th>
                      <th className="w-28 px-3 py-2.5">Status</th>
                      <th className="w-40 px-3 py-2.5 whitespace-nowrap">Date</th>
                      <th className="w-36 px-3 py-2.5 text-right whitespace-nowrap">Total</th>
                      <th className="w-36 px-3 py-2.5 text-right whitespace-nowrap">
                        <span className="sr-only">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {listDocuments.map((doc) => {
                      const totals = calculateDocumentTotals(doc);
                      const displayStatus = deriveDisplayStatus(doc, todayIso);
                      const statusMeta = getStatusMeta(displayStatus);
                      const canConvertToInvoice =
                        DOCUMENT_FIELD_POLICY[doc.type].canConvertTo.includes("invoice");
                      const dateLabel =
                        calendarSystem === "bs"
                          ? formatBsDateLabel(doc.issueDate) || doc.issueDate
                          : doc.issueDate;

                      return (
                        <tr
                          key={doc.id}
                          onClick={(event) => {
                            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
                              return;
                            }
                            if ((event.target as HTMLElement).closest("a, button")) {
                              return;
                            }
                            navigate(`/finance/invoices/${doc.id}`);
                          }}
                          className="cursor-pointer divide-x divide-border transition-colors hover:bg-muted/35"
                        >
                          <td className="px-3 py-2.5 font-mono text-xs font-medium whitespace-nowrap text-muted-foreground">
                            <Link
                              to={`/finance/invoices/${doc.id}`}
                              className="hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-ring"
                            >
                              {getDocDisplayTitle(doc)}
                            </Link>
                          </td>
                          <td className="max-w-xs px-3 py-2.5">
                            <Link to={`/finance/invoices/${doc.id}`} className="block">
                              <p className="truncate font-semibold text-foreground">
                                {doc.to.name.trim() || "No client specified"}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {doc.items[0]?.description || `${doc.items.length} item(s)`}
                              </p>
                            </Link>
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="inline-flex rounded-sm bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground uppercase">
                              {DOC_TYPE_LABELS[doc.type]}
                            </span>
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={cn(
                                "inline-flex rounded-sm px-2 py-0.5 text-[11px] font-semibold uppercase",
                                statusMeta.badgeClass,
                              )}
                            >
                              {statusMeta.label}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-xs whitespace-nowrap text-muted-foreground tabular-nums">
                            {dateLabel || "—"}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono text-sm font-bold whitespace-nowrap text-foreground tabular-nums">
                            {formatCurrency(totals.grandTotal, numberFormat, {
                              fixedDecimals: true,
                            })}
                          </td>
                          <td className="px-2 py-2 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1">
                              {canConvertToInvoice ? (
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="xs"
                                  className="gap-1 rounded-sm"
                                  onClick={() => void handleConvert(doc)}
                                >
                                  <span>To Invoice</span>
                                  <ArrowRight className="size-3" aria-hidden="true" />
                                </Button>
                              ) : null}
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                aria-label={`Duplicate ${getDocDisplayTitle(doc)}`}
                                title="Duplicate"
                                onClick={() => void handleDuplicate(doc)}
                                className="text-muted-foreground hover:text-foreground"
                              >
                                <Copy className="size-3.5" aria-hidden="true" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                aria-label={`Delete ${getDocDisplayTitle(doc)}`}
                                title="Delete"
                                onClick={() => setPendingDelete(doc)}
                                className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="size-3.5" aria-hidden="true" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </>
            )}
          </div>
        </div>
      </div>

      <InvoiceDeleteDialog
        doc={pendingDelete}
        isDeleting={isDeleting}
        onCancel={() => setPendingDelete(null)}
        onConfirm={() => void confirmDelete()}
      />
    </WorkspaceFrame>
  );
}
