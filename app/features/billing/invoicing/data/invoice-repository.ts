import type { BusinessDocCreateInput, BusinessDocUpdateInput, BusinessDocument } from "../types";

export interface InvoiceRepository {
  list(): Promise<BusinessDocument[]>;
  create(input?: BusinessDocCreateInput): Promise<BusinessDocument>;
  update(id: string, input: BusinessDocUpdateInput): Promise<BusinessDocument>;
  remove(id: string): Promise<void>;
}
