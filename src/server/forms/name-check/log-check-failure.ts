import { errorCodeOf } from "@/lib/log/error-code-of";
import { logger } from "@/lib/log/logger";

// Logs that a name check could not read the register, with the error's name and code only. The name checked and the error
// message are never logged: a database message can carry the arguments of the query, which include the name.
export function logCheckFailure(err: unknown): void {
  logger.warn("Company name check could not read the register", {
    errorName: err instanceof Error ? err.name : typeof err,
    errorCode: errorCodeOf(err),
  });
}
