import { pad2 } from "../utils/date-grid";

/**
 * Nepal public holidays that stay on fixed BS month-day dates each year.
 * Key format: "MM-DD" (BS, 1-indexed month).
 */
const FIXED_BS_HOLIDAYS: Readonly<Record<string, string>> = {
  "01-01": "Nepali New Year",
  "02-15": "Republic Day",
  "06-03": "Constitution Day",
  "09-27": "Prithvi Jayanti",
  "10-01": "Maghe Sankranti",
  "10-16": "Martyrs' Day",
  "11-07": "Democracy Day",
};

/**
 * Official Nepal Gazette public holidays for BS 2083 (2026–2027 AD),
 * including lunar/tithi festivals verified against the BS 2083 calendar.
 * Key format: "YYYY-MM-DD" (BS, 1-indexed month).
 */
const YEAR_SPECIFIC_BS_HOLIDAYS: Readonly<Record<string, string>> = {
  "2083-01-18": "Buddha Jayanti / Labour Day",
  "2083-05-12": "Janai Purnima",
  "2083-05-19": "Krishna Janmashtami",
  "2083-06-25": "Ghatasthapana",
  "2083-06-31": "Phulpati",
  "2083-07-01": "Maha Ashtami",
  "2083-07-02": "Maha Navami",
  "2083-07-03": "Vijaya Dashami",
  "2083-07-04": "Dashain Holiday",
  "2083-07-05": "Dashain Holiday",
  "2083-07-06": "Dashain Holiday",
  "2083-07-22": "Laxmi Puja",
  "2083-07-23": "Tihar Holiday",
  "2083-07-24": "Mha Puja / Govardhan Puja",
  "2083-07-25": "Bhai Tika",
  "2083-07-26": "Tihar Holiday",
  "2083-07-29": "Chhath Parva",
  "2083-09-09": "Udhauli / Yomari Punhi",
  "2083-09-10": "Christmas Day",
  "2083-09-15": "Tamu Lhosar",
  "2083-10-24": "Sonam Lhosar",
  "2083-11-22": "Maha Shivaratri",
  "2083-11-24": "International Women's Day",
  "2083-11-25": "Gyalpo Lhosar",
  "2083-12-07": "Fagu Purnima (Hilly)",
  "2083-12-08": "Fagu Purnima (Terai)",
};

export function getNepalHolidayByBsDate(
  bsYear: number,
  bsMonth: number,
  bsDay: number,
): string | null {
  const monthDay = `${pad2(bsMonth)}-${pad2(bsDay)}`;
  const fullKey = `${bsYear}-${monthDay}`;

  return (
    YEAR_SPECIFIC_BS_HOLIDAYS[fullKey] ?? FIXED_BS_HOLIDAYS[monthDay] ?? null
  );
}
