import { roundRupees } from "./currency";

export const MAX_NEPAL_WORD_DIGITS = 13; // Up to 99 Kharab (99,99,99,99,99,999)

const EN_ONES = [
  "",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
  "Ten",
  "Eleven",
  "Twelve",
  "Thirteen",
  "Fourteen",
  "Fifteen",
  "Sixteen",
  "Seventeen",
  "Eighteen",
  "Nineteen",
] as const;

const EN_TENS = [
  "",
  "",
  "Twenty",
  "Thirty",
  "Forty",
  "Fifty",
  "Sixty",
  "Seventy",
  "Eighty",
  "Ninety",
] as const;

export interface NepalNumberSegments {
  kharab: number;
  arab: number;
  crore: number;
  lakh: number;
  thousand: number;
  hundred: number;
  tensOnes: number;
}

export interface EnglishWordsOptions {
  hyphenate?: boolean;
}

export function enDigitWord(digit: number): string {
  return digit === 0 ? "Zero" : (EN_ONES[digit] ?? "");
}

export function enTwoDigits(value: number, hyphenate = false): string {
  if (value < 20) {
    return EN_ONES[value] ?? "";
  }
  const ten = Math.floor(value / 10);
  const one = value % 10;
  if (one === 0) {
    return EN_TENS[ten] ?? "";
  }
  return `${EN_TENS[ten]}${hyphenate ? "-" : " "}${EN_ONES[one]}`;
}

export function enThreeDigits(value: number, hyphenate = false): string {
  const hundred = Math.floor(value / 100);
  const rest = value % 100;
  if (hundred === 0) {
    return enTwoDigits(rest, hyphenate);
  }
  if (rest === 0) {
    return `${EN_ONES[hundred]} Hundred`;
  }
  return `${EN_ONES[hundred]} Hundred ${enTwoDigits(rest, hyphenate)}`;
}

export function splitNepalSegments(integerDigits: string): NepalNumberSegments {
  const padded = integerDigits.padStart(MAX_NEPAL_WORD_DIGITS, "0");
  return {
    kharab: Number.parseInt(padded.slice(0, 2), 10),
    arab: Number.parseInt(padded.slice(2, 4), 10),
    crore: Number.parseInt(padded.slice(4, 6), 10),
    lakh: Number.parseInt(padded.slice(6, 8), 10),
    thousand: Number.parseInt(padded.slice(8, 10), 10),
    hundred: Number.parseInt(padded.slice(10, 11), 10),
    tensOnes: Number.parseInt(padded.slice(11, 13), 10),
  };
}

export function nepalSegmentsToEnglish(
  seg: NepalNumberSegments,
  options: EnglishWordsOptions = {},
): string {
  const hyphenate = Boolean(options.hyphenate);
  const parts: string[] = [];

  if (seg.kharab > 0) parts.push(`${enTwoDigits(seg.kharab, hyphenate)} Kharab`);
  if (seg.arab > 0) parts.push(`${enTwoDigits(seg.arab, hyphenate)} Arab`);
  if (seg.crore > 0) parts.push(`${enTwoDigits(seg.crore, hyphenate)} Crore`);
  if (seg.lakh > 0) parts.push(`${enTwoDigits(seg.lakh, hyphenate)} Lakh`);
  if (seg.thousand > 0) parts.push(`${enTwoDigits(seg.thousand, hyphenate)} Thousand`);

  const tail = seg.hundred * 100 + seg.tensOnes;
  if (tail > 0) {
    parts.push(enThreeDigits(tail, hyphenate));
  }

  return parts.length > 0 ? parts.join(" ") : "Zero";
}

export function formatEnglishChequeWords(
  enInteger: string,
  isZeroRupees: boolean,
  paisa: number,
  options: EnglishWordsOptions = {},
): string {
  const hyphenate = Boolean(options.hyphenate);

  if (isZeroRupees && paisa === 0) {
    return "Rupees Zero Only";
  }
  if (isZeroRupees) {
    return `${enTwoDigits(paisa, hyphenate)} Paisa Only`;
  }
  if (paisa === 0) {
    return `Rupees ${enInteger} Only`;
  }
  return `Rupees ${enInteger} and ${enTwoDigits(paisa, hyphenate)} Paisa Only`;
}

function integerDigitsToSouthAsianEnglish(integerDigits: string, hyphenate: boolean): string {
  const clean = integerDigits.replace(/^0+(?=\d)/, "");
  if (clean.length <= MAX_NEPAL_WORD_DIGITS) {
    return nepalSegmentsToEnglish(splitNepalSegments(clean), { hyphenate });
  }

  // Fallback for numbers exceeding 99 Kharab: recurse on the Kharab multiplier.
  const highDigits = clean.slice(0, -11);
  const lowDigits = clean.slice(-11);
  const highWords = integerDigitsToSouthAsianEnglish(highDigits, hyphenate);
  const lowWords = nepalSegmentsToEnglish(splitNepalSegments(lowDigits), { hyphenate });
  return lowWords === "Zero" ? `${highWords} Kharab` : `${highWords} Kharab ${lowWords}`;
}

/**
 * Converts a numeric NPR amount into South Asian English cheque/invoice words
 * (Kharab, Arab, Crore, Lakh, Thousand, Hundred) with optional Paisa.
 */
export function amountToWordsNpr(amount: number, options: EnglishWordsOptions = {}): string {
  const hyphenate = options.hyphenate ?? true;
  const safe = Number.isFinite(amount) && amount > 0 ? roundRupees(amount) : 0;
  const totalPaisa = Math.round(safe * 100);
  const rupees = Math.floor(totalPaisa / 100);
  const paisa = totalPaisa % 100;

  const integerDigits = String(rupees);
  const enInteger = integerDigitsToSouthAsianEnglish(integerDigits, hyphenate);
  return formatEnglishChequeWords(enInteger, rupees === 0, paisa, { hyphenate });
}
