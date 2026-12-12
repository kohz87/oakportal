import { DAY_MS } from "@/lib/time/ms-constants";

// The moment links expire when an envelope is sent, counted from that moment. Zero or fewer days means never, so null.
// Pure, so the wizard can show the same cutoff the send will store.
export function expiresAtFromDays(days: number, now: Date): Date | null {
  if (days <= 0) return null;
  return new Date(now.getTime() + days * DAY_MS);
}
