import { EMPTY_INVOICE_PARTY, type InvoiceParty } from "../types";
import { isValidQrDataUrl } from "./invoice-math";

const SENDER_MEMORY_KEY = "merocaro.invoice.sender.v1";

export interface RememberedSender {
  from: InvoiceParty;
  paymentInfo: string;
  qrDataUrl: string;
}

function emptyRememberedSender(): RememberedSender {
  return {
    from: { ...EMPTY_INVOICE_PARTY },
    paymentInfo: "",
    qrDataUrl: "",
  };
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

export function readRememberedSender(): RememberedSender {
  if (typeof window === "undefined") {
    return emptyRememberedSender();
  }

  try {
    const raw = window.localStorage.getItem(SENDER_MEMORY_KEY);
    if (!raw) {
      return emptyRememberedSender();
    }
    const parsed = JSON.parse(raw) as Partial<RememberedSender> & {
      from?: Partial<InvoiceParty>;
    };
    const qrDataUrl = asString(parsed.qrDataUrl);
    return {
      from: {
        name: asString(parsed.from?.name),
        address: asString(parsed.from?.address),
        panVat: asString(parsed.from?.panVat),
        phone: asString(parsed.from?.phone),
        email: asString(parsed.from?.email),
      },
      paymentInfo: asString(parsed.paymentInfo),
      qrDataUrl: isValidQrDataUrl(qrDataUrl) ? qrDataUrl : "",
    };
  } catch {
    return emptyRememberedSender();
  }
}

export function saveRememberedSender(sender: RememberedSender): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const sanitized: RememberedSender = {
      from: sender.from,
      paymentInfo: sender.paymentInfo,
      qrDataUrl: isValidQrDataUrl(sender.qrDataUrl) ? sender.qrDataUrl : "",
    };
    window.localStorage.setItem(SENDER_MEMORY_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage write errors (e.g., quota exceeded).
  }
}
