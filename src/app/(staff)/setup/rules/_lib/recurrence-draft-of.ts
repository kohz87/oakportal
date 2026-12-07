import { isRecord } from "@/lib/db/is-record";
import { pickOption } from "./pick-option";
import { RECURRENCE_KIND_OPTIONS, type RecurrenceDraft } from "./recurrence-draft";

// The editor draft for a stored recurrence. A missing or unreadable recurrence reads as annual.
export function recurrenceDraftOf(stored: unknown): RecurrenceDraft {
  const record = isRecord(stored) ? stored : {};
  const kind = pickOption(RECURRENCE_KIND_OPTIONS, record.kind, "ANNUALLY");
  const interval = typeof record.interval === "number" ? record.interval : 1;
  return { kind, interval: String(interval) };
}
