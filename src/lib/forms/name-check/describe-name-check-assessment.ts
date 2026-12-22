import type { NameCheckAssessment } from "./name-check-types";

export interface NameCheckOutcome {
  title: string;
  tone: "success" | "warning";
}

// The plain-language outcome shown under the question. A check that is not available never blocks: the visitor can continue.
export function describeNameCheckAssessment(assessment: NameCheckAssessment, reasonCodes: readonly string[] = []): NameCheckOutcome {
  switch (assessment) {
    case "AVAILABLE":
      return {
        title: "No matching registered name was found in the available data. ACRA approval and name reservation are still required.",
        tone: "success",
      };
    case "SIMILAR_WARNING":
      return {
        title: "Potentially similar names found. Review the matches, or submit the proposed name for our team’s assessment.",
        tone: "warning",
      };
    case "IDENTICAL":
      return {
        title: "An identical or equivalent registered name was found. A different name is recommended. If you have an existing reservation or grounds for a name review, provide the details.",
        tone: "warning",
      };
    case "REVIEW_REQUIRED":
      return { title: "Further name review is required.", tone: "warning" };
    case "UNAVAILABLE":
    default:
      // Trying again would not help for this reason, so it must not say "now".
      if (reasonCodes.includes("TOO_MANY_NAMES")) return { title: "This name could not be fully checked. You can continue.", tone: "warning" };
      if (reasonCodes.includes("NO_COMPARABLE_WORDS")) return { title: "This name could not be checked. You can continue.", tone: "warning" };
      return { title: "The check is not available now. You can continue.", tone: "warning" };
  }
}
