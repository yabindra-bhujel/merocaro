import {
  IKAR_TOKEN,
  LEGACY_FONT_MAPS,
  PREETI_POST_RULES,
  REPH_TOKEN,
  UNICODE_CONJUNCTS_TO_PREETI,
  UNICODE_HALF_CONSONANTS_TO_PREETI,
  UNICODE_SINGLE_TO_PREETI,
} from "../data/preeti-maps";
import type { NumeralStyle, PreetiConvertOptions } from "../types";

const DEVANAGARI_DIGITS = "०१२३४५६७८९";
const ENGLISH_DIGITS = "0123456789";

export function convertNumerals(text: string, target: NumeralStyle): string {
  if (target === "english") {
    return text.replace(/[०-९]/g, (digit) => {
      const idx = DEVANAGARI_DIGITS.indexOf(digit);
      return idx >= 0 ? ENGLISH_DIGITS[idx] : digit;
    });
  }
  return text.replace(/[0-9]/g, (digit) => {
    const idx = ENGLISH_DIGITS.indexOf(digit);
    return idx >= 0 ? DEVANAGARI_DIGITS[idx] : digit;
  });
}

/**
 * Converts Preeti, Kantipur, or PCS Nepali legacy ASCII text into standard Nepali Unicode.
 */
export function preetiToUnicode(
  input: string,
  options: Partial<PreetiConvertOptions> = {},
): string {
  if (!input) {
    return "";
  }

  const font = options.font ?? "preeti";
  const numerals = options.numerals ?? "nepali";
  const charMap = LEGACY_FONT_MAPS[font];

  let mapped = "";
  for (const ch of input) {
    mapped += charMap[ch] ?? ch;
  }

  let output = mapped;
  for (const [pattern, replacement] of PREETI_POST_RULES) {
    output = output.replace(pattern, replacement);
  }

  if (numerals === "english") {
    output = convertNumerals(output, "english");
  }

  return output;
}

function isDevanagariConsonant(ch: string | undefined): boolean {
  if (!ch) {
    return false;
  }
  const code = ch.charCodeAt(0);
  return code >= 0x0915 && code <= 0x0939;
}

function matchConjunctAt(text: string, index: number): readonly [string, number] | null {
  for (const [unicodeSeq, preetiSeq] of UNICODE_CONJUNCTS_TO_PREETI) {
    if (text.startsWith(unicodeSeq, index)) {
      return [preetiSeq, unicodeSeq.length];
    }
  }
  return null;
}

/**
 * Converts standard Nepali Unicode text into Preeti font ASCII keystrokes.
 */
export function unicodeToPreeti(
  input: string,
  options: { convertAsciiDigits?: boolean } = {},
): string {
  if (!input) {
    return "";
  }

  const convertAsciiDigits = options.convertAsciiDigits ?? true;
  let text = input.normalize("NFC");

  // Normalize ASCII digits to Devanagari before mapping so Preeti consonants
  // that occupy digit keys (1=ज्ञ, 6=ट, etc.) are never re-mapped.
  if (convertAsciiDigits) {
    text = convertNumerals(text, "nepali");
  }

  // Move reph (र्) to the visual right of its consonant cluster + matras (skip C + ् + र).
  text = text.replace(/(^|[^्])र्((?:[क-ह]्)*[क-ह][ािीुूृेैोौंःँ]*)/g, `$1$2${REPH_TOKEN}`);

  // Move hraswa i-kar (ि) to the visual left of its consonant cluster.
  text = text.replace(/((?:[क-ह]्)*[क-ह])ि/g, `${IKAR_TOKEN}$1`);

  let result = "";
  let index = 0;

  while (index < text.length) {
    const conjunctMatch = matchConjunctAt(text, index);
    if (conjunctMatch) {
      result += conjunctMatch[0];
      index += conjunctMatch[1];
      continue;
    }

    const ch = text[index];
    if (isDevanagariConsonant(ch) && text.startsWith("्र", index + 1)) {
      result += `${UNICODE_SINGLE_TO_PREETI[ch] ?? ch}|`;
      index += 3;
      continue;
    }

    const next = text[index + 1];
    const afterNext = text[index + 2];
    const canUseHalfForm =
      next === "्" &&
      isDevanagariConsonant(ch) &&
      (isDevanagariConsonant(afterNext) || afterNext === IKAR_TOKEN);

    if (canUseHalfForm && ch in UNICODE_HALF_CONSONANTS_TO_PREETI) {
      result += UNICODE_HALF_CONSONANTS_TO_PREETI[ch];
      index += 2;
      continue;
    }

    result += UNICODE_SINGLE_TO_PREETI[ch] ?? ch;
    index += 1;
  }

  return result;
}

/**
 * Counts characters, words, and lines for editor status display.
 */
export function countTextStats(text: string): { chars: number; words: number; lines: number } {
  if (!text) {
    return { chars: 0, words: 0, lines: 0 };
  }
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const lines = text.split(/\r?\n/).length;
  return { chars: text.length, words, lines };
}

/**
 * Detects whether pasted text looks like Nepali Unicode vs legacy Preeti keystrokes.
 */
export function detectLikelyScript(text: string): "unicode" | "preeti" | "unknown" {
  const sample = text.trim();
  if (!sample) {
    return "unknown";
  }
  const devanagariMatches = sample.match(/[\u0900-\u097F]/g)?.length ?? 0;
  if (devanagariMatches >= 2 || devanagariMatches / sample.length >= 0.25) {
    return "unicode";
  }
  return "preeti";
}
