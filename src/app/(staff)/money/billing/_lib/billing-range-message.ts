import { dateRangeMessage } from "@/lib/validation/date-range-message";
import { firstParam } from "@/lib/url/first-param";
import { isRealDayKey } from "@/lib/time/is-real-day-key";

// The billing page's reversed-range message (To before From), read from the same address params as readBillingFilter.
export function billingRangeMessage(params: Record<string, string | string[] | undefined>): string | null {
  const from = firstParam(params.from)?.trim();
  const to = firstParam(params.to)?.trim();
  if (!from || !to || !isRealDayKey(from) || !isRealDayKey(to)) return null;
  return dateRangeMessage(from, to);
}
