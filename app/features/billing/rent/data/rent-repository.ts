import type {
  RentCharge,
  RentChargeInput,
  RentPayment,
  RentPaymentInput,
  RentTenancy,
  RentTenancyInput,
  RentTenancyStatus,
} from "../types";

export interface RentTenancyUpdate {
  partyName?: string;
  monthlyRent?: number;
  startDate?: string;
  dueDay?: number;
  note?: string;
  status?: RentTenancyStatus;
  endedOn?: string | null;
}

export interface RentPaymentUpdate {
  period: string;
  amount: number;
  date: string;
  note: string;
}

/**
 * Persistence contract for the rent khata.
 *
 * Dates are stored as canonical AD ISO strings (`YYYY-MM-DD`).
 * Payment and charge periods are stored as calendar `YYYY-MM` (AD or BS,
 * matching the saved period).
 */
export interface RentRepository {
  listTenancies(): Promise<RentTenancy[]>;

  listPayments(): Promise<RentPayment[]>;

  listCharges(): Promise<RentCharge[]>;

  createTenancy(input: RentTenancyInput): Promise<RentTenancy>;

  updateTenancy(id: string, update: RentTenancyUpdate): Promise<RentTenancy>;

  /** Removes the tenancy and every payment and charge recorded against it. */
  removeTenancy(id: string): Promise<void>;

  createPayment(input: RentPaymentInput): Promise<RentPayment>;

  updatePayment(id: string, update: RentPaymentUpdate): Promise<RentPayment>;

  removePayment(id: string): Promise<void>;

  upsertCharge(input: RentChargeInput): Promise<RentCharge>;

  removeCharge(id: string): Promise<void>;
}
