const DAY_MS = 24 * 60 * 60 * 1000;

// The moment links expire, counted from now. Zero days means the links never expire.
export function expiresAtFromDays(days: number, now: Date): Date | null {
  if (days <= 0) return null;
  return new Date(now.getTime() + days * DAY_MS);
}
