import { BILLING_STATUS_TABS, type BillingStatusTab } from "@/server/billing/billing-constants";
import type { OccurrenceFilter } from "@/server/billing/billing-types";
import { firstParam } from "@/lib/url/first-param";

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;

// The billing screen's filters from the URL. Unknown tabs fall back to Open; a malformed date is dropped.
export function readBillingFilter(params: Record<string, string | string[] | undefined>): OccurrenceFilter {
  const tab = firstParam(params.tab) ?? "open";
  const q = firstParam(params.q)?.trim();
  const companyId = firstParam(params.companyId)?.trim();
  const family = firstParam(params.family)?.trim();
  const from = firstParam(params.from)?.trim();
  const to = firstParam(params.to)?.trim();
  const known = (BILLING_STATUS_TABS as readonly string[]).includes(tab) ? (tab as BillingStatusTab) : "open";
  return {
    tab: known,
    q: q || undefined,
    companyId: companyId || undefined,
    family: family || undefined,
    from: from && DAY_KEY.test(from) ? from : undefined,
    to: to && DAY_KEY.test(to) ? to : undefined,
  };
}
