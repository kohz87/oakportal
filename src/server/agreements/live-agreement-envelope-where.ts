import { effectiveStatusWhere } from "@/server/esigning/effective-status-where";

// Envelopes that still hold an agreement's letter: anything not voided, declined or expired, where an envelope past its expiry
// already counts as expired (the stored status lags until the esigning-expiry job runs).
export function liveAgreementEnvelopeWhere(now: Date = new Date()) {
  return { deletedAt: null, ...effectiveStatusWhere(["DRAFT", "SENT", "IN_PROGRESS", "COMPLETED"], now) } as never;
}
