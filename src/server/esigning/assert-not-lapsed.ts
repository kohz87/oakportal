import { ConflictError } from "@/lib/errors";
import { effectiveEnvelopeStatus } from "./effective-envelope-status";

// Refuses staff actions that send or change a signer's link on an envelope already past its expiry (the stored status stays SENT
// until the esigning-expiry job runs). Voiding stays allowed on purpose: it only closes the envelope. Pass "now" in tests.
export function assertNotLapsed(envelope: { status: string; expiresAt: Date | null }, now: Date = new Date()): void {
  if (effectiveEnvelopeStatus(envelope, now) === "EXPIRED") {
    throw new ConflictError("This envelope has expired, so its links no longer work. Open it to copy it as a new draft.");
  }
}
