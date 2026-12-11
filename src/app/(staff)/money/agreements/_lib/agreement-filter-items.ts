import type { ActiveFilterItem } from "@/components/ui";
import { AGREEMENT_STATUS_OPTIONS } from "./agreement-status-options";
import { agreementsListHref } from "./agreements-list-href";
import type { AgreementListFilters } from "./parse-agreement-filters";

// The removable chips for the agreements filters. Status comes first. The search text and the company have no chip here.
export function agreementFilterItems(filters: AgreementListFilters): ActiveFilterItem[] {
  const items: ActiveFilterItem[] = [];
  if (filters.status) {
    const label = AGREEMENT_STATUS_OPTIONS.find((option) => option.value === filters.status)?.label ?? filters.status;
    items.push({ key: "status", label: "Status: " + label, href: agreementsListHref({ ...filters, status: undefined }) });
  }
  if (filters.renewing) {
    items.push({ key: "renewing", label: "Renewing soon", href: agreementsListHref({ ...filters, renewing: undefined }) });
  }
  return items;
}
