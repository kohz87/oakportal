import { LIVE_STATUSES } from "./live-statuses";

// Live envelopes already past their expiry: the ones the stored status still calls sent or in progress.
export function lapsedWhere(now: Date) {
  return { status: { in: [...LIVE_STATUSES] }, expiresAt: { lte: now } };
}
