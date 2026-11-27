import { ActiveFilterChips, type ActiveFilterItem, type SelectOption } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { clearCompanyScopeHref } from "../../_shared/clear-company-scope-href";
import { optionLabel as labelOf } from "../../_shared/option-label";
import type { TaskListFilters } from "../_lib/read-task-list-filters";
import { buildTaskListHref } from "../_lib/task-filter-href";

export interface TaskActiveFiltersProps {
  filters: TaskListFilters;
  companies: SelectOption[] | null;
  owners: SelectOption[];
}

// One removable chip per active filter from the popover and the search box.
export function TaskActiveFilters({ filters, companies, owners }: TaskActiveFiltersProps) {
  const items: ActiveFilterItem[] = [];
  if (filters.q) items.push({ key: "q", label: "Search: " + filters.q, href: buildTaskListHref({ ...filters, q: "" }) });
  if (filters.quick === "waitingOnClient" || filters.quick === "overdue") {
    items.push({ key: "quick", label: filters.quick === "overdue" ? "Overdue" : "Waiting on client", href: buildTaskListHref({ ...filters, quick: undefined }) });
  }
  if (filters.status) items.push({ key: "status", label: "Status: " + humanizeEnum(filters.status), href: buildTaskListHref({ ...filters, status: undefined }) });
  if (filters.companyId) items.push({ key: "company", label: labelOf(companies, filters.companyId), href: clearCompanyScopeHref(buildTaskListHref({ ...filters, companyId: undefined })), plain: true });
  if (filters.ownerId) items.push({ key: "owner", label: "Owner: " + labelOf(owners, filters.ownerId), href: buildTaskListHref({ ...filters, ownerId: undefined }) });
  return <ActiveFilterChips items={items} />;
}
