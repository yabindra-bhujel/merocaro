import { describe, expect, it } from "vitest";

import {
  amountToWordsNpr,
  enDigitWord,
  enThreeDigits,
  enTwoDigits,
  formatEnglishChequeWords,
  nepalSegmentsToEnglish,
  splitNepalSegments,
} from "./npr-words";

describe("npr-words primitives", () => {
  it("formats digits, two-digit, and three-digit English words with optional hyphenation", () => {
    expect(enDigitWord(0)).toBe("Zero");
    expect(enDigitWord(7)).toBe("Seven");
    expect(enTwoDigits(19)).toBe("Nineteen");
    expect(enTwoDigits(40)).toBe("Forty");
    expect(enTwoDigits(42, false)).toBe("Forty Two");
    expect(enTwoDigits(42, true)).toBe("Forty-Two");
    expect(enThreeDigits(300)).toBe("Three Hundred");
    expect(enThreeDigits(325, false)).toBe("Three Hundred Twenty Five");
    expect(enThreeDigits(325, true)).toBe("Three Hundred Twenty-Five");
  });

  it("splits and formats Nepal lakh/crore/arab/kharab segments", () => {
    const seg = splitNepalSegments("1234567890123");
    expect(seg).toEqual({
      kharab: 12,
      arab: 34,
      crore: 56,
      lakh: 78,
      thousand: 90,
      hundred: 1,
      tensOnes: 23,
    });
    expect(nepalSegmentsToEnglish(seg)).toBe(
      "Twelve Kharab Thirty Four Arab Fifty Six Crore Seventy Eight Lakh Ninety Thousand One Hundred Twenty Three",
    );
    expect(nepalSegmentsToEnglish(seg, { hyphenate: true })).toBe(
      "Twelve Kharab Thirty-Four Arab Fifty-Six Crore Seventy-Eight Lakh Ninety Thousand One Hundred Twenty-Three",
    );
  });

  it("formats cheque words for zero, paisa-only, rupees-only, and mixed amounts", () => {
    expect(formatEnglishChequeWords("Zero", true, 0)).toBe("Rupees Zero Only");
    expect(formatEnglishChequeWords("Zero", true, 75)).toBe("Seventy Five Paisa Only");
    expect(formatEnglishChequeWords("Zero", true, 75, { hyphenate: true })).toBe(
      "Seventy-Five Paisa Only",
    );
    expect(formatEnglishChequeWords("Five Hundred", false, 0)).toBe("Rupees Five Hundred Only");
    expect(formatEnglishChequeWords("Five Hundred", false, 25)).toBe(
      "Rupees Five Hundred and Twenty Five Paisa Only",
    );
  });
});

describe("amountToWordsNpr", () => {
  it("handles zero, negative, and non-finite inputs safely", () => {
    expect(amountToWordsNpr(0)).toBe("Rupees Zero Only");
    expect(amountToWordsNpr(-500)).toBe("Rupees Zero Only");
    expect(amountToWordsNpr(Number.NaN)).toBe("Rupees Zero Only");
    expect(amountToWordsNpr(Number.POSITIVE_INFINITY)).toBe("Rupees Zero Only");
  });

  it("formats standard Nepal invoice amounts with hyphenated tens by default", () => {
    expect(amountToWordsNpr(125450)).toBe(
      "Rupees One Lakh Twenty-Five Thousand Four Hundred Fifty Only",
    );
    expect(amountToWordsNpr(20_000_000)).toBe("Rupees Two Crore Only");
    expect(amountToWordsNpr(105.5)).toBe("Rupees One Hundred Five and Fifty Paisa Only");
    expect(amountToWordsNpr(0.75)).toBe("Seventy-Five Paisa Only");
  });

  it("rolls over .999 paisa cleanly to the next rupee", () => {
    expect(amountToWordsNpr(99.999)).toBe("Rupees One Hundred Only");
  });

  it("formats Kharab and supports space-separated tens when hyphenate is false", () => {
    expect(amountToWordsNpr(12_00_00_00_00_000)).toBe("Rupees Twelve Kharab Only");
    expect(amountToWordsNpr(125450, { hyphenate: false })).toBe(
      "Rupees One Lakh Twenty Five Thousand Four Hundred Fifty Only",
    );
  });
});
