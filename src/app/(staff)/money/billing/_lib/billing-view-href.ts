import type { OccurrenceFilter } from "@/server/billing/billing-types";
import { billingParams } from "./billing-href";

// The billing page address for these filters.
export function billingViewHref(filter: OccurrenceFilter): string {
  return "/money/billing?" + billingParams(filter).toString();
}
