import type { PillTone } from "@/components/ui";

// The plain words and colour for one step's state on the run timeline. Pure.
export function stepStateText(status: string): { label: string; tone: PillTone } {
  switch (status) {
    case "PENDING":
      return { label: "Waiting to run", tone: "grey" };
    case "PROCESSING":
      return { label: "Running now", tone: "blue" };
    case "SUCCEEDED":
      return { label: "Done", tone: "green" };
    case "FAILED_RETRYABLE":
      return { label: "Will try again", tone: "amber" };
    case "NEEDS_ATTENTION":
      return { label: "Needs attention", tone: "red" };
    case "DISMISSED":
      return { label: "Dismissed", tone: "grey" };
    default:
      return { label: "Unknown", tone: "grey" };
  }
}
