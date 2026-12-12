const MINUTE_MS = 60 * 1000;
const GIVE_UP_MS = 15 * MINUTE_MS;
const PREPARING = [3000, 5000, 8000, 13000, 20000, 30000, 60000];
const SLOW = [30000, 60000];

// How long the finish screen waits before its next status poll, or null to stop. Files being made are polled quickly at
// first and then more slowly. Waiting for others and a failed attempt (which can take days) are polled slowly. Polling stops
// after 15 minutes on the page; opening the link again starts it again.
export function pollDelay(phase: "waiting" | "preparing" | "failed", attempt: number, elapsedMs: number): number | null {
  if (elapsedMs >= GIVE_UP_MS) return null;
  if (phase === "preparing") return PREPARING[Math.min(attempt, PREPARING.length - 1)] ?? 60000;
  return SLOW[Math.min(attempt, SLOW.length - 1)] ?? 60000;
}
