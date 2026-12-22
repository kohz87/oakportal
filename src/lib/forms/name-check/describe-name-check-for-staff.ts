import { describeNameCheckReason } from "./describe-name-check-reason";
import type { NameCheckAssessment } from "./name-check-types";

// The outcome of a stored name check in words for our own staff (the public wording speaks to the person filling in the form).
export function describeNameCheckForStaff(assessment: NameCheckAssessment, reasonCodes: readonly string[] = []): string {
  const reason = reasonCodes.map((code) => describeNameCheckReason(code)).find((text) => text !== null);
  switch (assessment) {
    case "AVAILABLE":
      return "No matching registered name was found in the data available.";
    case "SIMILAR_WARNING":
      return "A similar registered name was found.";
    case "IDENTICAL":
      return "An identical or equivalent registered name was found.";
    case "REVIEW_REQUIRED":
      return "The name has a word that needs a manual review.";
    case "UNAVAILABLE":
    default:
      return "The check could not be made, so the name was not checked." + (reason ? " " + reason : "");
  }
}
