import { describe, expect, it } from "vitest";

import { getNepalHolidayByBsDate } from "./nepal-holidays";

describe("nepal-holidays", () => {
  it("resolves fixed annual BS public holidays across years", () => {
    expect(getNepalHolidayByBsDate(2083, 1, 1)).toBe("Nepali New Year");
    expect(getNepalHolidayByBsDate(2084, 1, 1)).toBe("Nepali New Year");
    expect(getNepalHolidayByBsDate(2083, 6, 3)).toBe("Constitution Day");
    expect(getNepalHolidayByBsDate(2083, 10, 1)).toBe("Maghe Sankranti");
    expect(getNepalHolidayByBsDate(2083, 11, 7)).toBe("Democracy Day");
  });

  it("resolves BS 2083 festival holidays accurately", () => {
    expect(getNepalHolidayByBsDate(2083, 7, 3)).toBe("Vijaya Dashami");
    expect(getNepalHolidayByBsDate(2083, 7, 25)).toBe("Bhai Tika");
    expect(getNepalHolidayByBsDate(2083, 9, 15)).toBe("Tamu Lhosar");
    expect(getNepalHolidayByBsDate(2083, 11, 22)).toBe("Maha Shivaratri");
    expect(getNepalHolidayByBsDate(2083, 12, 7)).toBe("Fagu Purnima (Hilly)");
    expect(getNepalHolidayByBsDate(2083, 12, 8)).toBe("Fagu Purnima (Terai)");
  });

  it("returns null for non-holiday dates and does not leak year-specific holidays to other years", () => {
    expect(getNepalHolidayByBsDate(2083, 9, 16)).toBeNull();
    expect(getNepalHolidayByBsDate(2084, 7, 3)).toBeNull();
  });
});
