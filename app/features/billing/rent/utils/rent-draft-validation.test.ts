import { describe, expect, it } from "vitest";

import type { RentCharge, RentPayment, RentTenancy } from "../types";
import { parseChargeDraft, parsePaymentDraft, parseTenancyDraft } from "./rent-draft-validation";

const ACTIVE_TENANCY: RentTenancy = {
  id: "t-1",
  partyName: "Sita",
  monthlyRent: 15000,
  startDate: "2026-11-01",
  dueDay: 1,
  note: "",
  status: "active",
  endedOn: null,
  createdAt: "2026-11-01T00:00:00.000Z",
  updatedAt: "2026-11-01T00:00:00.000Z",
};

const ENDED_TENANCY: RentTenancy = {
  ...ACTIVE_TENANCY,
  status: "ended",
  endedOn: "2026-12-31",
};

describe("parseTenancyDraft", () => {
  it("parses valid AD tenancy draft and clamps dueDay to 28", () => {
    const result = parseTenancyDraft(
      {
        partyName: "  Sita  ",
        monthlyRentRaw: "15,000",
        startDateRaw: "2026-11-30",
        note: "  Ground floor  ",
      },
      "ad",
    );

    expect(result).toEqual({
      ok: true,
      value: {
        partyName: "Sita",
        monthlyRent: 15000,
        startDate: "2026-11-30",
        dueDay: 28,
        note: "Ground floor",
      },
    });
  });

  it("rejects empty tenant name, non-positive rent, impossible dates, and invalid due day", () => {
    expect(
      parseTenancyDraft(
        { partyName: "   ", monthlyRentRaw: "15000", startDateRaw: "2026-11-01", note: "" },
        "ad",
      ),
    ).toEqual({ ok: false, error: "Enter a tenant name." });

    expect(
      parseTenancyDraft(
        { partyName: "Sita", monthlyRentRaw: "0", startDateRaw: "2026-11-01", note: "" },
        "ad",
      ),
    ).toEqual({ ok: false, error: "Enter a positive monthly rent." });

    expect(
      parseTenancyDraft(
        { partyName: "Sita", monthlyRentRaw: "15000", startDateRaw: "2026-02-30", note: "" },
        "ad",
      ),
    ).toEqual({ ok: false, error: "Enter a valid AD date (YYYY-MM-DD)." });

    expect(
      parseTenancyDraft(
        {
          partyName: "Sita",
          monthlyRentRaw: "15000",
          startDateRaw: "2026-11-01",
          dueDayRaw: "31",
          note: "",
        },
        "ad",
      ),
    ).toEqual({ ok: false, error: "Enter a due day from 1 to 28." });
  });
});

describe("parseChargeDraft", () => {
  it("parses valid optional bill inputs and defaults blanks to zero", () => {
    const result = parseChargeDraft(
      {
        periodRaw: "2026-12",
        electricityRaw: "850",
        waterRaw: "",
        otherRaw: "150.5",
        note: "  45 units  ",
      },
      "ad",
      ACTIVE_TENANCY,
    );

    expect(result).toEqual({
      ok: true,
      value: {
        period: "2026-12",
        electricity: 850,
        water: 0,
        other: 150.5,
        note: "45 units",
      },
    });
  });

  it("rejects negative bill amounts and periods before tenancy start or after end", () => {
    expect(
      parseChargeDraft(
        {
          periodRaw: "2026-12",
          electricityRaw: "-50",
          waterRaw: "",
          otherRaw: "",
          note: "",
        },
        "ad",
        ACTIVE_TENANCY,
      ),
    ).toEqual({ ok: false, error: "Enter valid non-negative bill amounts." });

    expect(
      parseChargeDraft(
        {
          periodRaw: "2026-10",
          electricityRaw: "500",
          waterRaw: "",
          otherRaw: "",
          note: "",
        },
        "ad",
        ACTIVE_TENANCY,
      ),
    ).toEqual({ ok: false, error: "This month is before the start date." });

    expect(
      parseChargeDraft(
        {
          periodRaw: "2027-01",
          electricityRaw: "500",
          waterRaw: "",
          otherRaw: "",
          note: "",
        },
        "ad",
        ENDED_TENANCY,
      ),
    ).toEqual({ ok: false, error: "This month is after the tenancy ended." });
  });
});

describe("parsePaymentDraft", () => {
  it("allows payment up to rent plus utility charges and rejects overpayment", () => {
    const charges: RentCharge[] = [
      {
        id: "c-1",
        tenancyId: "t-1",
        period: "2026-11",
        electricity: 800,
        water: 200,
        other: 0,
        note: "",
        invoiceId: "",
        createdAt: "2026-11-01T00:00:00.000Z",
        updatedAt: "2026-11-01T00:00:00.000Z",
      },
    ];
    const payments: RentPayment[] = [
      {
        id: "p-1",
        tenancyId: "t-1",
        period: "2026-11",
        amount: 10000,
        date: "2026-11-05",
        note: "",
        createdAt: "2026-11-05T00:00:00.000Z",
        updatedAt: "2026-11-05T00:00:00.000Z",
      },
    ];

    const exact = parsePaymentDraft(
      {
        periodRaw: "2026-11",
        amountRaw: "6,000",
        dateRaw: "2026-11-10",
        note: "  Cash  ",
      },
      "ad",
      ACTIVE_TENANCY,
      payments,
      charges,
    );
    expect(exact).toEqual({
      ok: true,
      value: {
        period: "2026-11",
        amount: 6000,
        date: "2026-11-10",
        note: "Cash",
      },
    });

    const overpaid = parsePaymentDraft(
      {
        periodRaw: "2026-11",
        amountRaw: "6,001",
        dateRaw: "2026-11-10",
        note: "",
      },
      "ad",
      ACTIVE_TENANCY,
      payments,
      charges,
    );
    expect(overpaid).toEqual({
      ok: false,
      error: "Payment cannot exceed the unpaid amount for this month.",
    });
  });

  it("rejects recording a payment when the month is already paid in full", () => {
    const payments: RentPayment[] = [
      {
        id: "p-1",
        tenancyId: "t-1",
        period: "2026-11",
        amount: 15000,
        date: "2026-11-05",
        note: "",
        createdAt: "2026-11-05T00:00:00.000Z",
        updatedAt: "2026-11-05T00:00:00.000Z",
      },
    ];

    const result = parsePaymentDraft(
      {
        periodRaw: "2026-11",
        amountRaw: "100",
        dateRaw: "2026-11-10",
        note: "",
      },
      "ad",
      ACTIVE_TENANCY,
      payments,
      [],
    );
    expect(result).toEqual({
      ok: false,
      error: "This month is already paid.",
    });
  });
});
