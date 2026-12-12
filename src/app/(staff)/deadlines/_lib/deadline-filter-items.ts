import type { SelectOption } from "@/components/ui";
import { NO_OWNER } from "@/lib/deadlines/no-owner";
import { optionLabel } from "../../_shared/option-label";
import { dayLabel } from "./day-label";
import type { DeadlineHrefChanges } from "./deadline-href";
import type { DeadlineSearch } from "./parse-deadline-search";
import { STATUS_LABELS } from "./status-labels";

export type DeadlineFilterItem = { key: string; label: string; changes: DeadlineHrefChanges };

// One item per active filter, in the order the chip row shows them. Each item's changes clear only its own field.
// Filing types have their own toggle chips, so they get no item here. The dates only apply to the table and calendar.
export function deadlineFilterItems(search: DeadlineSearch, companies: SelectOption[], owners: SelectOption[]): DeadlineFilterItem[] {
  const items: DeadlineFilterItem[] = [];
  if (search.overdue) items.push({ key: "overdue", label: "Overdue only", changes: { overdue: undefined } });
  if (search.pending) items.push({ key: "pending", label: "Pending filing", changes: { pending: undefined } });
  if (search.unconfirmed) items.push({ key: "unconfirmed", label: "To be confirmed", changes: { unconfirmed: undefined } });
  if (search.check) items.push({ key: "check", label: "Date to check", changes: { check: undefined } });
  if (search.status) items.push({ key: "status", label: "Status: " + STATUS_LABELS[search.status], changes: { status: undefined } });
  if (search.companyId) items.push({ key: "company", label: optionLabel(companies, search.companyId), changes: { companyId: undefined } });
  if (search.ownerId) {
    // The owner's name, or a plain note when the id is no longer a workspace member.
    const known = owners.some((option) => (typeof option === "string" ? option === search.ownerId : option.value === search.ownerId));
    const label = search.ownerId === NO_OWNER ? "No owner" : known ? "Owner: " + optionLabel(owners, search.ownerId) : "Owner: not a current member";
    items.push({ key: "owner", label, changes: { ownerId: undefined } });
  }
  if (search.view === "table" || search.view === "calendar") {
    if (search.from) items.push({ key: "from", label: "From " + dayLabel(search.from), changes: { from: undefined } });
    if (search.to) items.push({ key: "to", label: "To " + dayLabel(search.to), changes: { to: undefined } });
  }
  return items;
}
