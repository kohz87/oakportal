import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";

// The expiry setting in words: a number of days after sending, a fixed date, or no expiry. Once staff change the date of a sent
// envelope the number of days no longer holds, and the date is shown.
export function expirySettingText(envelope: { expiryDays: number | null; expiresAt: Date | null }): string {
  if (envelope.expiryDays) return envelope.expiryDays + (envelope.expiryDays === 1 ? " day" : " days") + " after sending";
  return envelope.expiresAt ? "On " + formatDateTimeSgt(envelope.expiresAt) : "Never expires";
}
