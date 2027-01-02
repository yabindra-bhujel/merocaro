import {
  BUSINESS_DOC_COLUMNS_SQL,
  CREATE_BUSINESS_DOCS_TABLE_SQL,
} from "~/features/billing/invoicing/data/invoice-schema";
import {
  CREATE_INVOICE_SENDER_PROFILE_TABLE_SQL,
  INVOICE_SENDER_PROFILE_COLUMNS_SQL,
} from "~/features/billing/invoicing/data/invoice-sender-profile-schema";
import {
  CREATE_RENT_TABLES_SQL,
  RENT_CHARGE_COLUMNS_SQL,
  RENT_PAYMENT_COLUMNS_SQL,
  RENT_TENANCY_COLUMNS_SQL,
} from "~/features/billing/rent/data/rent-schema";
import {
  ASSET_COLUMNS_SQL,
  CREATE_ASSETS_TABLE_SQL,
} from "~/features/finance/assets/data/asset-schema";
import {
  BUDGET_ENTRY_COLUMNS_SQL,
  BUDGET_LIMIT_COLUMNS_SQL,
  CREATE_BUDGET_TABLES_SQL,
} from "~/features/finance/budget/data/budget-schema";
import {
  CREATE_HISAB_TABLE_SQL,
  HISAB_COLUMNS_SQL,
} from "~/features/finance/budget/hisab/data/hisab-schema";
import {
  CREATE_RECURRING_TABLES_SQL,
  RECURRING_COLUMNS_SQL,
  RECURRING_LOG_COLUMNS_SQL,
} from "~/features/finance/budget/recurring/data/recurring-schema";
import {
  CALENDAR_EVENT_COLUMNS_SQL,
  CREATE_CALENDAR_EVENTS_TABLE_SQL,
} from "~/features/date-tools/calendar/data/calendar-event-schema";
import { CREATE_NOTES_TABLE_SQL, NOTE_COLUMNS_SQL } from "~/features/notes/data/note-schema";
import { splitSqlColumns, type BackupTableSpec } from "~/lib/db/backup";

/**
 * Single source of truth for local backup tables, derived directly from each
 * feature's `*-schema.ts` DDL and column lists so backups never drift.
 */
export const BACKUP_TABLE_SPECS: readonly BackupTableSpec[] = [
  {
    name: "notes",
    columns: splitSqlColumns(NOTE_COLUMNS_SQL),
    createSql: CREATE_NOTES_TABLE_SQL,
  },
  {
    name: "budget_entries",
    columns: splitSqlColumns(BUDGET_ENTRY_COLUMNS_SQL),
    createSql: CREATE_BUDGET_TABLES_SQL,
  },
  {
    name: "budget_limits",
    columns: splitSqlColumns(BUDGET_LIMIT_COLUMNS_SQL),
    createSql: CREATE_BUDGET_TABLES_SQL,
  },
  {
    name: "budget_recurring_items",
    columns: splitSqlColumns(RECURRING_COLUMNS_SQL),
    createSql: CREATE_RECURRING_TABLES_SQL,
  },
  {
    name: "budget_recurring_logs",
    columns: splitSqlColumns(RECURRING_LOG_COLUMNS_SQL),
    createSql: CREATE_RECURRING_TABLES_SQL,
  },
  {
    name: "hisab_entries",
    columns: splitSqlColumns(HISAB_COLUMNS_SQL),
    createSql: CREATE_HISAB_TABLE_SQL,
  },
  {
    name: "assets",
    columns: splitSqlColumns(ASSET_COLUMNS_SQL),
    createSql: CREATE_ASSETS_TABLE_SQL,
  },
  {
    name: "rent_tenancies",
    columns: splitSqlColumns(RENT_TENANCY_COLUMNS_SQL),
    createSql: CREATE_RENT_TABLES_SQL,
  },
  {
    name: "rent_payments",
    columns: splitSqlColumns(RENT_PAYMENT_COLUMNS_SQL),
    createSql: CREATE_RENT_TABLES_SQL,
  },
  {
    name: "rent_charges",
    columns: splitSqlColumns(RENT_CHARGE_COLUMNS_SQL),
    createSql: CREATE_RENT_TABLES_SQL,
  },
  {
    name: "business_documents",
    columns: splitSqlColumns(BUSINESS_DOC_COLUMNS_SQL),
    createSql: CREATE_BUSINESS_DOCS_TABLE_SQL,
  },
  {
    name: "invoice_sender_profile",
    columns: splitSqlColumns(INVOICE_SENDER_PROFILE_COLUMNS_SQL),
    createSql: CREATE_INVOICE_SENDER_PROFILE_TABLE_SQL,
  },
  {
    name: "calendar_personal_events",
    columns: splitSqlColumns(CALENDAR_EVENT_COLUMNS_SQL),
    createSql: CREATE_CALENDAR_EVENTS_TABLE_SQL,
  },
];
