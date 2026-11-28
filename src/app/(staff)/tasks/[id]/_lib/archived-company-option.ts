import type { OptionItem } from "./with-current-option";

// The company options for Edit task. The picker list holds live companies only (the task's own company is always asked for),
// so a task company missing from it was archived: its stored name stays in the box, marked "(archived)".
export function companyOptionsForTask(options: readonly OptionItem[], current: { id: string; name: string | null } | null): OptionItem[] {
  if (!current || options.some((option) => option.value === current.id)) return [...options];
  const name = current.name?.trim() ? current.name.trim() : "Company";
  return [...options, { value: current.id, label: name + " (archived)" }];
}
