import { errorCodeOf } from "./error-code-of";
import { firstLine } from "./first-line";
import { logger } from "./logger";

// Logs an unexpected error once through the redacting logger and returns a short id to show the person.
// Only the error name, a short code and the first line of the message are logged: later lines of a database
// error can carry the failing call's arguments (contact details, ID numbers, link tokens).
export function logUnexpectedError(context: string, err: unknown): string {
  const errorId = crypto.randomUUID().replace(/-/g, "").slice(0, 8);
  logger.error(context, {
    errorId,
    errorName: err instanceof Error ? err.name : typeof err,
    errorCode: errorCodeOf(err),
    reason: err instanceof Error ? firstLine(err.message) : "non-error value thrown",
  });
  return errorId;
}
