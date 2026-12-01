import { ActiveFilterChips, type ActiveFilterItem, type SelectOption } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { clearCompanyScopeHref } from "../../_shared/clear-company-scope-href";
import { optionLabel as labelOf } from "../../_shared/option-label";
import type { TaskListFilters } from "../_lib/read-task-list-filters";
import { isQuickChipStatus } from "../_lib/is-quick-chip-status";
import { buildTaskListHref } from "../_lib/task-filter-href";

export interface TaskActiveFiltersProps {
  filters: TaskListFilters;
  companies: SelectOption[] | null;
  owners: SelectOption[];
}

// One removable chip per active filter from the popover and the search box.
export function TaskActiveFilters({ filters, companies, owners }: TaskActiveFiltersProps) {
  const items: ActiveFilterItem[] = [];
  // The search text already shows in the search box, so it gets no chip of its own.
  if (filters.quick === "waitingOnClient" || filters.quick === "overdue") {
    items.push({ key: "quick", label: filters.quick === "overdue" ? "Overdue" : "Waiting on client", href: buildTaskListHref({ ...filters, quick: undefined }) });
  }
  // The "In progress" quick chip already shows as on, so its status gets no second chip.
  if (filters.status && !isQuickChipStatus(filters)) items.push({ key: "status", label: "Status: " + humanizeEnum(filters.status), href: buildTaskListHref({ ...filters, status: undefined }) });
  if (filters.companyId) items.push({ key: "company", label: labelOf(companies, filters.companyId), href: clearCompanyScopeHref(buildTaskListHref({ ...filters, companyId: undefined })), plain: true });
  if (filters.ownerId) items.push({ key: "owner", label: "Owner: " + labelOf(owners, filters.ownerId), href: buildTaskListHref({ ...filters, ownerId: undefined }) });
  // Clearing keeps the view, the board's pipeline and the search; the company choice goes through the route that also clears the top-bar one.
  const clearHref = clearCompanyScopeHref(buildTaskListHref({ view: filters.view, pipeline: filters.pipeline, q: filters.q }));
  return <ActiveFilterChips items={items} clearHref={clearHref} />;
}
