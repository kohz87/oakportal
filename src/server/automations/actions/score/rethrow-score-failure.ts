import { ValidationError } from "@/lib/errors";
import { ScoreCallError } from "@/server/score/score-call-error";

// Score refusals that the same call would get again (a wrong secret, a missing trigger, a bad body). A retry cannot help, so the step goes to a
// person at once with Score's own plain message. Timeouts, busy answers and failures not listed here are tried again; the webhook id makes a
// repeat safe for 24 hours (a later Retry asks first: needsScoreRetryConfirm).
const REFUSED_CODES: readonly string[] = ["unauthorized", "not_found", "deleted", "too_large", "not_json", "blocked"];

export function rethrowScoreFailure(err: unknown): never {
  if (err instanceof ScoreCallError && REFUSED_CODES.includes(err.failureCode)) throw new ValidationError(err.message);
  throw err;
}
