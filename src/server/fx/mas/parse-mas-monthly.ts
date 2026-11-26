import { masRecordRates } from "./mas-record-rates";
import { masEnvelopeSchema } from "./mas-envelope-schema";
import { monthEndDayKey } from "./mas-period-end";
import type { ParsedMasRate } from "./mas-rate-types";

// Parses a MAS end-of-period monthly response. The rates are dated the last day of the month they describe.
export function parseMasMonthly(payload: unknown): ParsedMasRate[] {
  const envelope = masEnvelopeSchema.parse(payload);
  const record = envelope.elements[0];
  if (!record || !record.end_of_month) return [];
  return masRecordRates(record, monthEndDayKey(record.end_of_month), "MAS_MONTHLY_RATE");
}
