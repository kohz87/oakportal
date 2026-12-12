import { ActiveFilterChips, type ActiveFilterItem, type SelectOption } from "@/components/ui";
import { dateRangeMessage } from "@/lib/validation/date-range-message";
import { clearCompanyScopeHref } from "../../_shared/clear-company-scope-href";
import { deadlineClearHref } from "../_lib/deadline-clear-href";
import { deadlineFilterItems } from "../_lib/deadline-filter-items";
import { deadlineHref } from "../_lib/deadline-href";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";

export interface DeadlineActiveFiltersProps {
  search: DeadlineSearch;
  companies: SelectOption[];
  owners: SelectOption[];
}

// One removable chip per active filter. Removing one also goes back to the first page and closes the drawer.
export function DeadlineActiveFilters({ search, companies, owners }: DeadlineActiveFiltersProps) {
  const items: ActiveFilterItem[] = deadlineFilterItems(search, companies, owners).map((item) => {
    const href = deadlineHref(search, { ...item.changes, page: 1, deadline: undefined });
    // The client chip also clears the header company, so the page does not fall back to it.
    return item.key === "company"
      ? { key: item.key, label: item.label, href: clearCompanyScopeHref(href), plain: true }
      : { key: item.key, label: item.label, href };
  });
  const rangeMessage = search.reversedRange ? dateRangeMessage(search.reversedRange.from, search.reversedRange.to) : null;
  return (
    <>
      <ActiveFilterChips items={items} clearHref={deadlineClearHref(search, true)} />
      {rangeMessage ? <p className="form-error" role="alert">{rangeMessage} The dates were not applied.</p> : null}
    </>
  );
}
