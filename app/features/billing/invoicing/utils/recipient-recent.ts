import type { BusinessDocument, InvoiceParty } from "../types";

function partyKey(party: InvoiceParty): string {
  return `${party.name.trim().toLowerCase()}|${party.panVat.trim()}`;
}

/** Recent Bill To parties from local documents (newest `updated_at` first). */
export function listRecentBillToParties(
  docs: readonly BusinessDocument[],
  limit = 8,
): InvoiceParty[] {
  const seen = new Set<string>();
  const out: InvoiceParty[] = [];

  for (const doc of docs) {
    if (!doc.to.name.trim()) {
      continue;
    }
    const key = partyKey(doc.to);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    out.push({ ...doc.to });
    if (out.length >= limit) {
      break;
    }
  }

  return out;
}
