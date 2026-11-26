import type { PillTone } from "@/components/ui";
import type { ResponseStatus } from "@/server/forms/derive-response-status";

// Pill tone for a response status: New blue, Sent to intake violet, Reviewed green, Flagged amber.
export function responseStatusTone(status: ResponseStatus): PillTone {
  if (status === "Reviewed") return "green";
  if (status === "Flagged") return "amber";
  if (status === "Sent to intake") return "violet";
  return "blue";
}
