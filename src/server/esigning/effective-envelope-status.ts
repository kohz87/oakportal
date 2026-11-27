import { LIVE_STATUSES } from "./live-statuses";

// The status staff should see. Nothing flips an overdue envelope to EXPIRED until the esigning-expiry job runs (every 30 minutes),
// and the signing page already treats it as expired the moment expiresAt passes, so staff views use this too: a sent or in-progress
// envelope at or past its expiry reads EXPIRED. Every other status is returned as it is.
export function effectiveEnvelopeStatus<S extends string>(envelope: { status: S; expiresAt: Date | null }, now: Date): S | "EXPIRED" {
  const live = (LIVE_STATUSES as readonly string[]).includes(envelope.status);
  if (live && envelope.expiresAt !== null && envelope.expiresAt.getTime() <= now.getTime()) return "EXPIRED";
  return envelope.status;
}
