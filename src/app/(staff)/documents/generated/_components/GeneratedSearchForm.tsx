import { SearchBox } from "@/components/ui";
import type { GeneratedFilters } from "../_lib/read-generated-filters";

// A plain GET form, so search works without JavaScript and the URL holds the filter.
export function GeneratedSearchForm({ filters }: { filters: GeneratedFilters }) {
  return (
    <form method="get" action="/documents/generated" role="search" className="tools-search">
      {filters.batchId ? <input type="hidden" name="batch" value={filters.batchId} /> : null}
      {filters.status !== "all" ? <input type="hidden" name="status" value={filters.status} /> : null}
      <SearchBox name="q" type="search" placeholder="Search by title, company or template" defaultValue={filters.q} />
    </form>
  );
}

