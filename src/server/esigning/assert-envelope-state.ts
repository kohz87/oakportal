import { ConflictError } from "@/lib/errors";

// Throws a conflict unless the envelope is in one of the allowed statuses.
export function assertEnvelopeState(envelope: { status: string }, allowed: readonly string[], message: string): void {
  if (!allowed.includes(envelope.status)) throw new ConflictError(message);
}
