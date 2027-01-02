import { describe, expect, it } from "vitest";

import {
  convertNumberToWords,
  formatIntlIntegerString,
  formatNepalIntegerString,
  NEPALI_NUMBER_WORDS,
} from "./number-to-words";

describe("NEPALI_NUMBER_WORDS", () => {
  it("contains all 100 standard Nepali words from 0 to 99", () => {
    expect(NEPALI_NUMBER_WORDS).toHaveLength(100);
    expect(NEPALI_NUMBER_WORDS[0]).toBe("शून्य");
    expect(NEPALI_NUMBER_WORDS[17]).toBe("सत्र");
    expect(NEPALI_NUMBER_WORDS[29]).toBe("उनन्तीस");
    expect(NEPALI_NUMBER_WORDS[49]).toBe("उनन्चास");
    expect(NEPALI_NUMBER_WORDS[59]).toBe("उनन्साठी");
    expect(NEPALI_NUMBER_WORDS[67]).toBe("सतसट्ठी");
    expect(NEPALI_NUMBER_WORDS[79]).toBe("उनासी");
    expect(NEPALI_NUMBER_WORDS[89]).toBe("उनान्नब्बे");
    expect(NEPALI_NUMBER_WORDS[99]).toBe("उनान्सय");
  });
});

describe("integer grouping formatters", () => {
  it("formats Nepal lakh/crore grouping cleanly up to 13 digits", () => {
    expect(formatNepalIntegerString("500")).toBe("500");
    expect(formatNepalIntegerString("1234567")).toBe("12,34,567");
    expect(formatNepalIntegerString("10000000")).toBe("1,00,00,000");
    expect(formatNepalIntegerString("1234567890123")).toBe("12,34,56,78,90,123");
  });

  it("formats international grouping cleanly", () => {
    expect(formatIntlIntegerString("1234567")).toBe("1,234,567");
    expect(formatIntlIntegerString("1000000000")).toBe("1,000,000,000");
  });
});

describe("convertNumberToWords", () => {
  it("converts typical Nepali bank cheque amounts accurately in English and Nepali", () => {
    const out = convertNumberToWords("1234567.50");
    expect("error" in out).toBe(false);
    if ("error" in out) return;

    expect(out.englishWords).toBe(
      "Rupees Twelve Lakh Thirty Four Thousand Five Hundred Sixty Seven and Fifty Paisa Only",
    );
    expect(out.nepaliWords).toBe("बाह्र लाख चौंतीस हजार पाँच सय सतसट्ठी रुपैयाँ पचास पैसा मात्र");
    expect(out.formattedNepal).toBe("12,34,567.50");
    expect(out.formattedNepalDevanagari).toBe("१२,३४,५६७.५०");
    expect(out.chequeFigureEn).toBe("Rs. 12,34,567.50/-");
    expect(out.chequeFigureNe).toBe("रू १२,३४,५६७.५०/-");
  });

  it("accepts Devanagari digits, commas, Rs., NPR, and /- suffixes", () => {
    const out = convertNumberToWords("रू १,२५,०००/-");
    expect("error" in out).toBe(false);
    if ("error" in out) return;

    expect(out.englishWords).toBe("Rupees One Lakh Twenty Five Thousand Only");
    expect(out.nepaliWords).toBe("एक लाख पच्चीस हजार रुपैयाँ मात्र");
    expect(out.chequeFigureEn).toBe("Rs. 1,25,000/-");
  });

  it("handles zero, paisa-only, and rounding rollover (.999 -> next rupee)", () => {
    const zero = convertNumberToWords("0");
    expect("error" in zero).toBe(false);
    if (!("error" in zero)) {
      expect(zero.englishWords).toBe("Rupees Zero Only");
      expect(zero.nepaliWords).toBe("शून्य रुपैयाँ मात्र");
    }

    const paisaOnly = convertNumberToWords("0.75");
    expect("error" in paisaOnly).toBe(false);
    if (!("error" in paisaOnly)) {
      expect(paisaOnly.englishWords).toBe("Seventy Five Paisa Only");
      expect(paisaOnly.nepaliWords).toBe("पचहत्तर पैसा मात्र");
    }

    const rollover = convertNumberToWords("99.999");
    expect("error" in rollover).toBe(false);
    if (!("error" in rollover)) {
      expect(rollover.englishWords).toBe("Rupees One Hundred Only");
      expect(rollover.nepaliWords).toBe("एक सय रुपैयाँ मात्र");
    }
  });

  it("supports international grouping, plain style, and uppercase/sentence casing", () => {
    const intl = convertNumberToWords("1234567", {
      grouping: "intl",
      style: "plain",
      englishCase: "upper",
    });
    expect("error" in intl).toBe(false);
    if ("error" in intl) return;

    expect(intl.englishWords).toBe(
      "ONE MILLION TWO HUNDRED THIRTY FOUR THOUSAND FIVE HUNDRED SIXTY SEVEN",
    );
    expect(intl.nepaliWords).toBe("बाह्र लाख चौंतीस हजार पाँच सय सतसट्ठी");

    const sentence = convertNumberToWords("25000", {
      grouping: "nepal",
      style: "cheque",
      englishCase: "sentence",
    });
    expect("error" in sentence).toBe(false);
    if ("error" in sentence) return;
    expect(sentence.englishWords).toBe("Rupees twenty five thousand only");
  });

  it("handles Arab and Kharab without precision loss", () => {
    const big = convertNumberToWords("12,34,56,78,90,123");
    expect("error" in big).toBe(false);
    if ("error" in big) return;

    expect(big.englishWords).toBe(
      "Rupees Twelve Kharab Thirty Four Arab Fifty Six Crore Seventy Eight Lakh Ninety Thousand One Hundred Twenty Three Only",
    );
    expect(big.placeValues.map((p) => `${p.id}:${p.value}`)).toEqual([
      "kharab:12",
      "arab:34",
      "crore:56",
      "lakh:78",
      "thousand:90",
      "hundred:1",
      "ones:23",
    ]);
  });

  it("returns clean validation errors for invalid, negative, or oversized input", () => {
    expect("error" in convertNumberToWords("")).toBe(true);
    expect("error" in convertNumberToWords("-500")).toBe(true);
    expect("error" in convertNumberToWords("abc")).toBe(true);
    expect("error" in convertNumberToWords("100000000000000")).toBe(true);
  });
});
