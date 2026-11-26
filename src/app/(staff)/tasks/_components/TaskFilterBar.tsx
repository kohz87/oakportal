import { Button, SearchBox, SelectInput, type SelectOption } from "@/components/ui";
import type { TaskListFilters } from "../_lib/read-task-list-filters";

export interface TaskFilterBarProps {
  filters: TaskListFilters;
  companies: SelectOption[] | null;
  owners: SelectOption[];
}

const STATUS_OPTIONS: SelectOption[] = [
  { value: "", label: "Any status" },
  { value: "NOT_STARTED", label: "Not started" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "PAUSED", label: "Paused" },
  { value: "COMPLETED", label: "Completed" },
  { value: "CANCELLED", label: "Cancelled" },
];

// A plain GET form, so the filters work without JavaScript. Quick filter and view are kept as hidden fields.
export function TaskFilterBar({ filters, companies, owners }: TaskFilterBarProps) {
  return (
    <form method="get" className="tools" role="search" aria-label="Filter tasks">
      {filters.view === "board" ? <input type="hidden" name="view" value="board" /> : null}
      {filters.quick ? <input type="hidden" name="quick" value={filters.quick} /> : null}
      <SearchBox
        name="q"
        type="search"
        placeholder="Search tasks, companies or pipelines"
        defaultValue={filters.q}
        autoComplete="off"
      />
      <SelectInput name="status" aria-label="Status" options={STATUS_OPTIONS} defaultValue={filters.status ?? ""} />
      {companies ? (
        <SelectInput
          name="company"
          aria-label="Company"
          options={[{ value: "", label: "Any company" }, ...companies]}
          defaultValue={filters.companyId ?? ""}
        />
      ) : null}
      <SelectInput
        name="owner"
        aria-label="Owner"
        options={[{ value: "", label: "Anyone" }, ...owners]}
        defaultValue={filters.ownerId ?? ""}
      />
      <Button type="submit">Apply filters</Button>
    </form>
  );
}
