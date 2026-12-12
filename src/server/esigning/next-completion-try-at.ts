const HALF_HOUR_MS = 30 * 60 * 1000;

// The next time the expiry job (every 30 minutes) can try a failed completion again: the next half hour strictly after now.
export function nextCompletionTryAt(now: Date): Date {
  return new Date((Math.floor(+now / HALF_HOUR_MS) + 1) * HALF_HOUR_MS);
}
