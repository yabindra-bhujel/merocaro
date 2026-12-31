import type { HisabEntry, HisabEntryInput } from "../types";

/**
 * Persistence contract for personal lend/borrow ledger entries (`Hisab`).
 *
 * Dates are stored as canonical AD ISO strings (`YYYY-MM-DD`).
 */
export interface HisabRepository {
  /** Returns all entries ordered by settled state, date desc, and creation time desc. */
  listEntries(): Promise<HisabEntry[]>;

  createEntry(input: HisabEntryInput): Promise<HisabEntry>;

  /** Updates the settled flag and records `settledAt` timestamp when settled. */
  setSettled(id: string, settled: boolean): Promise<HisabEntry>;

  removeEntry(id: string): Promise<void>;
}
