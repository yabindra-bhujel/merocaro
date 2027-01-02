import { describe, expect, it } from "vitest";

import { BACKUP_TABLE_SPECS } from "./backup-table-specs";

describe("BACKUP_TABLE_SPECS", () => {
  it("lists every application table with columns matching its schema DDL", () => {
    expect(BACKUP_TABLE_SPECS.map((spec) => spec.name)).toEqual([
      "notes",
      "budget_entries",
      "budget_limits",
      "budget_recurring_items",
      "budget_recurring_logs",
      "hisab_entries",
      "assets",
      "rent_tenancies",
      "rent_payments",
      "rent_charges",
      "business_documents",
      "invoice_sender_profile",
      "calendar_personal_events",
    ]);

    for (const spec of BACKUP_TABLE_SPECS) {
      expect(spec.createSql).toContain(`CREATE TABLE IF NOT EXISTS ${spec.name}`);
      for (const column of spec.columns) {
        expect(spec.createSql).toContain(column);
      }
    }
  });
});
