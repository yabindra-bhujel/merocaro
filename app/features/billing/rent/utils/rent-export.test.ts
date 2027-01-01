import { beforeEach, describe, expect, it, vi } from "vitest";

import * as exportCsv from "~/lib/export-csv";
import type { RentCharge, RentPayment, RentTenancy } from "../types";
import { exportRentKhataCsv } from "./rent-export";

const tenancy: RentTenancy = {
  id: "t-1",
  partyName: "Sita",
  monthlyRent: 15000,
  startDate: "2026-11-01",
  dueDay: 5,
  note: "Ground floor",
  status: "active",
  endedOn: null,
  createdAt: "2026-11-01T00:00:00.000Z",
  updatedAt: "2026-11-01T00:00:00.000Z",
};

const payment: RentPayment = {
  id: "p-1",
  tenancyId: "t-1",
  period: "2026-11",
  amount: 15000,
  date: "2026-11-03",
  note: "Cash",
  createdAt: "2026-11-03T00:00:00.000Z",
  updatedAt: "2026-11-03T00:00:00.000Z",
};

describe("exportRentKhataCsv", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("exports tenancies and payments in one CSV", () => {
    const spy = vi.spyOn(exportCsv, "downloadCsv").mockImplementation(() => {});

    exportRentKhataCsv([tenancy], [payment]);

    expect(spy).toHaveBeenCalledWith("merocaro-rent-khata.csv", [
      ["Kind", "Name", "Period", "Date", "Amount", "Status", "Note"],
      ["Tenancy", "Sita", "", "2026-11-01", "15000", "active", "Ground floor"],
      ["Payment", "Sita", "2026-11", "2026-11-03", "15000", "", "Cash"],
    ]);
  });

  it("includes monthly utility bills in the CSV when present", () => {
    const spy = vi.spyOn(exportCsv, "downloadCsv").mockImplementation(() => {});
    const charge: RentCharge = {
      id: "c-1",
      tenancyId: "t-1",
      period: "2026-11",
      electricity: 800,
      water: 500,
      other: 0,
      note: "40 units",
      createdAt: "2026-11-03T00:00:00.000Z",
      updatedAt: "2026-11-03T00:00:00.000Z",
    };

    exportRentKhataCsv([tenancy], [payment], [charge]);

    expect(spy).toHaveBeenCalledWith("merocaro-rent-khata.csv", [
      ["Kind", "Name", "Period", "Date", "Amount", "Status", "Note"],
      ["Tenancy", "Sita", "", "2026-11-01", "15000", "active", "Ground floor"],
      ["Bills", "Sita", "2026-11", "", "1300", "", "Electricity 800 · Water 500 · 40 units"],
      ["Payment", "Sita", "2026-11", "2026-11-03", "15000", "", "Cash"],
    ]);
  });
});
