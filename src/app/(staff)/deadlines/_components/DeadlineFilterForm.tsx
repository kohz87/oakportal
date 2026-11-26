import { Button, FilterPopover, type SelectOption } from "@/components/ui";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";
import { DeadlineFilterFields } from "./DeadlineFilterFields";

export interface DeadlineFilterFormProps {
  search: DeadlineSearch;
  companies: SelectOption[];
  owners: SelectOption[];
}

// The "Filters" pill with its popover. The filters live in the address bar, so a filtered view can be
// bookmarked and shared; without JavaScript the noscript form does the same with a plain GET.
export function DeadlineFilterForm({ search, companies, owners }: DeadlineFilterFormProps) {
  const activeCount = [search.status, search.companyId, search.ownerId, search.from, search.to].filter(Boolean).length;
  return (
    <>
      <FilterPopover activeCount={activeCount}>
        <DeadlineFilterFields search={search} companies={companies} owners={owners} />
      </FilterPopover>
      <noscript>
        <form method="get" action="/deadlines" className="work-filter" aria-label="Filter deadlines">
          <input type="hidden" name="view" value={search.view} />
          {search.overdue ? <input type="hidden" name="overdue" value="1" /> : null}
          <DeadlineFilterFields search={search} companies={companies} owners={owners} />
          <Button type="submit">Apply filters</Button>
        </form>
      </noscript>
    </>
  );
}
