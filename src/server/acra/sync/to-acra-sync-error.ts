import { AcraLockLostError } from "./acra-lock-lost-error";
import { ACRA_MESSAGES } from "./acra-sync-messages";
import { AcraSyncError } from "./acra-sync-error";

// Wraps a failure of one stage as an AcraSyncError with the stage's fixed message. A failure that already is one, a lost lock,
// and a stopped download (the timeout) keep their own meaning.
export function toAcraSyncError(err: unknown, message: string): Error {
  if (err instanceof AcraSyncError || err instanceof AcraLockLostError) return err;
  const name = (err as { name?: unknown } | null)?.name;
  if (name === "AbortError" || name === "TimeoutError") return new AcraSyncError(ACRA_MESSAGES.timeout, { cause: err });
  return new AcraSyncError(message, { cause: err });
}
