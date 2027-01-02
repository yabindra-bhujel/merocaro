import type {
  EnglishWordCase,
  NumberToWordsOptions,
  NumberToWordsOutput,
  PlaceValuePart,
} from "../types";
import { convertNumerals } from "./preeti-unicode";

const MAX_SUPPORTED_DIGITS = 13; // Up to 99 Kharab (99,99,99,99,99,999)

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

/**
 * Standard Nepali Devanagari words for 0–99 including all irregular forms.
 */
export const NEPALI_NUMBER_WORDS: readonly string[] = [
  "शून्य",
  "एक",
  "दुई",
  "तीन",
  "चार",
  "पाँच",
  "छ",
  "सात",
  "आठ",
  "नौ",
  "दस",
  "एघार",
  "बाह्र",
  "तेह्र",
  "चौध",
  "पन्ध्र",
  "सोह्र",
  "सत्र",
  "अठार",
  "उन्नाइस",
  "बीस",
  "एक्काइस",
  "बाइस",
  "तेइस",
  "चौबीस",
  "पच्चीस",
  "छब्बीस",
  "सत्ताइस",
  "अठ्ठाइस",
  "उनन्तीस",
  "तीस",
  "एकतीस",
  "बत्तीस",
  "तेत्तीस",
  "चौंतीस",
  "पैंतीस",
  "छत्तीस",
  "सैंतीस",
  "अठतीस",
  "उनन्चालीस",
  "चालीस",
  "एकचालीस",
  "बयालीस",
  "त्रिचालीस",
  "चवालीस",
  "पैंतालीस",
  "छयालीस",
  "सतचालीस",
  "अठचालीस",
  "उनन्चास",
  "पचास",
  "एकाउन्न",
  "बाउन्न",
  "त्रिपन्न",
  "चौवन्न",
  "पचपन्न",
  "छपन्न",
  "सन्ताउन्न",
  "अन्ठाउन्न",
  "उनन्साठी",
  "साठी",
  "एकसट्ठी",
  "बयसट्ठी",
  "त्रिसट्ठी",
  "चौंसट्ठी",
  "पैंसट्ठी",
  "छयसट्ठी",
  "सतसट्ठी",
  "अठसट्ठी",
  "उनन्सत्तरी",
  "सत्तरी",
  "एकहत्तर",
  "बहत्तर",
  "त्रिहत्तर",
  "चौहत्तर",
  "पचहत्तर",
  "छयहत्तर",
  "सतहत्तर",
  "अठहत्तर",
  "उनासी",
  "असी",
  "एकासी",
  "बयासी",
  "त्रियासी",
  "चौरासी",
  "पचासी",
  "छयासी",
  "सतासी",
  "अठासी",
  "उनान्नब्बे",
  "नब्बे",
  "एकान्नब्बे",
  "बयान्नब्बे",
  "त्रियान्नब्बे",
  "चौरान्नब्बे",
  "पन्चान्नब्बे",
  "छयान्नब्बे",
  "सन्तान्नब्बे",
  "अन्ठान्नब्बे",
  "उनान्सय",
];

function enDigitWord(digit: number): string {
  return digit === 0 ? "Zero" : EN_ONES[digit];
}

function enTwoDigits(value: number): string {
  if (value < 20) {
    return EN_ONES[value];
  }
  const ten = Math.floor(value / 10);
  const one = value % 10;
  return one > 0 ? `${EN_TENS[ten]} ${EN_ONES[one]}` : EN_TENS[ten];
}

function enThreeDigits(value: number): string {
  const hundred = Math.floor(value / 100);
  const rest = value % 100;
  if (hundred === 0) {
    return enTwoDigits(rest);
  }
  if (rest === 0) {
    return `${EN_ONES[hundred]} Hundred`;
  }
  return `${EN_ONES[hundred]} Hundred ${enTwoDigits(rest)}`;
}

function neThreeDigits(value: number): string {
  const hundred = Math.floor(value / 100);
  const rest = value % 100;
  if (hundred === 0) {
    return rest > 0 ? NEPALI_NUMBER_WORDS[rest] : "";
  }
  if (rest === 0) {
    return `${NEPALI_NUMBER_WORDS[hundred]} सय`;
  }
  return `${NEPALI_NUMBER_WORDS[hundred]} सय ${NEPALI_NUMBER_WORDS[rest]}`;
}

export function formatNepalIntegerString(digits: string): string {
  const clean = digits.replace(/^0+(?=\d)/, "");
  if (clean.length <= 3) {
    return clean;
  }
  const lastThree = clean.slice(-3);
  const rest = clean.slice(0, -3);
  const groupedRest = rest.replace(/\B(?=(\d{2})+(?!\d))/g, ",");
  return `${groupedRest},${lastThree}`;
}

export function formatIntlIntegerString(digits: string): string {
  const clean = digits.replace(/^0+(?=\d)/, "");
  return clean.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

interface ParsedAmount {
  integerDigits: string;
  paisa: number;
}

function parseRawAmount(raw: string): ParsedAmount | { error: string } {
  const ascii = convertNumerals(raw, "english")
    .replace(/रू\.?/g, "")
    .replace(/rs\.?/gi, "")
    .replace(/npr/gi, "")
    .replace(/\/-/g, "")
    .replace(/[,\s_]/g, "")
    .trim();

  if (!ascii) {
    return { error: "Enter an amount to convert." };
  }
  if (ascii.startsWith("-")) {
    return { error: "Enter a non-negative amount." };
  }
  if (!/^\d*(?:\.\d*)?$/.test(ascii) || ascii === ".") {
    return { error: "Enter a valid number using English or Nepali digits." };
  }

  const [rawInt = "", rawDec] = ascii.split(".");
  let normalizedInt = (rawInt || "0").replace(/^0+(?=\d)/, "");

  if (normalizedInt.length > MAX_SUPPORTED_DIGITS) {
    return { error: "Amount exceeds the 99 Kharab limit." };
  }

  let paisa = 0;
  if (rawDec && rawDec.length > 0) {
    const padded = `${rawDec}00`;
    const firstTwo = Number.parseInt(padded.slice(0, 2), 10);
    const third = Number.parseInt(padded[2] ?? "0", 10);
    paisa = third >= 5 ? firstTwo + 1 : firstTwo;
    if (paisa === 100) {
      paisa = 0;
      const incremented = (BigInt(normalizedInt) + 1n).toString();
      if (incremented.length > MAX_SUPPORTED_DIGITS) {
        return { error: "Amount exceeds the 99 Kharab limit." };
      }
      normalizedInt = incremented;
    }
  }

  return { integerDigits: normalizedInt, paisa };
}

interface NepalSegments {
  kharab: number;
  arab: number;
  crore: number;
  lakh: number;
  thousand: number;
  hundred: number;
  tensOnes: number;
}

function splitNepalSegments(integerDigits: string): NepalSegments {
  const padded = integerDigits.padStart(MAX_SUPPORTED_DIGITS, "0");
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

function nepalSegmentsToEnglish(seg: NepalSegments): string {
  const parts: string[] = [];
  if (seg.kharab > 0) parts.push(`${enTwoDigits(seg.kharab)} Kharab`);
  if (seg.arab > 0) parts.push(`${enTwoDigits(seg.arab)} Arab`);
  if (seg.crore > 0) parts.push(`${enTwoDigits(seg.crore)} Crore`);
  if (seg.lakh > 0) parts.push(`${enTwoDigits(seg.lakh)} Lakh`);
  if (seg.thousand > 0) parts.push(`${enTwoDigits(seg.thousand)} Thousand`);

  const tail = seg.hundred * 100 + seg.tensOnes;
  if (tail > 0) {
    parts.push(enThreeDigits(tail));
  }
  return parts.length > 0 ? parts.join(" ") : "Zero";
}

function nepalSegmentsToNepali(seg: NepalSegments): string {
  const parts: string[] = [];
  if (seg.kharab > 0) parts.push(`${NEPALI_NUMBER_WORDS[seg.kharab]} खर्ब`);
  if (seg.arab > 0) parts.push(`${NEPALI_NUMBER_WORDS[seg.arab]} अर्ब`);
  if (seg.crore > 0) parts.push(`${NEPALI_NUMBER_WORDS[seg.crore]} करोड`);
  if (seg.lakh > 0) parts.push(`${NEPALI_NUMBER_WORDS[seg.lakh]} लाख`);
  if (seg.thousand > 0) parts.push(`${NEPALI_NUMBER_WORDS[seg.thousand]} हजार`);

  const tail = seg.hundred * 100 + seg.tensOnes;
  if (tail > 0) {
    parts.push(neThreeDigits(tail));
  }
  return parts.length > 0 ? parts.join(" ") : NEPALI_NUMBER_WORDS[0];
}

function intlIntegerToEnglish(integerDigits: string): string {
  const padded = integerDigits.padStart(15, "0");
  const groups: readonly [number, string][] = [
    [Number.parseInt(padded.slice(0, 3), 10), "Trillion"],
    [Number.parseInt(padded.slice(3, 6), 10), "Billion"],
    [Number.parseInt(padded.slice(6, 9), 10), "Million"],
    [Number.parseInt(padded.slice(9, 12), 10), "Thousand"],
    [Number.parseInt(padded.slice(12, 15), 10), ""],
  ];

  const parts: string[] = [];
  for (const [val, label] of groups) {
    if (val === 0) continue;
    parts.push(label ? `${enThreeDigits(val)} ${label}` : enThreeDigits(val));
  }
  return parts.length > 0 ? parts.join(" ") : "Zero";
}

function formatChequeWords(
  enInteger: string,
  neInteger: string,
  isZeroRupees: boolean,
  paisa: number,
): { english: string; nepali: string } {
  if (isZeroRupees && paisa === 0) {
    return { english: "Rupees Zero Only", nepali: "शून्य रुपैयाँ मात्र" };
  }
  if (isZeroRupees) {
    return {
      english: `${enTwoDigits(paisa)} Paisa Only`,
      nepali: `${NEPALI_NUMBER_WORDS[paisa]} पैसा मात्र`,
    };
  }
  if (paisa === 0) {
    return {
      english: `Rupees ${enInteger} Only`,
      nepali: `${neInteger} रुपैयाँ मात्र`,
    };
  }
  return {
    english: `Rupees ${enInteger} and ${enTwoDigits(paisa)} Paisa Only`,
    nepali: `${neInteger} रुपैयाँ ${NEPALI_NUMBER_WORDS[paisa]} पैसा मात्र`,
  };
}

function formatPlainWords(
  enInteger: string,
  neInteger: string,
  paisa: number,
): { english: string; nepali: string } {
  if (paisa === 0) {
    return { english: enInteger, nepali: neInteger };
  }

  const paisaDigits = String(paisa).padStart(2, "0");
  const tenthsDigit = Number.parseInt(paisaDigits[0], 10);
  const hundredthsDigit = Number.parseInt(paisaDigits[1], 10);

  if (hundredthsDigit === 0) {
    return {
      english: `${enInteger} Point ${enDigitWord(tenthsDigit)}`,
      nepali: `${neInteger} दशमलव ${NEPALI_NUMBER_WORDS[tenthsDigit]}`,
    };
  }

  return {
    english: `${enInteger} Point ${enDigitWord(tenthsDigit)} ${enDigitWord(hundredthsDigit)}`,
    nepali: `${neInteger} दशमलव ${NEPALI_NUMBER_WORDS[tenthsDigit]} ${NEPALI_NUMBER_WORDS[hundredthsDigit]}`,
  };
}

function applyEnglishCase(text: string, mode: EnglishWordCase): string {
  if (mode === "upper") {
    return text.toUpperCase();
  }
  if (mode === "sentence") {
    if (!text) return "";
    const lower = text.toLowerCase();
    return `${lower[0].toUpperCase()}${lower.slice(1)}`;
  }
  return text;
}

function buildPlaceValues(seg: NepalSegments, paisa: number): PlaceValuePart[] {
  const rows: PlaceValuePart[] = [
    {
      id: "kharab",
      labelEn: "Kharab",
      labelNe: "खर्ब",
      value: seg.kharab,
      displayValue: String(seg.kharab),
    },
    {
      id: "arab",
      labelEn: "Arab",
      labelNe: "अर्ब",
      value: seg.arab,
      displayValue: String(seg.arab),
    },
    {
      id: "crore",
      labelEn: "Crore",
      labelNe: "करोड",
      value: seg.crore,
      displayValue: String(seg.crore),
    },
    {
      id: "lakh",
      labelEn: "Lakh",
      labelNe: "लाख",
      value: seg.lakh,
      displayValue: String(seg.lakh),
    },
    {
      id: "thousand",
      labelEn: "Thousand",
      labelNe: "हजार",
      value: seg.thousand,
      displayValue: String(seg.thousand),
    },
    {
      id: "hundred",
      labelEn: "Hundred",
      labelNe: "सय",
      value: seg.hundred,
      displayValue: String(seg.hundred),
    },
    {
      id: "ones",
      labelEn: "Tens & Ones",
      labelNe: "एकाइ / दहाइ",
      value: seg.tensOnes,
      displayValue: String(seg.tensOnes),
    },
    {
      id: "paisa",
      labelEn: "Paisa",
      labelNe: "पैसा",
      value: paisa,
      displayValue: String(paisa).padStart(2, "0"),
    },
  ];

  return rows.filter((row) => row.value > 0);
}

/**
 * Converts a numeric amount into Nepali cheque words and formatted figures.
 */
export function convertNumberToWords(
  rawInput: string,
  options: NumberToWordsOptions = {
    grouping: "nepal",
    style: "cheque",
    englishCase: "title",
  },
): NumberToWordsOutput {
  const parsed = parseRawAmount(rawInput);
  if ("error" in parsed) {
    return parsed;
  }

  const { integerDigits, paisa } = parsed;
  const isZeroRupees = integerDigits === "0";
  const segments = splitNepalSegments(integerDigits);

  const enInteger =
    options.grouping === "nepal"
      ? nepalSegmentsToEnglish(segments)
      : intlIntegerToEnglish(integerDigits);
  const neInteger = nepalSegmentsToNepali(segments);

  const words =
    options.style === "cheque"
      ? formatChequeWords(enInteger, neInteger, isZeroRupees, paisa)
      : formatPlainWords(enInteger, neInteger, paisa);

  const decimalSuffix = paisa > 0 ? `.${String(paisa).padStart(2, "0")}` : "";
  const formattedNepal = `${formatNepalIntegerString(integerDigits)}${decimalSuffix}`;
  const formattedNepalDevanagari = convertNumerals(formattedNepal, "nepali");
  const formattedIntl = `${formatIntlIntegerString(integerDigits)}${decimalSuffix}`;

  return {
    normalizedInput: `${integerDigits}${decimalSuffix}`,
    englishWords: applyEnglishCase(words.english, options.englishCase),
    nepaliWords: words.nepali,
    formattedNepal,
    formattedNepalDevanagari,
    formattedIntl,
    chequeFigureEn: `Rs. ${formattedNepal}/-`,
    chequeFigureNe: `रू ${formattedNepalDevanagari}/-`,
    rupeesPart: integerDigits,
    paisaPart: paisa,
    placeValues: buildPlaceValues(segments, paisa),
  };
}
