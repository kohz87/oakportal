import { singaporeDayKey } from "@/lib/deadlines/singapore-day-key";

// The Singapore calendar day ("YYYY-MM-DD") of a stored value. Oakcloud date-only columns come back as that
// text already; a timestamp is read in Singapore time, the firm's time zone.
export function toDayKey(value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) throw new Error("Date is not valid");
    return singaporeDayKey(value);
  }
  const text = String(value).trim();
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (!match) throw new Error("Date is not in YYYY-MM-DD form");
  return match[0];
}
