import { describe, expect, it } from "vitest";

import type { SqlDatabase, SqlParam } from "~/lib/db/database";
import { createSqliteInvoiceSenderProfileRepository } from "./sqlite-invoice-sender-profile-repository";

function createFakeDb() {
  const execCalls: { sql: string; bind?: SqlParam[] }[] = [];
  let storedFrom = "{}";
  let storedPayment = "";
  let storedQr = "";
  let queryCount = 0;

  const db: SqlDatabase = {
    async exec(sql, bind) {
      execCalls.push({ sql, bind });
      if (sql.includes("UPDATE invoice_sender_profile")) {
        storedFrom = String(bind?.[0] ?? storedFrom);
        storedPayment = String(bind?.[1] ?? storedPayment);
        storedQr = String(bind?.[2] ?? storedQr);
      }
    },
    query: (async (sql: string) => {
      queryCount += 1;
      if (sql.includes("invoice_sender_profile")) {
        return [
          {
            id: 1,
            from_json: storedFrom,
            payment_info: storedPayment,
            qr_data_url: storedQr,
            updated_at: "2026-12-31T00:00:00.000Z",
          },
        ];
      }
      return [];
    }) as unknown as SqlDatabase["query"],
  };

  return {
    db,
    execCalls,
    get queryCount() {
      return queryCount;
    },
  };
}

describe("createSqliteInvoiceSenderProfileRepository", () => {
  it("creates schema and saves profile", async () => {
    const fake = createFakeDb();
    const repo = createSqliteInvoiceSenderProfileRepository(fake.db);

    const saved = await repo.save({
      from: {
        name: "Acme",
        address: "",
        panVat: "",
        phone: "",
        email: "",
      },
      paymentInfo: "Bank",
      qrDataUrl: "",
    });

    expect(saved.from.name).toBe("Acme");
    expect(fake.execCalls[0].sql).toContain("CREATE TABLE IF NOT EXISTS invoice_sender_profile");
    expect(fake.execCalls.some((call) => call.sql.includes("UPDATE invoice_sender_profile"))).toBe(
      true,
    );
  });
});
