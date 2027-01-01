import { NUMBER_FORMAT_STORAGE_KEY } from "~/lib/preferences";

export { NUMBER_FORMAT_STORAGE_KEY };

export type CurrencyNumberFormat = "nepal" | "intl";

// `en-IN` uses the South Asian lakh/crore grouping (e.g., 1,23,456.78) standard in Nepal.
const NEPAL_NUMBER_FORMATTER = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 2,
});

const INTL_NUMBER_FORMATTER = new Intl.NumberFormat("en-US", {
  maximumFractionDigits: 2,
});

export function readSavedNumberFormat(): CurrencyNumberFormat {
  if (typeof window === "undefined") {
    return "nepal";
  }

  try {
    return window.localStorage.getItem(NUMBER_FORMAT_STORAGE_KEY) === "intl" ? "intl" : "nepal";
  } catch {
    return "nepal";
  }
}

export function saveNumberFormat(format: CurrencyNumberFormat): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.setItem(NUMBER_FORMAT_STORAGE_KEY, format);
  } catch {
    // Ignore storage write errors.
  }
}

/** Rounds an NPR amount to 2 decimal places (paisa precision). */
export function roundRupees(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Normalizes persisted or user-entered amounts to a finite non-negative value. */
export function normalizeNonNegativeAmount(raw: number): number {
  if (!Number.isFinite(raw) || raw < 0) {
    return 0;
  }
  return roundRupees(raw);
}

const NEPAL_FIXED_FORMATTER = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const INTL_FIXED_FORMATTER = new Intl.NumberFormat("en-US", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatAmount(
  amount: number,
  format: CurrencyNumberFormat,
  options?: { fixedDecimals?: boolean },
): string {
  const formatter = options?.fixedDecimals
    ? format === "nepal"
      ? NEPAL_FIXED_FORMATTER
      : INTL_FIXED_FORMATTER
    : format === "nepal"
      ? NEPAL_NUMBER_FORMATTER
      : INTL_NUMBER_FORMATTER;
  return formatter.format(Number.isFinite(amount) ? amount : 0);
}

export function formatCurrency(
  amount: number,
  format: CurrencyNumberFormat,
  options?: { fixedDecimals?: boolean },
): string {
  const abs = Math.abs(Number.isFinite(amount) ? amount : 0);
  const formatted = formatAmount(abs, format, options);
  return amount < 0 ? `-Rs. ${formatted}` : `Rs. ${formatted}`;
}

export function formatSignedCurrency(
  amount: number,
  format: CurrencyNumberFormat,
  options?: { fixedDecimals?: boolean },
): string {
  if (amount > 0) {
    return `+ ${formatCurrency(amount, format, options)}`;
  }
  return formatCurrency(amount, format, options);
}

/**
 * Parses a plain non-negative amount input (supports commas and optional "Rs." / "NPR").
 */
export function parseAmountInput(raw: string): number | null {
  const cleaned = raw.replace(/rs\.?/gi, "").replace(/npr/gi, "").replace(/,/g, "").trim();

  if (!cleaned || !/^\d+(?:\.\d+)?$/.test(cleaned)) {
    return null;
  }

  const num = Number(cleaned);
  if (!Number.isFinite(num) || num < 0) {
    return null;
  }

  return roundRupees(num);
}

/**
 * Formats a live numeric amount input with Nepal or international grouping
 * while preserving in-progress decimals (e.g., `"1000."`, `"1000.50"`).
 * Non-numeric input is returned untouched so validation can flag it.
 */
export function formatAmountInput(raw: string, format: CurrencyNumberFormat): string {
  if (!raw.trim()) {
    return "";
  }

  const cleaned = raw.replace(/rs\.?/gi, "").replace(/npr/gi, "").replace(/,/g, "").trim();

  if (!/^\d*(?:\.\d*)?$/.test(cleaned) || cleaned === ".") {
    return raw;
  }

  const [integerRaw, decimalRaw] = cleaned.split(".");
  const integerPart = integerRaw ? Number(integerRaw) : 0;
  if (!Number.isSafeInteger(integerPart)) {
    return raw;
  }

  const formatter = format === "nepal" ? NEPAL_NUMBER_FORMATTER : INTL_NUMBER_FORMATTER;
  const formattedInt = formatter.format(integerPart);

  return decimalRaw !== undefined ? `${formattedInt}.${decimalRaw}` : formattedInt;
}

/** Formats a decimal ratio (e.g. `0.015`) as a percentage string (`"1.5%"`). */
export function formatPercent(rate: number): string {
  return `${Math.round(rate * 10000) / 100}%`;
}

/** Returns true when a non-empty user input cannot be parsed as a non-negative amount. */
export function isInvalidAmountInput(raw: string): boolean {
  return raw.trim().length > 0 && parseAmountInput(raw) === null;
}
