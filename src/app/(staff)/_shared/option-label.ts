import type { SelectOption } from "@/components/ui";

// The label for a picked value in a select option list; falls back to the raw value.
export function optionLabel(options: SelectOption[] | null, value: string): string {
  const found = options?.find((option) => (typeof option === "string" ? option === value : option.value === value));
  return found === undefined ? value : typeof found === "string" ? found : found.label;
}
