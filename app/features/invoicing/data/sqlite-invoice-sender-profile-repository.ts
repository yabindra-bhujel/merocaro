import { createSchemaInitializer, type SqlDatabase } from "~/lib/db/database";
import { getLocalDatabase } from "~/lib/db/sqlite-client";

import type { InvoiceSenderProfileRepository } from "./invoice-sender-profile-repository";
import {
  CREATE_INVOICE_SENDER_PROFILE_TABLE_SQL,
  emptyInvoiceSenderProfile,
  INVOICE_SENDER_PROFILE_COLUMNS_SQL,
  mapInvoiceSenderProfileRow,
  sanitizeInvoiceSenderProfile,
  SENDER_PROFILE_ROW_ID,
  type InvoiceSenderProfile,
  type InvoiceSenderProfileRow,
} from "./invoice-sender-profile-schema";

export function createSqliteInvoiceSenderProfileRepository(
  database: SqlDatabase = getLocalDatabase(),
): InvoiceSenderProfileRepository {
  const ensureSchema = createSchemaInitializer(async () => {
    await database.exec(CREATE_INVOICE_SENDER_PROFILE_TABLE_SQL);
    const now = new Date().toISOString();
    await database.exec(
      `INSERT OR IGNORE INTO invoice_sender_profile (${INVOICE_SENDER_PROFILE_COLUMNS_SQL})
       VALUES (?, ?, ?, ?, ?)`,
      [SENDER_PROFILE_ROW_ID, "{}", "", "", now],
    );
  });

  async function readRow(): Promise<InvoiceSenderProfile> {
    await ensureSchema();
    const rows = await database.query<InvoiceSenderProfileRow>(
      `SELECT ${INVOICE_SENDER_PROFILE_COLUMNS_SQL}
       FROM invoice_sender_profile
       WHERE id = ?`,
      [SENDER_PROFILE_ROW_ID],
    );
    if (rows.length === 0) {
      return emptyInvoiceSenderProfile();
    }
    return mapInvoiceSenderProfileRow(rows[0]);
  }

  async function writeRow(profile: InvoiceSenderProfile): Promise<InvoiceSenderProfile> {
    await ensureSchema();
    const sanitized = sanitizeInvoiceSenderProfile(profile);
    const updatedAt = new Date().toISOString();
    await database.exec(
      `UPDATE invoice_sender_profile
       SET from_json = ?, payment_info = ?, qr_data_url = ?, updated_at = ?
       WHERE id = ?`,
      [
        JSON.stringify(sanitized.from),
        sanitized.paymentInfo,
        sanitized.qrDataUrl,
        updatedAt,
        SENDER_PROFILE_ROW_ID,
      ],
    );
    return sanitized;
  }

  return {
    async get(): Promise<InvoiceSenderProfile> {
      return readRow();
    },

    async save(profile: InvoiceSenderProfile): Promise<InvoiceSenderProfile> {
      return writeRow(profile);
    },
  };
}
