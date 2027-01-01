import { downloadCsv } from "~/lib/export-csv";
import type { RentCharge, RentPayment, RentTenancy } from "../types";

export function exportRentKhataCsv(
  tenancies: readonly RentTenancy[],
  payments: readonly RentPayment[],
  charges: readonly RentCharge[] = [],
): void {
  const rows: string[][] = [["Kind", "Name", "Period", "Date", "Amount", "Status", "Note"]];
  const tenancyById = new Map(tenancies.map((tenancy) => [tenancy.id, tenancy]));

  for (const tenancy of tenancies) {
    rows.push([
      "Tenancy",
      tenancy.partyName,
      "",
      tenancy.startDate,
      String(tenancy.monthlyRent),
      tenancy.status,
      tenancy.note,
    ]);
  }

  for (const charge of charges) {
    const tenancy = tenancyById.get(charge.tenancyId);
    const total = charge.electricity + charge.water + charge.other;
    const details = [
      charge.electricity > 0 ? `Electricity ${charge.electricity}` : "",
      charge.water > 0 ? `Water ${charge.water}` : "",
      charge.other > 0 ? `Other ${charge.other}` : "",
      charge.note,
    ]
      .filter(Boolean)
      .join(" · ");
    rows.push([
      "Bills",
      tenancy?.partyName ?? charge.tenancyId,
      charge.period,
      "",
      String(total),
      "",
      details,
    ]);
  }

  for (const payment of payments) {
    const tenancy = tenancyById.get(payment.tenancyId);
    rows.push([
      "Payment",
      tenancy?.partyName ?? payment.tenancyId,
      payment.period,
      payment.date,
      String(payment.amount),
      "",
      payment.note,
    ]);
  }

  downloadCsv("merocaro-rent-khata.csv", rows);
}
