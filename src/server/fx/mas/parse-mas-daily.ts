import { masRecordRates } from "./mas-record-rates";
import { masEnvelopeSchema } from "./mas-envelope-schema";
import type { ParsedMasRate } from "./mas-rate-types";

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

// Parses a MAS end-of-period daily response: one record per day, dated by its end_of_day field ("YYYY-MM-DD").
// Records without a valid day are skipped.
export function parseMasDaily(payload: unknown): ParsedMasRate[] {
  const envelope = masEnvelopeSchema.parse(payload);
  return envelope.elements.flatMap((record) => {
    const day = record.end_of_day;
    if (!day || !DAY_KEY.test(day)) return [];
    return masRecordRates(record, day, "MAS_DAILY_RATE");
  });
}
