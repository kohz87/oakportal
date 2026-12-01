import type { OccurrenceDto } from "@/server/billing/billing-types";

// Only a billed or waived line can be put back to open; a cancelled line cannot (the service refuses it).
export function canReopen(status: OccurrenceDto["status"]): boolean {
  return status === "BILLED" || status === "WAIVED";
}
