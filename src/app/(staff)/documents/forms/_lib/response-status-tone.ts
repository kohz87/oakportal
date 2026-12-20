import type { PillTone } from "@/components/ui";
import type { ResponseStatus } from "@/server/forms/derive-response-status";

// Pill tone for a response status: New blue, Sent to intake violet, Reviewed green, Flagged and Needs follow-up amber, Archived grey.
export function responseStatusTone(status: ResponseStatus): PillTone {
  if (status === "Reviewed") return "green";
  if (status === "Flagged" || status === "Needs follow-up") return "amber";
  if (status === "Sent to intake") return "violet";
  if (status === "Archived") return "grey";
  return "blue";
}
