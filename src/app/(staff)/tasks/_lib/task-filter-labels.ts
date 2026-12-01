import type { SelectOption } from "@/components/ui";
import { humanizeEnum } from "@/lib/labels/humanize-enum";
import { optionLabel } from "../../_shared/option-label";
import type { TaskListFilters } from "./read-task-list-filters";

const QUICK_LABELS = { mine: "Owned by me", dueThisWeek: "Due this week", waitingOnClient: "Waiting on client", overdue: "Overdue" } as const;

// Every task filter that is on, in plain words, for an empty list to name. The search text is not included: it is the box's own.
export function taskFilterLabels(filters: TaskListFilters, companies: SelectOption[] | null, owners: SelectOption[]): string[] {
  return [
    ...(filters.quick ? [QUICK_LABELS[filters.quick]] : []),
    ...(filters.status ? ["Status: " + humanizeEnum(filters.status)] : []),
    ...(filters.companyId ? [optionLabel(companies, filters.companyId)] : []),
    ...(filters.ownerId ? ["Owner: " + optionLabel(owners, filters.ownerId)] : []),
  ];
}
