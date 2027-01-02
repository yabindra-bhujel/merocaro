import { VAT_TDS_RULES } from "~/features/finance/vat-tds/data/tds-rates";
import { createSchemaInitializer, type SqlDatabase } from "~/lib/db/database";
import { getLocalDatabase } from "~/lib/db/sqlite-client";
import { recordTombstone } from "~/lib/db/tombstones";
import { getLocalTodayIso } from "~/lib/nepali-date";

import {
  EMPTY_INVOICE_PARTY,
  createEmptyLineItem,
  type BusinessDocCreateInput,
  type BusinessDocUpdateInput,
  type BusinessDocument,
} from "../types";
import { isValidQrDataUrl } from "../utils/invoice-math";
import type { InvoiceRepository } from "./invoice-repository";
import {
  BUSINESS_DOC_COLUMNS_SQL,
  CREATE_BUSINESS_DOCS_TABLE_SQL,
  mapBusinessDocRow,
  type BusinessDocumentRow,
} from "./invoice-schema";

export function createSqliteInvoiceRepository(
  database: SqlDatabase = getLocalDatabase(),
): InvoiceRepository {
  const ensureSchema = createSchemaInitializer(() => database.exec(CREATE_BUSINESS_DOCS_TABLE_SQL));

  async function getById(id: string): Promise<BusinessDocument> {
    const rows = await database.query<BusinessDocumentRow>(
      `SELECT ${BUSINESS_DOC_COLUMNS_SQL} FROM business_documents WHERE id = ?`,
      [id],
    );

    if (rows.length === 0) {
      throw new Error("Document not found");
    }

    return mapBusinessDocRow(rows[0]);
  }

  return {
    async list(): Promise<BusinessDocument[]> {
      await ensureSchema();
      const rows = await database.query<BusinessDocumentRow>(
        `SELECT ${BUSINESS_DOC_COLUMNS_SQL}
         FROM business_documents
         ORDER BY updated_at DESC`,
      );
      return rows.map(mapBusinessDocRow);
    },

    async create(input: BusinessDocCreateInput = {}): Promise<BusinessDocument> {
      await ensureSchema();
      const now = new Date().toISOString();
      const qrDataUrl = input.qrDataUrl ?? "";
      const doc: BusinessDocument = {
        id: crypto.randomUUID(),
        type: input.type ?? "invoice",
        docNumber: input.docNumber ?? "",
        status: input.status ?? "draft",
        issueDate: input.issueDate ?? getLocalTodayIso(),
        dueDate: input.dueDate ?? "",
        from: input.from ?? { ...EMPTY_INVOICE_PARTY },
        to: input.to ?? { ...EMPTY_INVOICE_PARTY },
        items: input.items && input.items.length > 0 ? input.items : [createEmptyLineItem()],
        discountAmount: input.discountAmount ?? 0,
        taxMode: input.taxMode ?? "none",
        vatRate: input.vatRate ?? VAT_TDS_RULES.vatRate,
        paymentInfo: input.paymentInfo ?? "",
        notes: input.notes ?? "",
        qrDataUrl: isValidQrDataUrl(qrDataUrl) ? qrDataUrl : "",
        createdAt: now,
        updatedAt: now,
      };

      await database.exec(
        `INSERT INTO business_documents (${BUSINESS_DOC_COLUMNS_SQL})
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          doc.id,
          doc.type,
          doc.docNumber,
          doc.status,
          doc.issueDate,
          doc.dueDate,
          JSON.stringify(doc.from),
          JSON.stringify(doc.to),
          JSON.stringify(doc.items),
          doc.discountAmount,
          doc.taxMode,
          doc.vatRate,
          doc.paymentInfo,
          doc.notes,
          doc.qrDataUrl,
          doc.createdAt,
          doc.updatedAt,
        ],
      );

      return doc;
    },

    async update(id: string, input: BusinessDocUpdateInput): Promise<BusinessDocument> {
      await ensureSchema();
      const sanitizedQr = isValidQrDataUrl(input.qrDataUrl) ? input.qrDataUrl : "";

      await database.exec(
        `UPDATE business_documents
         SET type = ?, doc_number = ?, status = ?, issue_date = ?, due_date = ?,
             from_json = ?, to_json = ?, items_json = ?, discount_amount = ?,
             tax_mode = ?, vat_rate = ?, payment_info = ?, notes = ?,
             qr_data_url = ?, updated_at = ?
         WHERE id = ?`,
        [
          input.type,
          input.docNumber,
          input.status,
          input.issueDate,
          input.dueDate,
          JSON.stringify(input.from),
          JSON.stringify(input.to),
          JSON.stringify(input.items),
          input.discountAmount,
          input.taxMode,
          input.vatRate,
          input.paymentInfo,
          input.notes,
          sanitizedQr,
          new Date().toISOString(),
          id,
        ],
      );

      return getById(id);
    },

    async remove(id: string): Promise<void> {
      await ensureSchema();
      await database.exec(`DELETE FROM business_documents WHERE id = ?`, [id]);
      await recordTombstone(database, "business_documents", [id]);
    },
  };
}
