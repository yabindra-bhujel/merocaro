import { pad2 } from "../utils/date-grid";
import fixedHolidays from "./holidays/fixed.json";

type HolidayMap = Readonly<Record<string, string>>;

/**
 * Automatically loads every `./holidays/<YYYY>.json` file so contributors can
 * add a new BS year simply by dropping a JSON file into `data/holidays/`.
 */
const YEAR_HOLIDAY_MODULES = import.meta.glob<HolidayMap>(
  "./holidays/[0-9][0-9][0-9][0-9].json",
  { eager: true, import: "default" },
);

const FIXED_BS_HOLIDAYS: HolidayMap = fixedHolidays;

const YEAR_SPECIFIC_BS_HOLIDAYS: Readonly<Record<number, HolidayMap>> =
  Object.fromEntries(
    Object.entries(YEAR_HOLIDAY_MODULES)
      .map(([path, data]) => {
        const match = /\/(\d{4})\.json$/.exec(path);
        return match ? [Number(match[1]), data] : null;
      })
      .filter((entry): entry is [number, HolidayMap] => entry !== null),
  );

export const SUPPORTED_HOLIDAY_YEARS: readonly number[] = Object.keys(
  YEAR_SPECIFIC_BS_HOLIDAYS,
)
  .map(Number)
  .sort((a, b) => a - b);

export function getNepalHolidayByBsDate(
  bsYear: number,
  bsMonth: number,
  bsDay: number,
): string | null {
  const monthDay = `${pad2(bsMonth)}-${pad2(bsDay)}`;
  const fullKey = `${bsYear}-${monthDay}`;
  const yearHolidays = YEAR_SPECIFIC_BS_HOLIDAYS[bsYear];

  return yearHolidays?.[fullKey] ?? FIXED_BS_HOLIDAYS[monthDay] ?? null;
}
