import type { SelectOption } from "./SelectInput";

// Neighbouring options of one group, in order.
export function groupSelectOptions(options: readonly SelectOption[]): { group: string | null; options: SelectOption[] }[] {
  const parts: { group: string | null; options: SelectOption[] }[] = [];
  for (const option of options) {
    const group = typeof option === "string" ? null : (option.group ?? null);
    const last = parts[parts.length - 1];
    if (last && last.group === group) last.options.push(option);
    else parts.push({ group, options: [option] });
  }
  return parts;
}
