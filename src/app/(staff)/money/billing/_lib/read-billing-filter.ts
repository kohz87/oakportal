import { BILLING_STATUS_TABS, type BillingStatusTab } from "@/server/billing/billing-constants";
import type { OccurrenceFilter } from "@/server/billing/billing-types";
import { dateRangeMessage } from "@/lib/validation/date-range-message";
import { isRealDayKey } from "@/lib/time/is-real-day-key";
import { firstParam } from "@/lib/url/first-param";


// The billing screen's filters from the URL. Unknown tabs fall back to Open; a malformed or impossible date (2026-13-01) is dropped, never sent to the database.
export function readBillingFilter(params: Record<string, string | string[] | undefined>): OccurrenceFilter {
  const tab = firstParam(params.tab) ?? "open";
  const q = firstParam(params.q)?.trim().slice(0, 200);
  const companyId = firstParam(params.companyId)?.trim();
  const family = firstParam(params.family)?.trim();
  const from = firstParam(params.from)?.trim();
  const to = firstParam(params.to)?.trim();
  // A reversed range is not applied (the page says so); half a range would be just as misleading.
  const reversed = !!from && !!to && isRealDayKey(from) && isRealDayKey(to) && !!dateRangeMessage(from, to);
  const known = (BILLING_STATUS_TABS as readonly string[]).includes(tab) ? (tab as BillingStatusTab) : "open";
  return {
    tab: known,
    q: q || undefined,
    companyId: companyId || undefined,
    family: family || undefined,
    from: from && !reversed && isRealDayKey(from) ? from : undefined,
    to: to && !reversed && isRealDayKey(to) ? to : undefined,
  };
}
