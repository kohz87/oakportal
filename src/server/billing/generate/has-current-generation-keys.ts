import { PREPAID_SCHEDULE_ENTRY_KEY, SCHEDULE_GENERATION_PREFIX } from "../billing-constants";

// True when a row carries exactly the keys the generator writes today for a scheduled fee line. Rows from an earlier
// run or an import carry other keys (compared by equality, never by blankness).
export function hasCurrentGenerationKeys(row: { feeLineId: string; generationKey: string; scheduleEntryKey: string }): boolean {
  return row.generationKey === SCHEDULE_GENERATION_PREFIX + row.feeLineId && row.scheduleEntryKey === PREPAID_SCHEDULE_ENTRY_KEY;
}
