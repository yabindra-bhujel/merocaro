import {
  formatAmount,
  formatCurrency,
  formatPercent,
  type CurrencyNumberFormat,
} from "~/lib/currency";
import { getLocalTodayIso, type CalendarSystemPreference } from "~/lib/nepali-date";
import { cn } from "~/lib/utils";

import {
  deriveDisplayStatus,
  DOCUMENT_FIELD_POLICY,
  getStatusMeta,
  shouldShowPaymentOnPreview,
  shouldShowQrOnPreview,
} from "../domain/document-policy";
import type { BusinessDocument } from "../types";
import {
  formatInvoiceAdNoteWhenBs,
  formatInvoiceDateForCalendar,
} from "../utils/invoice-preview-format";
import {
  amountToWordsNpr,
  buildPreviewSubjectLine,
  calculateDocumentTotals,
  DOC_PREVIEW_INTRO,
  getDocHeading,
} from "../utils/invoice-math";
import { InvoiceRubberStamp } from "./invoice-rubber-stamp";

interface InvoiceA4PreviewProps {
  doc: BusinessDocument;
  calendarSystem: CalendarSystemPreference;
  numberFormat: CurrencyNumberFormat;
}

export function InvoiceA4Preview({ doc, calendarSystem, numberFormat }: InvoiceA4PreviewProps) {
  const totals = calculateDocumentTotals(doc);
  const heading = getDocHeading(doc.type, doc.taxMode);
  const policy = DOCUMENT_FIELD_POLICY[doc.type];
  const displayStatus = deriveDisplayStatus(doc, getLocalTodayIso());
  const statusMeta = getStatusMeta(displayStatus);
  const showPayment = shouldShowPaymentOnPreview(doc) && Boolean(doc.paymentInfo.trim());
  const showQr = shouldShowQrOnPreview(doc);
  const showNotes = Boolean(doc.notes.trim());
  const issueDateLabel = formatInvoiceDateForCalendar(doc.issueDate, calendarSystem);
  const dueDateLabel = formatInvoiceDateForCalendar(doc.dueDate, calendarSystem);
  const issueAdNote = formatInvoiceAdNoteWhenBs(doc.issueDate, calendarSystem);
  const dueAdNote = formatInvoiceAdNoteWhenBs(doc.dueDate, calendarSystem);
  const vatRateLabel = formatPercent(doc.vatRate);
  const showVatRow = doc.taxMode !== "none";
  const subject = buildPreviewSubjectLine(doc.items);

  const showPaidStamp = displayStatus === "paid";
  const showOverdueStamp = displayStatus === "overdue" && Boolean(statusMeta.stampLabel);

  const cellBorder = "border border-neutral-400";
  const headCell = cn(
    cellBorder,
    "bg-neutral-100 px-1.5 py-1.5 text-[10px] font-semibold text-neutral-800 sm:px-2 sm:py-2 sm:text-[11px]",
  );

  return (
    <article
      id="invoice-print-area"
      data-merocaro-invoice-print="source"
      aria-label="Document A4 preview"
      className="relative mx-auto flex min-h-0 w-full max-w-[794px] flex-col rounded-sm border border-border bg-white p-3 text-[13px] text-neutral-900 shadow-xs sm:min-h-[260mm] sm:p-8 print:min-h-[297mm] print:max-w-none print:rounded-none print:border-0 print:p-[12mm] print:shadow-none"
    >
      <header className="grid grid-cols-1 gap-8 pb-6 sm:grid-cols-2 print:grid-cols-2">
        <div className="min-w-0 space-y-3">
          <p className="text-[10px] font-semibold tracking-widest text-neutral-400 uppercase">
            Bill To
          </p>
          <div className="border-b-2 border-neutral-800 pb-2">
            <p className="text-lg font-bold text-neutral-950">
              {doc.to.name.trim() || "Client / Customer Name"}
            </p>
          </div>
          {doc.to.address ? (
            <p className="text-[12px] leading-relaxed whitespace-pre-line text-neutral-600">
              {doc.to.address}
            </p>
          ) : null}
          {doc.to.panVat ? (
            <p className="font-mono text-[11px] text-neutral-600">PAN/VAT {doc.to.panVat}</p>
          ) : null}
          {doc.to.phone || doc.to.email ? (
            <p className="text-[11px] text-neutral-500">
              {[doc.to.phone, doc.to.email].filter(Boolean).join(" · ")}
            </p>
          ) : null}
        </div>

        <div className="relative min-w-0 text-right">
          <h1 className="text-2xl font-bold tracking-tight text-neutral-950">{heading}</h1>
          <dl className="mt-4 space-y-1.5 text-left text-[12px] sm:ml-auto sm:w-max sm:text-right print:ml-auto print:w-max print:text-right">
            <div className="flex justify-between gap-6 sm:justify-end">
              <dt className="text-neutral-500">No.</dt>
              <dd className="font-mono font-medium text-neutral-900 tabular-nums">
                {doc.docNumber.trim() || "DRAFT"}
              </dd>
            </div>
            <div className="flex justify-between gap-6 sm:justify-end">
              <dt className="text-neutral-500">Issue Date</dt>
              <dd>
                <span className="font-mono font-medium tabular-nums">{issueDateLabel}</span>
                {issueAdNote ? (
                  <span className="ml-1 text-[10px] text-neutral-500">({issueAdNote})</span>
                ) : null}
              </dd>
            </div>
            {doc.dueDate ? (
              <div className="flex justify-between gap-6 sm:justify-end">
                <dt className="text-neutral-500">{policy.secondaryDateLabel}</dt>
                <dd>
                  <span className="font-mono font-medium tabular-nums">{dueDateLabel}</span>
                  {dueAdNote ? (
                    <span className="ml-1 text-[10px] text-neutral-500">({dueAdNote})</span>
                  ) : null}
                </dd>
              </div>
            ) : null}
          </dl>

          <div className="mt-5 border border-neutral-400 bg-neutral-50 p-3 text-left text-[11px] leading-relaxed">
            <p className="mb-1 text-[10px] font-semibold tracking-wide text-neutral-500 uppercase">
              From
            </p>
            <p className="text-sm font-bold text-neutral-950">
              {doc.from.name.trim() || "Your Business / Name"}
            </p>
            {doc.from.address ? (
              <p className="mt-1 whitespace-pre-line text-neutral-600">{doc.from.address}</p>
            ) : null}
            {doc.from.panVat ? (
              <p className="mt-1 font-mono text-neutral-600">PAN/VAT {doc.from.panVat}</p>
            ) : null}
            {doc.from.phone || doc.from.email ? (
              <p className="mt-1 text-neutral-500">
                {[doc.from.phone, doc.from.email].filter(Boolean).join(" · ")}
              </p>
            ) : null}
          </div>
        </div>
      </header>

      <p className="mb-4 text-[12px] text-neutral-700">{DOC_PREVIEW_INTRO[doc.type]}</p>

      <section className="mb-5 space-y-2">
        <p className="text-[12px] text-neutral-600">
          <span className="font-semibold text-neutral-800">Subject: </span>
          {subject}
        </p>
        <div className="border-2 border-neutral-800 px-4 py-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold text-neutral-800">Amount Due</span>
            <span className="font-mono text-2xl font-bold tracking-tight whitespace-nowrap text-neutral-950 tabular-nums">
              {formatCurrency(displayStatus === "paid" ? 0 : totals.grandTotal, numberFormat, {
                fixedDecimals: true,
              })}
            </span>
          </div>
        </div>
      </section>

      <section className="mb-5 overflow-x-auto print:overflow-visible">
        <table className="w-full border-collapse text-[11px] sm:min-w-[460px] sm:text-[12px] print:min-w-0">
          <thead>
            <tr>
              <th className={cn(headCell, "w-7 text-center sm:w-10")}>#</th>
              <th className={cn(headCell, "text-left")}>Description</th>
              <th className={cn(headCell, "w-12 text-right sm:w-20")}>Qty</th>
              <th className={cn(headCell, "w-18 text-right sm:w-24")}>Rate</th>
              <th className={cn(headCell, "w-20 text-right sm:w-28")}>Amount</th>
            </tr>
          </thead>
          <tbody>
            {doc.items.length === 0 ? (
              <tr>
                <td colSpan={5} className={cn(cellBorder, "py-10 text-center text-neutral-400")}>
                  No items added yet.
                </td>
              </tr>
            ) : (
              doc.items.map((item, index) => {
                const lineAmount = item.quantity * item.unitPrice;
                const bodyCell = cn(cellBorder, "px-1.5 py-2 align-top sm:px-2 sm:py-2.5");
                return (
                  <tr key={item.id}>
                    <td
                      className={cn(
                        bodyCell,
                        "text-center font-mono text-[10px] text-neutral-500 tabular-nums sm:text-[11px]",
                      )}
                    >
                      {index + 1}
                    </td>
                    <td
                      className={cn(bodyCell, "break-words whitespace-pre-wrap text-neutral-900")}
                    >
                      {item.description || "—"}
                    </td>
                    <td
                      className={cn(bodyCell, "text-right font-mono text-neutral-700 tabular-nums")}
                    >
                      {item.quantity}
                      {item.unit ? (
                        <span className="ml-0.5 font-sans text-[10px] text-neutral-400">
                          {item.unit}
                        </span>
                      ) : null}
                    </td>
                    <td
                      className={cn(
                        bodyCell,
                        "text-right font-mono whitespace-nowrap text-neutral-700 tabular-nums",
                      )}
                    >
                      {formatAmount(item.unitPrice, numberFormat, { fixedDecimals: true })}
                    </td>
                    <td
                      className={cn(
                        bodyCell,
                        "text-right font-mono font-semibold whitespace-nowrap text-neutral-950 tabular-nums",
                      )}
                    >
                      {formatAmount(lineAmount, numberFormat, { fixedDecimals: true })}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </section>

      <section className="mb-6 flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between print:flex-row">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          {policy.showAmountInWords ? (
            <div>
              <p className="text-[10px] font-semibold tracking-widest text-neutral-400 uppercase">
                Amount in Words
              </p>
              <p className="mt-1 text-[12px] leading-relaxed text-neutral-600">
                {amountToWordsNpr(totals.grandTotal)}
              </p>
            </div>
          ) : null}

          {showPaidStamp ? (
            <div className="pt-1" aria-label="Paid stamp">
              <InvoiceRubberStamp label="PAID" className="h-14 w-36 -rotate-[6deg]" />
            </div>
          ) : showOverdueStamp ? (
            <div className="pt-1" aria-label="Overdue stamp">
              <InvoiceRubberStamp label="OVERDUE" className="h-14 w-40 -rotate-[6deg]" />
            </div>
          ) : null}
        </div>

        <div className="w-full shrink-0 sm:w-72 print:w-72">
          <dl className="w-full border border-neutral-400 text-[12px]">
            <div className="flex border-b border-neutral-400">
              <dt className="w-2/5 shrink-0 border-r border-neutral-400 bg-neutral-50 px-3 py-2 text-neutral-600">
                Subtotal
              </dt>
              <dd className="w-3/5 px-3 py-2 text-right font-mono whitespace-nowrap tabular-nums">
                {formatAmount(totals.subtotal, numberFormat, { fixedDecimals: true })}
              </dd>
            </div>
            {totals.discountAmount > 0 ? (
              <div className="flex border-b border-neutral-400">
                <dt className="w-2/5 shrink-0 border-r border-neutral-400 bg-neutral-50 px-3 py-2 text-neutral-600">
                  Discount
                </dt>
                <dd className="w-3/5 px-3 py-2 text-right font-mono whitespace-nowrap tabular-nums">
                  -{formatAmount(totals.discountAmount, numberFormat, { fixedDecimals: true })}
                </dd>
              </div>
            ) : null}
            {showVatRow ? (
              <>
                <div className="flex border-b border-neutral-400">
                  <dt className="w-2/5 shrink-0 border-r border-neutral-400 bg-neutral-50 px-3 py-2 text-neutral-600">
                    Taxable
                  </dt>
                  <dd className="w-3/5 px-3 py-2 text-right font-mono whitespace-nowrap tabular-nums">
                    {formatAmount(totals.taxableAmount, numberFormat, { fixedDecimals: true })}
                  </dd>
                </div>
                <div className="flex border-b border-neutral-400">
                  <dt className="w-2/5 shrink-0 border-r border-neutral-400 bg-neutral-50 px-3 py-2 text-neutral-600">
                    VAT ({vatRateLabel})
                  </dt>
                  <dd className="w-3/5 px-3 py-2 text-right font-mono whitespace-nowrap tabular-nums">
                    {formatAmount(totals.vatAmount, numberFormat, { fixedDecimals: true })}
                  </dd>
                </div>
              </>
            ) : null}
            <div className="flex bg-neutral-100 font-bold">
              <dt className="w-2/5 shrink-0 border-r border-neutral-400 px-3 py-2.5 text-neutral-900">
                Total
              </dt>
              <dd className="w-3/5 px-3 py-2.5 text-right font-mono text-sm whitespace-nowrap tabular-nums">
                {formatCurrency(totals.grandTotal, numberFormat, { fixedDecimals: true })}
              </dd>
            </div>
            {displayStatus === "paid" ? (
              <>
                <div className="flex border-t border-neutral-400">
                  <dt className="w-2/5 shrink-0 border-r border-neutral-400 bg-neutral-50 px-3 py-2 text-neutral-600">
                    Amount paid
                  </dt>
                  <dd className="w-3/5 px-3 py-2 text-right font-mono whitespace-nowrap text-emerald-700 tabular-nums">
                    {formatCurrency(totals.grandTotal, numberFormat, { fixedDecimals: true })}
                  </dd>
                </div>
                <div className="flex border-t border-neutral-400">
                  <dt className="w-2/5 shrink-0 border-r border-neutral-400 bg-neutral-50 px-3 py-2 text-neutral-600">
                    Amount due
                  </dt>
                  <dd className="w-3/5 px-3 py-2 text-right font-mono font-semibold whitespace-nowrap tabular-nums">
                    {formatCurrency(0, numberFormat, { fixedDecimals: true })}
                  </dd>
                </div>
              </>
            ) : null}
          </dl>
        </div>
      </section>

      <footer className="mt-auto flex flex-col gap-6 border-t border-neutral-300 pt-6 sm:flex-row sm:items-end sm:justify-between print:flex-row">
        <div className="flex min-w-0 flex-1 items-end gap-4">
          {showQr ? (
            <div className="flex shrink-0 flex-col items-center gap-1">
              <img
                src={doc.qrDataUrl}
                alt="Payment QR code"
                className="size-24 border border-neutral-400 object-contain p-1"
              />
              <span className="text-[9px] font-medium tracking-wider text-neutral-400 uppercase">
                Scan to pay
              </span>
            </div>
          ) : null}
          <div className="min-w-0 space-y-3 text-[11px] leading-relaxed">
            {showPayment ? (
              <div>
                <p className="text-[10px] font-semibold tracking-widest text-neutral-400 uppercase">
                  Payment Details
                </p>
                <p className="mt-0.5 whitespace-pre-line text-neutral-700">{doc.paymentInfo}</p>
              </div>
            ) : null}
            {showNotes ? (
              <div>
                <p className="text-[10px] font-semibold tracking-widest text-neutral-400 uppercase">
                  Notes
                </p>
                <p className="mt-0.5 whitespace-pre-line text-neutral-600">{doc.notes}</p>
              </div>
            ) : null}
          </div>
        </div>
        <div className="shrink-0 text-center">
          <div className="w-40 border-t border-neutral-400 pt-1.5 text-[10px] font-medium tracking-wider text-neutral-500 uppercase">
            Authorized Signature
          </div>
        </div>
      </footer>
    </article>
  );
}
