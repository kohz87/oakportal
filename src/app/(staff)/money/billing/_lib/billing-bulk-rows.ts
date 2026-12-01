import type { OccurrenceDto } from "@/server/billing/billing-types";

// The lines Mark as billed acts on: the ticked ones that are on the page and still open. A ticked id that is no longer on screen
// (the list changed under it) or no longer open is left out, so the dialog lists exactly what it posts.
export function billingBulkRows<T extends Pick<OccurrenceDto, "id" | "status">>(rows: readonly T[], selected: readonly string[]): T[] {
  return rows.filter((row) => row.status === "OPEN" && selected.includes(row.id));
}
