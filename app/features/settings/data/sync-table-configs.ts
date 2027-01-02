import type { SyncTableKeyConfig } from "~/lib/sync/backup-merge";

/**
 * Primary key and LWW timestamp metadata for every table in `BACKUP_TABLE_SPECS`.
 * Kept in sync with each feature's `*-schema.ts`.
 */
export const SYNC_TABLE_KEY_CONFIGS: Record<string, SyncTableKeyConfig> = {
  notes: { primaryKey: ["id"], timestampColumn: "updated_at" },
  budget_entries: { primaryKey: ["id"], timestampColumn: "updated_at" },
  budget_limits: { primaryKey: ["period_key"] },
  budget_recurring_items: { primaryKey: ["id"], timestampColumn: "updated_at" },
  budget_recurring_logs: { primaryKey: ["recurring_id", "period_key"] },
  hisab_entries: { primaryKey: ["id"], timestampColumn: "updated_at" },
  assets: { primaryKey: ["id"], timestampColumn: "updated_at" },
  rent_tenancies: { primaryKey: ["id"], timestampColumn: "updated_at" },
  rent_payments: { primaryKey: ["id"], timestampColumn: "updated_at" },
  rent_charges: { primaryKey: ["id"], timestampColumn: "updated_at" },
  business_documents: { primaryKey: ["id"], timestampColumn: "updated_at" },
  invoice_sender_profile: { primaryKey: ["id"], timestampColumn: "updated_at" },
  calendar_personal_events: { primaryKey: ["id"], timestampColumn: "updated_at" },
};
