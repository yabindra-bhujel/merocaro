import {
  Building2,
  ClipboardList,
  CreditCard,
  FileClock,
  FileText,
  Hash,
  ListChecks,
  Lock,
  Mail,
  MapPin,
  Phone,
  Plus,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";
import { Textarea } from "~/components/ui/textarea";
import {
  formatAmount,
  formatCurrency,
  formatPercent,
  type CurrencyNumberFormat,
} from "~/lib/currency";
import { getLocalTodayIso } from "~/lib/nepali-date";
import { IconInput } from "~/shared/components/icon-input";
import { SegmentedControl, type SegmentedOption } from "~/shared/components/segmented-control";

import {
  canChangeDocType,
  deriveDisplayStatus,
  DOCUMENT_FIELD_POLICY,
  getStatusMeta,
  isDocumentEditable,
} from "../domain/document-policy";
import {
  createEmptyLineItem,
  type BusinessDocType,
  type BusinessDocUpdateInput,
  type BusinessDocument,
  type InvoiceLineItem,
  type InvoiceParty,
  type InvoiceTaxMode,
} from "../types";
import {
  calculateDocumentTotals,
  formatBsDateLabel,
  isValidQrDataUrl,
  resolveDocNumberForType,
} from "../utils/invoice-math";
import { listRecentBillToParties } from "../utils/recipient-recent";

const TYPE_OPTIONS: readonly SegmentedOption<BusinessDocType>[] = [
  { value: "invoice", label: "Invoice", icon: FileText },
  { value: "quotation", label: "Quotation", icon: ClipboardList },
  { value: "proforma", label: "Proforma", icon: FileClock },
];

const TAX_MODE_OPTIONS: readonly SegmentedOption<InvoiceTaxMode>[] = [
  { value: "none", label: "No VAT" },
  { value: "add", label: "Add 13%" },
  { value: "extract", label: "Incl. 13%" },
];

const MAX_QR_FILE_BYTES = 350_000;

interface InvoiceEditorFormProps {
  doc: BusinessDocument;
  allDocs: readonly BusinessDocument[];
  numberFormat: CurrencyNumberFormat;
  onChange: (patch: Partial<BusinessDocUpdateInput>) => void;
  onReopenDraft?: () => void;
}

export function InvoiceEditorForm({
  doc,
  allDocs,
  numberFormat,
  onChange,
  onReopenDraft,
}: InvoiceEditorFormProps) {
  const qrInputRef = useRef<HTMLInputElement | null>(null);
  const [qrError, setQrError] = useState<string | null>(null);

  const recentBillTo = useMemo(
    () => listRecentBillToParties(allDocs.filter((item) => item.id !== doc.id)),
    [allDocs, doc.id],
  );

  const billToFilled = Boolean(
    doc.to.name.trim() ||
    doc.to.address.trim() ||
    doc.to.panVat.trim() ||
    doc.to.phone.trim() ||
    doc.to.email.trim(),
  );
  const showRecentBillTo = recentBillTo.length > 0 && !billToFilled;

  const policy = DOCUMENT_FIELD_POLICY[doc.type];
  const editable = isDocumentEditable(doc);
  const typeEditable = canChangeDocType(doc);
  const displayStatus = deriveDisplayStatus(doc, getLocalTodayIso());
  const statusMeta = getStatusMeta(displayStatus);
  const totals = calculateDocumentTotals(doc);
  const vatRateLabel = formatPercent(doc.vatRate);

  function handleTypeChange(nextType: BusinessDocType) {
    if (nextType === doc.type) {
      return;
    }
    const otherDocs = allDocs.filter((item) => item.id !== doc.id);
    const nextDocNumber = resolveDocNumberForType(
      doc.docNumber,
      nextType,
      otherDocs,
      doc.issueDate,
    );
    onChange({
      type: nextType,
      docNumber: nextDocNumber,
    });
  }

  function updateParty(which: "from" | "to", field: keyof InvoiceParty, value: string) {
    onChange({
      [which]: {
        ...doc[which],
        [field]: value,
      },
    });
  }

  function updateItem(id: string, patch: Partial<InvoiceLineItem>) {
    onChange({
      items: doc.items.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  }

  function addItem() {
    onChange({
      items: [...doc.items, createEmptyLineItem()],
    });
  }

  function removeItem(id: string) {
    const next = doc.items.filter((item) => item.id !== id);
    onChange({
      items: next.length > 0 ? next : [createEmptyLineItem()],
    });
  }

  function handleImageUpload(
    file: File | undefined,
    onSuccess: (dataUrl: string) => void,
    setErrorMessage: (message: string | null) => void,
  ) {
    if (!file) {
      return;
    }
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setErrorMessage("Please choose a PNG, JPG, or WebP image.");
      return;
    }
    if (file.size > MAX_QR_FILE_BYTES) {
      setErrorMessage("Image must be smaller than 350 KB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!isValidQrDataUrl(result)) {
        setErrorMessage("Could not read this image format.");
        return;
      }
      setErrorMessage(null);
      onSuccess(result);
    };
    reader.onerror = () => {
      setErrorMessage("Failed to read image.");
    };
    reader.readAsDataURL(file);
  }

  function handleQrUpload(file: File | undefined) {
    if (!file) {
      return;
    }
    handleImageUpload(file, (dataUrl) => onChange({ qrDataUrl: dataUrl }), setQrError);
  }

  const issueBs = formatBsDateLabel(doc.issueDate);
  const dueBs = formatBsDateLabel(doc.dueDate);

  return (
    <div className="space-y-4 p-4 lg:p-5">
      {!editable ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border bg-muted/50 px-3.5 py-2.5 text-xs text-muted-foreground"
        >
          <span className="flex items-center gap-2">
            <Lock className="size-3.5 shrink-0" aria-hidden="true" />
            <span>
              This document is <strong className="text-foreground">{statusMeta.label}</strong> and
              locked to prevent accidental changes.
            </span>
          </span>
          {onReopenDraft ? (
            <Button type="button" variant="outline" size="xs" onClick={onReopenDraft}>
              Reopen as Draft
            </Button>
          ) : null}
        </div>
      ) : null}

      <fieldset disabled={!editable} className="min-w-0 space-y-4 disabled:opacity-75">
        {/* Document Details card */}
        <section className="rounded-sm border border-border bg-card p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <h2 className="flex items-center gap-2 text-xs font-bold tracking-wide text-foreground uppercase">
              <FileText className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span>Basic Information</span>
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="doc-number" className="text-xs font-medium text-muted-foreground">
                Document Number
              </Label>
              <IconInput
                id="doc-number"
                icon={Hash}
                size="compact"
                numeric
                value={doc.docNumber}
                onChange={(e) => onChange({ docNumber: e.target.value })}
                placeholder={
                  doc.type === "quotation"
                    ? "QTN-8384-001"
                    : doc.type === "proforma"
                      ? "PRO-8384-001"
                      : "INV-8384-001"
                }
                className="rounded-sm"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="doc-type" className="text-xs font-medium text-muted-foreground">
                Document Type
              </Label>
              <Select
                value={doc.type}
                disabled={!typeEditable}
                onValueChange={(value) => handleTypeChange(value as BusinessDocType)}
              >
                <SelectTrigger id="doc-type" className="h-8 w-full rounded-sm text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TYPE_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value} className="text-xs">
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-1">
              <Label htmlFor="doc-issue-date" className="text-xs font-medium text-muted-foreground">
                Issue Date (AD)
              </Label>
              <Input
                id="doc-issue-date"
                type="date"
                size="compact"
                numeric
                value={doc.issueDate}
                onChange={(e) => onChange({ issueDate: e.target.value })}
                className="rounded-sm"
              />
              {issueBs ? (
                <p className="font-mono text-[11px] text-muted-foreground">BS: {issueBs}</p>
              ) : null}
            </div>

            <div className="space-y-1">
              <Label htmlFor="doc-due-date" className="text-xs font-medium text-muted-foreground">
                {policy.secondaryDateLabel} (AD)
              </Label>
              <Input
                id="doc-due-date"
                type="date"
                size="compact"
                numeric
                value={doc.dueDate}
                onChange={(e) => onChange({ dueDate: e.target.value })}
                className="rounded-sm"
              />
              {dueBs ? (
                <p className="font-mono text-[11px] text-muted-foreground">BS: {dueBs}</p>
              ) : null}
            </div>
          </div>

          {/* Sender (From) grouped with Basic Information */}
          <div className="mt-5 space-y-2.5 border-t border-border pt-4">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-muted-foreground uppercase">
              <Building2 className="size-3" aria-hidden="true" />
              <span>From</span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <IconInput
                icon={Building2}
                size="compact"
                aria-label="Sender name"
                placeholder="Your business / full name"
                value={doc.from.name}
                onChange={(e) => updateParty("from", "name", e.target.value)}
                className="rounded-sm"
              />
              <IconInput
                icon={MapPin}
                size="compact"
                aria-label="Sender address"
                placeholder="Address (e.g., Lalitpur, Nepal)"
                value={doc.from.address}
                onChange={(e) => updateParty("from", "address", e.target.value)}
                className="rounded-sm"
              />
              <IconInput
                icon={Hash}
                size="compact"
                numeric
                aria-label="Sender PAN or VAT number"
                placeholder="PAN / VAT No."
                value={doc.from.panVat}
                onChange={(e) => updateParty("from", "panVat", e.target.value)}
                className="rounded-sm"
              />
              <IconInput
                icon={Phone}
                size="compact"
                aria-label="Sender phone"
                placeholder="Phone"
                value={doc.from.phone}
                onChange={(e) => updateParty("from", "phone", e.target.value)}
                className="rounded-sm"
              />
            </div>
            <IconInput
              icon={Mail}
              size="compact"
              aria-label="Sender email"
              placeholder="Email"
              type="email"
              value={doc.from.email}
              onChange={(e) => updateParty("from", "email", e.target.value)}
              className="rounded-sm"
            />
          </div>
        </section>

        {/* Bill To (Recipient) card */}
        <section className="rounded-sm border border-border bg-card p-4">
          <h2 className="flex items-center gap-2 border-b border-border pb-3 text-xs font-bold tracking-wide text-foreground uppercase">
            <User className="size-3.5 text-muted-foreground" aria-hidden="true" />
            <span>Bill To</span>
          </h2>

          <div className="mt-4 space-y-2.5">
            {showRecentBillTo ? (
              <div className="space-y-1.5">
                <p className="text-[11px] font-medium text-muted-foreground">Recent clients</p>
                <div className="flex flex-wrap gap-1.5">
                  {recentBillTo.map((party) => {
                    const label = party.name.trim();
                    const key = `${label}|${party.panVat}`;
                    return (
                      <Button
                        key={key}
                        type="button"
                        variant="outline"
                        size="xs"
                        className="h-7 max-w-[12rem] truncate rounded-sm text-[11px]"
                        title={label}
                        onClick={() => onChange({ to: { ...party } })}
                      >
                        {label}
                      </Button>
                    );
                  })}
                </div>
              </div>
            ) : null}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <IconInput
                icon={User}
                size="compact"
                aria-label="Client name"
                placeholder="Client / company name"
                value={doc.to.name}
                onChange={(e) => updateParty("to", "name", e.target.value)}
                className="rounded-sm"
              />
              <IconInput
                icon={MapPin}
                size="compact"
                aria-label="Client address"
                placeholder="Address"
                value={doc.to.address}
                onChange={(e) => updateParty("to", "address", e.target.value)}
                className="rounded-sm"
              />
              <IconInput
                icon={Hash}
                size="compact"
                numeric
                aria-label="Client PAN or VAT number"
                placeholder="PAN / VAT No."
                value={doc.to.panVat}
                onChange={(e) => updateParty("to", "panVat", e.target.value)}
                className="rounded-sm"
              />
              <IconInput
                icon={Phone}
                size="compact"
                aria-label="Client phone"
                placeholder="Phone"
                value={doc.to.phone}
                onChange={(e) => updateParty("to", "phone", e.target.value)}
                className="rounded-sm"
              />
            </div>
            <IconInput
              icon={Mail}
              size="compact"
              aria-label="Client email"
              placeholder="Email"
              type="email"
              value={doc.to.email}
              onChange={(e) => updateParty("to", "email", e.target.value)}
              className="rounded-sm"
            />
          </div>
        </section>

        {/* Line Items table with live tfoot (inspired by merocaro-receipt) */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-xs font-bold tracking-wide text-foreground uppercase">
              <ListChecks className="size-3.5 text-muted-foreground" aria-hidden="true" />
              <span>Line Items</span>
            </h2>
            <SegmentedControl
              label="VAT mode"
              options={TAX_MODE_OPTIONS}
              value={doc.taxMode}
              onChange={(taxMode) => onChange({ taxMode })}
              size="sm"
            />
          </div>

          <div className="min-w-0 overflow-x-auto rounded-sm border border-border bg-card">
            <table className="w-full min-w-[600px] border-collapse text-sm">
              <thead className="border-b border-border bg-muted text-left text-xs font-semibold text-foreground">
                <tr className="divide-x divide-border">
                  <th className="px-3 py-2">Description</th>
                  <th className="w-24 px-2 py-2 text-right">Qty</th>
                  <th className="w-20 px-2 py-2">Unit</th>
                  <th className="w-28 px-2 py-2 text-right">Rate</th>
                  <th className="w-28 px-3 py-2 text-right">Amount</th>
                  <th className="w-10 px-1 py-2">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {doc.items.map((item, index) => {
                  const lineTotal = item.quantity * item.unitPrice;
                  return (
                    <tr key={item.id} className="divide-x divide-border align-top">
                      <td className="px-2 py-1.5">
                        <Textarea
                          aria-label={`Item ${index + 1} description`}
                          size="compact"
                          rows={1}
                          placeholder="Service or product"
                          value={item.description}
                          onChange={(e) => updateItem(item.id, { description: e.target.value })}
                          className="min-h-8 resize-y rounded-sm py-1.5 leading-snug"
                        />
                      </td>
                      <td className="px-1.5 py-1.5">
                        <Input
                          aria-label={`Item ${index + 1} quantity`}
                          size="compact"
                          numeric
                          type="number"
                          min={0}
                          step="any"
                          placeholder="0"
                          value={item.quantity === 0 ? "" : item.quantity}
                          onChange={(e) =>
                            updateItem(item.id, {
                              quantity: Math.max(0, Number.parseFloat(e.target.value) || 0),
                            })
                          }
                          className="rounded-sm text-right [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        />
                      </td>
                      <td className="px-1.5 py-1.5">
                        <Input
                          aria-label={`Item ${index + 1} unit`}
                          size="compact"
                          placeholder="unit"
                          value={item.unit}
                          onChange={(e) => updateItem(item.id, { unit: e.target.value })}
                          className="rounded-sm"
                        />
                      </td>
                      <td className="px-1.5 py-1.5">
                        <Input
                          aria-label={`Item ${index + 1} rate`}
                          size="compact"
                          numeric
                          type="number"
                          min={0}
                          step="any"
                          placeholder="0"
                          value={item.unitPrice === 0 ? "" : item.unitPrice}
                          onChange={(e) =>
                            updateItem(item.id, {
                              unitPrice: Math.max(0, Number.parseFloat(e.target.value) || 0),
                            })
                          }
                          className="rounded-sm text-right [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                        />
                      </td>
                      <td className="px-3 pt-3 pb-1.5 text-right font-mono text-xs font-semibold text-foreground tabular-nums">
                        {formatAmount(lineTotal, numberFormat)}
                      </td>
                      <td className="px-1 pt-2.5 pb-1.5 text-center">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          disabled={doc.items.length === 1}
                          aria-label={`Remove item ${index + 1}`}
                          onClick={() => removeItem(item.id)}
                          className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t border-border bg-muted/30 text-xs">
                <tr className="divide-x divide-border">
                  <td colSpan={4} className="px-3 py-2 text-right text-muted-foreground">
                    Subtotal
                  </td>
                  <td className="px-3 py-2 text-right font-mono font-medium whitespace-nowrap text-foreground tabular-nums">
                    {formatCurrency(totals.subtotal, numberFormat, { fixedDecimals: true })}
                  </td>
                  <td />
                </tr>
                <tr className="divide-x divide-border border-t border-border">
                  <td colSpan={4} className="px-3 py-1.5 text-right text-muted-foreground">
                    <Label htmlFor="doc-discount" className="text-xs font-normal">
                      Discount (NPR)
                    </Label>
                  </td>
                  <td className="px-1.5 py-1">
                    <Input
                      id="doc-discount"
                      size="tight"
                      numeric
                      type="number"
                      min={0}
                      step="any"
                      placeholder="0"
                      value={doc.discountAmount === 0 ? "" : doc.discountAmount}
                      onChange={(e) =>
                        onChange({
                          discountAmount: Math.max(0, Number.parseFloat(e.target.value) || 0),
                        })
                      }
                      className="rounded-sm text-right"
                    />
                  </td>
                  <td />
                </tr>
                <tr className="divide-x divide-border border-t border-border">
                  <td colSpan={4} className="px-3 py-2 text-right text-muted-foreground">
                    VAT {doc.taxMode === "none" ? "(Exempt)" : `(${vatRateLabel})`}
                  </td>
                  <td className="px-3 py-2 text-right font-mono font-medium whitespace-nowrap text-foreground tabular-nums">
                    {formatCurrency(totals.vatAmount, numberFormat, { fixedDecimals: true })}
                  </td>
                  <td />
                </tr>
                <tr className="divide-x divide-border border-t border-border font-semibold text-foreground">
                  <td colSpan={4} className="px-3 py-2.5 text-right text-sm">
                    Total
                  </td>
                  <td className="px-3 py-2.5 text-right font-mono text-sm whitespace-nowrap tabular-nums">
                    {formatCurrency(totals.grandTotal, numberFormat, { fixedDecimals: true })}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addItem}
            className="gap-1.5 rounded-sm"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Add line item
          </Button>
        </section>

        {/* Payment details, QR & Notes card */}
        <section className="space-y-4 rounded-sm border border-border bg-card p-4">
          <h2 className="flex items-center gap-2 border-b border-border pb-3 text-xs font-bold tracking-wide text-foreground uppercase">
            <CreditCard className="size-3.5 text-muted-foreground" aria-hidden="true" />
            <span>{policy.showPaymentDetails ? "Payment & Notes" : "Notes & Terms"}</span>
          </h2>

          {policy.showPaymentDetails ? (
            <div className="space-y-1">
              <Label htmlFor="doc-payment" className="text-xs font-medium text-muted-foreground">
                Payment Details (Bank / eSewa / Khalti)
              </Label>
              <Textarea
                id="doc-payment"
                size="compact"
                rows={3}
                placeholder={"Bank: Nabil Bank\nA/C Name: ...\nA/C No: ..."}
                value={doc.paymentInfo}
                onChange={(e) => onChange({ paymentInfo: e.target.value })}
                className="rounded-sm"
              />
            </div>
          ) : null}

          {policy.showQrCode ? (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Payment QR (Fonepay / ConnectIPS — optional)
                </span>
                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    className="gap-1 rounded-sm"
                    onClick={() => qrInputRef.current?.click()}
                  >
                    <Upload className="size-3" aria-hidden="true" />
                    {doc.qrDataUrl ? "Replace QR" : "Upload QR"}
                  </Button>
                  {doc.qrDataUrl ? (
                    <Button
                      type="button"
                      variant="ghost"
                      size="xs"
                      onClick={() => onChange({ qrDataUrl: "" })}
                      className="gap-1 rounded-sm text-muted-foreground hover:text-destructive"
                    >
                      <X className="size-3" aria-hidden="true" />
                      Clear
                    </Button>
                  ) : null}
                </div>
              </div>

              <input
                ref={qrInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => {
                  handleQrUpload(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />

              {qrError ? (
                <p role="alert" className="text-xs text-destructive">
                  {qrError}
                </p>
              ) : null}

              {doc.qrDataUrl ? (
                <img
                  src={doc.qrDataUrl}
                  alt="Uploaded payment QR preview"
                  className="size-20 rounded-sm border border-border object-contain p-1"
                />
              ) : null}
            </div>
          ) : null}

          <div className="space-y-1">
            <Label htmlFor="doc-notes" className="text-xs font-medium text-muted-foreground">
              Notes &amp; Terms
            </Label>
            <Textarea
              id="doc-notes"
              size="compact"
              rows={2}
              placeholder="Thank you for your business!"
              value={doc.notes}
              onChange={(e) => onChange({ notes: e.target.value })}
              className="rounded-sm"
            />
          </div>
        </section>
      </fieldset>
    </div>
  );
}
