export type PreetiDirection = "preeti-to-unicode" | "unicode-to-preeti";

export type LegacyNepaliFont = "preeti" | "kantipur" | "pcs";

export type NumeralStyle = "nepali" | "english";

export interface PreetiConvertOptions {
  font: LegacyNepaliFont;
  numerals: NumeralStyle;
  convertAsciiDigits?: boolean;
}

export type NumberWordGrouping = "nepal" | "intl";

export type NumberWordStyle = "cheque" | "plain";

export type EnglishWordCase = "title" | "upper" | "sentence";

export interface NumberToWordsOptions {
  grouping: NumberWordGrouping;
  style: NumberWordStyle;
  englishCase: EnglishWordCase;
}

export interface PlaceValuePart {
  id: string;
  labelEn: string;
  labelNe: string;
  value: number;
  displayValue: string;
}

export interface NumberToWordsResult {
  normalizedInput: string;
  englishWords: string;
  nepaliWords: string;
  formattedNepal: string;
  formattedNepalDevanagari: string;
  formattedIntl: string;
  chequeFigureEn: string;
  chequeFigureNe: string;
  rupeesPart: string;
  paisaPart: number;
  placeValues: readonly PlaceValuePart[];
}

export interface NumberToWordsError {
  error: string;
}

export type NumberToWordsOutput = NumberToWordsResult | NumberToWordsError;
