import type { SelectOption } from "@/components/ui";

// Select options from id and label pairs, with a first "choose" entry.
export function pickOptions(options: { id: string; label: string }[], prompt: string): SelectOption[] {
  return [{ value: "", label: prompt }, ...options.map((option) => ({ value: option.id, label: option.label }))];
}
