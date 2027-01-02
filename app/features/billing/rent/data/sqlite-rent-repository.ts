import { createSchemaInitializer, type SqlDatabase } from "~/lib/db/database";
import { getLocalDatabase } from "~/lib/db/sqlite-client";
import { recordTombstone, recordTombstones, type TombstoneEntry } from "~/lib/db/tombstones";

import { normalizeNonNegativeAmount } from "~/lib/currency";
import type {
  RentCharge,
  RentChargeInput,
  RentPayment,
  RentPaymentInput,
  RentTenancy,
  RentTenancyInput,
} from "../types";
import type { RentPaymentUpdate, RentRepository, RentTenancyUpdate } from "./rent-repository";
import {
  CREATE_RENT_TABLES_SQL,
  RENT_CHARGE_COLUMNS_SQL,
  RENT_PAYMENT_COLUMNS_SQL,
  RENT_TENANCY_COLUMNS_SQL,
  type RentChargeRow,
  type RentPaymentRow,
  type RentTenancyRow,
  mapRentChargeRow,
  mapRentPaymentRow,
  mapRentTenancyRow,
  normalizeDueDay,
  normalizeRentPeriod,
  normalizeRentStatus,
} from "./rent-schema";

export function createSqliteRentRepository(
  database: SqlDatabase = getLocalDatabase(),
): RentRepository {
  const ensureSchema = createSchemaInitializer(async () => {
    await database.exec(CREATE_RENT_TABLES_SQL);
    const columns = await database.query<{ name: string }>(`PRAGMA table_info(rent_charges)`);
    if (columns.length > 0 && !columns.some((column) => column.name === "invoice_id")) {
      await database.exec(
        `ALTER TABLE rent_charges ADD COLUMN invoice_id TEXT NOT NULL DEFAULT ''`,
      );
    }
  });

  function requireRentPeriod(raw: string): string {
    const normalized = normalizeRentPeriod(raw);
    if (!normalized) {
      throw new Error(`Invalid rent period: "${raw}"`);
    }
    return normalized;
  }

  async function getTenancyById(id: string): Promise<RentTenancy> {
    const rows = await database.query<RentTenancyRow>(
      `SELECT ${RENT_TENANCY_COLUMNS_SQL} FROM rent_tenancies WHERE id = ?`,
      [id],
    );
    if (rows.length === 0) {
      throw new Error("Rent tenancy not found");
    }
    return mapRentTenancyRow(rows[0]);
  }

  async function getPaymentById(id: string): Promise<RentPayment> {
    const rows = await database.query<RentPaymentRow>(
      `SELECT ${RENT_PAYMENT_COLUMNS_SQL} FROM rent_payments WHERE id = ?`,
      [id],
    );
    if (rows.length === 0) {
      throw new Error("Rent payment not found");
    }
    return mapRentPaymentRow(rows[0]);
  }

  return {
    async listTenancies(): Promise<RentTenancy[]> {
      await ensureSchema();
      const rows = await database.query<RentTenancyRow>(
        `SELECT ${RENT_TENANCY_COLUMNS_SQL}
         FROM rent_tenancies
         ORDER BY status ASC, party_name COLLATE NOCASE ASC, start_date DESC`,
      );
      return rows.map(mapRentTenancyRow);
    },

    async listPayments(): Promise<RentPayment[]> {
      await ensureSchema();
      const rows = await database.query<RentPaymentRow>(
        `SELECT ${RENT_PAYMENT_COLUMNS_SQL}
         FROM rent_payments
         ORDER BY date DESC, created_at DESC`,
      );
      return rows.map(mapRentPaymentRow);
    },

    async listCharges(): Promise<RentCharge[]> {
      await ensureSchema();
      const rows = await database.query<RentChargeRow>(
        `SELECT ${RENT_CHARGE_COLUMNS_SQL}
         FROM rent_charges
         ORDER BY period ASC, updated_at DESC`,
      );
      return rows.map(mapRentChargeRow);
    },

    async createTenancy(input: RentTenancyInput): Promise<RentTenancy> {
      await ensureSchema();
      const now = new Date().toISOString();
      const tenancy: RentTenancy = {
        id: crypto.randomUUID(),
        partyName: input.partyName.trim(),
        monthlyRent: normalizeNonNegativeAmount(input.monthlyRent),
        startDate: input.startDate,
        dueDay: normalizeDueDay(input.dueDay),
        note: input.note.trim(),
        status: "active",
        endedOn: null,
        createdAt: now,
        updatedAt: now,
      };

      await database.exec(
        `INSERT INTO rent_tenancies (${RENT_TENANCY_COLUMNS_SQL})
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          tenancy.id,
          tenancy.partyName,
          tenancy.monthlyRent,
          tenancy.startDate,
          tenancy.dueDay,
          tenancy.note,
          tenancy.status,
          null,
          tenancy.createdAt,
          tenancy.updatedAt,
        ],
      );

      return tenancy;
    },

    async updateTenancy(id: string, update: RentTenancyUpdate): Promise<RentTenancy> {
      await ensureSchema();
      const current = await getTenancyById(id);
      const now = new Date().toISOString();
      const status =
        update.status !== undefined ? normalizeRentStatus(update.status) : current.status;
      const endedOn =
        status === "ended"
          ? update.endedOn !== undefined
            ? update.endedOn
            : current.endedOn
          : null;
      await database.exec(
        `UPDATE rent_tenancies
         SET party_name = ?, monthly_rent = ?, start_date = ?, due_day = ?, note = ?,
             status = ?, ended_on = ?, updated_at = ?
         WHERE id = ?`,
        [
          update.partyName !== undefined ? update.partyName.trim() : current.partyName,
          update.monthlyRent !== undefined
            ? normalizeNonNegativeAmount(update.monthlyRent)
            : current.monthlyRent,
          update.startDate ?? current.startDate,
          update.dueDay !== undefined ? normalizeDueDay(update.dueDay) : current.dueDay,
          update.note !== undefined ? update.note.trim() : current.note,
          status,
          endedOn,
          now,
          id,
        ],
      );
      return getTenancyById(id);
    },

    async removeTenancy(id: string): Promise<void> {
      await ensureSchema();
      const chargeRows = await database.query<{ id: string }>(
        `SELECT id FROM rent_charges WHERE tenancy_id = ?`,
        [id],
      );
      const paymentRows = await database.query<{ id: string }>(
        `SELECT id FROM rent_payments WHERE tenancy_id = ?`,
        [id],
      );
      const tombstones: TombstoneEntry[] = [
        ...chargeRows.map((row) => ({ tableName: "rent_charges", primaryKeyValues: [row.id] })),
        ...paymentRows.map((row) => ({ tableName: "rent_payments", primaryKeyValues: [row.id] })),
        { tableName: "rent_tenancies", primaryKeyValues: [id] },
      ];

      await database.exec("BEGIN");
      try {
        await database.exec(`DELETE FROM rent_charges WHERE tenancy_id = ?`, [id]);
        await database.exec(`DELETE FROM rent_payments WHERE tenancy_id = ?`, [id]);
        await database.exec(`DELETE FROM rent_tenancies WHERE id = ?`, [id]);
        await recordTombstones(database, tombstones);
        await database.exec("COMMIT");
      } catch (error) {
        await database.exec("ROLLBACK").catch(() => {});
        throw error;
      }
    },

    async createPayment(input: RentPaymentInput): Promise<RentPayment> {
      await ensureSchema();
      const period = requireRentPeriod(input.period);
      const now = new Date().toISOString();
      const payment: RentPayment = {
        id: crypto.randomUUID(),
        tenancyId: input.tenancyId,
        period,
        amount: normalizeNonNegativeAmount(input.amount),
        date: input.date,
        note: input.note.trim(),
        createdAt: now,
        updatedAt: now,
      };

      await database.exec(
        `INSERT INTO rent_payments (${RENT_PAYMENT_COLUMNS_SQL})
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          payment.id,
          payment.tenancyId,
          payment.period,
          payment.amount,
          payment.date,
          payment.note,
          payment.createdAt,
          payment.updatedAt,
        ],
      );

      return payment;
    },

    async updatePayment(id: string, update: RentPaymentUpdate): Promise<RentPayment> {
      await ensureSchema();
      await getPaymentById(id);
      const period = requireRentPeriod(update.period);
      const now = new Date().toISOString();
      await database.exec(
        `UPDATE rent_payments
         SET period = ?, amount = ?, date = ?, note = ?, updated_at = ?
         WHERE id = ?`,
        [
          period,
          normalizeNonNegativeAmount(update.amount),
          update.date,
          update.note.trim(),
          now,
          id,
        ],
      );
      return getPaymentById(id);
    },

    async removePayment(id: string): Promise<void> {
      await ensureSchema();
      await database.exec(`DELETE FROM rent_payments WHERE id = ?`, [id]);
      await recordTombstone(database, "rent_payments", [id]);
    },

    async upsertCharge(input: RentChargeInput): Promise<RentCharge> {
      await ensureSchema();
      const period = requireRentPeriod(input.period);
      const now = new Date().toISOString();
      const electricity = normalizeNonNegativeAmount(input.electricity);
      const water = normalizeNonNegativeAmount(input.water);
      const other = normalizeNonNegativeAmount(input.other);
      const note = input.note.trim();

      const existing = await database.query<RentChargeRow>(
        `SELECT ${RENT_CHARGE_COLUMNS_SQL}
         FROM rent_charges
         WHERE tenancy_id = ? AND period = ?`,
        [input.tenancyId, period],
      );

      if (existing.length > 0) {
        const current = mapRentChargeRow(existing[0]);
        const invoiceId =
          input.invoiceId !== undefined ? input.invoiceId.trim() : (current.invoiceId ?? "");
        await database.exec(
          `UPDATE rent_charges
           SET electricity = ?, water = ?, other = ?, note = ?, invoice_id = ?, updated_at = ?
           WHERE id = ?`,
          [electricity, water, other, note, invoiceId, now, current.id],
        );
        return {
          ...current,
          electricity,
          water,
          other,
          note,
          invoiceId,
          updatedAt: now,
        };
      }

      const charge: RentCharge = {
        id: crypto.randomUUID(),
        tenancyId: input.tenancyId,
        period,
        electricity,
        water,
        other,
        note,
        invoiceId: input.invoiceId?.trim() ?? "",
        createdAt: now,
        updatedAt: now,
      };

      await database.exec(
        `INSERT INTO rent_charges (${RENT_CHARGE_COLUMNS_SQL})
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          charge.id,
          charge.tenancyId,
          charge.period,
          charge.electricity,
          charge.water,
          charge.other,
          charge.note,
          charge.invoiceId ?? "",
          charge.createdAt,
          charge.updatedAt,
        ],
      );

      return charge;
    },

    async removeCharge(id: string): Promise<void> {
      await ensureSchema();
      await database.exec(`DELETE FROM rent_charges WHERE id = ?`, [id]);
      await recordTombstone(database, "rent_charges", [id]);
    },
  };
}
