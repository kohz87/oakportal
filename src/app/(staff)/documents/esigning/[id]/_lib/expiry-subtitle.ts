import { formatDateTimeSgt } from "@/lib/time/format-date-time-sgt";

// The expiry part of the envelope page's subtitle: the exact cutoff, or for a draft the days counted from sending. Null when
// there is no expiry.
export function expirySubtitle(envelope: { status: string; expiryDays: number | null; expiresAt: Date | null }, now: Date = new Date()): string | null {
  if (envelope.status === "DRAFT") {
    if (envelope.expiryDays) return "expires " + envelope.expiryDays + " days after sending";
    if (envelope.expiresAt && envelope.expiresAt.getTime() <= now.getTime()) return "expiry date " + formatDateTimeSgt(envelope.expiresAt) + " has passed";
  }
  return envelope.expiresAt ? "expires " + formatDateTimeSgt(envelope.expiresAt) : null;
}
