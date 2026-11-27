import { LIVE_STATUSES } from "./live-statuses";

// Database filter for "envelopes whose effective status is one of these" (see effectiveEnvelopeStatus): an overdue sent or
// in-progress envelope counts as EXPIRED, and only a live one inside its expiry counts as SENT or IN_PROGRESS.
export function effectiveStatusWhere(statuses: readonly string[], now: Date) {
  const live: string[] = LIVE_STATUSES;
  const clauses: Record<string, unknown>[] = [];
  const stored = statuses.filter((status) => !live.includes(status));
  if (stored.length > 0) clauses.push({ status: { in: stored } });
  const wantedLive = statuses.filter((status) => live.includes(status));
  if (wantedLive.length > 0) clauses.push({ status: { in: wantedLive }, OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] });
  if (statuses.includes("EXPIRED")) clauses.push({ status: { in: live }, expiresAt: { lte: now } });
  return { OR: clauses };
}
