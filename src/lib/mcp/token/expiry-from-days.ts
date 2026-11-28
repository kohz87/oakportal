import { DAY_MS } from "@/lib/time/ms-constants";

// The expiry moment for a token made now: null means it does not expire.
export function expiryFromDays(days: number | null, now: Date): Date | null {
  if (days === null) return null;
  return new Date(now.getTime() + days * DAY_MS);
}
