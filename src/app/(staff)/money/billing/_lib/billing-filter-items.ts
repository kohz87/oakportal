import type { ActiveFilterItem } from "@/components/ui";
import { dayKeyToDbDate } from "@/lib/deadlines/day-key-to-db-date";
import { formatDate } from "@/lib/time/format";
import type { OccurrenceFilter } from "@/server/billing/billing-types";
import { billingViewHref } from "./billing-view-href";

// One chip per filter set from the Filters card (service family, expected dates), each linking to the same view without it.
// The search text shows in its own box, the status is the visible tab, and the company has its own chip above the table.
export function billingFilterItems(filter: OccurrenceFilter): ActiveFilterItem[] {
  const items: ActiveFilterItem[] = [];
  if (filter.family) items.push({ key: "family", label: "Service family: " + filter.family, href: billingViewHref({ ...filter, family: undefined }) });
  if (filter.from) items.push({ key: "from", label: "Expected from " + formatDate(dayKeyToDbDate(filter.from)), href: billingViewHref({ ...filter, from: undefined }) });
  if (filter.to) items.push({ key: "to", label: "Expected to " + formatDate(dayKeyToDbDate(filter.to)), href: billingViewHref({ ...filter, to: undefined }) });
  return items;
}
