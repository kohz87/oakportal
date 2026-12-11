"use client";

import { Button, FilterPopover, SelectInput } from "@/components/ui";
import { RENEWING_SOON_DAYS } from "@/server/agreements/is-renewing-soon";
import { agreementFilterItems } from "../_lib/agreement-filter-items";
import { AGREEMENT_STATUS_OPTIONS } from "../_lib/agreement-status-options";
import type { AgreementListFilters } from "../_lib/parse-agreement-filters";

// The labelled Filters button, with how many filters are on. Its card holds a plain GET filter form. The filters live in the address,
// so the page stays a server component; they show as chips above the table.
export function AgreementFilters({ filters }: { filters: AgreementListFilters }) {
  return (
    <FilterPopover activeCount={agreementFilterItems(filters).length} align="right">
      <form method="get" className="money-form" role="search" aria-label="Filter agreements">
        {filters.q ? <input type="hidden" name="q" value={filters.q} /> : null}
        <SelectInput
          name="status"
          aria-label="Status"
          defaultValue={filters.status ?? ""}
          options={[{ value: "", label: "All statuses" }, ...AGREEMENT_STATUS_OPTIONS]}
        />
        <SelectInput
          name="renewing"
          aria-label="Renewal"
          defaultValue={filters.renewing ? "soon" : ""}
          options={[
            { value: "", label: "Any renewal date" },
            { value: "soon", label: "Renewing soon (within " + RENEWING_SOON_DAYS + " days)" },
          ]}
        />
        <Button type="submit" variant="primary" size="sm">
          Apply
        </Button>
      </form>
    </FilterPopover>
  );
}
