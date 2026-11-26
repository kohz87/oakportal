import { BILLING_STATUS_TABS, type BillingStatusTab } from "@/server/billing/billing-constants";
import type { OccurrenceFilter } from "@/server/billing/billing-types";
import { isRealDayKey } from "@/lib/time/is-real-day-key";
import { firstParam } from "@/lib/url/first-param";


// The billing screen's filters from the URL. Unknown tabs fall back to Open; a malformed or impossible date (2026-13-01) is dropped, never sent to the database.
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
    from: from && isRealDayKey(from) ? from : undefined,
    to: to && isRealDayKey(to) ? to : undefined,
  };
}
