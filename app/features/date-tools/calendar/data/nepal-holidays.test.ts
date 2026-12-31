import { describe, expect, it } from "vitest";

import { parseBsDateToAdIso } from "~/lib/nepali-date";

import {
  getNepalHolidayByBsDate,
  SUPPORTED_HOLIDAY_YEARS,
} from "./nepal-holidays";

const HOLIDAY_FILES = import.meta.glob<Record<string, string>>(
  "./holidays/*.json",
  { eager: true, import: "default" },
);

describe("nepal-holidays", () => {
  it("resolves fixed annual BS public holidays across years", () => {
    expect(getNepalHolidayByBsDate(2083, 1, 1)).toBe("Nepali New Year");
    expect(getNepalHolidayByBsDate(2084, 1, 1)).toBe("Nepali New Year");
    expect(getNepalHolidayByBsDate(2083, 6, 3)).toBe("Constitution Day");
    expect(getNepalHolidayByBsDate(2083, 10, 1)).toBe("Maghe Sankranti");
    expect(getNepalHolidayByBsDate(2083, 11, 7)).toBe("Democracy Day");
  });

  it("auto-loads all YYYY.json holiday files", () => {
    expect(SUPPORTED_HOLIDAY_YEARS).toContain(2083);
    expect(SUPPORTED_HOLIDAY_YEARS).toContain(2084);
  });

  it("validates format and real BS dates for every holidays/*.json file", () => {
    for (const [path, entries] of Object.entries(HOLIDAY_FILES)) {
      const isFixed = path.endsWith("/fixed.json");
      const yearMatch = /\/(\d{4})\.json$/.exec(path);

      for (const [key, label] of Object.entries(entries)) {
        expect(typeof label, `${path} -> ${key}`).toBe("string");
        expect(label.trim().length, `${path} -> ${key}`).toBeGreaterThan(0);

        if (isFixed) {
          expect(key, `${path} fixed key format`).toMatch(/^\d{2}-\d{2}$/);
          expect(
            parseBsDateToAdIso(`2083-${key}`),
            `${path} -> ${key}`,
          ).not.toBeNull();
        } else {
          expect(yearMatch, `${path} filename`).not.toBeNull();
          expect(key, `${path} year key prefix`).toMatch(
            new RegExp(`^${yearMatch?.[1]}-\\d{2}-\\d{2}$`),
          );
          expect(parseBsDateToAdIso(key), `${path} -> ${key}`).not.toBeNull();
        }
      }
    }
  });

  it("resolves BS 2083 and 2084 festival holidays accurately", () => {
    expect(getNepalHolidayByBsDate(2083, 5, 13)).toBe(
      "Gai Jatra (Kathmandu Valley)",
    );
    expect(getNepalHolidayByBsDate(2083, 5, 29)).toBe(
      "Haritalika Teej (Women)",
    );
    expect(getNepalHolidayByBsDate(2083, 6, 9)).toBe(
      "Indra Jatra (Kathmandu Valley)",
    );
    expect(getNepalHolidayByBsDate(2083, 6, 18)).toBe("Jitiya Parva (Women)");
    expect(getNepalHolidayByBsDate(2083, 7, 3)).toBe("Vijaya Dashami");
    expect(getNepalHolidayByBsDate(2083, 7, 25)).toBe("Bhai Tika");
    expect(getNepalHolidayByBsDate(2083, 9, 15)).toBe("Tamu Lhosar");
    expect(getNepalHolidayByBsDate(2083, 11, 22)).toBe("Maha Shivaratri");
    expect(getNepalHolidayByBsDate(2083, 12, 7)).toBe("Fagu Purnima (Hilly)");
    expect(getNepalHolidayByBsDate(2083, 12, 8)).toBe("Fagu Purnima (Terai)");
    expect(getNepalHolidayByBsDate(2083, 12, 23)).toBe(
      "Ghode Jatra (Kathmandu Valley)",
    );

    expect(getNepalHolidayByBsDate(2084, 2, 6)).toBe(
      "Buddha Jayanti / Ubhauli",
    );
    expect(getNepalHolidayByBsDate(2084, 6, 23)).toBe("Vijaya Dashami");
    expect(getNepalHolidayByBsDate(2084, 7, 14)).toBe("Bhai Tika");
    expect(getNepalHolidayByBsDate(2084, 9, 15)).toBe("Tamu Lhosar");
    expect(getNepalHolidayByBsDate(2084, 11, 11)).toBe("Maha Shivaratri");
    expect(getNepalHolidayByBsDate(2084, 11, 27)).toBe("Fagu Purnima (Hilly)");
    expect(getNepalHolidayByBsDate(2084, 11, 28)).toBe("Fagu Purnima (Terai)");
  });

  it("returns null for non-holiday dates and does not leak year-specific holidays to other years", () => {
    expect(getNepalHolidayByBsDate(2083, 9, 16)).toBeNull();
    expect(getNepalHolidayByBsDate(2084, 7, 3)).toBeNull();
    expect(getNepalHolidayByBsDate(2085, 6, 23)).toBeNull();
  });
});
