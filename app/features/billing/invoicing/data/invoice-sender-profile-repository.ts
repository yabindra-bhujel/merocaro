import type { InvoiceSenderProfile } from "./invoice-sender-profile-schema";

export interface InvoiceSenderProfileRepository {
  get(): Promise<InvoiceSenderProfile>;
  save(profile: InvoiceSenderProfile): Promise<InvoiceSenderProfile>;
}
