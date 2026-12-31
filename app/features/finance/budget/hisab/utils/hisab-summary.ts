import { roundRupees } from "../../utils/budget-format";
import type { HisabEntry, HisabPersonBalance, HisabTotals } from "../types";

/** Signed effect on net balance: positive means money to receive from the person. */
export function getSignedAmount(entry: HisabEntry): number {
  return entry.direction === "lent" ? entry.amount : -entry.amount;
}

export function calculateHisabTotals(
  entries: readonly HisabEntry[],
): HisabTotals {
  let toReceive = 0;
  let toPay = 0;
  let openCount = 0;

  for (const entry of entries) {
    if (entry.settled) {
      continue;
    }
    openCount += 1;
    if (entry.direction === "lent") {
      toReceive += entry.amount;
    } else {
      toPay += entry.amount;
    }
  }

  const roundedReceive = roundRupees(toReceive);
  const roundedPay = roundRupees(toPay);

  return {
    toReceive: roundedReceive,
    toPay: roundedPay,
    net: roundRupees(roundedReceive - roundedPay),
    openCount,
  };
}

/** Aggregates unsettled entries by person (case-insensitive) sorted by largest balance. */
export function calculatePersonBalances(
  entries: readonly HisabEntry[],
): HisabPersonBalance[] {
  const byKey = new Map<string, HisabPersonBalance>();

  for (const entry of entries) {
    if (entry.settled) {
      continue;
    }
    const key = entry.person.trim().toLowerCase();
    const existing = byKey.get(key);
    const delta = getSignedAmount(entry);

    if (existing) {
      existing.netBalance = roundRupees(existing.netBalance + delta);
      existing.openCount += 1;
    } else {
      byKey.set(key, {
        person: entry.person.trim(),
        netBalance: roundRupees(delta),
        openCount: 1,
      });
    }
  }

  return [...byKey.values()].sort(
    (a, b) =>
      Math.abs(b.netBalance) - Math.abs(a.netBalance) ||
      a.person.localeCompare(b.person),
  );
}
