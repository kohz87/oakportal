import type { OccurrenceFilter } from "@/server/billing/billing-types";
import { clearCompanyScopeHref } from "../../../_shared/clear-company-scope-href";
import { billingParams } from "./billing-href";

// The billing view for this status tab with no filters (the top-bar company choice is cleared too). The search text stays
// when keepSearch is set (Clear filters) and goes when it is not (Clear under an empty list, which clears the search as well).
export function billingClearHref(filter: OccurrenceFilter, keepSearch = false): string {
  return clearCompanyScopeHref("/money/billing?" + billingParams({ tab: filter.tab, q: keepSearch ? filter.q : undefined }).toString());
}
