import type { FailureKind } from "./update-check-types";

// Which kind of failure a thrown error from fetchReleaseTags is: a missing repository (404), GitHub's request limit (403 or 429) or anything else.
export function failureKindOf(err: unknown): FailureKind {
  const status = err instanceof Error && typeof err.cause === "object" && err.cause !== null ? (err.cause as { httpStatus?: unknown }).httpStatus : undefined;
  if (status === 404) return "not_found";
  if (status === 403 || status === 429) return "rate_limited";
  return "other";
}
