import { describe, expect, it } from "vitest";

import {
  calculateAgeAtDate,
  calculateDateDifference,
  calculateDateOffset,
  convertDate,
  convertDateBatch,
  formatBatchResults,
  formatRelativeDays,
  parseAdDateInput,
  parseBsDateInput,
} from "./date-tools";

describe("date-tools utilities", () => {
  const todayIso = "2026-12-30";

  it("parses AD and BS dates with flexible separators and rejects invalid ones", () => {
    expect(parseAdDateInput("2026-12-30")).toBe("2026-12-30");
    expect(parseAdDateInput("2026/1/5")).toBe("2026-01-05");
    expect(parseAdDateInput("2026-02-29")).toBeNull();
    expect(parseAdDateInput("2026-13-01")).toBeNull();

    expect(parseBsDateInput("2083-09-15")).toBe("2026-12-30");
    expect(parseBsDateInput("2083/9/15")).toBe("2026-12-30");
    expect(parseBsDateInput("2083-09-99")).toBeNull();
    expect(parseBsDateInput("invalid")).toBeNull();
  });

  it("converts single dates in both directions", () => {
    const bsToAd = convertDate("2083-09-15", "bs-to-ad", todayIso);
    expect("error" in bsToAd).toBe(false);
    if (!("error" in bsToAd)) {
      expect(bsToAd.targetIso).toBe("2026-12-30");
      expect(bsToAd.bsIso).toBe("2083-09-15");
      expect(bsToAd.offsetFromToday).toBe(0);
    }

    const adToBs = convertDate("2026-12-30", "ad-to-bs", todayIso);
    expect("error" in adToBs).toBe(false);
    if (!("error" in adToBs)) {
      expect(adToBs.targetIso).toBe("2083-09-15");
      expect(adToBs.targetReadable).toBe("Poush 15, 2083");
    }

    expect(convertDate("", "bs-to-ad", todayIso)).toEqual({
      error: "Enter a date (YYYY-MM-DD).",
    });
    expect(convertDate("2083-09-32", "bs-to-ad", todayIso)).toEqual({
      error: "Date must be a valid BS date within 2000-01-01 to 2090-12-30.",
    });
    expect(parseAdDateInput("2083-09-16")).toBeNull();
    expect(parseAdDateInput("1900-01-01")).toBeNull();
    expect(convertDate("2083-09-16", "ad-to-bs", todayIso)).toEqual({
      error:
        "Date must be a valid AD date supported by BS 2000–2090 (approx. 1943–2034).",
    });
  });

  it("converts batches and flags invalid lines without aborting", () => {
    const rows = convertDateBatch(
      "2083-09-15\n\n2083-13-01\n2083-01-01",
      "bs-to-ad",
      todayIso,
    );
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({
      lineNumber: 1,
      input: "2083-09-15",
      resultIso: "2026-12-30",
    });
    expect(rows[1]).toMatchObject({
      lineNumber: 3,
      input: "2083-13-01",
      error: "Date must be a valid BS date within 2000-01-01 to 2090-12-30.",
    });
    expect(rows[2]?.resultIso).toBe("2026-04-14");

    expect(formatBatchResults(rows)).toBe("2026-12-30\nERROR\n2026-04-14");
  });

  it("calculates exact date difference and handles inverted ranges", () => {
    const diff = calculateDateDifference("2026-01-01", "2026-01-16", "ad");
    expect(diff).toMatchObject({
      years: 0,
      months: 0,
      days: 15,
      totalDays: 15,
      weeks: 2,
      remainingDays: 1,
      isInverted: false,
    });

    const inverted = calculateDateDifference("2026-01-16", "2026-01-01", "ad");
    expect(inverted.isInverted).toBe(true);
    expect(inverted.totalDays).toBe(15);
  });

  it("calculates exact BS age at a cutoff date and next birthday", () => {
    // 2055-01-01 BS = 1998-04-14 AD
    // 2083-01-01 BS = 2026-04-14 AD
    const age = calculateAgeAtDate("1998-04-14", "2026-04-14", "bs");
    expect(age.years).toBe(28);
    expect(age.months).toBe(0);
    expect(age.days).toBe(0);
    expect(age.isInverted).toBe(false);
    expect(age.daysUntilNextBirthday).toBe(0);
    expect(age.nextBirthdayBsIso).toBe("2083-01-01");
  });

  it("formats relative day offsets cleanly", () => {
    expect(formatRelativeDays(0)).toBe("Today");
    expect(formatRelativeDays(1)).toBe("In 1 day");
    expect(formatRelativeDays(5)).toBe("In 5 days");
    expect(formatRelativeDays(-1)).toBe("1 day ago");
    expect(formatRelativeDays(-10)).toBe("10 days ago");
  });

  it("adds and subtracts days, weeks, and BS/AD months", () => {
    const plusDays = calculateDateOffset(
      "2026-12-30",
      10,
      "days",
      "add",
      "ad",
      todayIso,
    );
    expect("error" in plusDays).toBe(false);
    if (!("error" in plusDays)) {
      expect(plusDays.adIso).toBe("2027-01-09");
      expect(plusDays.offsetFromToday).toBe(10);
    }

    const minusWeeks = calculateDateOffset(
      "2026-12-30",
      2,
      "weeks",
      "subtract",
      "ad",
      todayIso,
    );
    expect("error" in minusWeeks).toBe(false);
    if (!("error" in minusWeeks)) {
      expect(minusWeeks.adIso).toBe("2026-12-16");
      expect(minusWeeks.offsetFromToday).toBe(-14);
    }

    const plusBsMonths = calculateDateOffset(
      "2026-04-14",
      3,
      "months",
      "add",
      "bs",
      todayIso,
    );
    expect("error" in plusBsMonths).toBe(false);
    if (!("error" in plusBsMonths)) {
      expect(plusBsMonths.bsIso).toBe("2083-04-01");
    }

    expect(
      calculateDateOffset("2026-12-30", -5, "days", "add", "ad", todayIso),
    ).toEqual({ error: "Enter a whole number (0 or greater)." });
  });
});
