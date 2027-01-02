import { BS_MONTH_NAMES, getBsDaysInMonth, toAdIso, toBsDate } from "~/lib/nepali-date";

import { roundRupees } from "~/lib/currency";
import { normalizeDueDay, normalizeRentPeriod } from "../data/rent-schema";
import type {
  RentCharge,
  RentMonthBalance,
  RentPayment,
  RentTenancy,
  RentTenancyBalance,
  RentTotals,
} from "../types";

export type RentCalendarSystem = "ad" | "bs";

const PERIOD_RE = /^\d{4}-\d{2}$/;
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const BS_PERIOD_YEAR_MIN = 2070;
const ADVANCE_MONTH_COUNT = 12;

const AD_PERIOD_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
});

export function rentPeriodFromAdDate(
  adIso: string,
  calendarSystem: RentCalendarSystem = "ad",
): string {
  if (!ISO_DATE_RE.test(adIso)) {
    return "";
  }
  if (calendarSystem === "bs") {
    const bs = toBsDate(adIso);
    return `${bs.year}-${String(bs.month).padStart(2, "0")}`;
  }
  return adIso.slice(0, 7);
}

/**
 * Heuristic to infer whether a stored `YYYY-MM` period was saved in BS or AD.
 * Note: converting between AD and BS via day 1 of the month is not strictly
 * round-trip safe because AD/BS month boundaries overlap by ~15 days.
 */
function storedPeriodCalendar(period: string): RentCalendarSystem {
  return Number(period.slice(0, 4)) >= BS_PERIOD_YEAR_MIN ? "bs" : "ad";
}

export function toCalendarRentPeriod(period: string, calendarSystem: RentCalendarSystem): string {
  const normalized = normalizeRentPeriod(period);
  if (!normalized) {
    return "";
  }
  const storedSystem = storedPeriodCalendar(normalized);
  if (storedSystem === calendarSystem) {
    return normalized;
  }
  if (storedSystem === "ad") {
    return rentPeriodFromAdDate(`${normalized}-01`, "bs");
  }
  const year = Number(normalized.slice(0, 4));
  const month = Number(normalized.slice(5, 7));
  return rentPeriodFromAdDate(toAdIso(year, month, 1), "ad");
}

export function formatRentPeriodLabel(
  period: string,
  calendarSystem: RentCalendarSystem = "ad",
): string {
  const displayPeriod = toCalendarRentPeriod(period, calendarSystem) || period;
  if (!PERIOD_RE.test(displayPeriod)) {
    return period;
  }
  const year = Number(displayPeriod.slice(0, 4));
  const month = Number(displayPeriod.slice(5, 7));
  if (calendarSystem === "bs") {
    const name = BS_MONTH_NAMES[month - 1] ?? BS_MONTH_NAMES[0];
    return `${name} ${year}`;
  }
  return AD_PERIOD_FORMATTER.format(new Date(year, month - 1, 1));
}

export function dueDayFromStartDate(
  startDate: string,
  calendarSystem: RentCalendarSystem = "ad",
): number {
  if (calendarSystem === "bs") {
    return normalizeDueDay(toBsDate(startDate).day);
  }
  return normalizeDueDay(Number(startDate.slice(8, 10)));
}

function daysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function dueDateForPeriod(
  period: string,
  dueDay: number,
  calendarSystem: RentCalendarSystem,
): string {
  const year = Number(period.slice(0, 4));
  const month = Number(period.slice(5, 7));
  if (calendarSystem === "bs") {
    const day = Math.min(normalizeDueDay(dueDay), getBsDaysInMonth(year, month));
    return toAdIso(year, month, day);
  }
  const day = Math.min(normalizeDueDay(dueDay), daysInMonth(year, month));
  return `${period}-${String(day).padStart(2, "0")}`;
}

export function nextRentPeriod(period: string): string {
  const year = Number(period.slice(0, 4));
  const month = Number(period.slice(5, 7));
  if (month === 12) {
    return `${year + 1}-01`;
  }
  return `${year}-${String(month + 1).padStart(2, "0")}`;
}

function asOfDateForTenancy(tenancy: RentTenancy, todayIso: string): string {
  if (tenancy.status === "ended" && tenancy.endedOn && tenancy.endedOn < todayIso) {
    return tenancy.endedOn;
  }
  return todayIso;
}

/**
 * A start month is due once the tenancy has begun. Later months become due on
 * `dueDay` (clamped to 1–28). Ended tenancies stop accruing after `endedOn`.
 */
export function isRentPeriodDue(
  period: string,
  startDate: string,
  asOfDate: string,
  dueDay: number,
  calendarSystem: RentCalendarSystem = "ad",
): boolean {
  if (!PERIOD_RE.test(period) || !ISO_DATE_RE.test(startDate) || !ISO_DATE_RE.test(asOfDate)) {
    return false;
  }

  const startPeriod = rentPeriodFromAdDate(startDate, calendarSystem);
  const asOfPeriod = rentPeriodFromAdDate(asOfDate, calendarSystem);
  if (period < startPeriod || period > asOfPeriod) {
    return false;
  }
  if (period === startPeriod) {
    return startDate <= asOfDate;
  }
  return asOfDate >= dueDateForPeriod(period, dueDay, calendarSystem);
}

export function listDuePeriods(
  tenancy: RentTenancy,
  todayIso: string,
  calendarSystem: RentCalendarSystem = "ad",
): string[] {
  const asOfDate = asOfDateForTenancy(tenancy, todayIso);
  if (tenancy.startDate > asOfDate) {
    return [];
  }

  const dueDay =
    calendarSystem === "bs" ? dueDayFromStartDate(tenancy.startDate, "bs") : tenancy.dueDay;
  const periods: string[] = [];
  let period = rentPeriodFromAdDate(tenancy.startDate, calendarSystem);
  const lastPeriod = rentPeriodFromAdDate(asOfDate, calendarSystem);

  while (period <= lastPeriod) {
    if (isRentPeriodDue(period, tenancy.startDate, asOfDate, dueDay, calendarSystem)) {
      periods.push(period);
    }
    period = nextRentPeriod(period);
  }

  return periods;
}

export function listAdvancePeriods(
  tenancy: RentTenancy,
  todayIso: string,
  calendarSystem: RentCalendarSystem = "ad",
  count: number = ADVANCE_MONTH_COUNT,
): string[] {
  const asOfDate = asOfDateForTenancy(tenancy, todayIso);
  const startPeriod = rentPeriodFromAdDate(tenancy.startDate, calendarSystem);
  const currentPeriod = rentPeriodFromAdDate(asOfDate, calendarSystem);
  const lastAllowed =
    tenancy.status === "ended" && tenancy.endedOn
      ? rentPeriodFromAdDate(tenancy.endedOn, calendarSystem)
      : null;

  const periods: string[] = [];
  let period = nextRentPeriod(currentPeriod);
  for (let index = 0; index < count; index += 1) {
    if (lastAllowed && period > lastAllowed) {
      break;
    }
    if (period >= startPeriod) {
      periods.push(period);
    }
    period = nextRentPeriod(period);
  }
  return periods;
}

function paidByPeriod(
  payments: readonly RentPayment[],
  tenancyId: string,
  calendarSystem: RentCalendarSystem,
): Map<string, number> {
  const paid = new Map<string, number>();
  for (const payment of payments) {
    if (payment.tenancyId !== tenancyId) {
      continue;
    }
    const period = toCalendarRentPeriod(payment.period, calendarSystem);
    if (!period) {
      continue;
    }
    paid.set(period, roundRupees((paid.get(period) ?? 0) + payment.amount));
  }
  return paid;
}

interface PeriodCharges {
  electricity: number;
  water: number;
  other: number;
  note: string;
}

const EMPTY_PERIOD_CHARGES: PeriodCharges = {
  electricity: 0,
  water: 0,
  other: 0,
  note: "",
};

function chargeExtrasTotal(charge: PeriodCharges): number {
  return roundRupees(charge.electricity + charge.water + charge.other);
}

function chargesByPeriod(
  charges: readonly RentCharge[],
  tenancyId: string,
  calendarSystem: RentCalendarSystem,
): Map<string, PeriodCharges> {
  const map = new Map<string, PeriodCharges>();
  for (const charge of charges) {
    if (charge.tenancyId !== tenancyId) {
      continue;
    }
    const period = toCalendarRentPeriod(charge.period, calendarSystem);
    if (!period) {
      continue;
    }
    const prev = map.get(period);
    if (!prev) {
      map.set(period, {
        electricity: charge.electricity,
        water: charge.water,
        other: charge.other,
        note: charge.note,
      });
      continue;
    }
    map.set(period, {
      electricity: roundRupees(prev.electricity + charge.electricity),
      water: roundRupees(prev.water + charge.water),
      other: roundRupees(prev.other + charge.other),
      note: [prev.note, charge.note].filter(Boolean).join(" · "),
    });
  }
  return map;
}

export function remainingRentForPeriod(
  tenancy: RentTenancy,
  payments: readonly RentPayment[],
  period: string,
  excludePaymentId?: string,
  calendarSystem: RentCalendarSystem = "ad",
  charges: readonly RentCharge[] = [],
): number {
  const targetPeriod = toCalendarRentPeriod(period, calendarSystem) || period;
  const charge = chargesByPeriod(charges, tenancy.id, calendarSystem).get(targetPeriod);
  const due = roundRupees(tenancy.monthlyRent + (charge ? chargeExtrasTotal(charge) : 0));
  const paid = payments.reduce((sum, payment) => {
    if (payment.tenancyId !== tenancy.id) {
      return sum;
    }
    if (toCalendarRentPeriod(payment.period, calendarSystem) !== targetPeriod) {
      return sum;
    }
    if (excludePaymentId && payment.id === excludePaymentId) {
      return sum;
    }
    return roundRupees(sum + payment.amount);
  }, 0);
  return roundRupees(Math.max(0, due - paid));
}

function monthBalance(
  period: string,
  paid: number,
  monthlyRent: number,
  charge: PeriodCharges,
  kind: RentMonthBalance["kind"],
): RentMonthBalance {
  const due = roundRupees(monthlyRent + chargeExtrasTotal(charge));
  return {
    period,
    rent: monthlyRent,
    electricity: charge.electricity,
    water: charge.water,
    other: charge.other,
    chargeNote: charge.note,
    due,
    paid,
    unpaid: kind === "due" ? roundRupees(Math.max(0, due - paid)) : 0,
    kind,
  };
}

export function calculateTenancyBalance(
  tenancy: RentTenancy,
  payments: readonly RentPayment[],
  todayIso: string,
  calendarSystem: RentCalendarSystem = "ad",
  charges: readonly RentCharge[] = [],
): RentTenancyBalance {
  const autoDuePeriods = listDuePeriods(tenancy, todayIso, calendarSystem);
  const paidMap = paidByPeriod(payments, tenancy.id, calendarSystem);
  const chargeMap = chargesByPeriod(charges, tenancy.id, calendarSystem);
  const billedSet = new Set<string>(autoDuePeriods);
  for (const period of chargeMap.keys()) {
    billedSet.add(period);
  }
  const duePeriods = [...billedSet].sort();
  const months: RentMonthBalance[] = duePeriods.map((period) =>
    monthBalance(
      period,
      paidMap.get(period) ?? 0,
      tenancy.monthlyRent,
      chargeMap.get(period) ?? EMPTY_PERIOD_CHARGES,
      "due",
    ),
  );

  const advancePeriods = [...paidMap.entries()]
    .filter(([period, amount]) => !billedSet.has(period) && amount > 0)
    .map(([period]) => period)
    .sort();
  for (const period of advancePeriods) {
    months.push(
      monthBalance(
        period,
        paidMap.get(period) ?? 0,
        tenancy.monthlyRent,
        EMPTY_PERIOD_CHARGES,
        "advance",
      ),
    );
  }
  months.sort((left, right) => left.period.localeCompare(right.period));

  const expected = roundRupees(
    months.reduce((sum, month) => (month.kind === "due" ? sum + month.due : sum), 0),
  );
  const paid = roundRupees(duePeriods.reduce((sum, period) => sum + (paidMap.get(period) ?? 0), 0));
  const advance = roundRupees(
    advancePeriods.reduce((sum, period) => sum + (paidMap.get(period) ?? 0), 0),
  );
  const received = roundRupees([...paidMap.values()].reduce((sum, amount) => sum + amount, 0));

  return {
    tenancy,
    duePeriods,
    expected,
    paid,
    received,
    unpaid: roundRupees(Math.max(0, expected - paid)),
    advance,
    months,
  };
}

export function calculateRentBalances(
  tenancies: readonly RentTenancy[],
  payments: readonly RentPayment[],
  todayIso: string,
  calendarSystem: RentCalendarSystem = "ad",
  charges: readonly RentCharge[] = [],
): RentTenancyBalance[] {
  return tenancies.map((tenancy) =>
    calculateTenancyBalance(tenancy, payments, todayIso, calendarSystem, charges),
  );
}

export function calculateRentTotals(balances: readonly RentTenancyBalance[]): RentTotals {
  let unpaid = 0;
  let activeCount = 0;
  let unpaidCount = 0;

  for (const balance of balances) {
    if (balance.tenancy.status === "active") {
      activeCount += 1;
    }
    if (balance.unpaid <= 0) {
      continue;
    }
    unpaidCount += 1;
    unpaid += balance.unpaid;
  }

  return {
    unpaid: roundRupees(unpaid),
    activeCount,
    unpaidCount,
  };
}
