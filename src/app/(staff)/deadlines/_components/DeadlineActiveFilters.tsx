import { ActiveFilterChips, type ActiveFilterItem, type SelectOption } from "@/components/ui";
import { dateRangeMessage } from "@/lib/validation/date-range-message";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { clearCompanyScopeHref } from "../../_shared/clear-company-scope-href";
import { optionLabel as labelOf } from "../../_shared/option-label";
import { dayLabel } from "../_lib/day-label";
import { deadlineHref } from "../_lib/deadline-href";
import type { DeadlineSearch } from "../_lib/parse-deadline-search";

export interface DeadlineActiveFiltersProps {
  search: DeadlineSearch;
  companies: SelectOption[];
  owners: SelectOption[];
}

// One removable chip per active filter. Removing one also goes back to the first page and closes the drawer.
export function DeadlineActiveFilters({ search, companies, owners }: DeadlineActiveFiltersProps) {
  const without = (changes: Partial<DeadlineSearch>) => deadlineHref(search, { ...changes, page: 1, deadline: undefined });
  const items: ActiveFilterItem[] = [];
  if (search.overdue) items.push({ key: "overdue", label: "Overdue only", href: without({ overdue: undefined }) });
  if (search.status) items.push({ key: "status", label: "Status: " + humanizeEnum(search.status), href: without({ status: undefined }) });
  if (search.companyId) items.push({ key: "company", label: labelOf(companies, search.companyId), href: clearCompanyScopeHref(without({ companyId: undefined })), plain: true });
  if (search.ownerId) items.push({ key: "owner", label: "Owner: " + labelOf(owners, search.ownerId), href: without({ ownerId: undefined }) });
  if (search.from) items.push({ key: "from", label: "From " + dayLabel(search.from), href: without({ from: undefined }) });
  if (search.to) items.push({ key: "to", label: "To " + dayLabel(search.to), href: without({ to: undefined }) });
  const rangeMessage = search.reversedRange ? dateRangeMessage(search.reversedRange.from, search.reversedRange.to) : null;
  return (
    <>
      <ActiveFilterChips
        items={items}
        clearHref={clearCompanyScopeHref(without({ overdue: undefined, status: undefined, companyId: undefined, ownerId: undefined, from: undefined, to: undefined }))}
      />
      {rangeMessage ? <p className="form-error" role="alert">{rangeMessage} The dates were not applied.</p> : null}
    </>
  );
}
