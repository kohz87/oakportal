import type { PillTone } from "@/components/ui/Pill";

// Words and colour for the status of a SharePoint filing (codes never reach the screen).
export function filingStatusText(status: string): { text: string; tone: PillTone } {
  if (status === "PENDING") return { text: "Waiting to be filed", tone: "grey" };
  if (status === "PROCESSING") return { text: "Being filed", tone: "blue" };
  if (status === "FAILED_RETRYABLE") return { text: "Will try again", tone: "amber" };
  if (status === "REVIEW_REQUIRED") return { text: "Needs a person", tone: "red" };
  if (status === "FAILED_PERMANENT") return { text: "Gave up", tone: "red" };
  return { text: "Filed", tone: "green" };
}
