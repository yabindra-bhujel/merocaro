import { act, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { RentPaymentUpdate, RentRepository, RentTenancyUpdate } from "../data/rent-repository";
import type {
  RentCharge,
  RentChargeInput,
  RentPayment,
  RentPaymentInput,
  RentTenancy,
  RentTenancyInput,
} from "../types";
import { useRentKhata } from "./use-rent-khata";

function createMemoryRentRepository(
  initialTenancies: RentTenancy[] = [],
  initialPayments: RentPayment[] = [],
  initialCharges: RentCharge[] = [],
): RentRepository {
  const tenancies = new Map(initialTenancies.map((item) => [item.id, item]));
  const payments = new Map(initialPayments.map((item) => [item.id, item]));
  const charges = new Map(initialCharges.map((item) => [item.id, item]));
  let tenancySeq = initialTenancies.length + 1;
  let paymentSeq = initialPayments.length + 1;
  let chargeSeq = initialCharges.length + 1;

  return {
    async listTenancies() {
      return [...tenancies.values()];
    },
    async listPayments() {
      return [...payments.values()];
    },
    async listCharges() {
      return [...charges.values()];
    },
    async createTenancy(input: RentTenancyInput) {
      const now = `2027-01-01T00:00:0${tenancySeq}Z`;
      const tenancy: RentTenancy = {
        id: `t-${tenancySeq++}`,
        partyName: input.partyName,
        monthlyRent: input.monthlyRent,
        startDate: input.startDate,
        dueDay: input.dueDay,
        note: input.note,
        status: "active",
        endedOn: null,
        createdAt: now,
        updatedAt: now,
      };
      tenancies.set(tenancy.id, tenancy);
      return tenancy;
    },
    async updateTenancy(id: string, update: RentTenancyUpdate) {
      const current = tenancies.get(id);
      if (!current) {
        throw new Error("missing");
      }
      const updated = {
        ...current,
        ...update,
        endedOn: update.status === "active" ? null : (update.endedOn ?? current.endedOn),
      };
      tenancies.set(id, updated);
      return updated;
    },
    async removeTenancy(id: string) {
      tenancies.delete(id);
      for (const payment of [...payments.values()]) {
        if (payment.tenancyId === id) {
          payments.delete(payment.id);
        }
      }
      for (const charge of [...charges.values()]) {
        if (charge.tenancyId === id) {
          charges.delete(charge.id);
        }
      }
    },
    async createPayment(input: RentPaymentInput) {
      const now = `2027-01-01T00:00:1${paymentSeq}Z`;
      const payment: RentPayment = {
        id: `p-${paymentSeq++}`,
        tenancyId: input.tenancyId,
        period: input.period,
        amount: input.amount,
        date: input.date,
        note: input.note,
        createdAt: now,
        updatedAt: now,
      };
      payments.set(payment.id, payment);
      return payment;
    },
    async updatePayment(id: string, update: RentPaymentUpdate) {
      const current = payments.get(id);
      if (!current) {
        throw new Error("missing");
      }
      const updated = { ...current, ...update };
      payments.set(id, updated);
      return updated;
    },
    async removePayment(id: string) {
      payments.delete(id);
    },
    async upsertCharge(input: RentChargeInput) {
      const existing = [...charges.values()].find(
        (item) => item.tenancyId === input.tenancyId && item.period === input.period,
      );
      const now = `2027-01-01T00:00:2${chargeSeq}Z`;
      const charge: RentCharge = existing
        ? { ...existing, ...input, updatedAt: now }
        : { id: `c-${chargeSeq++}`, ...input, createdAt: now, updatedAt: now };
      charges.set(charge.id, charge);
      return charge;
    },
    async removeCharge(id: string) {
      charges.delete(id);
    },
  };
}

describe("useRentKhata", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.setSystemTime(new Date(2027, 0, 1, 12, 0, 0));
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
    window.localStorage.clear();
  });

  it("loads tenancies and derives unpaid rent", async () => {
    const repository = createMemoryRentRepository(
      [
        {
          id: "t-1",
          partyName: "Sita",
          monthlyRent: 15000,
          startDate: "2026-12-01",
          dueDay: 5,
          note: "",
          status: "active",
          endedOn: null,
          createdAt: "2026-12-01T00:00:00.000Z",
          updatedAt: "2026-12-01T00:00:00.000Z",
        },
      ],
      [],
    );
    const { result } = renderHook(() => useRentKhata(repository));

    await waitFor(() => expect(result.current.tenancies).toHaveLength(1));
    expect(result.current.totals.unpaid).toBe(15000);
  });

  it("validates tenancy and payment drafts before saving", async () => {
    const repository = createMemoryRentRepository();
    const { result } = renderHook(() => useRentKhata(repository));
    await waitFor(() => expect(result.current.totals.activeCount).toBe(0));

    await act(async () => {
      expect(
        await result.current.addTenancy({
          partyName: " ",
          monthlyRentRaw: "15000",
          startDateRaw: "2027-01-01",
          dueDayRaw: "1",
          note: "",
        }),
      ).toBe(false);
    });
    expect(result.current.error).toBe("Enter a tenant name.");

    await act(async () => {
      expect(
        await result.current.addTenancy({
          partyName: "Sita",
          monthlyRentRaw: "15000",
          startDateRaw: "2026-12-01",
          dueDayRaw: "5",
          note: "",
        }),
      ).toBe(true);
    });
    expect(result.current.tenancies).toHaveLength(1);
    expect(result.current.tenancies[0]?.dueDay).toBe(5);

    await act(async () => {
      result.current.setSelectedId(result.current.tenancies[0]?.id ?? null);
    });

    await act(async () => {
      expect(
        await result.current.addPayment({
          periodRaw: "2026-13",
          amountRaw: "15000",
          dateRaw: "2026-12-03",
          note: "",
        }),
      ).toBe(false);
    });
    expect(result.current.error).toBe("Select a valid rent month.");

    await act(async () => {
      expect(
        await result.current.addPayment({
          periodRaw: "2026-12",
          amountRaw: "15000",
          dateRaw: "2026-12-03",
          note: "Cash",
        }),
      ).toBe(true);
    });
    expect(result.current.payments).toHaveLength(1);
    expect(result.current.totals.unpaid).toBe(0);

    await act(async () => {
      expect(
        await result.current.addTenancy({
          partyName: "Ram",
          monthlyRentRaw: "12000",
          startDateRaw: "2026-12-17",
          note: "",
        }),
      ).toBe(true);
    });
    expect(result.current.tenancies.find((item) => item.partyName === "Ram")?.dueDay).toBe(17);

    await act(async () => {
      result.current.setSelectedId(
        result.current.tenancies.find((item) => item.partyName === "Sita")?.id ?? null,
      );
    });
    await act(async () => {
      expect(
        await result.current.addPayment({
          periodRaw: "2026-12",
          amountRaw: "1",
          dateRaw: "2026-12-04",
          note: "",
        }),
      ).toBe(false);
    });
    expect(result.current.error).toBe("This month is already paid.");

    await act(async () => {
      expect(
        await result.current.addPayment({
          periodRaw: "2027-02",
          amountRaw: "15000",
          dateRaw: "2027-01-01",
          note: "Advance",
        }),
      ).toBe(true);
    });
    expect(result.current.selectedBalance?.advance).toBe(15000);
    expect(result.current.selectedBalance?.unpaid).toBe(0);
  });

  it("updates tenant details and payment amounts", async () => {
    const repository = createMemoryRentRepository();
    const { result } = renderHook(() => useRentKhata(repository));
    await waitFor(() => expect(result.current.totals.activeCount).toBe(0));

    await act(async () => {
      await result.current.addTenancy({
        partyName: "Sita",
        monthlyRentRaw: "15000",
        startDateRaw: "2027-01-01",
        note: "",
      });
    });
    const tenancyId = result.current.tenancies[0]?.id ?? "";
    await act(async () => {
      result.current.setSelectedId(tenancyId);
    });
    await act(async () => {
      await result.current.addPayment({
        periodRaw: "2027-01",
        amountRaw: "5000",
        dateRaw: "2027-01-01",
        note: "Cash",
      });
    });

    await act(async () => {
      expect(
        await result.current.updateTenancyDetails(tenancyId, {
          partyName: "Sita Rai",
          monthlyRentRaw: "16000",
          startDateRaw: "2027-01-01",
          note: "Shop",
        }),
      ).toBe(true);
    });
    expect(result.current.tenancies[0]?.partyName).toBe("Sita Rai");
    expect(result.current.tenancies[0]?.monthlyRent).toBe(16000);

    const paymentId = result.current.payments[0]?.id ?? "";
    await act(async () => {
      expect(
        await result.current.updatePayment(paymentId, {
          periodRaw: "2027-01",
          amountRaw: "16000",
          dateRaw: "2027-01-02",
          note: "Bank",
        }),
      ).toBe(true);
    });
    expect(result.current.payments[0]?.amount).toBe(16000);
    expect(result.current.totals.unpaid).toBe(0);
  });

  it("saves monthly electricity and water bills, updates unpaid balance, and clears when zeroed", async () => {
    const repository = createMemoryRentRepository();
    const { result } = renderHook(() => useRentKhata(repository));
    await waitFor(() => expect(result.current.totals.activeCount).toBe(0));

    await act(async () => {
      await result.current.addTenancy({
        partyName: "Sita",
        monthlyRentRaw: "15000",
        startDateRaw: "2027-01-01",
        note: "",
      });
    });
    const tenancyId = result.current.tenancies[0]?.id ?? "";
    await act(async () => {
      result.current.setSelectedId(tenancyId);
    });

    await act(async () => {
      expect(
        await result.current.saveCharge({
          periodRaw: "2027-01",
          electricityRaw: "850",
          waterRaw: "500",
          otherRaw: "150",
          note: "42 units",
        }),
      ).toBe(true);
    });
    expect(result.current.selectedBalance?.unpaid).toBe(16500);

    await act(async () => {
      expect(
        await result.current.saveCharge({
          periodRaw: "2027-01",
          electricityRaw: "0",
          waterRaw: "",
          otherRaw: "",
          note: "",
        }),
      ).toBe(true);
    });
    expect(result.current.selectedCharges).toHaveLength(1);
    expect(result.current.selectedCharges[0]).toMatchObject({
      electricity: 0,
      water: 0,
      other: 0,
    });
    expect(result.current.selectedBalance?.unpaid).toBe(15000);
  });
});
