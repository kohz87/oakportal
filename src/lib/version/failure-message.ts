import { UNAVAILABLE_MESSAGE, type FailureKind } from "./update-check-types";

// The plain-English line for a failed check.
export function failureMessage(kind: FailureKind, repo: string): string {
  if (kind === "not_found") return "GitHub has no repository " + repo + ". Check UPDATE_CHECK_REPO.";
  if (kind === "rate_limited") return "GitHub's request limit was reached. Oakportal will try again later.";
  return UNAVAILABLE_MESSAGE;
}
