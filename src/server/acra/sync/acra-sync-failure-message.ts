import { AcraSyncError } from "./acra-sync-error";
import { ACRA_MESSAGES } from "./acra-sync-messages";

// The message saved as lastError for a failed sync: the fixed text of an AcraSyncError, or the generic one for anything else
// (a database error, a bug). The detail of the failure goes to the log, never here.
export function acraSyncFailureMessage(err: unknown): string {
  return err instanceof AcraSyncError ? err.message : ACRA_MESSAGES.generic;
}
