import { BILLING_STATUS_TABS, type BillingStatusTab } from "@/server/billing/billing-constants";
import type { OccurrenceFilter } from "@/server/billing/billing-types";
import { firstParam } from "@/lib/url/first-param";

// The billing screen's filters from the URL. Unknown tabs fall back to Open.
export function readBillingFilter(params: Record<string, string | string[] | undefined>): OccurrenceFilter {
  const tab = firstParam(params.tab) ?? "open";
  const q = firstParam(params.q)?.trim();
  const companyId = firstParam(params.companyId)?.trim();
  const known = (BILLING_STATUS_TABS as readonly string[]).includes(tab) ? (tab as BillingStatusTab) : "open";
  return { tab: known, q: q || undefined, companyId: companyId || undefined };
}
